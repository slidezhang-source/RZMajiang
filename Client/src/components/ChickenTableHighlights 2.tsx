import { useEffect, useRef } from 'react';
import type { PlayerId } from '@engine/types/game';
import {
  chickenTileStatus,
  type ChickenHighlightRules,
  type ChickenTileStatus,
  type ChickenTileZone,
} from './chickenHighlightState';
import styles from './ChickenTableHighlights.module.css';

interface Props {
  rules: ChickenHighlightRules;
  animated: boolean;
}

export const MAX_HIGHLIGHT_INTERVAL_MS = 120;
export const HIGHLIGHT_START_DELAY_MS = 500;
export const TABLE_GOLD_PARTICLE_COUNT = 12;
const MIN_HIGHLIGHT_INTERVAL_MS = 12;
const HIGHLIGHT_SEQUENCE_BUDGET_MS = 1800;

export function shuffledHighlightOrder<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
  }
  return shuffled;
}

export function highlightInterval(tileCount: number): number {
  if (tileCount <= 1) return 0;
  return Math.min(
    MAX_HIGHLIGHT_INTERVAL_MS,
    Math.max(MIN_HIGHLIGHT_INTERVAL_MS, Math.floor(HIGHLIGHT_SEQUENCE_BUDGET_MS / (tileCount - 1))),
  );
}

export function highlightSequenceDuration(tileCount: number): number {
  return HIGHLIGHT_START_DELAY_MS + Math.max(0, tileCount - 1) * highlightInterval(tileCount);
}

function tileStatus(tile: HTMLElement, rules: ChickenHighlightRules): ChickenTileStatus | null {
  const playerId = Number(tile.closest<HTMLElement>('[data-player-id]')?.dataset.playerId);
  const zone = tile.closest<HTMLElement>('[data-card-zone]')?.dataset.cardZone as ChickenTileZone | undefined;
  const key = tile.dataset.cardKey;
  if (!Number.isInteger(playerId) || playerId < 0 || playerId > 3 || !zone || !key) return null;
  return chickenTileStatus(rules, playerId as PlayerId, zone, key);
}

