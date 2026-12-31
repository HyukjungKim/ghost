import { describe, expect, it } from 'vitest';
import { act, newGame, orient, turnOf, type Game } from '../../src/game/engine';
import { viewFor } from '../../src/game/view';
import { NAMES, QUIET_LIMIT, START_CELLS } from '../../src/shared/config';
import type { Kind, Seat } from '../../src/shared/protocol';

const G: Kind = 'good';
const B: Kind = 'bad';
const LAYOUT: Kind[] = [G, B, G, B, B, G, B, G];
const random = (n: number) => Math.floor(Math.random() * n);

function start(a = LAYOUT, b = LAYOUT, first: Seat = 0, rnd = random): Game {
  const game = newGame(1, first);
  expect(act(game, 0, { t: 'place', round: 1, kinds: a }, rnd)).toBe(true);
  expect(act(game, 1, { t: 'place', round: 1, kinds: b }, rnd)).toBe(true);
  return game;
}
/** 자리 0 쪽에서 본 칸으로 판을 직접 차린다. 적지 않은 유령은 이미 잡힌 것으로 둔다. */
function board(pieces: [Seat, Kind, number][], first: Seat = 0): Game {
  const game = start(LAYOUT, LAYOUT, first);
  for (const g of game.ghosts) g.cell = null;
  for (const [owner, kind, cell] of pieces) game.ghosts.find((g) => g.owner === owner && g.kind === kind && g.cell === null)!.cell = cell;
  return game;
}
const at = (game: Game, cell: number) => game.ghosts.find((g) => g.cell === cell)!;
/** 자리 0 쪽에서 본 칸 번호로 이동한다. */
const go = (game: Game, from: number, to: number, seat = turnOf(game)) =>
  act(game, seat, { t: 'move', round: 1, turn: game.moves.length, id: at(game, from).id, to: orient(seat, to) }, random);
const flee = (game: Game, cell: number, seat = turnOf(game)) =>
  act(game, seat, { t: 'escape', round: 1, turn: game.moves.length, id: at(game, cell).id }, random);

describe('배치', () => {
  it('두 사람이 모두 배치하면 가운데 네 칸씩 두 줄에서 시작한다', () => {
    const game = start();
    expect(game.phase).toBe('play');
    for (const seat of [0, 1] as const) {
      const cells = game.ghosts.filter((g) => g.owner === seat).map((g) => orient(seat, g.cell!)).sort((a, b) => a - b);
      expect(cells).toEqual(START_CELLS);
      START_CELLS.forEach((c, i) => expect(at(game, orient(seat, c)).kind).toBe(LAYOUT[i]));
    }
  });
  it('착한 유령과 나쁜 유령이 네 개씩이 아니면 받지 않는다', () => {
    const game = newGame(1, 0);
    for (const kinds of [[G, G, G, G, G, B, B, B], [G, B], 'good', [G, G, G, G, B, B, B, 'evil']])
      expect(act(game, 0, { t: 'place', round: 1, kinds: kinds as Kind[] }, random)).toBe(false);
    expect(game.placed).toEqual([null, null]);
  });
  it('상대가 끝내기 전에는 다시 고칠 수 있고, 시작한 뒤에는 못 고친다', () => {
    const game = newGame(1, 0);
    act(game, 0, { t: 'place', round: 1, kinds: LAYOUT }, random);
    expect(act(game, 0, { t: 'place', round: 1, kinds: null }, random)).toBe(true);
    expect(game.placed[0]).toBeNull();
    expect(act(start(), 0, { t: 'place', round: 1, kinds: null }, random)).toBe(false);
  });
});

describe('이동', () => {
  it('상하좌우 한 칸만, 판 안에서만, 자기 유령이 없는 칸으로만 간다', () => {
    const game = start();
    expect(go(game, 25, 31)).toBe(false); // 내 유령
    expect(go(game, 25, 18)).toBe(false); // 대각선
    expect(go(game, 25, 13)).toBe(false); // 두 칸
    const edge = board([[0, G, 12], [1, G, 3]]);
    expect(go(edge, 12, 11)).toBe(false); // 왼쪽 끝에서 윗줄 오른쪽 끝으로
    const id = at(edge, 12).id;
    for (const to of [-1, 36, 6.5, NaN]) expect(act(edge, 0, { t: 'move', round: 1, turn: 0, id, to }, random)).toBe(false);
    expect(edge.moves).toHaveLength(0);
    for (const to of [6, 18, 13]) expect(go(board([[0, G, 12], [1, G, 3]]), 12, to)).toBe(true);
  });
  it('차례가 아니거나 상대 유령이거나 늦게 온 요청이면 무시한다', () => {
    const game = start();
    expect(go(game, 7, 13, 1)).toBe(false);
    expect(go(game, 7, 13, 0)).toBe(false);
    expect(go(game, 25, 19)).toBe(true);
    expect(act(game, 1, { t: 'move', round: 1, turn: 0, id: at(game, 7).id, to: orient(1, 13) }, random)).toBe(false);
    expect(go(game, 7, 13)).toBe(true);
    expect(turnOf(game)).toBe(0);
  });
  it('상대 유령이 있는 칸으로 가면 잡고, 정체가 양쪽에 공개된다', () => {
    const game = board([[0, G, 20], [0, B, 30], [1, B, 14], [1, B, 2], [1, G, 3]]);
    const caught = at(game, 14).id;
    game.quiet = 12;
    expect(go(game, 20, 14)).toBe(true);
    expect(at(game, 14).owner).toBe(0);
    expect(game.quiet).toBe(0);
    for (const seat of [0, 1] as const) expect(viewFor(game, seat).ghosts.find((g) => g.id === caught)).toMatchObject({ cell: null, kind: B });
    expect(game.phase).toBe('play');
  });
});

