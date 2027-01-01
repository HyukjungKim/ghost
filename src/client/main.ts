import '@fontsource/gowun-dodum/korean-400.css';
import '@fontsource/gowun-dodum/latin-400.css';
import '@fontsource/yeon-sung/korean-400.css';
import '@fontsource/yeon-sung/latin-400.css';
import './style.css';
import { EACH, EXITS, LINES, NAMES, QUIET_LIMIT, SIZE, START_CELLS, isNext } from '../shared/config';
import type { Action, GameView, GhostView, Kind, Mark, Reason, RefuseReason, RoomView, ServerMessage } from '../shared/protocol';
import { room as bedroom } from './art/floor';
import { ghost, ghostDefs, type Look } from './art/ghosts';
import { candle, hall, portrait, speaker, tag } from './art/hall';
import { mansion } from './art/mansion';
import { Board, lookOf, type Piece } from './board';
import { change, enterScene, settings, sound, type Settings } from './sound';
import { connect, currentRoom, forgetCurrent, forgetRoom, lastRoom, remember, soloRoom, type Link, type LinkState } from './net';

const $ = <T extends HTMLElement = HTMLElement>(selector: string, root: Pick<ParentNode, 'querySelector'> = document) => root.querySelector<T>(selector);
const app = $('#app')!;
const notice = $('#notice')!;
const sheet = $('#sheet')!;
const toastBox = $('#toast')!;
$('#ink')!.innerHTML = ghostDefs();

let link: Link | null = null;
let view: RoomView | null = null;
/** 지금 그려 둔 화면. 같은 화면이면 바뀐 곳만 고친다. */
let screen = '';
let board: Board | null = null;
let selected: number | null = null;
let noting: number | null = null;
/** 한마디를 고르는 중인지 */
let talking = false;
/** 보내고 아직 답을 받지 못한 행동이 있는지 */
let busy = false;

const send = (action: Action) => {
  if (link?.send(action)) busy = true;
  else toast('다시 연결하고 있어요. 잠시만 기다려 주세요');
};
const theirName = () => NAMES.seats[view!.seat === 0 ? 1 : 0];
/** 받침에 맞는 조사를 고른다. */
const particle = (word: string, withBatchim: string, without: string) => ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? withBatchim : without);
const josa = (word: string, a: string, b: string) => word + particle(word, a, b);

/* ---------- 알림과 아래 창 ---------- */

let toastTimer = 0;
function toast(text: string): void {
  clearTimeout(toastTimer);
  toastBox.textContent = text;
  toastBox.classList.add('on');
  toastTimer = window.setTimeout(() => toastBox.classList.remove('on'), 2800);
}

function closeSheet(): void {
  sheet.hidden = true;
  sheet.innerHTML = '';
}
function openSheet(html: string): void {
  toastBox.classList.remove('on');
  sheet.innerHTML = `<div class="card" role="dialog" aria-modal="true">${html}</div>`;
  sheet.hidden = false;
  $('button', sheet)?.focus({ preventScroll: true });
}
sheet.addEventListener('click', (e) => {
  if (e.target === sheet || (e.target as Element).closest('[data-close]')) closeSheet();
});
document.addEventListener('keydown', (e) => e.key === 'Escape' && closeSheet());

// 아이폰은 user-scalable=no를 무시하므로 확대 동작을 직접 막는다.
for (const type of ['gesturestart', 'dblclick']) document.addEventListener(type, (e) => e.preventDefault(), { passive: false });

function rules(): void {
  openSheet(`<h2>놀이 방법</h2>
  <ul class="rules">
    <li>${ghost('good')}<p><b>${NAMES.good}</b>은 착한 유령이에요. 상대 쪽 양 끝 모서리의 달빛 문에 도착해 <b>다음 내 차례까지 버티면</b> 탈출할 수 있어요.</p></li>
    <li>${ghost('bad')}<p><b>${NAMES.bad}</b>는 나쁜 유령이에요. 탈출은 못 하지만, 상대가 넷을 모두 잡으면 내가 이겨요. 착한 척 속여 보세요.</p></li>
    <li>${ghost('hidden')}<p>상대 유령은 모두 <b>${NAMES.hidden}</b>으로 보여요. 잡아야 정체가 드러나요. 누르면 나만 보는 의심 쪽지를 붙일 수 있고, 끝나면 추리가 몇 개나 맞았는지 알려 줘요.</p></li>
  </ul>
  <h3>차례마다</h3><p>내 유령 하나를 상하좌우로 한 칸 옮겨요. 상대 유령이 있는 칸으로 가면 잡아요.</p>
  <h3>이기는 방법</h3><ol><li>${NAMES.good} 하나가 탈출하기</li><li>상대의 ${NAMES.good} 넷을 모두 잡기</li><li>내 ${NAMES.bad} 넷이 모두 잡히기</li></ol>
  <h3>한마디 건네기</h3><p>아래쪽 내 액자를 누르면 상대에게 말을 걸 수 있어요. 참말이든 거짓말이든 마음대로예요.</p>
  <p class="soft">양쪽 합쳐 ${QUIET_LIMIT}수 동안 아무도 잡히지 않으면 비겨요. 제한 시간은 없어요.</p>
  <button type="button" class="primary" data-close>알겠어요</button>`);
}

