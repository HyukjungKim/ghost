import { EACH, EXITS, LINES, SIZE, START_CELLS, flip, isNext } from '../shared/config';
import type { Action, GameView, GhostView, Kind, MoveView } from '../shared/protocol';
import type { Random } from './engine';

// 혼자 할 때의 상대. 사람이 받는 것과 똑같이 가려진 화면과, 둘 다 본 이동 기록만 받는다.
// 그래서 내 유령의 정체를 몰래 알고 두는 일이 없다.

/** 상대의 달빛손님이 노리는 내 쪽 모서리 */
const GATES = EXITS.map(flip);
/** 남은 수가 n일 때 하나를 더 잃거나 잡는 일의 무게. 마지막 하나는 승패가 갈린다. */
const GOOD_WORTH = [0, 1000, 55, 34, 26];
const BAD_WORTH = [0, 1000, 48, 16, 8];

const far = (a: number, b: number) => Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE)) + Math.abs((a % SIZE) - (b % SIZE));
const nearest = (cell: number, goals: number[]) => Math.min(...goals.map((goal) => far(cell, goal)));
const around = (cell: number) => [cell - SIZE, cell + SIZE, cell - 1, cell + 1].filter((c) => c >= 0 && c < SIZE * SIZE && isNext(cell, c));

export function hide(random: Random): Kind[] {
  const kinds: Kind[] = START_CELLS.map((_, i) => (i < EACH ? 'good' : 'bad'));
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  return kinds;
}

/** 상대 유령마다 착한 유령일 가능성. 움직임으로 짐작하고, 남은 수에 합을 맞춘다. */
export function suspect(view: GameView, moves: MoveView[]): Map<number, number> {
  const theirs = view.ghosts.filter((g) => !g.mine && g.cell !== null);
  const goods = EACH - view.ghosts.filter((g) => !g.mine && g.cell === null && g.kind === 'good').length;
  if (goods >= theirs.length) return new Map(theirs.map((g) => [g.id, 1]));

  const hint = new Map(theirs.map((g) => [g.id, nearest(g.cell!, GATES) <= 1 ? 0.8 : 0]));
  const cells = new Map<number, number>();
  // 이동 기록을 거꾸로 되짚어 그때그때 내 유령이 어디 있었는지 알아낸다.
  for (const g of view.ghosts) if (g.cell !== null) cells.set(g.id, g.cell);
  for (const m of [...moves].reverse()) {
    if (!m.mine && m.to !== null && hint.has(m.id)) {
      const forward = nearest(m.from, GATES) - nearest(m.to, GATES);
      const bold = view.ghosts.some((g) => g.mine && cells.has(g.id) && isNext(cells.get(g.id)!, m.to!));
      // 문으로 다가오면 착한 쪽, 잡힐 자리로 스스로 들어오면 나쁜 쪽으로 기운다.
      hint.set(m.id, hint.get(m.id)! + forward * 0.25 - (bold && m.captured === undefined ? 0.6 : 0));
    }
    if (m.captured !== undefined && m.to !== null) cells.set(m.captured, m.to);
    cells.set(m.id, m.from);
  }
  const chance = (shift: number) => theirs.map((g) => 1 / (1 + Math.exp(-(hint.get(g.id)! + shift))));
  let [low, high] = [-20, 20];
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    if (chance(mid).reduce((a, b) => a + b, 0) < goods) low = mid;
    else high = mid;
  }
  const result = chance(low);
  return new Map(theirs.map((g, i) => [g.id, result[i]]));
}

/** 둘 수 있는 수마다 점수를 매겨 가장 나은 수를 고른다. */
export function think(view: GameView, moves: MoveView[], random: Random): Action {
  const { round, turn } = view;
  const alive = view.ghosts.filter((g): g is GhostView & { cell: number } => g.cell !== null);
  const mine = alive.filter((g) => g.mine);
  const theirs = alive.filter((g) => !g.mine);
  const free = mine.find((g) => g.kind === 'good' && EXITS.includes(g.cell));
  if (free) return { t: 'escape', round, turn, id: free.id };

  const good = suspect(view, moves);
  const myGoods = mine.filter((g) => g.kind === 'good').length;
  const myBads = mine.length - myGoods;
  const theirGoods = EACH - view.ghosts.filter((g) => !g.mine && g.cell === null && g.kind === 'good').length;
  const theirBads = theirs.length - theirGoods;
  const recent = moves.filter((m) => m.mine).slice(-3);

  let best: { score: number; id: number; to: number } | null = null;
  for (const ghost of mine)
    for (const to of around(ghost.cell)) {
      if (mine.some((g) => g.cell === to)) continue;
      const caught = theirs.find((g) => g.cell === to);
      const p = caught ? good.get(caught.id)! : 0;
      let score = caught ? p * GOOD_WORTH[theirGoods] - (1 - p) * BAD_WORTH[theirBads] + 2 : 0;

      const enemies = theirs.filter((g) => g !== caught);
      const mineNow = mine.map((g) => (g === ghost ? { ...g, cell: to } : g));
      const near = (cell: number) => enemies.some((e) => isNext(e.cell, cell));

      // 다음 차례에 빠져나갈 유령과, 문 바로 앞까지 온 유령을 막는다.
      for (const e of enemies) {
        const chance = good.get(e.id)!;
        if (GATES.includes(e.cell)) score -= chance * 700;
        else
          for (const gate of GATES)
            if (isNext(e.cell, gate) && !mineNow.some((g) => g.cell === gate || isNext(g.cell, gate))) score -= chance * 260;
      }

      let risk = 0;
      let bait = 0;
      for (const g of mineNow) {
        const danger = near(g.cell);
        if (g.kind === 'good') {
          if (danger) risk = Math.max(risk, GOOD_WORTH[myGoods] * 0.6);
          else if (EXITS.includes(g.cell)) score += 800;
          else if (EXITS.some((exit) => isNext(exit, g.cell) && !near(exit) && !enemies.some((e) => e.cell === exit))) score += 60;
          score -= nearest(g.cell, EXITS) * 1.3;
        } else {
          if (danger) bait = Math.max(bait, BAD_WORTH[myBads] * 0.4);
          // 나쁜 유령도 문으로 다가가야 착한 척이 통한다.
          score -= nearest(g.cell, EXITS) * 0.9;
        }
      }
      score += bait - risk;
      // 같은 유령이 왔다 갔다 하지 않게 한다.
      if (recent.some((m) => m.id === ghost.id && m.from === to)) score -= 9;
      score += random(400) / 100;
      if (!best || score > best.score) best = { score, id: ghost.id, to };
    }
  return { t: 'move', round, turn, id: best!.id, to: best!.to };
}

/** 두고 나서 가끔 건네는 말. 둘 다 본 일에만 맞춰 고르므로 말에서 정체가 드러나지 않는다. */
export function chatter(view: GameView, random: Random): number | null {
  const { last } = view;
  if (view.phase !== 'play' || !last || last.to === null) return null;
  const pick = (...lines: number[]) => lines[random(lines.length)];
  if (last.captured !== undefined) return random(2) ? null : last.mine ? 4 : pick(3, 4, 5);
  const close = last.mine && view.ghosts.some((g) => !g.mine && g.cell !== null && isNext(g.cell, last.to!));
  return close && random(3) === 0 ? pick(0, 1, 2) : null;
}

/** 말을 걸어 오면 하는 대답 */
export const answer = (random: Random): number => random(LINES.length);
