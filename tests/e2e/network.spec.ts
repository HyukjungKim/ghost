import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { EXITS, isNext } from '../../src/shared/config';
import type { Action, GameView, Kind, Reason, RoomView, ServerMessage } from '../../src/shared/protocol';

/** 화면 없이 서버와 직접 이야기하는 사람. 받은 글자를 그대로 모두 검사한다. */
class Bot {
  view!: RoomView;
  token = '';
  /** 게임이 끝나거나 잡혀서 정당하게 알게 된 것 말고, 새어 나온 것 */
  leaks: string[] = [];
  messages = 0;
  private ws!: WebSocket;
  private waiting: (() => void)[] = [];
  constructor(readonly kinds: Kind[], private origin = 'ws://localhost:8787') {}

  async join(code: string, token?: string): Promise<void> {
    this.ws = new WebSocket(`${this.origin}/api/rooms/${code}/ws`);
    this.ws.onmessage = ({ data }) => this.receive(String(data));
    await new Promise((resolve) => (this.ws.onopen = resolve));
    this.raw({ t: 'join', token });
    await this.until(() => !!this.view);
  }
  close = () => this.ws.close();
  raw = (message: unknown) => this.ws.send(typeof message === 'string' ? message : JSON.stringify(message));
  act = (action: Action) => this.raw(action);
  game = () => this.view.game!;
  async until(ready: () => boolean): Promise<void> {
    while (!ready()) await new Promise<void>((resolve) => this.waiting.push(resolve));
  }

  private receive(text: string): void {
    this.messages++;
    const message = JSON.parse(text) as ServerMessage;
    if (message.t === 'joined') this.token = message.token;
    if (message.t !== 'view') return;
    this.view = message.view;
    const { game } = message.view;
    if (game && game.phase !== 'over') {
      // 정체를 뜻하는 낱말이 허락된 곳에만 있는지, 이름을 가리지 않고 글자째로 센다.
      const known = game.ghosts.filter((g) => g.mine || g.cell === null).length;
      const allowed = known + Object.values(game.marks).filter((m) => m !== 'unsure').length + (game.placed?.length ?? 0);
      const found = text.match(/good|bad/g)?.length ?? 0;
      const shapes = game.ghosts.every((g) => g.mine || g.cell === null || Object.keys(g).sort().join() === 'cell,id,mine');
      if (found !== allowed || !shapes || game.over) this.leaks.push(text);
    }
    this.waiting.splice(0).forEach((go) => go());
  }
}

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const shuffled = (): Kind[] => (['good', 'good', 'good', 'good', 'bad', 'bad', 'bad', 'bad'] as Kind[]).map((k) => [Math.random(), k] as const).sort((a, b) => a[0] - b[0]).map(([, k]) => k);

/** hunter: 잡을 수 있으면 잡는다. runner: 문으로 달린다. pacer: 두 칸을 오간다. */
type Style = 'hunter' | 'runner' | 'pacer';
function choose(game: GameView, style: Style): Action {
  const base = { round: game.round, turn: game.turn };
  const mine = game.ghosts.filter((g) => g.mine && g.cell !== null);
  const free = mine.find((g) => g.kind === 'good' && EXITS.includes(g.cell!));
  if (free && style !== 'pacer') return { t: 'escape', ...base, id: free.id };
  const moves = mine.flatMap((g) => Array.from({ length: 36 }, (_, to) => to).filter((to) => isNext(g.cell!, to) && !mine.some((o) => o.cell === to)).map((to) => ({ g, to, hit: game.ghosts.some((o) => !o.mine && o.cell === to) })));
  let options = moves;
  if (style === 'hunter' && moves.some((m) => m.hit)) options = moves.filter((m) => m.hit);
  if (style === 'runner') options = moves.filter((m) => m.g.kind === 'good' && m.to < m.g.cell!) || moves;
  if (style === 'pacer') options = moves.filter((m) => m.g.cell! >= 24 && m.to >= 24);
  const { g, to } = pick(options.length ? options : moves);
  return { t: 'move', ...base, id: g.id, to };
}

async function open(a: Bot, b: Bot, http = 'http://localhost:8787'): Promise<string> {
  const { code, token } = (await (await fetch(`${http}/api/rooms`, { method: 'POST' })).json()) as { code: string; token: string };
  await a.join(code, token);
  await b.join(code);
  await a.until(() => !!a.view.game);
  return code;
}
async function place(a: Bot, b: Bot): Promise<void> {
  for (const p of [a, b]) p.act({ t: 'place', round: p.game().round, kinds: p.kinds });
  for (const p of [a, b]) await p.until(() => p.game().phase === 'play');
}