describe('탈출', () => {
  // 상대는 멀리 떨어진 곳에서 움직인다.
  const rest: [Seat, Kind, number][] = [[0, B, 35], [1, G, 14], [1, B, 26]];

  it('도착한 그 수에는 끝나지 않고, 상대의 한 수를 버틴 다음 내 차례에 탈출한다', () => {
    for (const [from, corner] of [[1, 0], [4, 5]]) {
      const game = board([[0, G, from], ...rest]);
      expect(go(game, from, corner)).toBe(true);
      expect(game.phase).toBe('play');
      expect(flee(game, corner, 0)).toBe(false); // 아직 상대 차례
      expect(go(game, 14, 15)).toBe(true);
      expect(game.phase).toBe('play'); // 저절로 끝나지 않는다
      expect(flee(game, corner)).toBe(true);
      expect(game).toMatchObject({ phase: 'over', winner: 0, reason: 'escape' });
    }
  });
  it('자리 1은 반대쪽 모서리로 탈출한다', () => {
    const game = board([[0, G, 14], [0, B, 20], [1, G, 34], [1, B, 2]], 1);
    go(game, 34, 35);
    go(game, 14, 15);
    expect(flee(game, 35)).toBe(true);
    expect(game).toMatchObject({ winner: 1, reason: 'escape' });
  });
  it('다음 내 차례가 오기 전에 잡히면 탈출하지 못한다', () => {
    const game = board([[0, G, 1], [0, G, 20], [0, B, 35], [1, G, 6], [1, B, 26]]);
    go(game, 1, 0);
    const id = at(game, 0).id;
    expect(go(game, 6, 0)).toBe(true);
    expect(act(game, 0, { t: 'escape', round: 1, turn: game.moves.length, id }, random)).toBe(false);
    expect(game.phase).toBe('play');
  });
  it('나쁜 유령은 탈출하지 못한다', () => {
    const game = board([[0, B, 0], [0, G, 20], [1, G, 14], [1, B, 26]]);
    expect(flee(game, 0)).toBe(false);
    expect(game.phase).toBe('play');
  });
  it('모서리가 아니거나 내 쪽 모서리면 탈출하지 못한다', () => {
    for (const cell of [1, 30, 35]) expect(flee(board([[0, G, cell], [1, G, 14], [1, B, 26]]), cell)).toBe(false);
  });
});

describe('잡아서 끝나는 승리', () => {
  it('상대의 착한 유령을 모두 잡으면 이긴다', () => {
    const game = board([[0, G, 20], [0, B, 30], [1, G, 14], [1, G, 13], [1, B, 2]]);
    go(game, 20, 14);
    expect(game.phase).toBe('play');
    go(game, 2, 3);
    go(game, 14, 13);
    expect(game).toMatchObject({ phase: 'over', winner: 0, reason: 'hunted' });
  });
  it('내 나쁜 유령이 모두 잡히면 내가 이긴다', () => {
    const game = board([[0, G, 20], [0, B, 30], [1, B, 14], [1, G, 2]]);
    go(game, 20, 14);
    expect(game).toMatchObject({ phase: 'over', winner: 1, reason: 'baited' });
  });
  it('끝난 뒤에는 움직일 수 없다', () => {
    const game = board([[0, G, 20], [0, B, 30], [1, B, 14], [1, G, 2]]);
    go(game, 20, 14);
    expect(go(game, 2, 3)).toBe(false);
  });
});

describe('무승부', () => {
  const pieces: [Seat, Kind, number][] = [[0, G, 30], [0, B, 32], [1, G, 1], [1, B, 3]];
  /** 양쪽이 번갈아 왔다 갔다 한다. */
  const shuffle = (game: Game, n: number) => {
    for (let i = 0; i < n; i++) {
      const [a, b] = turnOf(game) === 0 ? [30, 24] : [1, 7];
      expect(at(game, a) ? go(game, a, b) : go(game, b, a)).toBe(true);
    }
  };
  it('잡힌 유령 없이 양쪽 합쳐 60수가 되는 순간 비긴다. 59수까지는 계속한다', () => {
    const game = board(pieces);
    shuffle(game, QUIET_LIMIT - 1);
    expect(game).toMatchObject({ phase: 'play', quiet: 59 });
    shuffle(game, 1);
    expect(game).toMatchObject({ phase: 'over', winner: null, reason: 'quiet' });
    for (const seat of [0, 1] as const) expect(viewFor(game, seat).over!.result).toBe('draw');
  });
  it('60수째에 잡으면 비기지 않고 다시 0부터 센다', () => {
    const game = board([...pieces, [0, B, 15], [1, B, 21]]);
    shuffle(game, QUIET_LIMIT - 2);
    go(game, 15, 14);
    expect(game.quiet).toBe(59);
    at(game, 21).cell = 20;
    expect(go(game, 20, 14)).toBe(true);
    expect(game).toMatchObject({ phase: 'play', quiet: 0 });
  });
});