const speakerButton = () => `<button type="button" class="quiet speaker" data-sound aria-label="소리 설정">${speaker(settings.music || settings.effects)}</button>`;

function soundSheet(): void {
  const toggle = (key: keyof Settings, label: string) => `<button type="button" role="switch" aria-checked="${settings[key]}" data-toggle="${key}"><span>${label}</span><i></i></button>`;
  openSheet(`<h2>소리</h2><div class="toggles">${toggle('music', '배경 음악과 저택 소리')}${toggle('effects', '효과음')}</div>
  <p class="soft">소리는 모두 위키미디어 공용의 저작권 없는 녹음이에요. 오르골 자장가 두 곡, 옛 폴리폰 오르골 두 곡, 풍경, 괘종시계, 낡은 문, 벽난로, 요정 웃음, 시골 밤 소리를 다듬어 썼어요. 녹음: stephan, Wikipit, gregoryweir, leonmire, natalie, ezwa, planish, hc</p>
  <button type="button" class="primary" data-close>닫기</button>`);
}

/* ---------- 첫 화면과 기다리는 화면 ---------- */

function home(message = ''): void {
  link?.close();
  link = null;
  view = null;
  board = null;
  screen = 'home';
  enterScene('outside');
  notice.hidden = true;
  closeSheet();
  stopReplay();
  const last = lastRoom();
  const invited = new URLSearchParams(location.search).get('room')?.match(/^[1-9]\d{5}$/)?.[0] ?? '';
  app.className = 'outside home';
  app.innerHTML = `<header><h1>착한 유령,<br>나쁜 유령</h1>${speakerButton()}</header>
  ${mansion()}
  <main>
    <p class="lead">달밤의 낡은 저택에서 벌이는 둘만의 눈치 대결</p>
    ${message ? `<p class="message" role="alert">${message}</p>` : ''}
    ${last && last !== invited ? `<button type="button" class="primary" data-resume>${last} 방으로 돌아가기</button>` : ''}
    ${invited || last ? '' : '<button type="button" class="primary" data-create>방 만들기</button>'}
    <form><label for="code" class="sr">방 번호</label><input id="code" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="방 번호 6자리" value="${invited}"><button type="submit"${invited ? ' class="primary"' : ''}>들어가기</button></form>
    <button type="button" data-solo>${soloRoom() ? '혼자 하던 판 이어 하기' : '혼자 하기'}</button>
    <div class="row">${invited || last ? '<button type="button" class="quiet" data-create>새 방 만들기</button>' : ''}<button type="button" class="quiet" data-rules>놀이 방법</button></div>
  </main>`;
  $('form')!.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = $<HTMLInputElement>('#code')!.value.replace(/\D/g, '');
    if (!/^[1-9]\d{5}$/.test(code)) return toast('방 번호 6자리를 넣어 주세요');
    enter(code);
  });
}

async function create(button: HTMLButtonElement, solo = false): Promise<void> {
  button.disabled = true;
  try {
    const response = await fetch(`/api/rooms${solo ? '?solo' : ''}`, { method: 'POST' });
    if (!response.ok) throw new Error();
    const { code, token } = (await response.json()) as { code: string; token: string };
    remember(code, token, solo);
    enter(code);
  } catch {
    button.disabled = false;
    toast('방을 만들지 못했어요. 인터넷 연결을 확인해 주세요');
  }
}

let entered = '';
function enter(code: string): void {
  entered = code;
  link?.close();
  view = null;
  screen = 'enter';
  enterScene('outside');
  history.replaceState(null, '', '/');
  app.className = 'outside waiting';
  app.innerHTML = `<header>${speakerButton()}</header>${mansion()}<main><h2>저택 문을 두드리는 중</h2><button type="button" class="quiet" data-leave>그만두기</button></main>`;
  link = connect(code, receive, linkState);
}

