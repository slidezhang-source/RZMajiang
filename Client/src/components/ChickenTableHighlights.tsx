import { useEffect, useRef } from 'react';
import { cardKey } from '@engine/types/card';
import type { PlayerId } from '@engine/types/game';
import {
  chickenTileStatus,
  chickenDisplayStatus,
  type ChickenHighlightRules,
  type ChickenTileStatus,
  type ChickenTileZone,
} from './chickenHighlightState';
import styles from './ChickenTableHighlights.module.css';
import glowStyles from './ChickenGlow.module.css';
import materialStyles from './GoldChickenTile.module.css';

interface Props { rules: ChickenHighlightRules; animated: boolean; }
interface HighlightRun<T> { status: ChickenTileStatus; items: T[]; }
interface GoldMaterialRecord { element: HTMLSpanElement; tile: HTMLElement; }
interface OverlayRecord {
  element: HTMLSpanElement;
  tiles: HTMLElement[];
  goldMaterials: GoldMaterialRecord[];
  particleTimer: number | null;
}

export const MAX_HIGHLIGHT_INTERVAL_MS = 120;
export const HIGHLIGHT_START_DELAY_MS = 500;
export const TABLE_GOLD_PARTICLE_COUNT = 12;
const MIN_HIGHLIGHT_INTERVAL_MS = 12;
const HIGHLIGHT_SEQUENCE_BUDGET_MS = 1800;
const PARTICLE_COLORS = ['#fff8d2', '#ffe18a', '#ffc857', '#f39a4b'] as const;

export function shuffledHighlightOrder<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
  }
  return shuffled;
}

export function highlightInterval(groupCount: number): number {
  if (groupCount <= 1) return 0;
  return Math.min(MAX_HIGHLIGHT_INTERVAL_MS, Math.max(
    MIN_HIGHLIGHT_INTERVAL_MS,
    Math.floor(HIGHLIGHT_SEQUENCE_BUDGET_MS / (groupCount - 1)),
  ));
}

export function highlightSequenceDuration(groupCount: number): number {
  return HIGHLIGHT_START_DELAY_MS + Math.max(0, groupCount - 1) * highlightInterval(groupCount);
}

export function contiguousHighlightRuns<T>(
  items: readonly T[],
  statusFor: (item: T) => ChickenTileStatus | null,
  isAdjacent: (previous: T, current: T) => boolean = () => true,
): HighlightRun<T>[] {
  const runs: HighlightRun<T>[] = [];
  let current: HighlightRun<T> | null = null;
  let previous: T | null = null;
  for (const item of items) {
    const status = statusFor(item);
    if (!status) {
      current = null;
      previous = item;
      continue;
    }
    if (!current || current.status !== status || previous === null || !isAdjacent(previous, item)) {
      current = { status, items: [] };
      runs.push(current);
    }
    current.items.push(item);
    previous = item;
  }
  return runs;
}

function tilesTouch(previous: HTMLElement, current: HTMLElement): boolean {
  const a = previous.getBoundingClientRect();
  const b = current.getBoundingClientRect();
  const horizontalGap = Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right));
  const verticalGap = Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom));
  const horizontalOverlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const verticalOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return (horizontalGap <= 12 && verticalOverlap >= Math.min(a.height, b.height) * .45)
    || (verticalGap <= 12 && horizontalOverlap >= Math.min(a.width, b.width) * .45);
}

function tileStatus(tile: HTMLElement, rules: ChickenHighlightRules): ChickenTileStatus | null {
  const playerId = Number(tile.closest<HTMLElement>('[data-player-id]')?.dataset.playerId);
  const zone = tile.closest<HTMLElement>('[data-card-zone]')?.dataset.cardZone as ChickenTileZone | undefined;
  const key = tile.dataset.cardKey;
  if (!Number.isInteger(playerId) || playerId < 0 || playerId > 3 || !zone || !key) return null;
  return chickenTileStatus(rules, playerId as PlayerId, zone, key);
}

