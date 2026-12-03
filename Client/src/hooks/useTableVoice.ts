import { useEffect, useRef, useState } from 'react';
import type { Suit } from '@engine/types/card';
import tableVoiceUrl from '../assets/table-voice.wav';
import type { LogEntry } from '../state/gameReducer';

// 音频先按一至九万、一至九条、一至九筒排列，之后是吃、碰、杠、胡、报听。
const CLIP_SECONDS = 0.54;
const SUIT_OFFSETS: Record<Suit, number> = { wan: 0, tiao: 9, tong: 18 };
const ACTION_CLIPS = new Map<string, number>([
  ['chi', 27],
  ['peng', 28],
  ['ming_gang', 29],
  ['an_gang', 29],
  ['bu_gang', 29],
  ['zimo', 30],
  ['dian_pao_hu', 30],
  ['bao_ting', 31],
]);

function createTableVoice() {
  let context: AudioContext | undefined;
  let buffer: Promise<AudioBuffer | undefined> | undefined;
  let nextStart = 0;
  let generation = 0;
  const sources = new Set<AudioBufferSourceNode>();

  function load(ctx: AudioContext) {
    buffer ??= fetch(tableVoiceUrl).then(response => {
      if (!response.ok) throw new Error('牌桌语音加载失败');
      return response.arrayBuffer();
    }).then(data => ctx.decodeAudioData(data)).catch(() => {
      if (context === ctx) buffer = undefined;
      return undefined;
    });
    return buffer;
  }

  function stop() {
    generation++;
    nextStart = 0;
    for (const source of sources) source.stop();
    sources.clear();
  }

  return {
    unlock() {
      if (!window.AudioContext) return;
      try {
        context ??= new AudioContext();
        if (context.state !== 'running') void context.resume().catch(() => {});
        void load(context);
      } catch { /* 音频设备不可用时仍可正常打牌。 */ }
    },
    play(clip: number) {
      const ctx = context;
      if (!ctx) return;
      const currentGeneration = generation;
      void load(ctx).then(audio => {
        if (!audio || generation !== currentGeneration || ctx.state !== 'running') return;
        const source = ctx.createBufferSource();
        source.buffer = audio;
        source.connect(ctx.destination);
        source.onended = () => {
          sources.delete(source);
          source.disconnect();
        };
        const offset = clip * CLIP_SECONDS;
        const start = Math.max(ctx.currentTime, nextStart);
        source.start(start, offset, CLIP_SECONDS);
        sources.add(source);
        nextStart = start + CLIP_SECONDS;
      }).catch(() => {});
    },
    stop,
    dispose() {
      stop();
      if (context) void context.close().catch(() => {});
      context = undefined;
      buffer = undefined;
    },
  };
}

export function useTableVoice(logEntries: readonly LogEntry[], gameMode: 'local' | 'online') {
  const [voice] = useState(createTableVoice);
  const previous = useRef({ gameMode, logEntries });

  useEffect(() => {
    window.addEventListener('click', voice.unlock, true);
    window.addEventListener('keydown', voice.unlock, true);
    return () => {
      window.removeEventListener('click', voice.unlock, true);
      window.removeEventListener('keydown', voice.unlock, true);
      voice.dispose();
    };
  }, [voice]);

  useEffect(() => {
    const last = previous.current;
    previous.current = { gameMode, logEntries };
    if (last.gameMode !== gameMode) {
      voice.stop();
      return;
    }

    let from = last.logEntries.length;
    if (from > 0 && last.logEntries[from - 1] !== logEntries[from - 1]) {
      voice.stop();
      from = 0;
    }

    for (let index = from; index < logEntries.length; index++) {
      const entry = logEntries[index];
      const clip = entry.action === 'discard' && entry.card
        ? SUIT_OFFSETS[entry.card.suit] + entry.card.rank - 1
        : ACTION_CLIPS.get(entry.action);
      if (clip !== undefined) voice.play(clip);
    }
  }, [gameMode, logEntries, voice]);
}
