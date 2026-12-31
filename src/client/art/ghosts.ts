import type { Kind } from '../../shared/protocol';

/**
 * 유령 그림. 모두 100x112 칸에 그린다.
 * - 달빛손님: 물결 옷자락, 초승달처럼 말린 머리끝, 감은 눈과 웃음
 * - 심술그림자: 뾰족한 옷자락, 삐친 머리, 치켜세운 눈썹과 송곳니
 * - 수수께끼손님: 얼굴 자리에 열쇠 구멍만 있는 두건. 정체가 드러나면 두건을 머리 위로 걷는다.
 */
const GOOD_BODY =
  'M17 92C12 74 13 52 20 38C27 24 39 16 52 15C61 14 65 10 66 3C74 8 76 17 74 23C84 32 88 50 87 68C87 80 89 87 94 93C87 99 80 98 75 92C71 100 62 101 57 94C52 101 43 101 38 94C33 101 22 101 17 92Z';
const BAD_BODY =
  'M14 95C17 78 14 58 18 43C20 35 24 29 29 25L23 9L40 17L46 3L55 16L74 7L70 25C79 33 84 45 84 60C84 76 85 86 90 96L76 90L68 101L58 91L49 102L40 91L30 101L25 91Z';
const HOOD_BODY =
  'M9 93C15 78 13 58 18 42C23 26 34 17 44 13C39 9 32 9 27 13C28 4 38 -1 48 2C58 5 67 12 74 22C83 35 85 54 85 68C85 79 88 87 93 92C88 99 80 99 74 93C69 101 61 101 55 94C50 101 42 101 37 94C32 101 25 101 21 95C17 98 12 97 9 93Z';

const DEFS = `
<radialGradient id="g-good" cx=".36" cy=".26" r=".92"><stop offset="0" stop-color="#fffef6"/><stop offset=".42" stop-color="#ffefc4"/><stop offset=".8" stop-color="#f7cd86"/><stop offset="1" stop-color="#df9f5b"/></radialGradient>
<radialGradient id="g-bad" cx=".36" cy=".24" r=".95"><stop offset="0" stop-color="#dcc3f7"/><stop offset=".4" stop-color="#a883dc"/><stop offset=".8" stop-color="#7450ae"/><stop offset="1" stop-color="#4c2f80"/></radialGradient>
<radialGradient id="g-hood" cx=".36" cy=".22" r=".95"><stop offset="0" stop-color="#eaf3f8"/><stop offset=".4" stop-color="#b3cad9"/><stop offset=".8" stop-color="#7796ad"/><stop offset="1" stop-color="#4d6a84"/></radialGradient>
<linearGradient id="g-brass" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#ffe3a0"/><stop offset=".5" stop-color="#d79c46"/><stop offset="1" stop-color="#8d5a24"/></linearGradient>
<clipPath id="c-under"><path d="M-10 26H110V120H-10Z"/></clipPath><clipPath id="c-good"><path d="${GOOD_BODY}"/></clipPath><clipPath id="c-bad"><path d="${BAD_BODY}"/></clipPath><clipPath id="c-hood"><path d="${HOOD_BODY}"/></clipPath>`;

const GOOD_FACE = `<path d="M29 51C32 44 40 44 43 51M57 51C60 44 68 44 71 51" fill="none" stroke="#4c2e27" stroke-width="4.4" stroke-linecap="round"/>
<path d="M41 58C44 60 56 60 59 58C59 69 55 73 50 73C45 73 41 69 41 58Z" fill="#7a332f" stroke="#4c2e27" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M45 69C47 65.5 53 65.5 55 69C52 73 48 73 45 69Z" fill="#f58f7d"/>`;
/** 잡혔을 때: 깜짝 놀란 눈과 눈물 한 방울 */
const GOOD_CAUGHT = `<ellipse cx="35" cy="50" rx="7.5" ry="8.5" fill="#fff" stroke="#4c2e27" stroke-width="2.4"/><ellipse cx="65" cy="50" rx="7.5" ry="8.5" fill="#fff" stroke="#4c2e27" stroke-width="2.4"/><circle cx="36" cy="51" r="3.6" fill="#4c2e27"/><circle cx="64" cy="51" r="3.6" fill="#4c2e27"/><path d="M26 39C29 35 34 33 38 34M74 39C71 35 66 33 62 34" fill="none" stroke="#4c2e27" stroke-width="3.4" stroke-linecap="round"/><path d="M42 72C44 66 47 70 50 67C53 70 56 66 58 72" fill="none" stroke="#4c2e27" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M78 56C83 63 84 69 79 70C74 70 74 63 78 56Z" fill="#8ed3f0" stroke="#3a7d9c" stroke-width="1.6"/>`;
const good = (face = GOOD_FACE) => `
<path d="${GOOD_BODY}" fill="url(#g-good)" stroke="#8a5a35" stroke-width="2.4" stroke-linejoin="round"/>
<g clip-path="url(#c-good)">
  <path d="M90 40C80 62 82 82 72 104H100V34Z" fill="#c67f43" opacity=".28"/>
  <path d="M37 97C35 88 36 80 38 74M57 97C58 88 57 82 55 76M75 95C75 86 74 80 72 74" fill="none" stroke="#c98a4d" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
  <path d="M22 60C20 44 30 27 47 22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>
</g>
<ellipse cx="28.5" cy="61" rx="7.5" ry="5" fill="#f79a77" opacity=".62"/><ellipse cx="71.5" cy="61" rx="7.5" ry="5" fill="#f79a77" opacity=".62"/>
${face}
<path d="M17 66C9 64 5 57 8 53C12 49 18 55 21 60" fill="#fff1cd" stroke="#8a5a35" stroke-width="2.4" stroke-linejoin="round"/><path d="M85 66C93 64 97 57 94 53C90 49 84 55 81 60" fill="#fbdca2" stroke="#8a5a35" stroke-width="2.4" stroke-linejoin="round"/>`;

