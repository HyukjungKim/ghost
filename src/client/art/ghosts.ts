import type { Kind } from '../../shared/protocol';

/**
 * 유령 그림. 모두 100x112 칸에 그린다. 뒤 옷자락, 몸, 주름과 빛, 옷과 소품, 얼굴, 손 순서로 겹친다.
 * - 달빛손님: 초승달처럼 말린 머리끝에 별을 달고, 살굿빛 목도리에 달 브로치를 꽂았다.
 * - 심술그림자: 불꽃처럼 삐친 머리, 찢어진 깃과 꿰맨 자국, 가늘게 뜬 호박색 눈.
 * - 수수께끼손님: 놋쇠 테를 두른 망토. 두건 속은 캄캄하고 두 눈만 빛난다. 누구의 것이든 똑같다.
 *   정체가 드러나면 두건 안에 얼굴이 보이고 망토 앞이 열린다.
 */
const GOOD_BODY =
  'M18 91C12 75 12 56 18 42C24 28 36 20 50 19C61 18 68 14 68 7C68 3 65 1 61 2C68 -4 81 0 82 12C82.500 18 80 24 77 28C86 38 89 52 88 66C87.500 78 90 86 96 91C89 98 80 97 75 91C71 99 62 100 56.500 93C51 100 42 100 37 93C32 100 22 99 18 91Z';
const BAD_BODY =
  'M11 95C16 80 13 62 16 47C17 39 21 32 27 27C24 20 19 14 12 11C22 9 32 12 39 18C39 10 43 3 51 -1C50 7 54 12 60 16C66 11 75 8 86 11C79 15 75 20 74 27C81 35 85 46 85 60C85 76 87 86 93 95L79 90L70 102L59 92L49 103L39 92L28 102L23 91Z';
const CLOAK =
  'M8 94C14 80 13 65 16 51C20 32 32 18 47 11C42 7 34 7 28 12C29 2 41 -4 52 0C64 4 75 16 80 30C86 45 85 58 87 71C88 81 91 88 95 93C89 100 81 100 75 94C70 101 61 101 55.500 95C50 101 42 101 37 95C32 101 25 102 20 95C16 98 12 97 8 94Z';
/** 두건의 얼굴 구멍 */
const HOLE = 'M47 20C60 24 76 36 76.500 54C76 67 64 74 50 74C36 74 24.500 67 24 55C23 41 33 27 47 20Z';
const FRONT = 'M50 70C42 78 35 87 31 103H70C66 87 58 78 50 70Z';

const DEFS = `
<radialGradient id="g-good" cx=".36" cy=".3" r=".86"><stop offset="0" stop-color="#fffef8"/><stop offset=".45" stop-color="#fff3d2"/><stop offset=".78" stop-color="#f9d99d"/><stop offset="1" stop-color="#e3a56c"/></radialGradient>
<linearGradient id="g-good-low" x1="0" y1="0" x2="0" y2="1"><stop offset=".7" stop-color="#f3b27c" stop-opacity="0"/><stop offset="1" stop-color="#ee9f6e" stop-opacity=".5"/></linearGradient>
<radialGradient id="g-bad" cx=".36" cy=".3" r=".86"><stop offset="0" stop-color="#cfaef5"/><stop offset=".4" stop-color="#9a72d6"/><stop offset=".78" stop-color="#6b46a8"/><stop offset="1" stop-color="#43277a"/></radialGradient>
<linearGradient id="g-bad-low" x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stop-color="#1d0f45" stop-opacity="0"/><stop offset="1" stop-color="#1d0f45" stop-opacity=".66"/></linearGradient>
<linearGradient id="g-cloak" x1=".1" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#d9ecf5"/><stop offset=".38" stop-color="#a3c4d8"/><stop offset=".75" stop-color="#6c93af"/><stop offset="1" stop-color="#46698a"/></linearGradient>
<radialGradient id="g-void" cx=".5" cy=".55" r=".62"><stop offset="0" stop-color="#24395a"/><stop offset=".6" stop-color="#111d35"/><stop offset="1" stop-color="#080f20"/></radialGradient>
<radialGradient id="g-glow"><stop offset="0" stop-color="#ffeeb0" stop-opacity=".75"/><stop offset="1" stop-color="#ffd977" stop-opacity="0"/></radialGradient>
<linearGradient id="g-scarf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f08a6c"/><stop offset="1" stop-color="#bf4f49"/></linearGradient>
<radialGradient id="g-amber" cx=".5" cy=".7" r=".75"><stop offset="0" stop-color="#fff6b4"/><stop offset=".55" stop-color="#ffd05a"/><stop offset="1" stop-color="#ef8f35"/></radialGradient>
<linearGradient id="g-brass" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#ffebb0"/><stop offset=".5" stop-color="#dba24c"/><stop offset="1" stop-color="#8d5a24"/></linearGradient>
<clipPath id="c-good"><path d="${GOOD_BODY}"/></clipPath><clipPath id="c-bad"><path d="${BAD_BODY}"/></clipPath><clipPath id="c-cloak"><path d="${CLOAK}"/></clipPath><clipPath id="c-hole"><path d="${HOLE}"/></clipPath><clipPath id="c-front"><path d="${FRONT}"/></clipPath>`;