function specialChickenTile(table: HTMLElement, rules: ChickenHighlightRules): HTMLElement | null {
  const special = rules.specialChicken;
  if (!special) return null;
  const key = cardKey(special.card);
  return Array.from(table.querySelectorAll<HTMLElement>('[data-table-tile="true"][data-card-key]'))
    .find(tile => (
      tile.dataset.cardKey === key
      && tile.closest<HTMLElement>('[data-player-id]')?.dataset.playerId === String(special.playerId)
      && tile.closest<HTMLElement>('[data-card-zone]')?.dataset.cardZone === special.zone
    )) ?? null;
}

function tileClass(status: ChickenTileStatus): string {
  if (status === 'fan') return glowStyles.fanTile;
  if (status === 'chang') return glowStyles.changTile;
  if (status === 'gold') return glowStyles.goldTile;
  if (status === 'special') return glowStyles.specialTile;
  return glowStyles.reverseTile;
}

function fillGoldParticles(field: HTMLSpanElement) {
  field.replaceChildren();
  for (let index = 0; index < TABLE_GOLD_PARTICLE_COUNT; index += 1) {
    const particle = document.createElement('i');
    particle.style.setProperty('--particle-x', `${Math.round(-3 + Math.random() * 106)}%`);
    particle.style.setProperty('--particle-y', `${Math.round(-10 + Math.random() * 120)}%`);
    particle.style.setProperty('--particle-dx', `${Math.round(-7 + Math.random() * 14)}px`);
    particle.style.setProperty('--particle-dy', `${Math.round(-8 + Math.random() * 12)}px`);
    particle.style.setProperty('--particle-size', `${(0.6 + Math.random()).toFixed(2)}px`);
    particle.style.setProperty('--particle-duration', `${Math.round(460 + Math.random() * 380)}ms`);
    particle.style.setProperty('--particle-delay', `${Math.round(Math.random() * 160)}ms`);
    particle.style.setProperty('--particle-color', PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)]);
    field.appendChild(particle);
  }
}

function positionOverlay(record: OverlayRecord) {
  const rects = record.tiles.map(tile => tile.getBoundingClientRect());
  if (rects.length === 0) return;
  const left = Math.min(...rects.map(rect => rect.left));
  const top = Math.min(...rects.map(rect => rect.top));
  const right = Math.max(...rects.map(rect => rect.right));
  const bottom = Math.max(...rects.map(rect => rect.bottom));
  Object.assign(record.element.style, {
    left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px`,
  });
  record.goldMaterials.forEach(material => {
    const rect = material.tile.getBoundingClientRect();
    Object.assign(material.element.style, {
      left: `${rect.left - left}px`,
      top: `${rect.top - top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
    });
  });
}

function createGoldMaterial(tile: HTMLElement): GoldMaterialRecord {
  const element = document.createElement('span');
  element.className = `${materialStyles.tile} ${materialStyles.tableTile}`;
  element.dataset.goldChickenMaterial = 'true';
  element.setAttribute('aria-hidden', 'true');
  const lacquer = document.createElement('span');
  lacquer.className = materialStyles.lacquer;
  const face = document.createElement('span');
  face.className = materialStyles.gilded;
  face.dataset.tileSrc = tile.dataset.tileSrc;
  face.style.setProperty('--tile-art', tile.style.getPropertyValue('--tile-art'));
  // The fixed overlay is outside the seat, so its face needs the source tile's rotation.
  const transform = getComputedStyle(tile).transform;
  if (transform !== 'none') {
    const { a, b } = new DOMMatrixReadOnly(transform);
    face.style.rotate = `${Math.atan2(b, a)}rad`;
    element.classList.toggle(materialStyles.sidewaysTile, Math.abs(b) > Math.abs(a));
  }
  const seal = document.createElement('span');
  seal.className = materialStyles.seal;
  seal.textContent = '金';
  const shine = document.createElement('span');
  shine.className = materialStyles.shine;
  element.append(lacquer, face, seal, shine);
  return { element, tile };
}