function lobby(): void {
  app.className = 'outside waiting';
  app.innerHTML = `<header>${speakerButton()}</header>${mansion()}<main>
    <div class="plate"><p>방 번호</p><strong data-code>${view!.code}</strong></div>
    <p class="hint">상대가 이 번호로 들어오면 바로 시작해요</p>
    <button type="button" class="primary" data-share>초대 링크 보내기</button>
    <div class="row"><button type="button" class="quiet" data-rules>놀이 방법</button><button type="button" class="quiet" data-leave>나가기</button></div>
  </main>`;
}

async function share(): Promise<void> {
  const url = `${location.origin}/?room=${view!.code}`;
  try {
    if (navigator.share) return await navigator.share({ title: NAMES.game, text: `${NAMES.game} · 방 번호 ${view!.code}`, url });
    await navigator.clipboard.writeText(url);
    toast('초대 링크를 복사했어요');
  } catch (e) {
    if ((e as Error).name !== 'AbortError') toast(`방 번호 ${view!.code}를 알려 주세요`);
  }
}

/* ---------- 비밀 배치 ---------- */

let draft: Kind[] = [];
let draftRound = -1;
let picked: number | null = null;

function shuffled(): Kind[] {
  const kinds: Kind[] = START_CELLS.map((_, i) => (i < EACH ? 'good' : 'bad'));
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  return kinds;
}

function setup(game: GameView): void {
  if (draftRound !== game.round) {
    draftRound = game.round;
    draft = game.placed ?? shuffled();
    picked = null;
  }
  if (game.placed) draft = game.placed;
  if (screen !== `setup:${game.round}`) {
    screen = `setup:${game.round}`;
    board = null;
    app.className = 'inside setup';
    app.innerHTML = `${hall()}${bar('')}
    <main><div class="title"><h1>유령을 몰래 숨기세요</h1><p data-hint></p></div>
      <div class="cast"><figure>${ghost('good')}<figcaption><b>${NAMES.good}</b>탈출하면 승리</figcaption></figure><figure>${ghost('bad')}<figcaption><b>${NAMES.bad}</b>모두 잡히면 승리</figcaption></figure></div>
      <div class="bedroom"><span>앞줄 · 상대 쪽</span><div class="spots">${bedroom()}<div class="grid">${START_CELLS.map((_, i) => `<button type="button" data-spot="${i}"></button>`).join('')}</div></div><span>뒷줄 · 내 쪽</span></div>
      <div class="actions" data-actions></div>
    </main>`;
  }
  drawSetup(game);
}

function drawSetup(game: GameView): void {
  const done = !!game.placed;
  const away = view!.online.them ? '' : `<br><b class="away">${josa(theirName(), '이', '가')} 잠시 자리를 비웠어요</b>`;
  $('[data-hint]')!.innerHTML = done ? `${theirName()}의 배치를 기다리고 있어요${away}` : `${game.theyPlaced ? `${josa(theirName(), '은', '는')} 준비를 마쳤어요. ` : ''}두 유령을 차례로 누르면 자리를 바꿔요${away}`;
  app.querySelectorAll<HTMLElement>('[data-spot]').forEach((el, i) => {
    const kind = draft[i];
    if (el.dataset.kind !== kind) {
      el.dataset.kind = kind;
      el.innerHTML = `<i></i>${ghost(kind)}`;
      el.setAttribute('aria-label', `${i < SIZE - 2 ? '앞줄' : '뒷줄'} ${(i % 4) + 1}번째, ${NAMES[kind]}`);
    }
    el.classList.toggle('picked', picked === i);
    (el as HTMLButtonElement).disabled = done;
  });
  const state = done ? 'done' : 'edit';
  const actions = $('[data-actions]')!;
  if (actions.dataset.state === state) return;
  actions.dataset.state = state;
  actions.innerHTML = done
    ? '<button type="button" data-replace>배치 다시 고치기</button>'
    : '<button type="button" data-random>무작위 배치</button><button type="button" class="primary" data-place>이대로 숨기기</button>';
}

function tapSpot(i: number): void {
  if (picked === null) picked = i;
  else {
    [draft[picked], draft[i]] = [draft[i], draft[picked]];
    picked = null;
    sound('step');
  }
  drawSetup(view!.game!);
}

/* ---------- 대결 ---------- */

