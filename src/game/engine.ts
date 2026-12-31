import { CELLS, EACH, EXITS, QUIET_LIMIT, START_CELLS, flip, isNext } from '../shared/config';
import type { Action, Kind, Mark, Reason, Seat } from '../shared/protocol';

/** 칸 번호는 자리 0 쪽에서 본 번호로 저장한다. */
export interface Ghost {
  id: number;
  owner: Seat;
  kind: Kind;
  start: number;
  /** 잡혔으면 null */
  cell: number | null;
}

export interface Move {
  seat: Seat;
  id: number;
  from: number;
  to: number | null;
  captured?: number;
}

export interface Game {
  round: number;
  phase: 'setup' | 'play' | 'over';
  first: Seat;
  placed: [Kind[] | null, Kind[] | null];
  ghosts: Ghost[];
  moves: Move[];
  quiet: number;
  marks: [Record<number, Mark>, Record<number, Mark>];
  /** 잡는 순간 쪽지가 맞았는지. 남은 쪽지는 끝날 때 센다. */
  guesses?: [boolean[], boolean[]];
  /** 무승부면 null */
  winner: Seat | null;
  reason: Reason | null;
  rematch: [boolean, boolean];
}

/** 0 이상 n 미만의 정수 */
export type Random = (n: number) => number;

export const other = (seat: Seat): Seat => (seat === 0 ? 1 : 0);
export const orient = (seat: Seat, cell: number) => (seat === 0 ? cell : flip(cell));
export const turnOf = (game: Game): Seat => (game.moves.length % 2 === 0 ? game.first : other(game.first));

export function newGame(round: number, first: Seat): Game {
  return {
    round, first, phase: 'setup', placed: [null, null], ghosts: [], moves: [], quiet: 0,
    marks: [{}, {}], winner: null, reason: null, rematch: [false, false],
  };
}

const validPlacement = (kinds: unknown): kinds is Kind[] =>
  Array.isArray(kinds) &&
  kinds.length === START_CELLS.length &&
  kinds.every((k) => k === 'good' || k === 'bad') &&
  kinds.filter((k) => k === 'good').length === EACH;

/** 번호에서 정체나 시작 자리를 짐작할 수 없게, 16개의 번호를 섞어서 나눠 준다. */
function begin(game: Game, random: Random): void {
  const ids = Array.from({ length: START_CELLS.length * 2 }, (_, i) => i + 1);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  for (const seat of [0, 1] as const)
    START_CELLS.forEach((own, i) => {
      const cell = orient(seat, own);
      game.ghosts.push({ id: ids.pop()!, owner: seat, kind: game.placed[seat]![i], start: cell, cell });
    });
  // 저장 순서에서도 배치가 드러나지 않게 번호 순서로 둔다.
  game.ghosts.sort((a, b) => a.id - b.id);
  game.phase = 'play';
}

function finish(game: Game, winner: Seat | null, reason: Reason): void {
  game.phase = 'over';
  game.winner = winner;
  game.reason = reason;
}

/** 잡은 유령과 끝까지 남은 유령에 붙인 쪽지가 얼마나 맞았는지 */
export function guessOf(game: Game, seat: Seat): { right: number; total: number } {
  const left = game.ghosts.flatMap((g) => {
    const mark = game.marks[seat][g.id];
    return mark === 'good' || mark === 'bad' ? [mark === g.kind] : [];
  });
  const all = [...(game.guesses?.[seat] ?? []), ...left];
  return { right: all.filter(Boolean).length, total: all.length };
}

/** 지금 탈출할 수 있는 유령. 내 차례에 문 위에 있다면 지난 차례에 도착해 상대의 한 수를 버틴 것이다. */
export const canEscape = (game: Game, seat: Seat, ghost: Ghost) =>
  game.phase === 'play' && turnOf(game) === seat && ghost.owner === seat && ghost.kind === 'good' &&
  ghost.cell !== null && EXITS.includes(orient(seat, ghost.cell));

function move(game: Game, seat: Seat, id: number, ownTo: number): boolean {
  if (!Number.isInteger(ownTo) || ownTo < 0 || ownTo >= CELLS) return false;
  const ghost = game.ghosts.find((g) => g.id === id && g.owner === seat);
  const to = orient(seat, ownTo);
  if (!ghost || ghost.cell === null || !isNext(ghost.cell, to)) return false;
  const there = game.ghosts.find((g) => g.cell === to);
  if (there?.owner === seat) return false;

  game.moves.push({ seat, id, from: ghost.cell, to, ...(there && { captured: there.id }) });
  ghost.cell = to;
  if (!there) {
    game.quiet++;
    if (game.quiet >= QUIET_LIMIT) finish(game, null, 'quiet');
    return true;
  }
  there.cell = null;
  game.quiet = 0;
  const mark = game.marks[seat][there.id];
  // 이 기능이 생기기 전에 시작한 판도 이어서 할 수 있게 한다.
  game.guesses ??= [[], []];
  if (mark === 'good' || mark === 'bad') game.guesses[seat].push(mark === there.kind);
  delete game.marks[seat][there.id];
  const left = game.ghosts.some((g) => g.owner === there.owner && g.kind === there.kind && g.cell !== null);
  if (!left) {
    if (there.kind === 'good') finish(game, seat, 'hunted');
    else finish(game, there.owner, 'baited');
  }
  return true;
}

function escape(game: Game, seat: Seat, id: number): boolean {
  const ghost = game.ghosts.find((g) => g.id === id);
  if (!ghost || !canEscape(game, seat, ghost)) return false;
  game.moves.push({ seat, id, from: ghost.cell!, to: null });
  finish(game, seat, 'escape');
  return true;
}

/** 규칙에 맞으면 반영하고 true. 맞지 않거나 늦게 온 행동은 아무것도 바꾸지 않고 false. */
export function act(game: Game, seat: Seat, action: Action, random: Random): boolean {
  if (action.round !== game.round) return false;
  switch (action.t) {
    case 'place':
      if (game.phase !== 'setup') return false;
      if (action.kinds !== null && !validPlacement(action.kinds)) return false;
      game.placed[seat] = action.kinds && [...action.kinds];
      if (game.placed[0] && game.placed[1]) begin(game, random);
      return true;
    case 'move':
    case 'escape':
      if (game.phase !== 'play' || turnOf(game) !== seat || action.turn !== game.moves.length) return false;
      return action.t === 'move' ? move(game, seat, action.id, action.to) : escape(game, seat, action.id);
    case 'mark': {
      const ghost = game.ghosts.find((g) => g.id === action.id);
      if (game.phase !== 'play' || !ghost || ghost.owner === seat || ghost.cell === null) return false;
      if (action.mark === null) delete game.marks[seat][ghost.id];
      else if (['good', 'bad', 'unsure'].includes(action.mark)) game.marks[seat][ghost.id] = action.mark;
      else return false;
      return true;
    }
    case 'rematch':
      if (game.phase !== 'over' || game.rematch[seat]) return false;
      game.rematch[seat] = true;
      return true;
    default:
      return false;
  }
}
