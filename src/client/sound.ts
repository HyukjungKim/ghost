import bubble from './sounds/bubble.mp3';
import caughtBad from './sounds/caught-bad.mp3';
import caughtGood from './sounds/caught-good.mp3';
import chime from './sounds/chime.mp3';
import clock from './sounds/clock.mp3';
import close from './sounds/close.mp3';
import creak from './sounds/creak.mp3';
import draw from './sounds/draw.mp3';
import fire from './sounds/fire.mp3';
import house from './sounds/house.mp3';
import knock from './sounds/knock.mp3';
import lose from './sounds/lose.mp3';
import lullaby from './sounds/lullaby.mp3';
import night from './sounds/night.mp3';
import page from './sounds/page.mp3';
import prince from './sounds/prince.mp3';
import rose from './sounds/rose.mp3';
import begin from './sounds/start.mp3';
import step from './sounds/step.mp3';
import stille from './sounds/stille.mp3';
import tap from './sounds/tap.mp3';
import turn from './sounds/turn.mp3';
import win from './sounds/win.mp3';
import windUp from './sounds/wind-up.mp3';

/**
 * 소리. 원본은 모두 위키미디어 공용에서 가져왔다(src/client/sounds/README.md).
 *
 * 두 사람이 같은 방에 앉아 있을 수 있으므로, 상대가 아직 몰라야 할 일은 소리로도 알리지 않는다.
 * - 이동 소리는 착한 유령과 나쁜 유령이 같다.
 * - 의심 쪽지를 붙이거나 탈출할 수 있게 되었을 때는 아무 소리도 내지 않는다.
 * - 저택의 삐걱거림은 판과 상관없이 아무 때나 난다.
 */
const EFFECTS = {
  tap, page, step, turn, bubble, knock, close, creak, chime, win, lose, draw,
  start: begin, 'wind-up': windUp, 'caught-good': caughtGood, 'caught-bad': caughtBad,
};
export type Effect = keyof typeof EFFECTS;

const VOLUME: Record<Effect, number> = {
  tap: 0.3, page: 0.35, step: 0.6, turn: 0.35, bubble: 0.4, knock: 0.7, close: 0.5, start: 0.5, creak: 0.4, chime: 0.35, win: 0.7, lose: 0.55, draw: 0.5,
  'wind-up': 0.35, 'caught-good': 0.6, 'caught-bad': 0.55,
};
/** 배경 음악은 한 곡이 끝나면 한참 쉬었다가 다음 곡을 튼다. 제한 시간 없는 게임이라 같은 곡이 계속 돌면 지치기 때문이다. */
const TUNES = [rose, lullaby, stille, prince];
const MUSIC = { tune: 0.2, firstMs: 1_500, restMs: 22_000 };

export type Scene = 'outside' | 'inside';
/** 계속 이어지는 소리. 파일 앞뒤에 생기는 짧은 빈틈을 피해 period초만큼만 되풀이한다. */
const LOOPS: { url: string; level: Record<Scene, number>; period: number }[] = [
  { url: night, level: { outside: 0.16, inside: 0.06 }, period: 24 },
  { url: fire, level: { outside: 0, inside: 0.05 }, period: 24 },
  // 초침이 1초에 한 번이라 정수 초로 끊어야 박자가 어긋나지 않는다.
  { url: clock, level: { outside: 0, inside: 0.05 }, period: 16 },
];
const LOOP_FROM = 0.2;
/** 저택 안에서 가끔 멀리 들리는 삐걱거림 */
const HOUSE = { volume: 0.13, minMs: 35_000, extraMs: 60_000 };

const STORE = 'good-ghost-bad-ghost:sound';
export interface Settings { music: boolean; effects: boolean }
export const settings: Settings = { music: true, effects: true };
try {
  Object.assign(settings, JSON.parse(localStorage.getItem(STORE) ?? '{}'));
} catch {
  // 저장하지 못하는 창에서는 늘 켜진 채로 시작한다.
}

let context: AudioContext | null = null;
let musicOut: GainNode;
const buffers = new Map<string, Promise<AudioBuffer | null>>();
let playing = false;
let next = 0;
let rest = 0;
let scene: Scene = 'outside';
let tuneOut: GainNode;
const loopOuts = new Map<string, GainNode>();

function load(url: string): Promise<AudioBuffer | null> {
  let buffer = buffers.get(url);
  if (!buffer) {
    buffer = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((data) => context!.decodeAudioData(data))
      .catch(() => {
        // 소리를 못 받아도 게임은 계속되고, 다음에 다시 받아 본다.
        buffers.delete(url);
        return null;
      });
    buffers.set(url, buffer);
  }
  return buffer;
}

