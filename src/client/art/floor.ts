import { EXITS, SIZE, flip } from '../../shared/config';
import { f, seeded, times } from './pencil';

/** 한 칸 100. 바깥에 두께 FRAME의 액자 같은 나무 틀을 두른다. */
export const CELL = 100;
export const FRAME = 26;
const FULL = SIZE * CELL + FRAME * 2;

const WOODS = [
  ['#7b5a4c', '#6d4d42'],
  ['#5f453f', '#543a37'],
];

/** 닳은 마룻널 석 장으로 한 칸. 칸마다 결 방향을 바꿔 칸을 셀 수 있게 한다. */
function tile(cell: number, rnd: () => number, columns = SIZE): string {
  const [r, c] = [Math.floor(cell / columns), cell % columns];
  const odd = (r + c) % 2;
  const range = (a: number, b: number) => a + rnd() * (b - a);
  const boards = times(3, (i) => {
    const y = i * 33.33;
    const grain = times(3, () => {
      const gy = y + range(5, 29);
      return `M${f(range(3, 30))} ${f(gy)}q${f(range(12, 26))} ${f(range(-4, 4))} ${f(range(34, 60))} ${f(range(-2, 2))}`;
    });
    const knot = rnd() < 0.24 ? `<g fill="none" stroke="#33221f" stroke-width="1.6" opacity=".5"><ellipse cx="${f(range(24, 76))}" cy="${f(y + 16)}" rx="7" ry="4"/></g>` : '';
    return `<rect x="1" y="${f(y + 0.8)}" width="98" height="31.8" rx="2.5" fill="${WOODS[odd][i % 2]}" /><rect x="2" y="${f(y + 1.6)}" width="96" height="2.6" rx="1.3" fill="#d9b594" opacity="${f(range(0.12, 0.34))}"/>
    <rect x="1" y="${f(y + 0.8)}" width="98" height="31.8" rx="2.5" fill="${rnd() < 0.5 ? '#2a1a24' : '#c99a72'}" opacity="${f(range(0, 0.14) * 10) / 10}"/>
    <path d="${grain}" fill="none" stroke="#33221f" stroke-width="1.5" stroke-linecap="round" opacity=".42"/>${knot}
    <circle cx="7" cy="${f(y + 17)}" r="1.9" fill="#2a1c1d"/><circle cx="93" cy="${f(y + 17)}" r="1.9" fill="#2a1c1d"/><circle cx="6.5" cy="${f(y + 16.4)}" r=".8" fill="#d9b594"/><circle cx="92.5" cy="${f(y + 16.4)}" r=".8" fill="#d9b594"/>`;
  });
  return `<g transform="translate(${c * CELL} ${r * CELL})${odd ? ' rotate(90 50 50)' : ''}">${boards}</g>`;
}

/** 모서리의 문. 내가 나갈 문은 달빛이 쏟아지고, 상대가 나갈 문은 닫힌 듯 어둡다. */
function door(cell: number, mine: boolean): string {
  const [x, y] = [(cell % SIZE) * CELL, Math.floor(cell / SIZE) * CELL];
  const art = mine
    ? `<rect x="3" y="3" width="94" height="94" rx="6" fill="#33243a"/>
       <path d="M17 92V44C17 22 32 10 50 10C68 10 83 22 83 44V92Z" fill="url(#f-gate)" stroke="#e0ad5b" stroke-width="5"/>
       <circle cx="64" cy="33" r="10" fill="#fffbe6"/><circle cx="69" cy="30" r="9" fill="#a7cbd0"/>
       <path d="M20 90C30 70 40 78 50 68C60 78 70 68 80 90Z" fill="#4d8c86" opacity=".75"/>
       <path d="M28 31l3 5l5 1l-4 4l1 5l-5 -3l-5 3l1 -5l-4 -4l5 -1Z" fill="#fffbe6" opacity=".95" transform="translate(9 2) scale(.7)"/>
       <path d="M10 92H90" stroke="#e0ad5b" stroke-width="7" stroke-linecap="round"/><path d="M12 90H88" stroke="#ffe9b5" stroke-width="2" stroke-linecap="round"/>
       <path d="M50 84V60M41 68L50 58L59 68" fill="none" stroke="#fffbe6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>`
    : `<rect x="3" y="3" width="94" height="94" rx="6" fill="#33243a"/>
       <g transform="rotate(180 50 50)"><path d="M17 92V44C17 22 32 10 50 10C68 10 83 22 83 44V92Z" fill="#3d5167" stroke="#7d8ca0" stroke-width="4.5"/><path d="M50 12V90M20 52H80" stroke="#293a4e" stroke-width="3"/><path d="M27 86V58H43V86ZM57 86V58H73V86ZM27 46C28 34 35 25 43 22V46ZM73 46C72 34 65 25 57 22V46Z" fill="none" stroke="#5d7389" stroke-width="2.2"/><circle cx="56" cy="55" r="3" fill="#b9c7d4"/><path d="M10 92H90" stroke="#7d8ca0" stroke-width="6" stroke-linecap="round"/></g>`;
  return `<g transform="translate(${x} ${y})">${art}</g>`;
}

