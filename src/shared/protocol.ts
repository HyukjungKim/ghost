export type Kind = 'good' | 'bad';
export type Mark = Kind | 'unsure';
export type Seat = 0 | 1;

/** escape: 탈출, hunted: 착한 유령을 모두 잡음, baited: 나쁜 유령을 모두 잡게 함, quiet: 무승부 */
export type Reason = 'escape' | 'hunted' | 'baited' | 'quiet';

/** 칸 번호는 모두 받는 사람 쪽에서 본 번호다. 내 진영이 늘 아래(24~35)에 있다. */
export interface GhostView {
  id: number;
  mine: boolean;
  /** 잡혔으면 null */
  cell: number | null;
  /** 내 유령이거나, 잡혔거나, 끝난 뒤에만 있다. 그 밖에는 아예 보내지 않는다. */
  kind?: Kind;
}

export interface MoveView {
  mine: boolean;
  id: number;
  from: number;
  /** 탈출했으면 null */
  to: number | null;
  captured?: number;
}

export interface OverView {
  result: 'win' | 'lose' | 'draw';
  reason: Reason;
  /** 다시 보기: 유령마다 시작한 칸, 그리고 모든 이동 */
  starts: Record<number, number>;
  moves: MoveView[];
  /** 나만 보는 추리 결과. '모르겠음'은 세지 않는다. */
  guess: { right: number; total: number };
  rematch: { me: boolean; them: boolean };
}

export interface GameView {
  /** 이 방에서 몇 번째 판인지 */
  round: number;
  phase: 'setup' | 'play' | 'over';
  iAmFirst: boolean;
  /** 배치 중일 때 내가 정한 배치. 상대는 다 했는지만 안다. */
  placed: Kind[] | null;
  theyPlaced: boolean;
  /** 지금까지 둔 수 */
  turn: number;
  myTurn: boolean;
  /** 마지막으로 잡은 뒤 지난 수 */
  quiet: number;
  ghosts: GhostView[];
  last: MoveView | null;
  /** 나만 보는 의심 메모 */
  marks: Record<number, Mark>;
  over: OverView | null;
}

export interface RoomView {
  code: string;
  seat: Seat;
  /** 상대가 컴퓨터인지 */
  solo: boolean;
  online: { me: boolean; them: boolean };
  /** 상대가 들어오기 전에는 없다 */
  game: GameView | null;
  score: { me: number; them: number; draw: number };
}

export type Action =
  /** START_CELLS 순서의 배치. null이면 다시 고친다. */
  | { t: 'place'; round: number; kinds: Kind[] | null }
  | { t: 'move'; round: number; turn: number; id: number; to: number }
  | { t: 'escape'; round: number; turn: number; id: number }
  | { t: 'mark'; round: number; id: number; mark: Mark | null }
  | { t: 'rematch'; round: number };

export type ClientMessage = { t: 'join'; token?: string } | { t: 'leave' } | { t: 'say'; line: number } | Action;

export type RefuseReason = 'missing' | 'full';

export type ServerMessage = { t: 'joined'; token: string } | { t: 'view'; view: RoomView } | { t: 'say'; line: number; mine: boolean } | { t: 'refused'; reason: RefuseReason };

export const PING = 'ping';
export const PONG = 'pong';
/** 같은 자리로 새 연결이 들어와 이전 연결을 닫을 때 */
export const CLOSE_REPLACED = 4001;
export const CLOSE_REFUSED = 4002;