function start(buffer: AudioBuffer, volume: number, out: AudioNode, loop = false, rate = 1): AudioBufferSourceNode {
  const source = context!.createBufferSource();
  const gain = context!.createGain();
  source.buffer = buffer;
  source.loop = loop;
  source.playbackRate.value = rate;
  gain.gain.value = volume;
  source.connect(gain).connect(out);
  source.start();
  return source;
}

async function tune(): Promise<void> {
  const buffer = await load(TUNES[next++ % TUNES.length]);
  const again = () => (rest = window.setTimeout(() => void tune(), MUSIC.restMs));
  if (!buffer) return void again();
  start(buffer, MUSIC.tune, tuneOut).onended = again;
}

/** 지금 장면의 소리만 들리게 서서히 바꾼다. */
function blend(): void {
  for (const loop of LOOPS) loopOuts.get(loop.url)?.gain.setTargetAtTime(loop.level[scene], context!.currentTime, 0.8);
}

export function enterScene(name: Scene): void {
  scene = name;
  if (context) blend();
}

function houseNoise(): void {
  setTimeout(async () => {
    if (scene === 'inside' && context!.state === 'running') {
      const buffer = await load(house);
      if (buffer) start(buffer, HOUSE.volume, musicOut, false, 0.8 + Math.random() * 0.3);
    }
    houseNoise();
  }, HOUSE.minMs + Math.random() * HOUSE.extraMs);
}

/** 결말이 잘 들리게 음악만 잠시 줄인다. */
function duck(): void {
  const { gain } = tuneOut;
  gain.setTargetAtTime(0.12, context!.currentTime, 0.25);
  gain.setTargetAtTime(1, context!.currentTime + 6, 1.2);
}

function music(): void {
  if (!context) return;
  musicOut.gain.setTargetAtTime(settings.music ? 1 : 0, context.currentTime, 0.3);
  if (playing || !settings.music) return;
  playing = true;
  for (const { url, period } of LOOPS)
    void load(url).then((buffer) => {
      if (!buffer) return;
      const out = context!.createGain();
      out.gain.value = 0;
      out.connect(musicOut);
      loopOuts.set(url, out);
      const source = start(buffer, 1, out, true);
      source.loopStart = LOOP_FROM;
      source.loopEnd = LOOP_FROM + period;
      blend();
    });
  houseNoise();
  clearTimeout(rest);
  rest = window.setTimeout(() => void tune(), MUSIC.firstMs);
}

/** 브라우저는 화면을 한 번 누른 뒤에만 소리를 허락한다. */
function wake(): void {
  if (!context) {
    if (!('AudioContext' in window)) return;
    context = new AudioContext();
    musicOut = context.createGain();
    musicOut.gain.value = 0;
    musicOut.connect(context.destination);
    tuneOut = context.createGain();
    tuneOut.connect(musicOut);
    for (const url of Object.values(EFFECTS)) void load(url);
  }
  if (context.state !== 'running' && !document.hidden) void context.resume().catch(() => undefined);
  music();
}
for (const type of ['pointerup', 'keydown', 'touchend']) document.addEventListener(type, wake, { passive: true, capture: true });
// 다른 앱으로 가면 음악도 멈추고, 돌아오면 이어 튼다.
document.addEventListener('visibilitychange', () => {
  if (!context) return;
  void (document.hidden ? context.suspend() : context.resume()).catch(() => undefined);
});

/** wait: 화면의 움직임에 맞추려고 늦추는 시간(ms), soft: 0~1 */
export function sound(name: Effect, { wait = 0, soft = 1 } = {}): void {
  document.dispatchEvent(new CustomEvent('sound', { detail: name }));
  if (!context || !settings.effects || document.hidden) return;
  setTimeout(async () => {
    const asked = performance.now();
    const buffer = await load(EFFECTS[name]);
    // 늦게 받은 소리는 때를 놓쳤으니 내지 않는다.
    if (!buffer || context!.state !== 'running' || performance.now() - asked > 600) return;
    if (name === 'win' || name === 'lose' || name === 'draw') duck();
    const rate = name === 'step' ? 0.94 + Math.random() * 0.12 : 1;
    start(buffer, VOLUME[name] * soft, context!.destination, false, rate);
  }, wait);
}

export function change(key: keyof Settings): void {
  settings[key] = !settings[key];
  try {
    localStorage.setItem(STORE, JSON.stringify(settings));
  } catch {
    // 이번에만 적용된다.
  }
  music();
}
