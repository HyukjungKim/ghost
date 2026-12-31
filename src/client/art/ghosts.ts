import type { Kind } from '../../shared/protocol';

/**
 * 유령 그림. 모두 100x112 칸에 그린다. 고풍스러운 동화책 삽화처럼 긴 실루엣, 가라앉은 색, 작은 표정으로 그린다.
 * 굵은 테두리나 과장된 표정 대신 옷 주름과 빛으로 모양을 드러낸다.
 * - 달빛손님: 상아빛 옷자락, 어깨에 두른 베일과 가느다란 초승달 장식
 * - 심술그림자: 휘어진 뿔, 해진 망토, 가늘게 빛나는 호박색 눈
 * - 수수께끼손님: 두건을 깊이 눌러쓴 망토. 캄캄한 속에서 두 눈만 희미하게 빛난다. 누구의 것이든 똑같다.
 *   정체가 드러나면 두건 안에 얼굴이 보이고 망토 앞이 열린다.
 */
const GOOD_BODY =
  'M48 9.500C57 10 64 8 66.500 3C67.700 .3 66.500 -2 63.800 -2.800C71 -5.500 77.500 .5 76 8.500C75.300 13 73 16.500 70.300 19.500C73 24.500 74 29.500 73.700 35C73 45 76 52 80 62C85 74 85 87 93 98C86 102 78 100 73 95C69 104 60 106 53.500 99C48 107 38 106 33.500 99C27 105 17 104 9 100C17 89 17 75 21 62C25 51 28 45 28 35C28 20 36 9.300 48 9.500Z';
const BAD_BODY =
  'M33 23C25 18 21 9 23 -2C29 6 37 10 45 11.500C49 10.800 53 10.800 57 11.500C65 9 73 4 78 -4C81 8 77 18 69 24C72 28 73 33 73 38C73 47 77 55 81 65C85 77 86 88 94 101L81 96L76 107L65 98L57 110L48 99L38 109L31 98L20 106L20 97L7 101C16 89 17 77 20 65C24 54 28 48 28 38C28 32 30 27 33 23Z';
const CLOAK =
  'M45 3C40 1 35 2 31 5C33 -3 43 -7 53 -3C67 2 76 17 78 35C79 47 82 56 85 67C89 80 88 90 95 99C88 104 80 102 75 96C70 104 61 105 55 98C49 106 40 105 35 98C29 105 20 104 15 99C12 101 8 101 5 99C13 88 13 77 16 66C20 53 21 46 23 34C26 20 34 8 45 3Z';
/** 두건의 얼굴 구멍 */
const HOLE = 'M48 16C60 20 69 30 69 42C69 54 60 61.500 50 61.500C40 61.500 31 54 31 42C31 31 37 21 48 16Z';
const FRONT = 'M50 63C44 74 37 88 33 106H69C64 88 56 74 50 63Z';
const SHAWL = 'M27.500 42C35 53 43 57.500 51 57.500C59 57.500 67 53 73.500 42C78 47 81 53 82.500 60C73 70 62 74 51 74C39 74 28 70 18.500 60C20 53 23 47 27.500 42Z';

const DEFS = `
<linearGradient id="g-good" x1=".25" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fffdf4"/><stop offset=".4" stop-color="#f7ecd3"/><stop offset=".72" stop-color="#dfcbb2"/><stop offset="1" stop-color="#a998a8" stop-opacity=".78"/></linearGradient>
<linearGradient id="g-veil" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset=".55" stop-color="#ecdcc4"/><stop offset="1" stop-color="#c3a995"/></linearGradient>
<linearGradient id="g-bad" x1=".25" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#b09bd6"/><stop offset=".36" stop-color="#8069b2"/><stop offset=".7" stop-color="#54418a"/><stop offset="1" stop-color="#2a1f49" stop-opacity=".88"/></linearGradient>
<linearGradient id="g-rag" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#665099"/><stop offset=".6" stop-color="#402f69"/><stop offset="1" stop-color="#211638"/></linearGradient>
<linearGradient id="g-cloak" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#c9dae0"/><stop offset=".36" stop-color="#93adba"/><stop offset=".72" stop-color="#5f7d90"/><stop offset="1" stop-color="#3c566b"/></linearGradient>
<radialGradient id="g-void" cx=".5" cy=".6" r=".65"><stop offset="0" stop-color="#22324a"/><stop offset="1" stop-color="#0a111f"/></radialGradient>
<radialGradient id="g-glow"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".6"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
<linearGradient id="g-amber" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0a84e"/><stop offset="1" stop-color="#ffeaa6"/></linearGradient>
<linearGradient id="g-brass" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#f4dfac"/><stop offset=".5" stop-color="#c79a55"/><stop offset="1" stop-color="#7f5a30"/></linearGradient>
<clipPath id="c-good"><path d="${GOOD_BODY}"/></clipPath><clipPath id="c-bad"><path d="${BAD_BODY}"/></clipPath><clipPath id="c-cloak"><path d="${CLOAK}"/></clipPath><clipPath id="c-hole"><path d="${HOLE}"/></clipPath><clipPath id="c-shawl"><path d="${SHAWL}"/></clipPath><clipPath id="c-front"><path d="${FRONT}"/></clipPath>`;

