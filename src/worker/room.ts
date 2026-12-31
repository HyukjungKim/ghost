import { DurableObject } from 'cloudflare:workers';
import { act, newGame, other, type Game } from '../game/engine';
import { answer, chatter, hide, think } from '../game/bot';
import { movesFor, viewFor } from '../game/view';
import { LINES, NETWORK, SAY_GAP_MS, THINK_MS } from '../shared/config';
import { CLOSE_REFUSED, CLOSE_REPLACED, PING, PONG, type Action, type ClientMessage, type RefuseReason, type Seat, type ServerMessage } from '../shared/protocol';
import { random, type Env } from './index';

/** 혼자 할 때 컴퓨터가 앉는 자리 */
const BOT: Seat = 1;

interface Saved {
  code: string;
  /** 자리마다 하나씩. 이 토큰을 가진 브라우저만 그 자리로 돌아온다. */
  tokens: string[];
  /** 두 번째 자리를 컴퓨터가 맡는지 */
  solo?: boolean;
  game: Game | null;
  wins: [number, number];
  draws: number;
  touchedAt: number;
}

/** 소켓마다 붙여 두는 정보. 객체가 잠들었다 깨어나도 남는다. */
interface Tag {
  token: string | null;
  since: number;
}

// 방 하나 = 객체 하나. 전체 상태는 여기에만 있고, 각 자리에는 viewFor가 골라 준 것만 보낸다.
export class Room extends DurableObject<Env> {
  private saved: Saved | null = null;
  private saidAt = [0, 0];
  private thinking: ReturnType<typeof setTimeout> | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
    ctx.blockConcurrencyWhile(async () => {
      this.saved = (await ctx.storage.get<Saved>('room')) ?? null;
    });
  }

  /** 비어 있는 번호면 방을 만들고 첫 번째 자리의 토큰을 돌려준다. */
  async create(code: string, solo: boolean): Promise<string | null> {
    if (this.saved) return null;
    const token = crypto.randomUUID();
    this.saved = { code, tokens: [token], game: null, wins: [0, 0], draws: 0, touchedAt: Date.now() };
    if (solo) {
      this.saved.solo = true;
      // 아무에게도 알려 주지 않는 토큰이라 다른 사람이 이 자리에 앉을 수 없다.
      this.saved.tokens.push(crypto.randomUUID());
      this.deal(1, random(2) as Seat);
    }
    await this.save();
    return token;
  }

  async fetch(): Promise<Response> {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    this.tag(server, null);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== 'string' || raw.length > 2_000) return;
    let message: ClientMessage;
    try {
      message = JSON.parse(raw);
    } catch {
      return;
    }
    if (!message || typeof message !== 'object') return;
    if (message.t === 'join') return this.join(ws, message.token);

    const seat = this.seatOf(ws);
    if (seat === null || !this.saved) return;
    this.tag(ws, this.tagOf(ws).token);
    if (message.t === 'leave') return this.leave(ws);

    if (message.t === 'say') return this.say(seat, message.line);

    const { game } = this.saved;
    if (!game) return;
    // 늦게 왔거나 규칙에 어긋난 행동에는 지금 상태를 그 사람에게만 다시 알려 준다.
    if (!act(game, seat, message, random)) return this.tell(ws);
    if (message.t === 'mark') {
      await this.save();
      // 메모했다는 사실도 상대에게는 알리지 않는다.
      return this.tell(ws);
    }
    await this.settle(game, message);
  }

  /** 방금 반영한 행동의 결과를 저장하고 모두에게 알린다. */
  private async settle(game: Game, action: Action): Promise<void> {
    if (game.phase === 'over' && action.t !== 'rematch') {
      if (game.winner === null) this.saved!.draws++;
      else this.saved!.wins[game.winner]++;
    }
    if (game.rematch[0] && (this.saved!.solo || game.rematch[1])) this.deal(game.round + 1, other(game.first));
    await this.save();
    this.tellAll();
    this.wakeBot();
  }

  /** 새 판을 편다. 컴퓨터는 바로 유령을 숨겨 둔다. */
  private deal(round: number, first: Seat): void {
    this.saved!.game = newGame(round, first);
    if (this.saved!.solo) act(this.saved!.game, BOT, { t: 'place', round, kinds: hide(random) }, random);
  }

  /** 컴퓨터의 차례면 잠시 뒤 두게 한다. 기다리는 동안 객체는 잠들지 않는다. */
  private wakeBot(): void {
    const game = this.saved?.game;
    if (this.thinking !== null || !this.saved?.solo || !game || !viewFor(game, BOT).myTurn) return;
    const wait = game.moves.at(-1)?.captured !== undefined ? THINK_MS.afterCatch : THINK_MS.quick + random(THINK_MS.extra);
    this.thinking = setTimeout(() => {
      this.thinking = null;
      this.ctx.waitUntil(this.botTurn());
    }, wait);
  }

  private async botTurn(): Promise<void> {
    const game = this.saved?.game;
    if (!game || !viewFor(game, BOT).myTurn) return;
    // 사람과 똑같이 가려진 화면만 보고 고른다.
    const action = think(viewFor(game, BOT), movesFor(game, BOT), random);
    if (!act(game, BOT, action, random)) return;
    await this.settle(game, action);
    const line = chatter(viewFor(game, BOT), random);
    if (line !== null) this.say(BOT, line);
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    this.dropped(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    this.dropped(ws);
  }

  async alarm(): Promise<void> {
    if (!this.saved) return;
    const sockets = this.ctx.getWebSockets().filter((ws) => this.seatOf(ws) !== null);
    if (!sockets.length && Date.now() - this.saved.touchedAt >= NETWORK.roomIdleMs) return this.erase();
    // 인사 없이 끊긴 연결(전원 꺼짐, 터널)을 정리해 상대에게 알린다.
    const dead = sockets.filter((ws) => !this.alive(ws));
    for (const ws of dead) {
      this.tag(ws, null);
      ws.close(4000, 'silent');
    }
    if (dead.length) this.tellAll();
    this.wakeBot();
    await this.arm();
  }

  /** 둘 다 접속해 있는 동안에만 가끔 깨어나 연결을 확인하고, 그 밖에는 방을 지울 때까지 잔다. */
  private async arm(): Promise<void> {
    const both = this.online(0) && this.online(1);
    await this.ctx.storage.setAlarm(both ? Date.now() + NETWORK.watchMs : Math.max(this.saved!.touchedAt + NETWORK.roomIdleMs, Date.now() + NETWORK.watchMs));
  }

  private async erase(): Promise<void> {
    for (const ws of this.ctx.getWebSockets()) this.refuse(ws, 'missing');
    if (this.thinking !== null) clearTimeout(this.thinking);
    this.thinking = null;
    this.saved = null;
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  private async join(ws: WebSocket, token: unknown): Promise<void> {
    if (!this.saved) return this.refuse(ws, 'missing');
    if (this.seatOf(ws) !== null) return;
    const { tokens } = this.saved;
    let mine = tokens.find((t) => t === token);
    if (!mine) {
      // 끊긴 자리라도 다른 기기에는 내주지 않는다. 상대가 앉으면 정체를 모두 보게 되기 때문이다.
      if (tokens.length >= 2) return this.refuse(ws, 'full');
      mine = crypto.randomUUID();
      tokens.push(mine);
      this.deal(1, random(2) as Seat);
    }
    for (const old of this.ctx.getWebSockets()) {
      if (old !== ws && this.tagOf(old).token === mine) {
        this.tag(old, null);
        old.close(CLOSE_REPLACED, 'replaced');
      }
    }
    this.tag(ws, mine);
    await this.save();
    this.send(ws, { t: 'joined', token: mine });
    this.tellAll();
    this.wakeBot();
  }

  /** 한마디는 저장하지 않고 두 사람에게 바로 전하기만 한다. */
  private say(seat: Seat, line: unknown): void {
    if (!this.saved!.game || !Number.isInteger(line) || !LINES[line as number]) return;
    if (Date.now() - this.saidAt[seat] < SAY_GAP_MS) return;
    this.saidAt[seat] = Date.now();
    for (const ws of this.ctx.getWebSockets()) {
      const to = this.seatOf(ws);
      if (to !== null) this.send(ws, { t: 'say', line: line as number, mine: to === seat });
    }
    if (this.saved!.solo && seat !== BOT && random(2)) setTimeout(() => this.saved && this.say(BOT, answer(random)), 1_300);
  }

  /** 상대가 오기 전에 나가면 방을 지우고, 그 뒤에는 돌아올 수 있게 자리를 남겨 둔다. */
  private async leave(ws: WebSocket): Promise<void> {
    this.tag(ws, null);
    ws.close(1000, 'left');
    if (this.saved!.tokens.length < 2) return this.erase();
    this.tellAll();
  }

  private dropped(ws: WebSocket): void {
    const { token } = this.tagOf(ws);
    this.tag(ws, null);
    if (token) this.tellAll();
  }

  private refuse(ws: WebSocket, reason: RefuseReason): void {
    this.send(ws, { t: 'refused', reason });
    this.tag(ws, null);
    ws.close(CLOSE_REFUSED, reason);
  }

  private seatOf(ws: WebSocket): Seat | null {
    const { token } = this.tagOf(ws);
    const seat = token === null || !this.saved ? -1 : this.saved.tokens.indexOf(token);
    return seat < 0 ? null : (seat as Seat);
  }

  private alive(ws: WebSocket): boolean {
    if (ws.readyState !== WebSocket.OPEN) return false;
    const heard = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0;
    return Date.now() - Math.max(heard, this.tagOf(ws).since) < NETWORK.staleMs;
  }

  private online(seat: Seat): boolean {
    if (this.saved?.solo && seat === BOT) return true;
    return this.ctx.getWebSockets().some((ws) => this.seatOf(ws) === seat && this.alive(ws));
  }

  private tellAll(): void {
    for (const ws of this.ctx.getWebSockets()) this.tell(ws);
  }

  private tell(ws: WebSocket): void {
    const seat = this.seatOf(ws);
    if (seat === null) return;
    const { code, solo, game, wins, draws } = this.saved!;
    const them = other(seat);
    this.send(ws, {
      t: 'view',
      view: {
        code,
        seat,
        solo: !!solo,
        online: { me: true, them: this.online(them) },
        game: game && viewFor(game, seat),
        score: { me: wins[seat], them: wins[them], draw: draws },
      },
    });
  }

  private async save(): Promise<void> {
    this.saved!.touchedAt = Date.now();
    await this.ctx.storage.put('room', this.saved!);
    await this.arm();
  }

  private send(ws: WebSocket, message: ServerMessage): void {
    try {
      ws.send(JSON.stringify(message));
    } catch {
      // 이미 닫힌 연결이다. 다시 들어오면 최신 화면을 받는다.
    }
  }

  private tag(ws: WebSocket, token: string | null): void {
    ws.serializeAttachment({ token, since: token ? Date.now() : 0 } satisfies Tag);
  }

  private tagOf(ws: WebSocket): Tag {
    return (ws.deserializeAttachment() as Tag | null) ?? { token: null, since: 0 };
  }
}