const BAD_FACE = `<path d="M25.5 47L46 51.500C47 62 42.5 67 36 66.500C29 66 25 58 25.5 47Z" fill="#fff6d6" stroke="#2c1552" stroke-width="1.8"/><path d="M74.5 47L54 51.500C53 62 57.5 67 64 66.500C71 66 75 58 74.5 47Z" fill="#fff6d6" stroke="#2c1552" stroke-width="1.8"/>
<circle cx="38.5" cy="57.5" r="4.8" fill="#2c1552"/><circle cx="61.5" cy="57.5" r="4.8" fill="#2c1552"/><circle cx="37" cy="56" r="1.5" fill="#fff"/><circle cx="60" cy="56" r="1.5" fill="#fff"/>
<path d="M25 43.500C32 44 40 46.5 46 51M75 43.500C68 44 60 46.5 54 51" fill="none" stroke="#2c1552" stroke-width="4.8" stroke-linecap="round"/>
<path d="M42 79C44 73.5 47 73 50 75C53 73 56 73.5 58 79" fill="none" stroke="#2c1552" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M54.5 75.5L58.5 77.5L55 82Z" fill="#fff" stroke="#2c1552" stroke-width="1.2" stroke-linejoin="round"/>`;
/** 잡혔을 때: 바라던 대로 됐다며 한쪽 눈을 감고 혀를 내민다 */
const BAD_CAUGHT = `<ellipse cx="25.5" cy="68" rx="7" ry="4.8" fill="#f08fb4" opacity=".6"/><ellipse cx="74.5" cy="68" rx="7" ry="4.8" fill="#f08fb4" opacity=".6"/><path d="M27 56C31 49 41 49 45 56" fill="none" stroke="#2c1552" stroke-width="4.6" stroke-linecap="round"/><ellipse cx="64" cy="56" rx="9.5" ry="10" fill="#fff6d6" stroke="#2c1552" stroke-width="1.8"/><circle cx="62" cy="57" r="4.8" fill="#2c1552"/><circle cx="60.5" cy="55.5" r="1.5" fill="#fff"/><path d="M55 43C61 38 69 38 75 42M27 45C32 42 38 42 43 45" fill="none" stroke="#2c1552" stroke-width="4.4" stroke-linecap="round"/><path d="M36 71C43 77 57 77 64 71C63 82 57 86 50 86C43 86 37 82 36 71Z" fill="#5e1f3f" stroke="#2c1552" stroke-width="2.6" stroke-linejoin="round"/><path d="M45 79C48 76 56 76 58 79C60 89 57 94 52 94C47 94 44 88 45 79Z" fill="#f58fa8" stroke="#2c1552" stroke-width="1.8"/><path d="M41 74.5L46 76L42.5 81Z" fill="#fff"/>`;
const bad = (face = BAD_FACE) => `
<path d="${BAD_BODY}" fill="url(#g-bad)" stroke="#2c1552" stroke-width="2.4" stroke-linejoin="round"/>
<g clip-path="url(#c-bad)">
  <path d="M88 40C76 62 80 82 70 106H100V34Z" fill="#2c1552" opacity=".32"/>
  <path d="M40 93C38 86 39 80 41 76M58 93C59 86 58 81 56 77M76 92C75 85 74 80 72 76" fill="none" stroke="#3a1d6e" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>
  <path d="M21 62C19 48 24 36 34 29" fill="none" stroke="#f1e0ff" stroke-width="4.6" stroke-linecap="round" opacity=".75"/>
</g>
<ellipse cx="25.5" cy="68" rx="7" ry="4.8" fill="#f08fb4" opacity=".6"/><ellipse cx="74.5" cy="68" rx="7" ry="4.8" fill="#f08fb4" opacity=".6"/>
${face}
<path d="M17 62C7 66 6 78 17 80C21 80 22 77 21 74" fill="#8f5fd9" stroke="#2c1552" stroke-width="2.4" stroke-linejoin="round"/><path d="M84 62C94 66 95 78 84 80C80 80 79 77 80 74" fill="#6f43bb" stroke="#2c1552" stroke-width="2.4" stroke-linejoin="round"/>`;

