import type { Mark, Seat } from '../../shared/protocol';
import { f, times } from './pencil';

/** 저택 안의 물건들 */

/** 게임 화면의 뒷벽: 빛바랜 벽지, 달이 보이는 창, 거미줄, 아래쪽 나무 벽 */
export function hall(): string {
  const motif = `<g fill="none" stroke="#5b8f8b" stroke-width="1.500" stroke-linecap="round" opacity=".34"><path d="M30 8C22 18 22 26 30 34C38 26 38 18 30 8ZM30 34V48M30 42C22 42 16 36 18 28M30 42C38 42 44 36 42 28"/><circle cx="30" cy="21" r="2.200"/></g>`;
  return `<svg class="hall" viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
  <linearGradient id="h-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c3f4d"/><stop offset=".5" stop-color="#1a3846"/><stop offset="1" stop-color="#132a39"/></linearGradient>
  <pattern id="h-paper" width="60" height="64" patternUnits="userSpaceOnUse">${motif}<path d="M0 0V64" stroke="#0f2632" stroke-width="7" opacity=".28"/></pattern>
  <radialGradient id="h-candle"><stop offset="0" stop-color="#ffc86a" stop-opacity=".42"/><stop offset="1" stop-color="#ffb54f" stop-opacity="0"/></radialGradient>
  <linearGradient id="h-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b3b30"/><stop offset="1" stop-color="#2f1e22"/></linearGradient></defs>
  <rect width="400" height="860" fill="url(#h-wall)"/><rect width="400" height="860" fill="url(#h-paper)"/>
  <ellipse class="flicker" cx="20" cy="120" rx="190" ry="210" fill="url(#h-candle)"/><ellipse class="flicker late" cx="384" cy="700" rx="200" ry="200" fill="url(#h-candle)"/>
  <rect y="690" width="400" height="170" fill="url(#h-wood)"/><rect y="684" width="400" height="11" fill="#7d5440"/><path d="M0 686H400" stroke="#c99a6e" stroke-width="1.500" opacity=".7"/>
  ${times(5, (i) => `<rect x="${8 + i * 80}" y="708" width="64" height="138" rx="3" fill="#3d2729" stroke="#1f1318" stroke-width="2"/><path d="M${12 + i * 80} 842V712H${68 + i * 80}" fill="none" stroke="#8d624a" stroke-width="1.300" opacity=".6"/>`)}
  <g fill="none" stroke="#c4dcd6" stroke-width="1" opacity=".34"><path d="M400 0L338 74M400 0L372 88M400 0L312 40M400 0L306 12"/><path d="M346 4Q344 16 350 24Q354 34 362 40Q370 50 380 50M326 6Q326 22 334 34Q342 50 352 56Q364 70 376 72M366 2Q366 12 369 16Q374 24 378 26Q384 32 389 32"/></g>
  </svg>`.replace(/(\.\d)00\b/g, '$1');
}

const LANTERN = `<ellipse cx="50" cy="56" rx="34" ry="36" fill="#ffcf73" opacity=".28"/><path d="M38 24C38 8 62 8 62 24" fill="none" stroke="#e0ad5b" stroke-width="4"/><path d="M33 36L40 24H60L67 36Z" fill="#c98a3d" stroke="#3a2418" stroke-width="2.500" stroke-linejoin="round"/><rect x="34" y="36" width="32" height="38" rx="3" fill="#fff0b8" stroke="#3a2418" stroke-width="2.500"/><path d="M50 44C57 53 58 58 55 64C53 69 47 69 45 64C42 58 46 53 50 44Z" fill="#f59a3c"/><path d="M50 54C53 58 53 63 50 66C47 63 47 58 50 54Z" fill="#fff7d8"/><path d="M42 36V74M58 36V74" stroke="#3a2418" stroke-width="2"/><rect x="30" y="74" width="40" height="8" rx="3" fill="#c98a3d" stroke="#3a2418" stroke-width="2.500"/>`;
const KEY = `<g transform="rotate(38 50 50)"><path d="M46 40H54V84H46ZM54 66H66V72H61V76H66V84H54Z" fill="#cfe0e4" stroke="#22384a" stroke-width="2.500" stroke-linejoin="round"/><path d="M50 8C40 8 38 16 40 20C32 18 26 24 28 31C30 39 42 42 50 42C58 42 70 39 72 31C74 24 68 18 60 20C62 16 60 8 50 8Z" fill="#cfe0e4" stroke="#22384a" stroke-width="2.500"/><circle cx="50" cy="19" r="4" fill="#22384a"/><circle cx="39" cy="30" r="4.500" fill="#22384a"/><circle cx="61" cy="30" r="4.500" fill="#22384a"/><path d="M48.500 46V78" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>`;