const line = (d: string, color: string, width: number, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const fill = (d: string, color: string, extra = '') => `<path d="${d}" fill="${color}" ${extra}/>`;
const shape = (d: string, color: string, stroke: string, width = 2.4) => `<path d="${d}" fill="${color}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;

/* ---------- 달빛손님 ---------- */

const COCOA = '#5a3328';
const GOOD_LINE = '#85522f';

const eye = (x: number) => `<ellipse cx="${x}" cy="51" rx="5.6" ry="7.400" fill="${COCOA}"/><ellipse cx="${x}" cy="55" rx="3.600" ry="2.600" fill="#b9744a"/><ellipse cx="${x - 1.7}" cy="47.600" rx="2.300" ry="2.700" fill="#fff"/><circle cx="${x + 2}" cy="53.500" r="1.100" fill="#fff"/>`;
const goodBlush = `<ellipse cx="25.500" cy="60" rx="6.500" ry="4.200" fill="#f58d70" opacity=".6"/><ellipse cx="74.500" cy="60" rx="6.500" ry="4.200" fill="#f58d70" opacity=".6"/>${line('M23.500 61.500L25 58.500M27 61.500L28.500 58.500M72 61.500L73.500 58.500M75.500 61.500L77 58.500', '#d9634c', 1.1, 'opacity=".8"')}`;
const GOOD_FACE = `${goodBlush}${eye(36)}${eye(64)}
${line('M30.500 39.500C33 37.500 36 37.200 38.500 38.200M69.500 39.500C67 37.500 64 37.200 61.500 38.200', COCOA, 2.2)}
${shape('M43.500 57.500C46 59 54 59 56.500 57.500C56.500 64.500 54 67.500 50 67.500C46 67.500 43.500 64.500 43.500 57.500Z', '#8d3834', COCOA, 1.9)}
${fill('M46.200 64.600C48 62.300 52 62.300 53.800 64.600C52 66.900 48 66.900 46.200 64.600Z', '#ff9d8b')}`;
/** 잡혔을 때: 동그래진 눈과 눈물 한 방울 */
const GOOD_CAUGHT = `${goodBlush}
<ellipse cx="36" cy="50" rx="7.600" ry="8.600" fill="#fff" stroke="${COCOA}" stroke-width="2"/><ellipse cx="64" cy="50" rx="7.600" ry="8.600" fill="#fff" stroke="${COCOA}" stroke-width="2"/>
<circle cx="37" cy="51.500" r="4" fill="${COCOA}"/><circle cx="63" cy="51.500" r="4" fill="${COCOA}"/><circle cx="35.700" cy="50" r="1.400" fill="#fff"/><circle cx="61.700" cy="50" r="1.400" fill="#fff"/>
${line('M27.500 38.500C30 35 34.500 33.500 38.500 34.500M72.500 38.500C70 35 65.500 33.500 61.500 34.500', COCOA, 2.6)}
${line('M43.500 67C45 62.500 47.500 65.500 50 63C52.500 65.500 55 62.500 56.500 67', COCOA, 2.6)}
${shape('M76 55C80.500 61 81.500 66.500 77 67.500C72.300 67.500 72 61.500 76 55Z', '#9adcf5', '#3a7d9c', 1.5)}${line('M75 62.500C74.700 64 75.300 65.200 76.300 65.500', '#fff', 1.2)}`;

const star = (x: number, y: number, r: number) =>
  `M${Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const d = i % 2 ? r * 0.48 : r;
    return `${(x + d * Math.cos(a)).toFixed(1)} ${(y + d * Math.sin(a)).toFixed(1)}`;
  }).join('L')}Z`;

const good = (face = GOOD_FACE) => `
${shape('M22 82H84C86 90 86 98 82 103C77 106 72 104 68 99C64 105 57 106 52 101C46 106 39 105 35 100C30 105 24 104 21 99C19 94 20 88 22 82Z', '#c98a5c', GOOD_LINE)}
${shape(GOOD_BODY, 'url(#g-good)', GOOD_LINE)}
<g clip-path="url(#c-good)">
  <path d="${GOOD_BODY}" fill="url(#g-good-low)"/>
  ${fill('M83 30C79 44 83 58 78 72C75 82 73 92 76 102H104V26Z', '#c98656', 'opacity=".34"')}
  ${fill('M36 104C32 95 33 86 38 78C38 86 41 92 45 99ZM56 104C54 94 55 87 59 79C59 87 62 92 66 98Z', '#c47d4c', 'opacity=".4"')}
  ${line('M25.500 95C23.500 91 23 88 23.500 85M47.500 97C46 94 46 92 46.500 90', '#fffdf0', 2.4, 'opacity=".85"')}
  ${line('M20.500 58C19 42 28 28 45 23.500', '#fff', 4.6, 'opacity=".95"')}${line('M21.500 67V66.500', '#fff', 4, 'opacity=".9"')}
  ${line('M72 17C76 14 77 9 75 5', '#fff', 2.4, 'opacity=".8"')}
  ${line('M85 46C86.500 56 85.500 64 85 72', '#fff0c8', 1.8, 'opacity=".9"')}
  ${fill(`${star(33, 90, 2.3)}${star(69, 92, 2)}`, '#fff8d8')}