describe('비밀', () => {
  const others: Kind[] = [B, B, G, G, G, G, B, B];

  it('상대 배치만 다르면, 잡기 전까지 내가 받는 정보가 완전히 같다', () => {
    for (const seat of [0, 1] as const) {
      // 번호는 같은 난수로 섞는다. 서로 다른 배치가 번호에도 영향을 주지 않는지 함께 확인된다.
      const [x, y] = [LAYOUT, others].map((theirs) => {
        const log: string[] = [];
        const zero = () => 0;
        const game = newGame(1, 0);
        const note = () => log.push(JSON.stringify(viewFor(game, seat)));
        act(game, seat, { t: 'place', round: 1, kinds: LAYOUT }, zero);
        note();
        act(game, seat === 0 ? 1 : 0, { t: 'place', round: 1, kinds: theirs }, zero);
        note();
        for (const [from, to] of [[25, 19], [7, 13], [19, 18], [13, 19]]) {
          expect(go(game, from, to)).toBe(true);
          note();
        }
        return log;
      });
      expect(x).toEqual(y);
    }
  });
  it('끝나기 전에는 상대 유령에 정체 항목 자체가 없고, 끝나면 모두 공개한다', () => {
    const game = board([[0, G, 20], [0, B, 30], [1, B, 14], [1, G, 2]]);
    for (const g of viewFor(game, 0).ghosts) expect('kind' in g).toBe(g.mine || g.cell === null);
    expect(viewFor(game, 0).over).toBeNull();
    go(game, 20, 14);
    expect(viewFor(game, 0).ghosts.every((g) => g.kind)).toBe(true);
  });
  it('유령 번호는 배치와 무관하게 섞인다', () => {
    const seen = new Set(Array.from({ length: 60 }, () => at(start(), 25).id));
    expect(seen.size).toBeGreaterThan(8);
  });
  it('의심 메모는 붙인 사람에게만 보인다', () => {
    const game = start();
    const before = JSON.stringify(viewFor(game, 1));
    const id = at(game, 7).id;
    expect(act(game, 0, { t: 'mark', round: 1, id, mark: 'bad' }, random)).toBe(true);
    expect(viewFor(game, 0).marks).toEqual({ [id]: 'bad' });
    expect(JSON.stringify(viewFor(game, 1))).toBe(before);
    expect(act(game, 0, { t: 'mark', round: 1, id: at(game, 25).id, mark: 'bad' }, random)).toBe(false); // 내 유령
    act(game, 0, { t: 'mark', round: 1, id, mark: null }, random);
    expect(viewFor(game, 0).marks).toEqual({});
  });
});

describe('추리 적중', () => {
  it('잡은 유령과 남은 유령의 쪽지를 끝난 뒤에 나에게만 센다', () => {
    const game = board([[0, G, 20], [0, B, 30], [1, B, 14], [1, B, 2], [1, G, 13], [1, G, 3]]);
    const mark = (cell: number, m: 'good' | 'bad' | 'unsure') => act(game, 0, { t: 'mark', round: 1, id: at(game, cell).id, mark: m }, random);
    mark(14, 'bad'); // 맞음, 잡힌다
    mark(13, 'bad'); // 틀림, 잡힌다
    mark(3, 'good'); // 맞음, 남는다
    mark(2, 'unsure'); // 세지 않는다
    go(game, 20, 14);
    expect(viewFor(game, 0).over).toBeNull();
    go(game, 2, 1);
    go(game, 14, 13);
    go(game, 3, 2);
    at(game, 30).cell = 7;
    at(game, 2).cell = 8;
    go(game, 7, 8);
    expect(game.phase).toBe('over');
    expect(viewFor(game, 0).over!.guess).toEqual({ right: 2, total: 3 });
    expect(viewFor(game, 1).over!.guess).toEqual({ right: 0, total: 0 });
  });
});

describe('화면 방향과 이름', () => {
  it('두 사람 모두 자기 유령이 아래 두 줄에 보인다', () => {
    const game = start();
    for (const seat of [0, 1] as const)
      for (const g of viewFor(game, seat).ghosts) expect(g.mine ? g.cell! >= 24 : g.cell! < 12).toBe(true);
  });
  it('이름은 모두 세 글자 이상이다', () => {
    for (const name of Object.values(NAMES).flat()) expect(name.length).toBeGreaterThan(2);
  });
});