const bar = (middle: string) =>
  `<nav><button type="button" class="quiet" data-leave>나가기</button><div data-middle>${middle}</div>${speakerButton()}<button type="button" class="quiet" data-rules>놀이 방법</button></nav>`;

const strip = (mine: boolean) => {
  const seat = mine === (view!.seat === 0) ? 0 : 1;
  return `<section class="strip ${mine ? 'me' : 'them'}">${mine ? `<button type="button" class="quiet talk" data-talk aria-label="상대에게 한마디">${portrait(seat)}<svg viewBox="0 0 30 26" aria-hidden="true"><path d="M4 2H26C28 2 29 3 29 5V16C29 18 28 19 26 19H14L7 25V19H4C2 19 1 18 1 16V5C1 3 2 2 4 2Z" fill="#fff3d2" stroke="#3a2010" stroke-width="2" stroke-linejoin="round"/><path d="M9 11h.01M15 11h.01M21 11h.01" stroke="#3a2010" stroke-width="3.6" stroke-linecap="round"/></svg></button>` : portrait(seat)}<div class="who"><b>${NAMES.seats[seat]}</b><span data-${mine ? 'me' : 'them'}></span></div>
  <div class="shelf"><span>${mine ? '내가' : '상대가'} 잡은 유령</span><div data-shelf="${mine ? 'me' : 'them'}"></div></div></section>`;
};

/** 잡은 유령을 착한 네 자리, 나쁜 네 자리에 채운다. */
function shelf(who: 'me' | 'them', pieces: Piece[]): void {
  const caught = pieces.filter((p) => p.cell === null && p.mine === (who === 'them') && p.id !== replay?.freed);
  const el = $(`[data-shelf=${who}]`)!;
  const count = (kind: Kind) => caught.filter((p) => p.kind === kind).length;
  const key = `${count('good')},${count('bad')}`;
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `착한 유령 ${count('good')}, 나쁜 유령 ${count('bad')}`);
  el.innerHTML = (['good', 'bad'] as const)
    .map((kind) => `<div>${Array.from({ length: EACH }, (_, i) => ghost(i < count(kind) ? lookOf({ mine: who === 'them', kind }) : `shade-${kind}`)).join('')}</div>`)
    .join('');
}

const pieceOf = (game: GameView, g: GhostView): Piece => ({ ...g, mark: game.marks[g.id] });
const cellOf = (game: GameView, cell: number) => game.ghosts.find((g) => g.cell === cell);
const targetsOf = (game: GameView, id: number | null): number[] => {
  const from = game.ghosts.find((g) => g.id === id)?.cell;
  if (from === null || from === undefined || !game.myTurn) return [];
  return [from - SIZE, from + SIZE, from - 1, from + 1].filter((c) => c >= 0 && c < SIZE * SIZE && isNext(from, c) && !cellOf(game, c)?.mine);
};

function table(game: GameView): void {
  if (screen !== `table:${game.round}`) {
    screen = `table:${game.round}`;
    selected = noting = null;
    talking = false;
    stopReplay();
    app.className = 'inside table';
    app.innerHTML = `${hall()}${bar('')}<main>${strip(false)}<div class="board"></div>${strip(true)}<section class="panel" data-panel aria-live="polite"></section></main>`;
    board = new Board($('.board')!, (cell) => tapBoard(cell));
  }
  $('[data-me]')!.textContent = `${view!.score.me}승 ${view!.score.them}패${view!.score.draw ? ` ${view!.score.draw}무` : ''}`;
  const them = $('[data-them]')!;
  them.textContent = view!.solo ? '컴퓨터 상대' : view!.online.them ? '함께 있어요' : '자리를 비웠어요';
  them.classList.toggle('off', !view!.online.them);
  if (game.phase === 'over') return finale(game);

  app.classList.toggle('my-turn', game.myTurn);
  if (!game.myTurn) selected = null;
  if (noting !== null && game.ghosts.find((g) => g.id === noting)?.cell === null) noting = null;
  const left = QUIET_LIMIT - game.quiet;
  $('[data-middle]')!.innerHTML = `${candle(left / QUIET_LIMIT)}<span${left <= 10 ? ' class="low"' : ''}>무승부까지 <b>${left}수</b></span>`;
  drawBoard(game);
  drawPanel(game);
}

function drawBoard(game: GameView): void {
  const pieces = game.ghosts.map((g) => pieceOf(game, g));
  board!.draw({ pieces, selected, targets: targetsOf(game, selected), noting, last: game.last });
  shelf('me', pieces);
  shelf('them', pieces);
}