</g>
${shape('M22 72C15 74 9 80 6 88L13 86.500L14 93C20 90 26 84 30 78Z', '#cf5f52', '#7c2f33', 2)}${line('M11 85C15 80 19 77 24 75', '#f3a488', 1.6)}
${shape('M18.500 67C28 74 40 76.500 51 76.500C63 76.500 76 74 86.500 67C88.500 71 88 75 86 78C76 84 64 86 51 86C38 86 27 84 18 78.500C16.500 75 16.500 71 18.500 67Z', 'url(#g-scarf)', '#7c2f33', 2)}
${line('M22 72.500C32 78 42 79.700 50 79.700M62 79C70 78 78 75.500 84 72', '#ffc2a3', 1.7, 'opacity=".9"')}${line('M27 80C29 78.500 30 77 30.500 75.500M73 81.500C71.500 80 71 78.500 71 77', '#8d353a', 1.5)}
<circle cx="52" cy="81" r="6.700" fill="url(#g-brass)" stroke="#6b3d1b" stroke-width="1.800"/>${fill('M54.800 77.300A4.500 4.500 0 1 0 55.800 83.600A3.900 3.900 0 0 1 54.800 77.300Z', '#fffbe2')}
${face}
${shape('M17 68C10 69 4 64.500 5.500 58.500C7 53.500 13.500 54 17.500 58.500C20 61.500 20.500 66 17 68Z', '#fff6dc', GOOD_LINE)}${line('M9 60C10 58.500 12 58.500 13.500 60', '#fff', 1.8)}
${shape('M87 68C94 68 99.500 63 97.500 57.500C95.500 53 89.500 54 86 58.500C83.500 62 83.500 66.500 87 68Z', '#fbdfae', GOOD_LINE)}
${line('M62 2.500C59 4 58 6.500 58 9', '#b98a3e', 1.3)}${shape(star(58, 13.500, 5.6), '#ffe07a', '#99611f', 1.6)}<circle cx="56.800" cy="12.300" r="1.100" fill="#fff"/>`;

/* ---------- 심술그림자 ---------- */

const INK = '#25124c';

const badEye = (flip: boolean) => `<g${flip ? ' transform="matrix(-1 0 0 1 100 0)"' : ''}>${shape('M23.500 45.500C30 45.500 40 48.500 46.500 53.500C46 60.500 41.500 64 35.500 63.500C28 62.800 23.800 55.500 23.500 45.500Z', 'url(#g-amber)', INK, 2)}
${line('M22 42.800C30 42.200 41 46.500 48 53', INK, 4.4)}</g>`;
const badBlush = `<ellipse cx="24" cy="67" rx="6" ry="3.800" fill="#f27fae" opacity=".55"/><ellipse cx="76" cy="67" rx="6" ry="3.800" fill="#f27fae" opacity=".55"/>`;
const BAD_FACE = `${badBlush}${badEye(false)}${badEye(true)}
<ellipse cx="38" cy="56.500" rx="2.700" ry="4.600" fill="${INK}"/><ellipse cx="62" cy="56.500" rx="2.700" ry="4.600" fill="${INK}"/><circle cx="36.900" cy="54.800" r="1.200" fill="#fff"/><circle cx="60.900" cy="54.800" r="1.200" fill="#fff"/>
${shape('M34.500 68.500C42 72 57 72.500 67.500 66C67 74 60 79.500 51.500 79.500C43 79.500 36 75.500 34.500 68.500Z', '#48163c', INK, 2.2)}
${fill('M41 78C45 74.500 55 74.500 59 77.800C55 80 46 80.200 41 78Z', '#e36a8c')}${fill('M39 70.600L44.600 71.700L42.600 76.500ZM57.500 71L63.300 69L61.800 74.800Z', '#fff8e8')}
${line('M67 63.500C69 64.500 69.800 66 69.500 68', INK, 2.2)}`;
/** 잡혔을 때: 바라던 대로 됐다며 한쪽 눈을 감고 혀를 내민다 */
const BAD_CAUGHT = `${badBlush}
${line('M26 56C30 48.500 41 48.500 45.500 56', INK, 4)}<ellipse cx="64" cy="55" rx="9.300" ry="9.800" fill="url(#g-amber)" stroke="${INK}" stroke-width="2"/><ellipse cx="62.500" cy="56" rx="3.400" ry="4.800" fill="${INK}"/><circle cx="61.200" cy="54" r="1.500" fill="#fff"/>
${line('M55 42.500C61 37.500 69 37.500 75 41.500M27 45C32 41.500 38 41.500 43 44.500', INK, 3.8)}
${shape('M35 68C43 73.500 57 73.500 66 67C65 76 58.500 80.500 50.500 80.500C42.500 80.500 36 76 35 68Z', '#48163c', INK, 2.2)}
${shape('M45.500 75.500C48 72.800 56 72.800 58 75.500C60.500 85 58 90.500 52.500 90.500C47 90.500 44 84 45.500 75.500Z', '#f5859f', INK, 1.9)}${line('M52 77.500V84', '#c4506f', 1.4)}${fill('M39 70.300L44.500 72L41.500 76.500Z', '#fff8e8')}`;

const bad = (face = BAD_FACE) => `
${shape('M16 82H88C90 92 92 98 97 104L84 100L76 108L66 99L56 108L46 100L36 108L28 100L14 105C17 97 16 90 16 82Z', '#321a63', INK)}
${shape(BAD_BODY, 'url(#g-bad)', INK)}
<g clip-path="url(#c-bad)">
  <path d="${BAD_BODY}" fill="url(#g-bad-low)"/>
  ${fill('M79 28C74 44 80 58 75 74C72 86 72 94 72 106H106V20Z', INK, 'opacity=".36"')}
  ${fill('M38 106C33 97 35 88 40 81C40 89 43 94 47 100ZM58 106C55 96 57 88 61 81C61 89 65 93 69 98Z', INK, 'opacity=".42"')}
  ${line('M19.500 60C18 47 22 36 31 30', '#f3e2ff', 4, 'opacity=".85"')}${line('M20.500 69V68.500', '#f3e2ff', 3.4, 'opacity=".75"')}
  ${line('M18 12.500C25 13 30 17 34 22M47 5C45 10 47 15 51 19M80 12.500C73 14 69 17 66 22', '#e2c8ff', 2.4, 'opacity=".8"')}
  ${line('M82.500 48C84 58 82.500 66 83 74', '#b491ea', 1.7, 'opacity=".9"')}