const keyhole = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -17C9.5 -17 15 -10 15 -2C15 9 9 17 0 21C-9 17 -15 9 -15 -2C-15 -10 -9.5 -17 0 -17Z" fill="url(#g-brass)" stroke="#5a3a1c" stroke-width="2.2"/><path d="M-9 -10C-6 -14 -2 -14.5 2 -14" fill="none" stroke="#fff6d8" stroke-width="2" stroke-linecap="round" opacity=".9"/><path d="M0 -10A6 6 0 0 1 3.6 .8L6 12H-6L-3.6 .8A6 6 0 0 1 0 -10Z" fill="#22303f"/></g>`;

const hidden = () => `
<path d="${HOOD_BODY}" fill="url(#g-hood)" stroke="#2b4257" stroke-width="2.4" stroke-linejoin="round"/>
<g clip-path="url(#c-hood)">
  <path d="M92 36C80 60 84 82 74 104H102V30Z" fill="#2b4257" opacity=".28"/>
  <path d="M31 97C29 86 31 78 34 70M50 98C49 90 50 84 50 80M69 97C71 86 69 78 66 70" fill="none" stroke="#486580" stroke-width="2.6" stroke-linecap="round" opacity=".65"/>
  <path d="M44 13C50 13 55 15 59 19M41 18C45 18 49 20 52 23M78 40C76 50 77 60 80 70" fill="none" stroke="#486580" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>
  <path d="M23 62C20 46 27 31 38 23" fill="none" stroke="#fff" stroke-width="4.6" stroke-linecap="round" opacity=".75"/>
  <g transform="rotate(-8 74 84)"><rect x="67" y="77" width="14" height="12" rx="2" fill="#c9a08d" stroke="#6d4a45" stroke-width="1.6"/><path d="M69 75v4M74 75v4M79 75v4M69 87v4M74 87v4M79 87v4" stroke="#f1e4d0" stroke-width="1.5" stroke-linecap="round"/></g>
</g>
${keyhole(50, 54, 1.02)}`;

/** 걷어 올린 두건. 끝난 뒤에도 누구의 유령이었는지 알아볼 수 있게 한다. */
const lifted = () => `
<path d="M13 47C11 24 29 5 51 5C74 5 90 24 88 47C84 42 79 40 75 41C70 36 63 35 58 38C53 34 46 34 42 38C37 35 30 36 26 41C21 40 17 42 13 47Z" fill="url(#g-hood)" stroke="#2b4257" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M22 34C24 22 34 13 45 12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75"/>
${keyhole(50, 22, 0.56)}`;

const unveiled = (body: string) => `<g clip-path="url(#c-under)">${body}</g>${lifted()}`;

export type Look = Kind | 'hidden' | `their-${Kind}` | `caught-${Kind}` | `their-caught-${Kind}`;

const SHAPES: Record<Look, string> = {
  good: good(),
  bad: bad(),
  hidden: hidden(),
  'their-good': unveiled(good()),
  'their-bad': unveiled(bad()),
  'caught-good': good(GOOD_CAUGHT),
  'caught-bad': bad(BAD_CAUGHT),
  'their-caught-good': unveiled(good(GOOD_CAUGHT)),
  'their-caught-bad': unveiled(bad(BAD_CAUGHT)),
};

/** 아직 잡히지 않은 자리를 보여 주는 그림자 */
const SHADES = { 'shade-good': GOOD_BODY, 'shade-bad': BAD_BODY };

/** 문서에 한 번만 넣어 두는 원본. 화면에서는 ghost()로 가져다 쓴다. */
export const ghostDefs = () =>
  `<defs>${DEFS}</defs>${Object.entries(SHAPES).map(([look, body]) => `<symbol id="ghost-${look}" viewBox="0 0 100 112" overflow="visible">${body}</symbol>`).join('')}${Object.entries(SHADES).map(([look, d]) => `<symbol id="ghost-${look}" viewBox="0 0 100 112" overflow="visible"><path d="${d}" fill="#b9d0cc" fill-opacity=".16" stroke="#b9d0cc" stroke-opacity=".6" stroke-width="4" stroke-linejoin="round"/></symbol>`).join('')}`;

export const ghost = (look: Look | keyof typeof SHADES, label = '') =>
  `<svg class="ghost" viewBox="0 0 100 112" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><use href="#ghost-${look}"/></svg>`;