test('실제 통신으로 여러 판을 끝까지 두어도, 끝나거나 잡히기 전에는 정체가 오지 않는다', async () => {
  const seen = new Set<Reason>();
  const run = async (styles: [Style, Style]) => {
    const [a, b] = [new Bot(shuffled()), new Bot(shuffled())];
    await open(a, b);
    await place(a, b);
    while (a.game().phase === 'play') {
      const [p, q] = a.game().myTurn ? [a, b] : [b, a];
      const { turn } = p.game();
      p.act(choose(p.game(), styles[p === a ? 0 : 1]));
      for (const x of [p, q]) await x.until(() => x.game().turn > turn);
    }
    seen.add(a.game().over!.reason);
    expect([a.leaks, b.leaks]).toEqual([[], []]);
    // 끝나면 상대의 실제 배치가 그대로 공개된다.
    const starts = a.game().over!.starts;
    const theirs = a.game().ghosts.filter((g) => !g.mine).sort((x, y) => starts[y.id] - starts[x.id]).map((g) => g.kind);
    // 상대 쪽에서 본 순서: 뒤집힌 칸 번호가 큰 것이 앞줄 왼쪽이다.
    expect(theirs).toEqual(b.kinds);
    expect(a.view.score).toEqual({ me: b.view.score.them, them: b.view.score.me, draw: b.view.score.draw });
    a.close();
    b.close();
  };
  const plans: [Style, Style][] = [['pacer', 'pacer'], ...Array.from({ length: 16 }, () => ['hunter', 'hunter'] as [Style, Style]), ...Array.from({ length: 6 }, () => ['runner', 'pacer'] as [Style, Style])];
  await Promise.all(plans.map(run));
  expect([...seen].sort()).toEqual(['baited', 'escape', 'hunted', 'quiet']);
});

test('엉뚱하거나 남의 유령을 노린 요청은 아무것도 바꾸거나 알려 주지 않고, 메모는 상대에게 티가 나지 않는다', async () => {
  const [a, b] = [new Bot(shuffled()), new Bot(shuffled())];
  const code = await open(a, b);
  await place(a, b);
  const [p, q] = a.game().myTurn ? [a, b] : [b, a];
  const { round, turn, ghosts } = p.game();
  const theirs = ghosts.find((g) => !g.mine)!;
  const before = JSON.stringify(p.game());
  const heard = q.messages;
  for (const junk of ['{', 'null', '[]', '"x"', { t: 'view' }, { t: 'move' }, { t: 'escape', round, turn, id: theirs.id }, { t: 'move', round, turn, id: theirs.id, to: 13 }, { t: 'place', round, kinds: p.kinds }, { t: 'rematch', round }, { t: 'mark', round, id: theirs.id, mark: '<b>' }, 'x'.repeat(5000)]) p.raw(junk);
  for (const line of [-1, 99, 1.5, '<b>', null]) p.raw({ t: 'say', line });
  p.act({ t: 'mark', round, id: theirs.id, mark: 'unsure' });
  await p.until(() => p.game().marks[theirs.id] === 'unsure');
  expect(JSON.stringify({ ...p.game(), marks: {} })).toBe(before);
  expect(q.messages).toBe(heard);

  // 방 번호만 아는 제3자는 거절당하고 게임 정보를 받지 못한다.
  const replies: string[] = [];
  const spy = new WebSocket(`ws://localhost:8787/api/rooms/${code}/ws`);
  await new Promise<void>((resolve) => {
    spy.onmessage = ({ data }) => replies.push(String(data));
    spy.onopen = () => spy.send(JSON.stringify({ t: 'join', token: 'guess' }));
    spy.onclose = () => resolve();
  });
  expect(replies).toEqual(['{"t":"refused","reason":"full"}']);
  expect([a.leaks, b.leaks]).toEqual([[], []]);
});

test('서버가 잠들거나 다시 시작해도 같은 자리에서 이어 둔다', async () => {
  const [store, port] = [mkdtempSync(join(tmpdir(), 'ghost-')), 8799];
  const http = `http://localhost:${port}`;
  const serve = async (): Promise<ChildProcess> => {
    const child = spawn('npx', ['wrangler', 'dev', '--port', String(port), '--persist-to', store], { detached: true, stdio: 'ignore' });
    await expect.poll(() => fetch(http).then((r) => r.status, () => 0), { timeout: 40_000 }).toBe(200);
    return child;
  };
  const stop = (child: ChildProcess) => {
    process.kill(-child.pid!, 'SIGKILL');
    return expect.poll(() => fetch(http).then(() => 'up', () => 'down')).toBe('down');
  };
  let server = await serve();
  try {
    const [a, b] = [new Bot(shuffled(), `ws://localhost:${port}`), new Bot(shuffled(), `ws://localhost:${port}`)];
    const code = await open(a, b, http);
    await place(a, b);
    const step = async () => {
      const [p, q] = a.game().myTurn ? [a, b] : [b, a];
      const { turn } = p.game();
      p.act(choose(p.game(), 'pacer'));
      for (const x of [p, q]) await x.until(() => x.game().turn === turn + 1);
    };
    await step();
    // 10초 넘게 조용하면 Durable Object가 잠든다. 연결은 남아 있고, 다음 수에 깨어난다.
    await new Promise((resolve) => setTimeout(resolve, 13_000));
    await step();
    const before = [a, b].map((p) => JSON.stringify(p.game()));
    await stop(server);
    server = await serve();
    for (const p of [a, b]) {
      const { token } = p;
      p.view = undefined as unknown as RoomView;
      await p.join(code, token);
    }
    expect([a, b].map((p) => JSON.stringify(p.game()))).toEqual(before);
    await step();
    expect([a.leaks, b.leaks]).toEqual([[], []]);
  } finally {
    await stop(server);
  }
});