</g>
${line('M55 25L66 33M57 30.500L60 26M61 33.500L64 29.200', INK, 1.8, 'opacity=".85"')}
${shape('M15 71C26 80 40 83 51 83C63 83 77 80 87 71L90 82L82 84L80 92L70 87L63 95L54 89L45 96L37 88L28 93L24 85L13 84Z', '#3b2070', INK, 2)}
${line('M20 78C30 84 41 86.500 51 86.500C62 86.500 74 84 83 78', '#8e69c9', 1.500, 'stroke-dasharray="3.200 3"')}
${face}
${shape('M18 74C11 78 3.500 75 3.500 68L1.500 62L7 64L8.500 58L12.500 62.500L17 60C21 64 22 71 18 74Z', '#a37ade', INK)}${line('M8 68C9 66.500 11 66 13 66.500', '#dcc2fa', 1.7)}
${shape('M84 74C91 78 98.500 75 98.500 68L100.500 62L95 64L93.500 58L89.500 62.500L85 60C81 64 80 71 84 74Z', '#7950bb', INK)}`;

/* ---------- 수수께끼손님 ---------- */

const NAVY = '#1c3049';

const keyhole = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><circle r="13.500" fill="url(#g-brass)" stroke="#5a3a1c" stroke-width="2.600"/><circle r="9.800" fill="none" stroke="#7d4f20" stroke-width="1.200" opacity=".8"/>${line('M-8.500 -7.500C-5.500 -10.500 -1 -11.300 3 -10.700', '#fff9dc', 2)}<path d="M0 -7A4.600 4.600 0 0 1 2.700 .9L4.400 7.500H-4.400L-2.700 .9A4.600 4.600 0 0 1 0 -7Z" fill="${NAVY}"/></g>`;