export default function ChickenTableHighlights({ rules, animated }: Props) {
  const anchorRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const layer = anchorRef.current;
    const table = layer?.closest<HTMLElement>('[data-game-table]');
    if (!layer || !table) return;
    const overlays: OverlayRecord[] = [];
    const timers: number[] = [];
    let frame = 0;

    const clear = () => {
      table.querySelectorAll<HTMLElement>('[data-caught-ji="true"]').forEach(tile => {
        delete tile.dataset.caughtJi;
        delete tile.dataset.caughtCard;
        delete tile.dataset.caughtJiStatus;
        delete tile.dataset.caughtJiAnimate;
        tile.classList.remove(glowStyles.tile, glowStyles.fanTile, glowStyles.changTile, glowStyles.goldTile, glowStyles.specialTile, glowStyles.reverseTile);
      });
      overlays.splice(0).forEach(record => {
        if (record.particleTimer !== null) window.clearInterval(record.particleTimer);
        record.element.remove();
      });
    };

    const collectRuns = () => {
      const specialTile = specialChickenTile(table, rules);
      return Array.from(table.querySelectorAll<HTMLElement>('[data-chicken-group]'))
      .flatMap(host => contiguousHighlightRuns(
        Array.from(host.querySelectorAll<HTMLElement>('[data-table-tile="true"][data-card-key]')),
        tile => {
          const status = tileStatus(tile, rules);
          return chickenDisplayStatus(status, tile === specialTile);
        },
        tilesTouch,
      ));
    };

    const decorateRun = (run: HighlightRun<HTMLElement>) => {
      run.items.forEach(tile => {
        tile.dataset.caughtJi = 'true';
        tile.dataset.caughtCard = tile.dataset.cardKey ?? '';
        tile.dataset.caughtJiStatus = run.status;
        if (animated) tile.dataset.caughtJiAnimate = 'true';
        tile.classList.add(glowStyles.tile, tileClass(run.status));
      });
      const overlay = document.createElement('span');
      overlay.className = `${glowStyles.overlay} ${glowStyles[run.status]} ${animated ? glowStyles.enter : ''}`;
      overlay.dataset.chickenGroupStatus = run.status;
      const goldMaterials = run.status === 'gold' ? run.items.map(createGoldMaterial) : [];
      goldMaterials.forEach(material => overlay.appendChild(material.element));
      let particles: HTMLSpanElement | null = null;
      if (run.status === 'gold') {
        overlay.style.setProperty('--gold-cycle', `${1000 + Math.round(Math.random() * 900)}ms`);
        overlay.style.setProperty('--gold-phase', `${-Math.round(Math.random() * 1700)}ms`);
        particles = document.createElement('span');
        particles.className = glowStyles.particleField;
        particles.dataset.tableGoldParticles = 'true';
        fillGoldParticles(particles);
        overlay.appendChild(particles);
      }
      layer.appendChild(overlay);
      const particleTimer = particles
        ? window.setInterval(() => fillGoldParticles(particles!), 900 + Math.round(Math.random() * 260))
        : null;
      const record = { element: overlay, tiles: run.items, goldMaterials, particleTimer };
      overlays.push(record);
      positionOverlay(record);
    };

    const render = () => {
      clear();
      const runs = collectRuns();
      if (!animated) { runs.forEach(decorateRun); return; }
      const interval = highlightInterval(runs.length);
      shuffledHighlightOrder(runs).forEach((run, index) => {
        timers.push(window.setTimeout(() => decorateRun(run), index * interval));
      });
    };

    const begin = () => { frame = window.requestAnimationFrame(render); };
    const startTimer = animated ? window.setTimeout(begin, HIGHLIGHT_START_DELAY_MS) : null;
    if (!animated) begin();
    // Markers and gold particles live inside the observed table too.
    // Only changes outside our own layer can require rebuilding the markers.
    const observer = !animated && typeof MutationObserver !== 'undefined'
      ? new MutationObserver(records => {
        if (records.some(record => !layer.contains(record.target))) render();
      })
      : null;
    observer?.observe(table, { childList: true, subtree: true });
    const reposition = () => overlays.forEach(positionOverlay);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      window.cancelAnimationFrame(frame);
      if (startTimer !== null) window.clearTimeout(startTimer);
      timers.forEach(timer => window.clearTimeout(timer));
      observer?.disconnect();
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
      clear();
    };
  }, [animated, rules]);

  return <span ref={anchorRef} className={styles.anchor} aria-hidden="true" data-chicken-highlights={animated ? 'animated' : 'persistent'} />;
}
