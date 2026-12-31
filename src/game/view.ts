import type { GameView, GhostView, MoveView, Seat } from '../shared/protocol';
import { guessOf, orient, other, turnOf, type Game, type Ghost, type Move } from './engine';

const moveView = (m: Move, seat: Seat): MoveView => ({
  mine: m.seat === seat,
  id: m.id,
  from: orient(seat, m.from),
  to: m.to === null ? null : orient(seat, m.to),
  ...(m.captured !== undefined && { captured: m.captured }),
});
/** 지금까지의 이동. 둘 다 눈으로 본 것이라 정체는 들어 있지 않다. */
export const movesFor = (game: Game, seat: Seat): MoveView[] => game.moves.map((m) => moveView(m, seat));

/** 그 자리에 앉은 사람이 알아도 되는 것만 골라 담는다. 서버가 보내는 게임 정보는 모두 여기를 거친다. */
export function viewFor(game: Game, seat: Seat): GameView {
  const them = other(seat);
  const over = game.phase === 'over';

  const ghostView = (g: Ghost): GhostView => {
    const view: GhostView = { id: g.id, mine: g.owner === seat, cell: g.cell === null ? null : orient(seat, g.cell) };
    if (view.mine || g.cell === null || over) view.kind = g.kind;
    return view;
  };
  const last = game.moves.at(-1);

  return {
    round: game.round,
    phase: game.phase,
    iAmFirst: game.first === seat,
    placed: game.phase === 'setup' ? game.placed[seat] : null,
    theyPlaced: game.placed[them] !== null,
    turn: game.moves.length,
    myTurn: game.phase === 'play' && turnOf(game) === seat,
    quiet: game.quiet,
    ghosts: game.ghosts.map(ghostView),
    last: last ? moveView(last, seat) : null,
    marks: game.marks[seat],
    over: over
      ? {
          result: game.winner === null ? 'draw' : game.winner === seat ? 'win' : 'lose',
          reason: game.reason!,
          starts: Object.fromEntries(game.ghosts.map((g) => [g.id, orient(seat, g.start)])),
          moves: movesFor(game, seat),
          guess: guessOf(game, seat),
          rematch: { me: game.rematch[seat], them: game.rematch[them] },
        }
      : null,
  };
}