const line = (d: string, color: string, width: number, opacity = 1) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
const fill = (d: string, color: string, opacity = 1) => `<path d="${d}" fill="${color}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
const shape = (d: string, color: string, stroke: string, width = 1.5) => `<path d="${d}" fill="${color}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
const oval = (x: number, y: number, rx: number, ry: number, color: string, opacity = 1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;

/** 아래로 흐르는 옷 주름. 어두운 골과 밝은 등을 번갈아 둔다. */
const FOLDS = 'M34 100C29 90 33 78 38 66C38 80 40 91 46 102ZM54 101C54 88 53 78 55 68C59 80 62 90 67 99ZM74 97C71 85 69 76 67 66C74 75 79 86 86 100Z';
const RIDGES = 'M23 98C24 86 27 76 31 66M50 98C49 88 48 80 48 72M71 96C69 88 66 80 63 72';
/** 오른쪽 그늘 */
const SHADE = 'M62 8C70 22 66 34 69 46C73 62 73 82 80 104H104V-6H74Z';

/** 작은 판에서도 표정이 읽히도록 얼굴을 조금 키운다. */
const near = (face: string) => `<g transform="translate(-6.600 -5) scale(1.130)">${face}</g>`;

/* ---------- 달빛손님 ---------- */

const UMBER = '#40303a';
const GOOD_LINE = '#6e5449';

const goodBlush = `${oval(37, 42.5, 4.2, 2.4, '#e39a86', 0.42)}${oval(64, 42.5, 4.2, 2.4, '#e39a86', 0.42)}`;
const GOOD_FACE = `${goodBlush}${oval(42.5, 35.5, 3.1, 4.6, UMBER)}${oval(59, 35.5, 3.1, 4.6, UMBER)}${oval(41.6, 33.7, 1, 1.4, '#fff')}${oval(58.1, 33.7, 1, 1.4, '#fff')}
${line('M47.300 43.500C49 45.700 52.500 45.700 54.200 43.500', UMBER, 1.7)}`;
/** 잡혔을 때: 눈을 내리깔고 눈물 한 방울 */
const GOOD_CAUGHT = `${goodBlush}${line('M38.800 35.500C40.500 38.700 44.500 38.700 46.200 35.500M55.300 35.500C57 38.700 61 38.700 62.700 35.500', UMBER, 1.9)}${line('M38 29.500C40 27.300 43 26.700 45 27M63.500 29.500C61.500 27.300 58.500 26.700 56.500 27', UMBER, 1.4, 0.8)}
${line('M48 45.800C49.500 44 52 44 53.500 45.800', UMBER, 1.7)}${shape('M61.500 40C63.800 43.500 64.300 46.500 62 47C59.500 47 59.700 43.500 61.500 40Z', '#b9dcea', '#64899c', 0.9)}`;

const good = (face = GOOD_FACE) => `
${shape('M19 84H84C87 92 87 100 84 105C79 109 73 106 69 102C64 109 56 109 51 104C45 109 37 108 33 103C28 108 21 107 17 103C15 98 16 91 19 84Z', '#86727c', GOOD_LINE, 1.2)}
${shape(GOOD_BODY, 'url(#g-good)', GOOD_LINE)}
<g clip-path="url(#c-good)">${fill(SHADE, '#9b7d79', 0.3)}${fill(FOLDS, '#8d7078', 0.34)}${line(RIDGES, '#fffaf0', 2, 0.6)}
  ${line('M30.500 34C30.500 21 37 12.500 47 11.500', '#fff', 2.4, 0.95)}${line('M66 11C70.500 8.500 72.300 4.500 71 .5', '#fff', 1.500, 0.8)}</g>
${shape(SHAWL, 'url(#g-veil)', GOOD_LINE, 1.3)}
<g clip-path="url(#c-shawl)">${fill('M60 52C66 56 70 62 70 74H90V40Z', '#9b7d79', 0.28)}${line('M25 50C33 61 42 65 50 65.500M22 56C30 65.500 39 69.500 46 70M78 50C71 60 63 64.500 56 65.500', '#a98d7d', 1.2, 0.7)}${line('M27 45.500C35 56 43 60.500 51 60.500', '#fff', 1.500, 0.85)}</g>
${line('M19.500 61C29 70.500 39.500 73 51 73C62 73 72.500 70 81.500 60.800', 'url(#g-brass)', 1.300)}
<path d="M55.500 56.800A7 7 0 1 0 57.500 67.800A6 6 0 0 1 55.500 56.800Z" fill="url(#g-brass)" stroke="#6b4a28" stroke-width=".9"/>${line('M46.500 65C45.700 62 46.700 59.500 48.700 58', '#fff6dc', 0.9)}
${near(face)}`;

/* ---------- 심술그림자 ---------- */

const INK = '#1c1231';

const almond = (d: string) => `${shape(d, 'url(#g-amber)', INK, 1.2)}`;
const RIGHT_EYE = 'M65.500 32.500C60.500 32.300 56 34.500 54 39.300C59.500 41.500 65 39.500 65.500 32.500Z';
const BAD_FACE = `${oval(43, 37, 8, 7, 'url(#g-glow)', 0.7)}${oval(59, 37, 8, 7, 'url(#g-glow)', 0.7)}${almond('M36 32.500C41 32.300 45.500 34.500 47.500 39.300C42 41.500 36.500 39.500 36 32.500Z')}${almond(RIGHT_EYE)}
${oval(42.500, 36.800, 1.200, 2.300, INK)}${oval(59, 36.800, 1.200, 2.300, INK)}
${line('M42.500 46.800C47.500 50.300 55 49.800 60 44.800', INK, 1.8)}${fill('M54.500 48.600L57.800 47.200L56.800 51.300Z', '#f4ead8')}`;
/** 잡혔을 때: 바라던 대로 됐다는 눈짓과 웃음 */
const BAD_CAUGHT = `${oval(59, 37, 9, 8, 'url(#g-glow)', 0.7)}${line('M36.500 37.500C39 33.800 44 33.800 46.800 37.500', INK, 2)}${almond(RIGHT_EYE)}${oval(59, 36.800, 1.200, 2.300, INK)}${line('M55 29.500C58.500 27 63 26.800 66.500 28.500', INK, 1.4, 0.8)}
${shape('M40.500 44.500C47 48 55.500 47.500 62 43C61 50.500 56 53.500 51 53.300C45.500 53.300 41.500 50 40.500 44.500Z', '#3a1530', INK, 1.3)}${fill('M43.800 46.300L47.300 47.300L45.500 50.200ZM55.500 46.800L59 45L58 49Z', '#f4ead8')}`;

const RAG = 'M27.500 44C35 55 43 59 51 59C59 59 67 55 73.500 44C79 49 82 56 84 64L77.500 66.500L77 73.500L68.500 71L63.500 79L55.500 73.500L48.500 81.500L42 73.500L34 78.500L30.500 70L22 71.500L23 65L16 64C19 56 23 49 27.500 44Z';
const bad = (face = BAD_FACE) => `
${shape('M18 85H86C89 94 91 101 96 108L83 104L74 112L64 105L54 113L45 105L35 112L27 104L12 109C16 101 17 93 18 85Z', '#1d1434', INK, 1.2)}
${shape(BAD_BODY, 'url(#g-bad)', INK)}
<g clip-path="url(#c-bad)">${fill(SHADE, INK, 0.34)}${fill(FOLDS, INK, 0.42)}${line(RIDGES, '#a996d0', 1.700, 0.5)}
  ${line('M30.500 38C30.500 30 32.500 25 37 21M24.500 3C26 10 30 15 35.500 18.500', '#dccff2', 2, 0.8)}${line('M76 1.500C73.500 8 69.500 12 64 14.500', '#dccff2', 1.600, 0.7)}${line('M71.300 32C72 45 76 54 79 64C82 75 83 84 87 94', '#a58fd0', 1.300, 0.7)}</g>
${shape(RAG, 'url(#g-rag)', INK, 1.3)}
${line('M27.500 47C35 58 43 62 51 62C59 62 67 58 73.500 47.500', '#8e78bb', 1.300, 0.75)}${line('M29 58L31.500 66M41 64L42 70M62 63.500L63 72M73 58L72.500 65', '#120b22', 1.200, 0.7)}
<circle cx="51" cy="62" r="4.300" fill="#a9a3b8" stroke="${INK}" stroke-width="1.100"/><path d="M48.700 61.500C49.300 59.800 50.500 59.300 51.800 59.500" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>${line('M44.500 67.500L58 56.500', '#c9c4d6', 1.300)}
${near(face)}`;

/* ---------- 수수께끼손님 ---------- */

const NAVY = '#1b2b3d';

const clasp = `<circle cx="50" cy="66" r="6.200" fill="url(#g-brass)" stroke="#51391f" stroke-width="1.200"/><circle cx="50" cy="66" r="4.500" fill="none" stroke="#7a5830" stroke-width=".7"/>${line('M45.800 63.500C46.800 61.700 48.500 60.900 50.300 61', '#fff3d3', 0.9)}<path d="M50 62.800A2 2 0 0 1 51.200 66.300L51.900 69.300H48.100L48.800 66.300A2 2 0 0 1 50 62.800Z" fill="${NAVY}"/>`;

/** 망토. 안쪽(inside)만 바꿔서 정체를 숨기거나 드러낸다. */
const cloak = (inside: string, front = '') => `
${shape('M15 86H89C92 94 93 101 90 106C85 110 78 108 73 104C68 110 60 110 55 105C49 110 41 110 36 105C30 110 23 109 19 105C14 108 10 105 10 100C11 95 13 90 15 86Z', '#223749', NAVY, 1.2)}
${shape(CLOAK, 'url(#g-cloak)', NAVY)}
<g clip-path="url(#c-cloak)">${fill('M66 6C76 24 73 42 75 56C78 74 77 90 84 106H106V-6Z', NAVY, 0.32)}
  ${fill('M27 102C22 90 25 78 31 66C31 80 33 92 39 102ZM70 100C67 88 66 78 66 66C73 76 77 88 83 101Z', NAVY, 0.36)}${line('M17 96C18 86 21 76 25 65M43 98C42 88 43 80 45 73M61 97C61 88 59 80 57 73', '#dfeaee', 1.700, 0.45)}
  ${line('M25.500 36C28 22 35 11 46 6', '#f4fafb', 2.400, 0.8)}${line('M43 -1.500C49 -3 56 -.5 61 4.500', '#eef6f8', 1.300, 0.7)}${line('M46 3.500C52 5 57 8 60 12.500M27 55C24 62 22 69 21 76', NAVY, 1.200, 0.45)}
  ${line('M4 95C9 97.500 13 97 16.500 94C22 100 30 100 35.500 93.500C41 100.500 49 100.500 55 93.500C61 100 69 100 75 92C80 97.500 87 98.500 94 95', 'url(#g-brass)', 1.300)}
  ${front ? `<g clip-path="url(#c-front)">${front}</g>${line('M50 63C44 74 37 88 33 106M50 63C56 74 64 88 69 106', 'url(#g-brass)', 1.600)}` : line('M50 66C49 78 50 90 51.500 102', NAVY, 1.300, 0.7)}</g>
<path d="${HOLE}" fill="url(#g-void)" stroke="${NAVY}" stroke-width="5.600"/><g clip-path="url(#c-hole)">${inside}</g>
<path d="${HOLE}" fill="none" stroke="#b9ced6" stroke-width="3.200"/><path d="${HOLE}" fill="none" stroke="url(#g-brass)" stroke-width="1.200"/>${clasp}`;

const glimmer = (x: number) => `${oval(x, 41, 8.500, 8.500, 'url(#g-glow)')}${oval(x, 41, 2.500, 3.800, '#fff0c4')}`;
const hidden = () => cloak(`${line('M35.500 40C36.500 32 41 25.500 48 22', '#4b6078', 1.500, 0.6)}${glimmer(42)}${glimmer(58.500)}`);

/** 두건 속에 얼굴이 드러난 모습. 끝난 뒤에도 누구의 유령이었는지 알아볼 수 있게 한다. */
const unveiled = (kind: Kind, face: string) => {
  const [skin, dark] = kind === 'good' ? ['#f0e2ca', '#9b7d79'] : ['#6a5597', INK];
  return cloak(
    `<path d="${HOLE}" fill="url(#g-${kind})"/>${fill('M28 12H72V38C66 26 38 22 28 40Z', dark, 0.4)}<g transform="translate(-.5 5.500)">${near(face)}</g>`,
    `${fill(FRONT, skin)}${fill('M52 63C55 78 56 92 57 106H72ZM44 78C43 88 43 97 44 106H38Z', dark, 0.32)}`,
  );
};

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