/** 타원 액자에 든 자리 표시: 등불 또는 열쇠 */
export const portrait = (seat: Seat) =>
  `<svg class="portrait" viewBox="-6 -10 112 122" aria-hidden="true"><ellipse cx="50" cy="51" rx="52" ry="57" fill="#a56c32"/><ellipse cx="50" cy="51" rx="52" ry="57" fill="none" stroke="#4a2c1a" stroke-width="2.500"/><ellipse cx="50" cy="51" rx="47.500" ry="52.500" fill="none" stroke="#ffdf96" stroke-width="3" stroke-dasharray="5 5" opacity=".9"/><ellipse cx="50" cy="51" rx="42" ry="47" fill="${seat === 0 ? '#5b3440' : '#264a5e'}" stroke="#4a2c1a" stroke-width="2.500"/><path d="M40 -4C44 -12 56 -12 60 -4C56 0 44 0 40 -4Z" fill="#ffdf96" stroke="#4a2c1a" stroke-width="2"/><g transform="translate(8 9) scale(.84)">${seat === 0 ? LANTERN : KEY}</g></svg>`.replace(/(\.\d)00\b/g, '$1');

/** 무승부까지 남은 만큼 키가 줄어드는 초. left는 0~1 */
export function candle(left: number): string {
  const top = 74 - 46 * left;
  return `<svg class="candle" viewBox="0 0 44 92" aria-hidden="true"><ellipse cx="22" cy="${f(top - 12)}" rx="21" ry="19" fill="#ffcf73" opacity=".25"/><path d="M12 76V${f(top)}C12 ${f(top - 3)} 32 ${f(top - 3)} 32 ${f(top)}V76Z" fill="#f4e4c1" stroke="#4a2c1a" stroke-width="2"/><path d="M12 ${f(top + 1)}C14 ${f(top + 5)} 15 ${f(top + 12)} 17 ${f(Math.min(top + 14, 74))}C19 ${f(top + 12)} 18 ${f(top + 4)} 22 ${f(top + 3)}" fill="#fffaf0"/><path d="M22 ${f(top)}v-6" stroke="#3a2418" stroke-width="2"/><path class="flame" d="M22 ${f(top - 24)}C28 ${f(top - 15)} 29 ${f(top - 10)} 26 ${f(top - 6)}C24 ${f(top - 3)} 20 ${f(top - 3)} 18 ${f(top - 6)}C15 ${f(top - 10)} 17 ${f(top - 15)} 22 ${f(top - 24)}Z" fill="#ffb03f"/><path d="M22 ${f(top - 15)}C25 ${f(top - 10)} 24 ${f(top - 6)} 22 ${f(top - 5)}C20 ${f(top - 6)} 19 ${f(top - 10)} 22 ${f(top - 15)}Z" fill="#fff6d2"/><path d="M4 76H40C39 86 32 88 22 88C12 88 5 86 4 76Z" fill="#cf9340" stroke="#4a2c1a" stroke-width="2"/><path d="M9 79H30" stroke="#ffe9b5" stroke-width="2" stroke-linecap="round"/></svg>`;
}

const FACES: Record<Mark, string> = {
  good: '<path d="M10 19C11.500 15 15.500 15 17 19M23 19C24.500 15 28.500 15 30 19" /><path d="M13 25C16 31 24 31 27 25"/>',
  bad: '<path d="M10 14L17 18M30 14L23 18"/><path d="M13.500 20v1M26.500 20v1M13 30C16 24 24 24 27 30"/>',
  unsure: '<path d="M14.500 15C14.500 9 26 9 25.500 16C25 20.500 20 20 20 25M20 30.500v.5"/>',
};
const PAPER: Record<Mark, [string, string]> = { good: ['#ffe7a8', '#6b4420'], bad: ['#c9a4ff', '#33195e'], unsure: ['#eef3f2', '#33495a'] };

/** 유령에 붙이는 의심 쪽지. 색과 표정이 모두 다르다. */
export const tag = (mark: Mark) =>
  `<svg class="tag" viewBox="0 0 40 44" aria-hidden="true"><path d="M4 7L35 4L37 35L6 39Z" fill="${PAPER[mark][0]}" stroke="${PAPER[mark][1]}" stroke-width="2.500" stroke-linejoin="round"/><g fill="none" stroke="${PAPER[mark][1]}" stroke-width="3.200" stroke-linecap="round" transform="rotate(-4 20 21)">${FACES[mark]}</g><circle cx="20" cy="5.500" r="4.200" fill="#d8563f" stroke="#5b1f1a" stroke-width="1.500"/></svg>`.replace(/(\.\d)00\b/g, '$1');

/** 놋쇠 나팔. 모두 끄면 소리 물결 대신 가위표를 그린다. */
export const speaker = (on: boolean) =>
  `<svg viewBox="0 0 44 40" aria-hidden="true"><path d="M5 15H12L23 6C24.500 5 26 6 26 8V32C26 34 24.500 35 23 34L12 25H5C3.800 25 3 24 3 23V17C3 16 3.800 15 5 15Z" fill="#cf9340" stroke="#ffe3a0" stroke-width="1.800" stroke-linejoin="round"/><path d="M12 15V25" stroke="#7b4a22" stroke-width="1.800"/>${on ? '<path d="M31 14C34 17 34 23 31 26M35.500 10C41 15 41 25 35.500 30" fill="none" stroke="#ffe3a0" stroke-width="2.600" stroke-linecap="round"/>' : '<path d="M31 15L41 25M41 15L31 25" stroke="#ff9d7a" stroke-width="3" stroke-linecap="round"/>'}</svg>`.replace(/(\.\d)00\b/g, '$1');
