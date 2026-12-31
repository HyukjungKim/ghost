import { describe, expect, it } from 'vitest';
import { hide, suspect, think } from '../../src/game/bot';
import { act, newGame, turnOf, type Game } from '../../src/game/engine';
import { movesFor, viewFor } from '../../src/game/view';
import { isNext } from '../../src/shared/config';
import type { Action, GameView, Kind, Seat } from '../../src/shared/protocol';

const random = (n: number) => Math.floor(Math.random() * n);
const start = (first: Seat = 0): Game => {
  const game = newGame(1, first);
  for (const seat of [0, 1] as const) act(game, seat, { t: 'place', round: 1, kinds: hide(random) }, random);
  return game;
};
const bot = (game: Game, seat: Seat) => think(viewFor(game, seat), movesFor(game, seat), random);
/** 자리 1(컴퓨터) 쪽에서 본 칸으로 차린다. */
function board(pieces: [mine: boolean, Kind, number][]): Game {
  const game = start(1);
  for (const g of game.ghosts) g.cell = null;
  for (const [mine, kind, cell] of pieces) game.ghosts.find((g) => g.owner === (mine ? 1 : 0) && g.kind === kind && g.cell === null)!.cell = 35 - cell;
  return game;
}
function anything(view: GameView): Action {
  const all = view.ghosts.filter((g) => g.mine && g.cell !== null).flatMap((g) =>
    Array.from({ length: 36 }, (_, to) => ({ id: g.id, to })).filter(({ to }) => isNext(g.cell!, to) && !view.ghosts.some((o) => o.mine && o.cell === to)));
  return { t: 'move', round: 1, turn: view.turn, ...all[random(all.length)] };
}

describe('혼자 할 때의 상대', () => {
  it('늘 규칙에 맞게 두고, 아무렇게나 두는 상대는 거의 다 이긴다', () => {
    let wins = 0;
    for (let i = 0; i < 200; i++) {
      const game = start((i % 2) as Seat);
      while (game.phase === 'play') {
        const seat = turnOf(game);
        expect(act(game, seat, seat === 1 ? bot(game, 1) : anything(viewFor(game, 0)), random)).toBe(true);
      }
      if (game.winner === 1) wins++;
    }
    expect(wins).toBeGreaterThan(170);
  });

  it('탈출할 수 있으면 탈출한다', () => {
    const game = board([[true, 'good', 0], [true, 'bad', 20], [false, 'good', 14], [false, 'bad', 15]]);
    expect(bot(game, 1).t).toBe('escape');
  });

  it('문에 도착한 유령을 잡아서 막는다', () => {
    const game = board([[true, 'good', 31], [true, 'good', 20], [true, 'bad', 22], [true, 'bad', 23], [false, 'good', 30], [false, 'good', 3], [false, 'bad', 9], [false, 'bad', 8]]);
    expect(bot(game, 1)).toMatchObject({ t: 'move', to: 30 });
  });

  it('숨은 정체가 달라도 같은 화면이면 똑같이 짐작한다', () => {
    const game = start(1);
    const before = suspect(viewFor(game, 1), movesFor(game, 1));
    for (const g of game.ghosts) if (g.owner === 0) g.kind = g.kind === 'good' ? 'bad' : 'good';
    expect(suspect(viewFor(game, 1), movesFor(game, 1))).toEqual(before);
    expect([...before.values()].reduce((a, b) => a + b, 0)).toBeCloseTo(4);
  });
});