const runaway = (game: GameView) => (game.myTurn ? game.ghosts.find((g) => g.mine && g.kind === 'good' && g.cell !== null && EXITS.includes(g.cell)) : undefined);

function setPanel(key: string, html: string): void {
  const panel = $('[data-panel]')!;
  if (panel.dataset.key === key) return;
  panel.dataset.key = key;
  panel.innerHTML = html;
}

function drawTalk(): void {
  setPanel('talk', `<div class="lines">${LINES.map((line, i) => `<button type="button" data-line="${i}">${line}</button>`).join('')}</div>`);
}

/** 액자 옆에 말풍선을 잠깐 띄운다. */
function bubble(mine: boolean, line: number): void {
  const strip = $(mine ? '.strip.me' : '.strip.them');
  if (!strip) return;
  $('.bubble', strip)?.remove();
  const el = document.createElement('p');
  el.className = 'bubble';
  el.setAttribute('role', 'status');
  el.textContent = LINES[line];
  strip.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function drawPanel(game: GameView): void {
  if (talking) return drawTalk();
  const noted = game.ghosts.find((g) => g.id === noting);
  if (noted) {
    const now = game.marks[noted.id];
    const choice = (mark: Mark, label: string) => `<button type="button" data-mark="${mark}" aria-pressed="${now === mark}">${tag(mark)}${label}</button>`;
    return setPanel(`note:${noting}:${now}`, `<p>이 유령, 어떤 것 같아요? <small>쪽지는 나만 보여요</small></p><div class="marks">${choice('good', '착한 듯')}${choice('bad', '나쁜 듯')}${choice('unsure', '모르겠음')}<button type="button" class="quiet" data-mark="">${now ? '떼기' : '닫기'}</button></div>`);
  }
  const free = runaway(game);
  if (free) return setPanel('escape', `<p>${NAMES.good}이 달빛 문 앞에서 버텼어요!</p><button type="button" class="primary glow" data-escape="${free.id}">지금 탈출하기</button>`);

  const corners = [30, 35];
  const threat = game.ghosts.some((g) => !g.mine && g.cell !== null && corners.includes(g.cell));
  const arrived = game.ghosts.some((g) => g.mine && g.kind === 'good' && g.cell !== null && EXITS.includes(g.cell));
  if (!game.myTurn)
    return setPanel(`wait:${arrived}`, `<h2>${theirName()}의 차례</h2><p>${arrived ? `${NAMES.good}이 문 앞에 도착했어요. 이번만 버티면 탈출할 수 있어요` : '상대 유령을 누르면 의심 쪽지를 붙일 수 있어요'}</p>`);
  const bluff = game.ghosts.some((g) => g.mine && g.kind === 'bad' && g.cell !== null && EXITS.includes(g.cell));
  const tip = selected !== null ? '빛나는 칸을 누르면 옮겨요' : threat ? '상대 유령이 문 앞에 있어요. 착한 유령이라면 다음 차례에 탈출해요!' : bluff ? `${NAMES.bad}는 문 앞에 있어도 나갈 수 없어요. 상대는 아직 몰라요!` : '옮길 내 유령을 누르세요';
  setPanel(`mine:${tip}`, `<h2>내 차례</h2><p${threat && selected === null ? ' class="alarm"' : ''}>${tip}</p>`);
}

function tapBoard(cell: number): void {
  $('.reveal')?.remove();
  const game = view?.game;
  if (talking) {
    talking = false;
    if (game?.phase === 'over') drawFinale(game);
  }
  if (!game || game.phase !== 'play') return;
  const there = cellOf(game, cell);
  if (selected !== null && targetsOf(game, selected).includes(cell)) {
    if (busy) return;
    const id = selected;
    selected = noting = null;
    send({ t: 'move', round: game.round, turn: game.turn, id, to: cell });
  } else if (there?.mine) {
    noting = null;
    if (!game.myTurn) toast('지금은 상대의 차례예요');
    else selected = selected === there.id ? null : there.id;
  } else {
    selected = null;
    noting = there && noting !== there.id ? there.id : null;
  }
  drawBoard(game);
  drawPanel(game);
}

/** 잡힌 유령의 정체를 판 가운데에 잠깐 크게 보여 준다. */
function reveal(game: GameView): void {
  const caught = game.ghosts.find((g) => g.id === game.last?.captured);
  if (!caught?.kind) return;
  const name = NAMES[caught.kind];
  const text = caught.mine ? `내 <b>${name}</b>${particle(name, '이', '가')} 잡혔어요` : `잡은 유령은 <b>${name}</b>${particle(name, '이었', '였')}어요!`;
  spotlight('', caught.mine ? `caught-${caught.kind}` : `their-caught-${caught.kind}`, text);
  sound(`caught-${caught.kind}`, { wait: 260 });
}

function spotlight(style: string, look: Look, text: string): void {
  $('.reveal')?.remove();
  const el = document.createElement('div');
  el.className = `reveal ${style}`;
  el.innerHTML = `<div>${ghost(look)}</div><p>${text}</p>`;
  $('.board')!.appendChild(el);
  setTimeout(() => el.remove(), style ? 2900 : 2300);
}

/* ---------- 정체 공개와 다시 보기 ---------- */

interface Replay {
  round: number;
  /** 몇 수까지 보여 줬는지 */
  step: number;
  timer: number;
  freed: number | null;
}
let replay: Replay | null = null;

function stopReplay(): void {
  clearTimeout(replay?.timer);
  replay = null;
}

const HEAD = { win: '이겼어요!', lose: '졌어요', draw: '비겼어요' };
function why(reason: Reason, won: boolean): string {
  if (reason === 'quiet') return `${QUIET_LIMIT}수 동안 아무도 잡히지 않았어요`;
  const [us, them] = won ? ['내', '상대의'] : ['상대의', '내'];
  if (reason === 'escape') return `${us} ${NAMES.good}이 저택을 빠져나갔어요`;
  if (reason === 'hunted') return `${them} ${NAMES.good} 넷이 모두 잡혔어요`;
  return `${us} ${NAMES.bad} 넷이 모두 잡혔어요`;
}

function finale(game: GameView): void {
  const over = game.over!;
  app.classList.remove('my-turn');
  app.dataset.result = over.result;
  selected = noting = null;
  if (replay?.round !== game.round) {
    // 먼저 마지막 판에서 정체를 모두 보여 주고, 잠시 뒤 처음부터 다시 본다.
    replay = { round: game.round, step: over.moves.length, timer: 0, freed: over.reason === 'escape' ? over.moves.at(-1)!.id : null };
    drawStep(game);
    // 이긴 까닭이 된 유령이 누구의 것인지에 맞춰 두건을 씌운다.
    const { result, reason } = over;
    const mine = reason === 'quiet' || (reason === 'hunted' ? result === 'lose' : result === 'win');
    const kind = reason === 'baited' ? 'bad' : 'good';
    const caught = reason === 'hunted' || reason === 'baited';
    spotlight(`ending ${result}`, caught ? (mine ? `caught-${kind}` : `their-caught-${kind}`) : lookOf({ mine, kind }), why(reason, result === 'win'));
    sound(result, { wait: reason === 'escape' ? 1100 : 500 });
    if (reason === 'escape') {
      sound('creak');
      sound('chime', { wait: 250 });
    }
    replay.timer = window.setTimeout(() => play(game), 4600);
  }
  drawFinale(game);
}

function drawFinale(game: GameView): void {
  const { rematch, moves, result, reason, guess } = game.over!;
  const { step } = replay!;
  $('[data-middle]')!.innerHTML = `<span>다시 보기 <b data-step>${step}</b> / ${moves.length}수</span>`;
  if (talking) return drawTalk();
  const them = josa(theirName(), '이', '가');
  const again = rematch.me ? `<button type="button" class="primary" disabled>대답 기다리는 중</button>` : `<button type="button" class="primary${rematch.them ? ' glow' : ''}" data-rematch>한 판 더 하기</button>`;
  const running = step < moves.length;
  setPanel(`over:${view!.online.them}:${rematch.me}:${rematch.them}:${running}`, `<h2 class="${result}">${HEAD[result]}${guess.total ? `<small>내 추리 ${guess.total}개 중 ${guess.right}개 적중</small>` : ''}</h2><p>${rematch.them && !rematch.me ? `${them} 한 판 더 하자고 해요. 이번엔 ${game.iAmFirst ? '상대가' : '내가'} 먼저예요` : !view!.online.them && rematch.me ? `상대가 자리를 비웠어요. 돌아오면 이어져요` : why(reason, result === 'win')}</p>
  <div class="actions"><button type="button" data-replay="${running ? 'skip' : 'again'}">${running ? '건너뛰기' : '다시 보기'}</button>${again}</div>`);
}

/** 시작 자리에서 step수까지 둔 모습을 그린다. 이때는 모든 정체를 안다. */
function drawStep(game: GameView): void {
  const { starts, moves } = game.over!;
  const cells = new Map<number, number | null>(game.ghosts.map((g) => [g.id, starts[g.id]]));
  let freed: number | null = null;
  for (const m of moves.slice(0, replay!.step)) {
    cells.set(m.id, m.to);
    if (m.captured !== undefined) cells.set(m.captured, null);
    if (m.to === null) freed = m.id;
  }
  replay!.freed = freed;
  const pieces = game.ghosts.map((g) => ({ ...g, cell: cells.get(g.id)! }));
  board!.draw({ pieces, last: moves[replay!.step - 1] ?? null, escaped: freed });
  shelf('me', pieces);
  shelf('them', pieces);
}

function play(game: GameView): void {
  if (!replay) return;
  clearTimeout(replay.timer);
  replay.step = 0;
  board!.clear();
  // 긴 판도 20초쯤이면 끝나게 빨라진다.
  const pace = Math.max(110, Math.min(420, 19_000 / game.over!.moves.length));
  app.style.setProperty('--pace', `${Math.round(pace * 0.75)}ms`);
  const next = () => {
    drawStep(game);
    if (replay!.step > 0) sound('step', { soft: 0.45 });
    // 그사이 재대결 신청이 왔을 수 있어, 화면 문구는 늘 최신 상태로 그린다.
    drawFinale(view!.game!);
    if (replay!.step >= game.over!.moves.length) return void app.style.removeProperty('--pace');
    replay!.timer = window.setTimeout(() => {
      replay!.step++;
      next();
    }, replay!.step === 0 ? 900 : pace);
  };
  next();
}

function skip(game: GameView): void {
  clearTimeout(replay!.timer);
  app.style.removeProperty('--pace');
  replay!.step = game.over!.moves.length;
  drawStep(game);
  drawFinale(game);
}

/* ---------- 서버에서 온 소식 ---------- */

const REFUSED: Record<RefuseReason, string> = {
  missing: '없는 방이에요. 번호를 확인해 주세요',
  full: '두 자리가 모두 찼어요. 하던 판이라면 처음 들어왔던 폰과 브라우저로 열어 주세요',
};

function receive(message: ServerMessage): void {
  if (message.t === 'refused') {
    forgetCurrent();
    forgetRoom(entered);
    return home(REFUSED[message.reason]);
  }
  if (message.t === 'say') {
    bubble(message.mine, message.line);
    if (!message.mine) sound('bubble');
    return;
  }
  if (message.t !== 'view') return;
  const before = view?.game;
  view = message.view;
  busy = false;
  const { game } = view;
  // 내 차례가 오거나 판이 끝나면 고르던 말을 접고 그 소식부터 보여 준다.
  if (game?.turn !== before?.turn || game?.phase !== before?.phase) talking = false;
  if (!game) {
    if (screen !== 'lobby') {
      screen = 'lobby';
      lobby();
    }
  } else if (game.phase === 'setup') {
    delete app.dataset.result;
    // 상대가 저택 문을 두드리며 들어온다.
    enterScene('inside');
    if (before === null) sound('knock');
    // 새 판마다 오르골 태엽을 감는다.
    else if (before?.round !== game.round) sound('wind-up', { wait: 300 });
    setup(game);
  } else {
    if (before?.phase === 'setup' && before.round === game.round) toast(game.iAmFirst ? '내가 먼저 움직여요' : `${josa(theirName(), '이', '가')} 먼저 움직여요`);
    enterScene('inside');
    // 괘종시계가 한 번 울리고 문이 열리며 대결이 시작된다.
    if (before?.phase === 'setup' && before.round === game.round) {
      sound('start');
      sound('creak', { wait: 900 });
    }
    table(game);
    if (game.phase === 'play' && before?.round === game.round && game.turn > before.turn) {
      sound('step', { wait: 120 });
      reveal(game);
      // 내 차례를 알리는 소리. 어떤 유령이 어디에 있는지와 상관없이 늘 같다.
      if (game.myTurn) sound('turn', { wait: game.last?.captured === undefined ? 420 : 1500 });
    }
  }
  void keepAwake();
}

function linkState(state: LinkState): void {
  notice.hidden = state === 'open' || !view;
  notice.innerHTML = state === 'replaced' ? '<span>다른 창에서 이 자리를 열었어요</span><button type="button" data-here>여기서 하기</button>' : '<span>다시 연결하고 있어요</span>';
  if (state !== 'open') busy = false;
}

let lock: WakeLockSentinel | null = null;
/** 상대를 기다리는 동안 화면이 꺼지지 않게 한다. */
async function keepAwake(): Promise<void> {
  if (!view || document.hidden || lock || !('wakeLock' in navigator)) return;
  lock = await navigator.wakeLock.request('screen').catch(() => null);
  lock?.addEventListener('release', () => (lock = null));
}
document.addEventListener('visibilitychange', () => void keepAwake());

function leave(): void {
  // 끝난 혼자 하기는 이어 할 것이 없으니 다음에는 새로 시작한다.
  const keep = !!view?.game && !(view.solo && view.game.phase === 'over');
  const code = entered;
  link?.send({ t: 'leave' });
  forgetCurrent();
  if (!keep) forgetRoom(code);
  void lock?.release();
  home();
}

document.addEventListener('click', (e) => {
  const button = (e.target as Element).closest<HTMLButtonElement>('button');
  if (!button) return;
  const data = button.dataset;
  const game = view?.game;
  // 판과 쪽지는 소리 없이 누른다. 무엇을 눌렀는지 상대가 귀로 알 수 없게 한다.
  if (!data.cell && !data.spot && data.mark === undefined) sound('exit' in data ? 'close' : 'rules' in data ? 'page' : 'tap');
  if ('sound' in data) return soundSheet();
  if (data.toggle) {
    change(data.toggle as keyof Settings);
    button.setAttribute('aria-checked', String(settings[data.toggle as keyof Settings]));
    document.querySelectorAll('.speaker').forEach((el) => (el.innerHTML = speaker(settings.music || settings.effects)));
    return;
  }
  if ('create' in data) void create(button);
  else if ('solo' in data) {
    const mine = soloRoom();
    if (mine) enter(mine);
    else void create(button, true);
  } else if ('fresh' in data) {
    leave();
    forgetRoom(entered);
    void create($<HTMLButtonElement>('[data-solo]')!, true);
  }
  else if ('resume' in data) enter(lastRoom()!);
  else if ('rules' in data) rules();
  else if ('share' in data) void share();
  else if ('leave' in data) {
    if (!game) leave();
    else if (view!.solo)
      openSheet(`<h2>저택을 나갈까요?</h2><p>${game.phase === 'over' ? '다음에 새 판으로 다시 만나요.' : '하던 판은 그대로 남아 있어서 이어서 할 수 있어요.'}</p><div class="actions"><button type="button" data-exit>나가기</button><button type="button" class="primary" data-close>계속하기</button></div><button type="button" class="fresh" data-fresh>처음부터 새로 하기</button>`);
    else openSheet('<h2>저택을 나갈까요?</h2><p>자리는 그대로 남아 있어요. 같은 폰으로 다시 들어오면 이어서 할 수 있어요.</p><div class="actions"><button type="button" data-exit>나가기</button><button type="button" class="primary" data-close>계속하기</button></div>');
  } else if ('exit' in data) leave();
  else if ('here' in data) enter(currentRoom()!);
  else if (!game) return;
  else if (data.spot) tapSpot(Number(data.spot));
  else if ('talk' in data || data.line) {
    if (data.line && !link?.send({ t: 'say', line: Number(data.line) })) toast('다시 연결하고 있어요. 잠시만 기다려 주세요');
    else if (data.line && !view!.online.them) toast('상대가 자리를 비워 듣지 못했어요');
    talking = 'talk' in data && !talking;
    selected = noting = null;
    if (game.phase === 'over') drawFinale(game);
    else {
      drawBoard(game);
      drawPanel(game);
    }
  } else if ('random' in data) {
    draft = shuffled();
    picked = null;
    drawSetup(game);
  } else if ('place' in data) send({ t: 'place', round: game.round, kinds: draft });
  else if ('replace' in data) {
    picked = null;
    send({ t: 'place', round: game.round, kinds: null });
  } else if (data.mark !== undefined) {
    const id = noting!;
    noting = null;
    const mark = (data.mark || null) as Mark | null;
    if (mark !== (game.marks[id] ?? null)) send({ t: 'mark', round: game.round, id, mark });
    drawBoard(game);
    drawPanel(game);
  } else if (data.escape) {
    if (!busy) send({ t: 'escape', round: game.round, turn: game.turn, id: Number(data.escape) });
  } else if ('rematch' in data) send({ t: 'rematch', round: game.round });
  else if (data.replay) {
    if (data.replay === 'skip') skip(game);
    else play(game);
  }
});

const current = currentRoom();
if (current && !location.search) enter(current);
else home();
