#!/usr/bin/env node
/**
 * RZMaJiang CLI - 贵州捉鸡麻将命令行演示
 * 用法: node dist/cli.js [局数]
 * 默认跑1局，用 RandomAI 自动对战
 */

import { GameEngine, RandomAI, cardName, PATTERN_SCORE } from '../Engine/index.js';
import type { GameEvent, SettlementResult, PlayerId } from '../Engine/index.js';

const rounds = parseInt(process.argv[2] ?? '1', 10) || 1;

console.log('🀄  RZMaJiang 贵州捉鸡麻将 — 自动对战演示');
console.log(`共 ${rounds} 局\n`);

for (let r = 1; r <= rounds; r++) {
  if (rounds > 1) console.log(`━━━ 第 ${r} 局 ━━━\n`);

  const engine = new GameEngine();

  // 注册4个随机AI
  for (let i = 0; i < 4; i++) {
    engine.setAI(i as PlayerId, new RandomAI());
  }

  const playerName = (id: PlayerId) => `玩家${['A', 'B', 'C', 'D'][id]}`;

  // 监听事件
  engine.on('draw', (e: GameEvent & { type: 'draw' }) => {
    console.log(`  ${playerName(e.player)} 摸牌 ${cardName(e.card)}`);
  });

  engine.on('discard', (e: GameEvent & { type: 'discard' }) => {
    console.log(`  ${playerName(e.player)} 打出 ${cardName(e.card)}`);
  });

  engine.on('peng', (e: GameEvent & { type: 'peng' }) => {
    console.log(`  ${playerName(e.player)} 碰 ${cardName(e.card)}`);
  });

  engine.on('gang', (e: GameEvent & { type: 'gang' }) => {
    const typeName = e.gangType === 'an' ? '暗杠' : e.gangType === 'ming' ? '明杠' : '补杠';
    console.log(`  ${playerName(e.player)} ${typeName} ${cardName(e.card)}`);
  });

  engine.on('hu', (e: GameEvent & { type: 'hu' }) => {
    const desc = e.isSelfDraw
      ? '自摸胡'
      : `点炮胡（${playerName(e.dianPaoPlayer!)}点炮）`;
    console.log(`\n  🎉 ${playerName(e.player)} ${desc}! 胡 ${cardName(e.card)}`);
  });

  engine.on('game:over', (e: GameEvent & { type: 'game:over' }) => {
    const result = e.result;
    console.log('\n  ══════════ 结算 ══════════');

    // 牌型
    if (result.huPlayer !== null) {
      const patternNames: Record<string, string> = {
        normal: '小牌',
        da_dui_zi: '大对子',
        dan_diao: '单吊',
        qing_yi_se: '清一色',
        qi_dui: '七对',
        long_qi_dui: '龙七对',
        di_long: '地龙',
        tian_hu: '天胡',
        di_hu: '地胡',
        shi_san_lan: '十三烂', bao_ting_hu: '报听胡',
        sha_bao_hu: '杀报胡',
      };
      const patterns = result.patterns.map(p => patternNames[p] ?? p).join(' + ');
      const specialNames: Record<string, string> = {
        qiang_gang: '抢杠胡',
        gang_shang_hua: '杠上花',
        gang_shang_pao: '杠上炮',
        tong_xing_zheng: '通行证',
      };
      const specials = result.specialHu.map(s => specialNames[s] ?? s).join(' + ');
      console.log(`  胡牌: ${playerName(result.huPlayer)}`);
      console.log(`  方式: ${result.paymentType === 'zimo' ? '自摸' : '点炮'}`);
      if (result.dianPaoPlayer !== undefined) console.log(`  点炮: ${playerName(result.dianPaoPlayer!)}`);
      console.log(`  牌型: ${patterns} (基础${result.patternScore}分)`);
      if (specials) console.log(`  特殊: ${specials}`);
      console.log(`  牌型分(最终): ${result.finalPatternScore}`);
      if (result.isSuGuaDou) console.log(`  素瓜豆: 是`);
    } else {
      console.log('  流局!');
    }

    // 鸡分 & 杠分
    console.log('\n  玩家明细:');
    for (const id of [0, 1, 2, 3] as PlayerId[]) {
      const ji = result.jiScores[id];
      const gang = result.gangScores[id];
      const total = result.totals[id];
      const ting = result.tingStatus[id] ? '听牌' : '未听';
      const sign = total >= 0 ? '+' : '';
      console.log(`    ${playerName(id)}: 鸡${ji >= 0 ? '+' : ''}${ji}  杠${gang >= 0 ? '+' : ''}${gang}  ${ting}  净额 ${sign}${total}`);
    }

    // 逐对明细
    console.log('\n  逐对结算:');
    for (const pair of result.pairResults) {
      if (pair.amount === 0) continue;
      console.log(`    ${playerName(pair.from)} → ${playerName(pair.to)}: ${pair.amount}分`);
    }

    console.log();
  });

  engine.start();
}

console.log('🏁 演示结束');