const corner = (x: number, y: number, turn: number) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M0 0H62C60 12 50 12 46 18C40 28 28 26 26 26C26 28 28 40 18 46C12 50 12 60 0 62Z" fill="url(#f-brass)" stroke="#4a2c1a" stroke-width="2"/><path d="M4 5H52M5 6V52" stroke="#fff0c4" stroke-width="2" opacity=".7" stroke-linecap="round"/><circle cx="13" cy="13" r="4.500" fill="#7b4a22"/><circle cx="12" cy="12" r="1.800" fill="#fff0c4"/><path d="M26 13C34 9 40 11 44 8M13 26C9 34 11 40 8 44" fill="none" stroke="#7b4a22" stroke-width="2.200" stroke-linecap="round"/></g>`.replace(/(\.\d)00/g, '$1');

export function floor(): string {
  const rnd = seeded(77);
  // 창살 그림자가 진 달빛이 마루를 비스듬히 가로지른다.
  const light = (x: number, y: number) => `<path d="M${x} ${y}l84 -26l62 128l-84 26Z"/>`;
  return `<svg class="floor" viewBox="${-FRAME} ${-FRAME} ${FULL} ${FULL}" aria-hidden="true"><defs>
  <linearGradient id="f-frame" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5b3c"/><stop offset=".5" stop-color="#5e3a2c"/><stop offset="1" stop-color="#40261f"/></linearGradient>
  <linearGradient id="f-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffdf96"/><stop offset=".5" stop-color="#cf9340"/><stop offset="1" stop-color="#8d5a24"/></linearGradient>
  <linearGradient id="f-gate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f9cae"/><stop offset=".6" stop-color="#c9e0cb"/><stop offset="1" stop-color="#fff1bd"/></linearGradient>
  <linearGradient id="f-moon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e4f1df" stop-opacity=".24"/><stop offset="1" stop-color="#bfe0e2" stop-opacity=".06"/></linearGradient>
  <radialGradient id="f-dim" cx=".5" cy=".46" r=".74"><stop offset=".5" stop-color="#170f22" stop-opacity="0"/><stop offset="1" stop-color="#170f22" stop-opacity=".5"/></radialGradient>
  <clipPath id="f-in"><rect width="${SIZE * CELL}" height="${SIZE * CELL}"/></clipPath></defs>
  <rect x="${-FRAME}" y="${-FRAME}" width="${FULL}" height="${FULL}" rx="18" fill="url(#f-frame)"/>
  <rect x="${-FRAME + 5}" y="${-FRAME + 5}" width="${FULL - 10}" height="${FULL - 10}" rx="13" fill="none" stroke="#c08d5c" stroke-width="2" opacity=".6"/>
  <path d="${times(9, (i) => `M${40 + i * 60} ${-FRAME + 12}q22 ${i % 2 ? 4 : -3} 46 1M${20 + i * 60} ${SIZE * CELL + 13}q22 ${i % 2 ? -3 : 4} 46 0M${-FRAME + 13} ${30 + i * 60}q${i % 2 ? 4 : -3} 22 0 46M${SIZE * CELL + 13} ${20 + i * 60}q${i % 2 ? -3 : 4} 22 0 46`)}" fill="none" stroke="#2b1814" stroke-width="1.800" opacity=".5" stroke-linecap="round"/>
  <rect x="-6" y="-6" width="${SIZE * CELL + 12}" height="${SIZE * CELL + 12}" rx="4" fill="#22151a"/>
  <g clip-path="url(#f-in)">${times(SIZE * SIZE, (i) => tile(i, rnd))}
  ${EXITS.map((c) => door(c, true) + door(flip(c), false)).join('')}
  <g fill="url(#f-moon)">${light(176, 92)}${light(268, 64)}${light(244, 232)}${light(336, 204)}${light(312, 372)}${light(404, 344)}</g>
  <rect width="600" height="600" fill="url(#f-dim)"/></g>
  <rect x="-3" y="-3" width="${SIZE * CELL + 6}" height="${SIZE * CELL + 6}" rx="3" fill="none" stroke="#d9a86a" stroke-width="1.500" opacity=".5"/>
  ${corner(-FRAME, -FRAME, 0)}${corner(SIZE * CELL + FRAME, -FRAME, 90)}${corner(SIZE * CELL + FRAME, SIZE * CELL + FRAME, 180)}${corner(-FRAME, SIZE * CELL + FRAME, 270)}
  </svg>`.replace(/(\.\d)00\b/g, '$1');
}

/** 배치 화면에서 쓰는 4칸 x 2줄 마루 */
export function room(): string {
  const rnd = seeded(5);
  return `<svg class="floor" viewBox="-12 -12 424 224" aria-hidden="true"><rect x="-12" y="-12" width="424" height="224" rx="12" fill="#6b4431"/><rect x="-9" y="-9" width="418" height="218" rx="10" fill="none" stroke="#c08d5c" stroke-width="1.5" opacity=".6"/><rect x="-3" y="-3" width="406" height="206" rx="3" fill="#22151a"/>${times(8, (i) => tile(i, rnd, 4))}<path d="M60 0L150 0L230 200L120 200Z" fill="#dff0df" opacity=".1"/></svg>`;
}