/** 망토. 안쪽(inside)만 바꿔서 정체를 숨기거나 드러낸다. */
const cloak = (inside: string, front = '') => `
${shape('M14 84H89C91 92 92 98 89 103C84 107 78 105 73 101C68 107 60 107 55 102C49 107 41 107 37 102C31 107 25 106 21 102C16 105 12 102 12 97C12 92 13 88 14 84Z', '#2f4c69', NAVY)}
${shape(CLOAK, 'url(#g-cloak)', NAVY)}
<g clip-path="url(#c-cloak)">
  ${fill('M81 34C77 52 83 68 77 104H106V26Z', NAVY, 'opacity=".34"')}
  ${fill('M27 104C22 94 24 86 29 77C30 87 32 93 36 99ZM71 104C68 94 69 86 73 77C74 87 77 92 82 98Z', NAVY, 'opacity=".36"')}
  ${fill('M17 98C15 90 17 83 20 76C21 85 23 90 26 96ZM62 98C60 91 61 85 62 80C65 87 67 91 69 95Z', '#d5e9f2', 'opacity=".42"')}
  ${line('M10 90C13 93 17 94 20 90.500C25 97 32 96 37 90.500C42 96 50 96 55.500 90.500C61 96 70 96 75 89.500C81 95 88 95 93 89', '#e2b25c', 1.700)}
  ${front ? `${fill(FRONT, NAVY)}<g clip-path="url(#c-front)">${front}</g>${line(FRONT.slice(0, FRONT.indexOf('H')), 'url(#g-brass)', 2.2)}${line('M70 103C66 87 58 78 50 70', 'url(#g-brass)', 2.2)}` : `${line('M50 74C49 84 50 92 51 101', NAVY, 2, 'opacity=".75"')}${line('M52.500 88C52.500 92 53 96 53.500 100', '#d5e9f2', 1.3, 'opacity=".5"')}`}
  ${line('M20 55C22 37 31 23 45 15.500', '#f1fafe', 3.8, 'opacity=".8"')}
  ${line('M45 6C52 5 59 8 64 14M36 6.500C40 5 43 5 46 6.500', '#d5e9f2', 1.9, 'opacity=".75"')}${line('M47 11C52 11.500 56 14 59 18', NAVY, 1.900, 'opacity=".6"')}
</g>
<path d="${HOLE}" fill="url(#g-void)" stroke="${NAVY}" stroke-width="8.400"/><g clip-path="url(#c-hole)">${inside}</g>
<path d="${HOLE}" fill="none" stroke="#a9c8d9" stroke-width="5"/><path d="${HOLE}" fill="none" stroke="url(#g-brass)" stroke-width="2"/>
${keyhole(50, 79, 0.6)}`;