export default function ChickenTableHighlights({ rules, animated }: Props) {
  const anchorRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const particleHost = anchorRef.current;
    const table = anchorRef.current?.closest<HTMLElement>('[data-game-table]');
    if (!table || !particleHost) return;

    const particleOverlays = new Map<HTMLElement, { element: HTMLSpanElement; timer: number }>();
    const fillGoldParticles = (overlay: HTMLSpanElement) => {
      overlay.replaceChildren();
      for (let index = 0; index < TABLE_GOLD_PARTICLE_COUNT; index += 1) {
        const particle = document.createElement('i');
        particle.style.setProperty('--particle-x', `${Math.round(-5 + Math.random() * 110)}%`);
        particle.style.setProperty('--particle-y', `${Math.round(-8 + Math.random() * 116)}%`);
        particle.style.setProperty('--particle-dx', `${Math.round(-7 + Math.random() * 14)}px`);
        particle.style.setProperty('--particle-dy', `${Math.round(-8 + Math.random() * 12)}px`);
        particle.style.setProperty('--particle-size', `${(0.6 + Math.random()).toFixed(2)}px`);
        particle.style.setProperty('--particle-duration', `${Math.round(460 + Math.random() * 380)}ms`);
        particle.style.setProperty('--particle-delay', `${Math.round(Math.random() * 160)}ms`);
        particle.style.setProperty('--particle-color', ['#fff8d2', '#ffe18a', '#ffc857', '#f39a4b'][Math.floor(Math.random() * 4)]);
        overlay.appendChild(particle);
      }
    };
    const positionGoldParticles = (tile: HTMLElement, overlay: HTMLSpanElement) => {
      const tableRect = table.getBoundingClientRect();
      const tileRect = tile.getBoundingClientRect();
      overlay.style.left = `${tileRect.left - tableRect.left}px`;
      overlay.style.top = `${tileRect.top - tableRect.top}px`;
      overlay.style.width = `${tileRect.width}px`;
      overlay.style.height = `${tileRect.height}px`;
    };
    const ensureGoldParticles = (tile: HTMLElement) => {
      const existing = particleOverlays.get(tile);
      if (existing) {
        positionGoldParticles(tile, existing.element);
        return;
      }
      const overlay = document.createElement('span');
      overlay.className = styles.goldParticleField;
      overlay.dataset.tableGoldParticles = 'true';
      particleHost.appendChild(overlay);
      positionGoldParticles(tile, overlay);
      fillGoldParticles(overlay);
      const timer = window.setInterval(
        () => fillGoldParticles(overlay),
        900 + Math.round(Math.random() * 260),
      );
      particleOverlays.set(tile, { element: overlay, timer });
    };

    const matchingTiles = () => Array.from(
      table.querySelectorAll<HTMLElement>('[data-table-tile="true"][data-card-key]'),
    ).filter(tile => tileStatus(tile, rules) !== null);
    const decorateTile = (tile: HTMLElement) => {
      const key = tile.dataset.cardKey ?? '';
      const status = tileStatus(tile, rules);
      if (!status) return;
      tile.dataset.caughtJi = 'true';
      tile.dataset.caughtCard = key;
      tile.dataset.caughtJiStatus = status;
      if (status === 'gold') {
        tile.style.setProperty('--gold-cycle', `${1000 + Math.round(Math.random() * 900)}ms`);
        tile.style.setProperty('--gold-phase', `${-Math.round(Math.random() * 1700)}ms`);
        ensureGoldParticles(tile);
      }
      if (animated) tile.dataset.caughtJiAnimate = 'true';
      else delete tile.dataset.caughtJiAnimate;
    };
    const clear = () => {
      table.querySelectorAll<HTMLElement>('[data-caught-ji="true"]').forEach(tile => {
        delete tile.dataset.caughtJi;
        delete tile.dataset.caughtCard;
        delete tile.dataset.caughtJiStatus;
        delete tile.dataset.caughtJiAnimate;
        tile.style.removeProperty('--gold-cycle');
        tile.style.removeProperty('--gold-phase');
      });
    };

    clear();
    const timers: number[] = [];
    let frame = 0;
    const begin = () => {
      frame = window.requestAnimationFrame(() => {
        const tiles = matchingTiles();
        if (!animated) {
          tiles.forEach(decorateTile);
          return;
        }
        const interval = highlightInterval(tiles.length);
        shuffledHighlightOrder(tiles).forEach((tile, index) => {
          timers.push(window.setTimeout(() => decorateTile(tile), index * interval));
        });
      });
    };
    const startTimer = animated ? window.setTimeout(begin, HIGHLIGHT_START_DELAY_MS) : null;
    if (!animated) begin();
    const observer = !animated && typeof MutationObserver !== 'undefined'
      ? new MutationObserver(records => {
        if (records.every(record => particleHost.contains(record.target))) return;
        matchingTiles().forEach(decorateTile);
      })
      : null;
    observer?.observe(table, { childList: true, subtree: true });
    const repositionParticles = () => particleOverlays.forEach((entry, tile) => positionGoldParticles(tile, entry.element));
    window.addEventListener('resize', repositionParticles);
    return () => {
      window.cancelAnimationFrame(frame);
      if (startTimer !== null) window.clearTimeout(startTimer);
      timers.forEach(timer => window.clearTimeout(timer));
      observer?.disconnect();
      window.removeEventListener('resize', repositionParticles);
      particleOverlays.forEach(entry => {
        window.clearInterval(entry.timer);
        entry.element.remove();
      });
      clear();
    };
  }, [animated, rules]);

  return <span ref={anchorRef} className={styles.anchor} aria-hidden="true" data-chicken-highlights={animated ? 'animated' : 'persistent'} />;
}
