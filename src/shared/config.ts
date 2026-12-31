export const SIZE = 6;
export const CELLS = SIZE * SIZE;
/** 한 사람이 가진 착한 유령과 나쁜 유령의 수 */
export const EACH = 4;
/** 양쪽 합쳐 이만큼 잡힌 유령이 없으면 무승부 */
export const QUIET_LIMIT = 60;

/** 내 쪽에서 본 시작 자리. 앞줄 4칸, 뒷줄 4칸 */
export const START_CELLS = [25, 26, 27, 28, 31, 32, 33, 34];
/** 내 쪽에서 본 탈출 문. 상대 쪽 양 끝 모서리 */
export const EXITS = [0, 5];

export const NETWORK = {
  pingMs: 4_000,
  staleMs: 10_000,
  /** 둘 다 접속해 있을 때 말없이 끊긴 사람이 있는지 확인하는 간격 */
  watchMs: 30_000,
  /** 이 기간 동안 쓰지 않은 방은 지운다 */
  roomIdleMs: 14 * 24 * 3600_000,
};

/** 상대에게 보내는 한마디. 정해진 말만 오간다. */
export const LINES = ['정말 잡을 거야?', '착한 유령이야!', '나쁜 유령인데?', '앗, 들켰나?', '후후, 글쎄?', '좋은 수네!'];
/** 말을 쏟아붓지 못하게 두는 간격 */
export const SAY_GAP_MS = 1_500;

/** 혼자 할 때 상대가 생각하는 척하는 시간. 잡힌 유령을 보여 주는 동안에는 더 기다린다. */
export const THINK_MS = { quick: 900, extra: 900, afterCatch: 2_600 };

/** 이름은 모두 세 글자 이상이다. */
export const NAMES = {
  game: '착한 유령, 나쁜 유령',
  good: '달빛손님',
  bad: '심술그림자',
  hidden: '수수께끼손님',
  seats: ['등불지기', '열쇠지기'],
} as const;

/** 판을 반 바퀴 돌려 상대 쪽에서 본 칸 */
export const flip = (cell: number) => CELLS - 1 - cell;
export const isNext = (a: number, b: number) =>
  Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE)) + Math.abs((a % SIZE) - (b % SIZE)) === 1;