const glimmer = (x: number) => `<circle cx="${x}" cy="51" r="11" fill="url(#g-glow)"/><ellipse cx="${x}" cy="51" rx="4.600" ry="6.200" fill="#fff3bd"/><ellipse cx="${x}" cy="52.500" rx="2.500" ry="3.600" fill="#fffdf0"/>`;
const hidden = () => cloak(`${line('M31 46C32 38 38 31 46 27.500', '#3d587c', 2.4, 'opacity=".7"')}${glimmer(39.500)}${glimmer(60.500)}`);

const SKIN: Record<Kind, string> = { good: '#fbe6ba', bad: '#7a53b8' };
/** 두건 속에 얼굴이 드러난 모습. 끝난 뒤에도 누구의 유령이었는지 알아볼 수 있게 한다. */
const unveiled = (kind: Kind, face: string) =>
  cloak(
    `<path d="${HOLE}" fill="url(#g-${kind})"/>${fill('M20 18H80V44C70 27 38 24 20 46Z', kind === 'good' ? '#c98656' : INK, 'opacity=".35"')}<g transform="translate(12.500 6.500) scale(.75)">${face}</g>`,
    `${fill(FRONT, SKIN[kind])}${fill('M50 70L67 101H54Z', kind === 'good' ? '#c98656' : INK, 'opacity=".3"')}`,
  );

export type Look = Kind | 'hidden' | `their-${Kind}` | `caught-${Kind}` | `their-caught-${Kind}`;

const SHAPES: Record<Look, string> = {
  good: good(),
  bad: bad(),
  hidden: hidden(),
  'their-good': unveiled('good', GOOD_FACE),
  'their-bad': unveiled('bad', BAD_FACE),
  'caught-good': good(GOOD_CAUGHT),
  'caught-bad': bad(BAD_CAUGHT),
  'their-caught-good': unveiled('good', GOOD_CAUGHT),
  'their-caught-bad': unveiled('bad', BAD_CAUGHT),
};

/** 아직 잡히지 않은 자리를 보여 주는 그림자 */
const SHADES = { 'shade-good': GOOD_BODY, 'shade-bad': BAD_BODY };

/** 문서에 한 번만 넣어 두는 원본. 화면에서는 ghost()로 가져다 쓴다. */
export const ghostDefs = () =>
  `<defs>${DEFS}</defs>${Object.entries(SHAPES).map(([look, body]) => `<symbol id="ghost-${look}" viewBox="0 0 100 112" overflow="visible">${body}</symbol>`).join('')}${Object.entries(SHADES).map(([look, d]) => `<symbol id="ghost-${look}" viewBox="0 0 100 112" overflow="visible"><path d="${d}" fill="#b9d0cc" fill-opacity=".16" stroke="#b9d0cc" stroke-opacity=".6" stroke-width="4" stroke-linejoin="round"/></symbol>`).join('')}`;

export const ghost = (look: Look | keyof typeof SHADES, label = '') =>
  `<svg class="ghost" viewBox="0 0 100 112" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><use href="#ghost-${look}"/></svg>`;
