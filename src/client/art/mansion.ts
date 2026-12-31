import { f, seeded, times } from './pencil';

/** 첫 화면의 달밤 저택. 달은 오른쪽 위에 있어 물체의 오른쪽 가장자리가 밝다. */

const rnd = seeded(20);
const range = (a: number, b: number) => a + rnd() * (b - a);

const DEFS = `<defs>
<linearGradient id="m-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101c38"/><stop offset=".45" stop-color="#1f3c62"/><stop offset=".78" stop-color="#3f6d86"/><stop offset="1" stop-color="#7fa39b"/></linearGradient>
<radialGradient id="m-halo"><stop offset="0" stop-color="#fff0bd" stop-opacity=".75"/><stop offset=".35" stop-color="#ffe6a6" stop-opacity=".28"/><stop offset="1" stop-color="#ffe6a6" stop-opacity="0"/></radialGradient>
<radialGradient id="m-moon" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fffdf0"/><stop offset=".6" stop-color="#ffefbd"/><stop offset="1" stop-color="#f3cf87"/></radialGradient>
<linearGradient id="m-wall" x1="0" x2="1"><stop offset="0" stop-color="#33475c"/><stop offset=".7" stop-color="#4b6577"/><stop offset="1" stop-color="#688391"/></linearGradient>
<linearGradient id="m-wall2" x1="0" x2="1"><stop offset="0" stop-color="#2b3d52"/><stop offset="1" stop-color="#4d6878"/></linearGradient>
<linearGradient id="m-roof" x1="0" x2="1"><stop offset="0" stop-color="#26263f"/><stop offset=".65" stop-color="#3f3a5a"/><stop offset="1" stop-color="#6b6480"/></linearGradient>
<radialGradient id="m-lit" cx=".5" cy=".75" r=".85"><stop offset="0" stop-color="#fff0b0"/><stop offset=".5" stop-color="#ffc861"/><stop offset="1" stop-color="#e58a3c"/></radialGradient>
<radialGradient id="m-glow"><stop offset="0" stop-color="#ffcf73" stop-opacity=".55"/><stop offset="1" stop-color="#ffb54f" stop-opacity="0"/></radialGradient>
<linearGradient id="m-door" x1="0" x2="1"><stop offset="0" stop-color="#6b3b2e"/><stop offset="1" stop-color="#a0603f"/></linearGradient>
<linearGradient id="m-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c5450"/><stop offset=".5" stop-color="#1b3a40"/><stop offset="1" stop-color="#132636"/></linearGradient>
<linearGradient id="m-path" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9b97c"/><stop offset=".35" stop-color="#8f8a72"/><stop offset="1" stop-color="#33505a"/></linearGradient>
<linearGradient id="m-fog" x1="0" x2="1"><stop offset="0" stop-color="#cfe3da" stop-opacity="0"/><stop offset=".5" stop-color="#cfe3da" stop-opacity=".42"/><stop offset="1" stop-color="#cfe3da" stop-opacity="0"/></linearGradient>
</defs>`;

const star = (x: number, y: number, r: number) =>
  `<path d="M${f(x)} ${f(y - r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y + r)}Q${f(x)} ${f(y)} ${f(x - r)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y - r)}Z"/>`;

const cloud = (x: number, y: number, s: number, fill: string, light: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-70 14C-84 14 -84 -4 -68 -4C-66 -20 -44 -24 -36 -12C-28 -34 6 -34 12 -14C24 -26 46 -18 44 -4C64 -8 70 14 54 14Z" fill="${fill}"/><path d="M-36 -12C-28 -34 6 -34 12 -14C24 -26 46 -18 44 -4C64 -8 70 14 54 14" fill="none" stroke="${light}" stroke-width="2.5" stroke-linecap="round" opacity=".75"/></g>`;

/** 판자를 이어 붙인 벽 */
function wall(x: number, y: number, w: number, h: number, fill = 'm-wall'): string {
  const rows = Math.floor(h / 9);
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${fill})"/>
  <path d="${times(rows, (i) => `M${x} ${f(y + (i + 1) * 9 + range(-0.6, 0.6))}L${x + w} ${f(y + (i + 1) * 9 + range(-0.8, 0.8))}`)}" stroke="#1d2c40" stroke-width="1.1" opacity=".55"/>
  <path d="${times(rows, (i) => { const at = x + range(6, w - 6); return `M${f(at)} ${y + i * 9 + 1}v8`; })}" stroke="#1d2c40" stroke-width="1" opacity=".5"/>
  <path d="${times(Math.ceil(rows / 2), () => { const a = x + range(w * 0.4, w - 14); return `M${f(a)} ${f(y + 9 * Math.floor(range(0, rows)) + 2)}h${f(range(6, 12))}`; })}" stroke="#a9c6c8" stroke-width="1.2" opacity=".45" stroke-linecap="round"/>
  <path d="M${x + w} ${y}v${h}" stroke="#cfe3d2" stroke-width="1.6" opacity=".7"/>`;
}

let clips = 0;
/** 비늘 기와를 얹은 지붕. points는 닫힌 다각형, box는 기와를 깔 범위 */
function roof(d: string, x: number, y: number, w: number, h: number): string {
  const id = `m-r${clips++}`;
  const rows = Math.ceil(h / 9);
  const tiles = times(rows, (r) => {
    const n = Math.ceil(w / 11) + 1;
    return `<path d="M${f(x - (r % 2) * 5.5)} ${y + r * 9}${times(n, () => 'q5.5 11 11 0')}" fill="none"/>`;
  });
  const missing = times(4, () => `<rect x="${f(x + range(w * 0.2, w * 0.75))}" y="${f(y + 9 * Math.floor(range(rows * 0.4, rows)))}" width="9" height="7" rx="2" fill="#191a2e" opacity=".55"/>`);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="url(#m-roof)"/>
  <g clip-path="url(#${id})"><g stroke="#17182b" stroke-width="1.4" opacity=".75">${tiles}</g>${missing}</g>
  <path d="${d}" fill="none" stroke="#17182b" stroke-width="2.4" stroke-linejoin="round"/>`;
}

interface Pane { lit?: boolean; peek?: string; arch?: boolean; tilt?: number; shutter?: boolean; curtain?: boolean }
function pane(x: number, y: number, w: number, h: number, o: Pane = {}): string {
  const id = `m-w${clips++}`;
  const lit = o.lit !== false;
  const shape = o.arch
    ? `M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z`
    : `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
  const cx = x + w / 2;
  const peek = o.peek ? `<g class="peek"><use href="#ghost-${o.peek}" x="${f(cx - w * 0.42)}" y="${f(y + h - w * 0.82)}" width="${f(w * 0.84)}" height="${f(w * 0.94)}"/></g>` : '';
  const shutter = (sx: number, r: number) =>
    `<g transform="rotate(${r} ${sx} ${y})"><rect x="${sx}" y="${y - 1}" width="${f(w * 0.36)}" height="${h + 2}" fill="#2e5a5c" stroke="#152636" stroke-width="1.3"/><path d="${times(Math.floor(h / 5), (i) => `M${sx + 2} ${y + 3 + i * 5}h${f(w * 0.36 - 4)}`)}" stroke="#6fa39a" stroke-width="1" opacity=".7"/></g>`;
  return `<g ${o.tilt ? `transform="rotate(${o.tilt} ${cx} ${y + h / 2})"` : ''}>
  ${lit ? `<ellipse cx="${cx}" cy="${y + h / 2}" rx="${w * 1.5}" ry="${h * 1.15}" fill="url(#m-glow)"/>` : ''}
  <clipPath id="${id}"><path d="${shape}"/></clipPath>
  <path d="${shape}" fill="${lit ? 'url(#m-lit)' : '#1b2c44'}"/>
  <g clip-path="url(#${id})">${o.curtain ? `<path d="M${x} ${y}h${w}c-${w * 0.2} ${h * 0.12} -${w * 0.36} ${h * 0.3} -${w * 0.4} ${h * 0.5}c-${w * 0.02} -${h * 0.2} -${w * 0.3} -${h * 0.38} -${w * 0.6} -${h * 0.5}Z" fill="#b5573c" opacity=".8"/>` : ''}${peek}
  ${lit ? '' : `<path d="M${x + w * 0.5} ${y}L${x + w} ${y}L${x + w * 0.4} ${y + h}H${x}Z" fill="#7ea6b8" opacity=".28"/>`}</g>
  <path d="M${cx} ${y}V${y + h}M${x} ${f(y + h * 0.52)}H${x + w}" stroke="#2a2438" stroke-width="1.8" ${o.peek ? 'opacity=".55"' : ''}/>
  <path d="${shape}" fill="none" stroke="#2a2438" stroke-width="3.2"/><path d="${shape}" fill="none" stroke="#c9b28a" stroke-width="1.1"/>
  <path d="M${x - 4} ${y + h + 2}h${w + 8}" stroke="#2a2438" stroke-width="5" stroke-linecap="round"/><path d="M${x - 3} ${y + h + 1}h${w + 6}" stroke="#d3c09a" stroke-width="1.8" stroke-linecap="round"/>
  ${o.shutter ? shutter(x - w * 0.36 - 2, 0) + shutter(x + w + 2, 9) : ''}</g>`;
}

const tree = () => `<g transform="translate(-24 0)"><g fill="none" stroke="#14253a" stroke-linecap="round">
  <path d="M26 505C34 460 22 430 34 392C42 366 30 340 44 312" stroke-width="13"/><path d="M34 400C14 380 10 356 -8 346M38 372C58 352 62 334 82 326M42 330C34 304 44 288 38 268M44 318C60 300 62 282 78 272" stroke-width="6.500"/>
  <path d="M10 372C4 356 10 346 4 334M64 342C66 326 76 318 72 306C70 298 62 300 64 306M38 284C28 270 30 258 20 250C14 246 10 252 15 255M66 288C74 288 84 288 90 280C94 274 88 270 86 275" stroke-width="3"/>
  <path d="M34 470C38 440 28 424 40 394" stroke="#5f8793" stroke-width="1.8" opacity=".7"/></g>
  <g fill="#7f6a4d">${[[2, 340], [76, 306], [90, 276], [36, 264], [14, 250], [24, 300], [28, 330]].map(([x, y]) => `<path d="M${x} ${y}q7 -8 11 1q-5 8 -11 -1Z"/>`).join('')}</g>
  <g transform="translate(62 329)"><path d="M-9 8C-13 -8 -8 -16 -8 -20L-3 -16H5L10 -20C10 -14 14 -6 10 8C5 14 -4 14 -9 8Z" fill="#a98a66" stroke="#1c2436" stroke-width="1.600"/><path d="M-5 9C-6 0 7 0 7 9C4 12 -2 12 -5 9Z" fill="#e4cfa2"/><g class="blink"><circle cx="-3.500" cy="-8" r="4.300" fill="#ffe9a8"/><circle cx="5" cy="-8" r="4.300" fill="#ffe9a8"/><circle cx="-3" cy="-8" r="2" fill="#1c2436"/><circle cx="4.500" cy="-8" r="2" fill="#1c2436"/></g><path d="M-.5 -5l1.300 3.500l1.500 -3.500Z" fill="#e08b3c"/></g></g>`.replace(/(\.\d)00/g, '$1');

const fence = () => {
  const post = (x: number, y: number) => `<path d="M${x} ${y}v-40m-3 4l3 -9l3 9" />`;
  const side = (from: number, to: number) => {
    const n = Math.round((to - from) / 13);
    return times(n + 1, (i) => post(from + (i * (to - from)) / n, 545 + (i % 3) * 0.6)) + `<path d="M${from - 4} 516H${to + 4}M${from - 4} 537H${to + 4}"/>`;
  };
  const pillar = (x: number) => `<g stroke="none"><rect x="${x - 9}" y="492" width="18" height="56" fill="#56707a"/><rect x="${x + 4}" y="492" width="5" height="56" fill="#93b0ac"/><path d="M${x - 9} 506h18M${x - 9} 520h18M${x - 9} 534h18M${x - 2} 492v14M${x + 3} 506v14M${x - 3} 520v14" stroke="#24374a" stroke-width="1.3"/><rect x="${x - 12}" y="486" width="24" height="7" rx="2" fill="#6e8a90" stroke="#24374a" stroke-width="1.2"/><ellipse cx="${x}" cy="470" rx="34" ry="30" fill="url(#m-glow)" class="flicker"/><path d="M${x - 6} 485l-2 -17h16l-2 17Z" fill="url(#m-lit)" stroke="#1b2438" stroke-width="1.8"/><path d="M${x - 10} 468h20l-7 -8h-6Z" fill="#1b2438"/></g>`;
  return `<g stroke="#0f1c2e" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round">${side(-4, 132)}${side(268, 404)}${pillar(146)}${pillar(254)}</g>`;
};

const tufts = (n: number, y0: number, y1: number, colors: string[]) =>
  times(n, () => {
    const [x, y, s] = [range(-5, 405), range(y0, y1), range(0.7, 1.5)];
    if (x > 158 && x < 242) return '';
    return `<path transform="translate(${f(x)} ${f(y)}) scale(${f(s)})" d="M-7 0C-6 -5 -8 -8 -10 -10C-5 -9 -3 -5 -2 -2C-2 -8 -1 -12 1 -15C3 -10 2 -5 2 -2C4 -6 7 -9 10 -9C7 -6 7 -3 7 0Z" fill="${colors[Math.floor(rnd() * colors.length)]}"/>`;
  });

const house = () => `
<!-- 굴뚝과 오른쪽 날개 -->
<g transform="rotate(2.5 306 270)"><rect x="296" y="236" width="22" height="66" fill="#5c5261"/><rect x="311" y="236" width="7" height="66" fill="#9a8f8b"/><path d="M296 248h22M296 260h22M296 272h22M306 236v12M302 248v12M309 260v12" stroke="#2a2438" stroke-width="1.300"/><rect x="292" y="230" width="30" height="8" rx="2" fill="#7b6e73" stroke="#2a2438" stroke-width="1.600"/></g>
${wall(248, 352, 104, 140, 'm-wall2')}
${roof('M238 356C252 330 262 300 268 286L334 284C340 304 352 330 366 354Z', 238, 284, 130, 74)}
<path d="M334 284C340 304 352 330 366 354" fill="none" stroke="#e8e6c8" stroke-width="1.800" opacity=".8"/>
<g><path d="M284 340V318L302 298L320 318V340Z" fill="#435c70" stroke="#17182b" stroke-width="2"/><path d="M278 322L302 294L326 320" fill="none" stroke="#26263f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M303 294L326 319" stroke="#cfcdb8" stroke-width="1.400"/></g>
${pane(293, 315, 18, 20, { arch: true })}
${pane(268, 378, 25, 38, { peek: 'hidden', shutter: true })}
${pane(316, 378, 25, 38, { lit: false, shutter: true, tilt: 1.5 })}
${pane(270, 440, 22, 30, { curtain: true })}${pane(318, 440, 22, 30, { curtain: true })}
<!-- 왼쪽 탑 -->
<g transform="rotate(-2.200 96 480)">
${wall(66, 262, 66, 232, 'm-wall2')}
<path d="M58 264h82l-6 10H64Z" fill="#574f63" stroke="#17182b" stroke-width="2"/>
${roof('M52 266C74 244 86 206 93 158C95 146 99 146 101 158C108 206 122 242 146 266Z', 52, 150, 96, 118)}
<path d="M101 158C108 206 122 242 146 266" fill="none" stroke="#e8e6c8" stroke-width="2" opacity=".85"/>
<path d="M97 150V126M97 128l16 5l-16 7" fill="#b5573c" stroke="#17182b" stroke-width="2" stroke-linejoin="round"/><circle cx="97" cy="150" r="3.500" fill="#d9a552" stroke="#17182b" stroke-width="1.300"/>
${pane(83, 290, 32, 48, { arch: true, peek: 'good' })}
${pane(88, 372, 22, 34, { arch: true, lit: false })}
<path d="M66 354h66" stroke="#24374a" stroke-width="5"/><path d="M66 352h66" stroke="#8aa5a8" stroke-width="1.500"/>
</g>
<!-- 본채 -->
${wall(120, 330, 146, 164)}
<path d="M120 330L193 226L266 330Z" fill="url(#m-wall)"/>
<path d="M130 316H256M142 299H244M154 282H232M166 265H220" stroke="#1d2c40" stroke-width="1.100" opacity=".5"/>
<path d="M104 340L193 212L282 340L268 344L193 238L118 344Z" fill="url(#m-roof)" stroke="#17182b" stroke-width="2.400" stroke-linejoin="round"/>
<path d="M194 213L282 339" stroke="#f0ecd0" stroke-width="2.200"/>
<path d="M112 339L193 224L274 339" fill="none" stroke="#17182b" stroke-width="1.200" opacity=".7"/>
<path d="M193 214V190" stroke="#17182b" stroke-width="3" stroke-linecap="round"/><path d="M193 188c7 1 11 -6 6 -11c1 7 -7 5 -6 11Z" fill="#ffe3a0"/>
<circle cx="193" cy="278" r="19" fill="#2a2438"/><circle cx="193" cy="278" r="16" fill="url(#m-lit)"/><path d="M193 262v32M177 278h32M182 267l22 22M204 267l-22 22" stroke="#2a2438" stroke-width="1.500"/><circle cx="193" cy="278" r="5" fill="#ffdf8d" stroke="#2a2438" stroke-width="1.500"/><circle cx="193" cy="278" r="18.500" fill="none" stroke="#c9b28a" stroke-width="1.200"/>
<path d="M116 342H270" stroke="#17182b" stroke-width="7"/><path d="M116 340H270" stroke="#9db4b0" stroke-width="1.600"/>
${pane(134, 358, 30, 46, { peek: 'bad', shutter: true, tilt: -1.5 })}
${pane(222, 358, 30, 46, { curtain: true, shutter: true })}
<!-- 현관 -->
<path d="M150 440L193 410L236 440Z" fill="url(#m-roof)" stroke="#17182b" stroke-width="2.200" stroke-linejoin="round"/><path d="M194 411L236 439" stroke="#e8e6c8" stroke-width="1.600"/>
<rect x="158" y="440" width="7" height="54" fill="#8ba3a5" stroke="#1d2c40" stroke-width="1.300"/><rect x="221" y="440" width="7" height="54" fill="#b9ccc2" stroke="#1d2c40" stroke-width="1.300"/>
<ellipse cx="193" cy="470" rx="52" ry="46" fill="url(#m-glow)"/>
<path d="M174 494V462A19 19 0 0 1 212 462V494Z" fill="url(#m-door)" stroke="#2a1a24" stroke-width="2.600"/>
<path d="M181 494V461A12 12 0 0 1 193 449V494M199 494V452" fill="none" stroke="#4a2722" stroke-width="1.300"/><path d="M184 462a9 9 0 0 1 18 0Z" fill="url(#m-lit)" stroke="#2a1a24" stroke-width="1.500"/><circle cx="205" cy="476" r="2.300" fill="#ffd87f"/>
<path d="M165 494h56v6h-56ZM159 500h68v7h-68ZM152 507h82v8h-82Z" fill="#7d8f8d" stroke="#1d2c40" stroke-width="1.400"/><path d="M166 495h54M160 501.500h66M153 508.500h80" stroke="#e9d9a5" stroke-width="1.300" opacity=".8"/>
<!-- 담쟁이 -->
<path d="M126 494C120 460 134 440 124 412C118 392 130 380 126 362" fill="none" stroke="#2b5a4b" stroke-width="2.500"/>
<g fill="#4f8a66">${times(17, (i) => `<path transform="translate(${f(125 + Math.sin(i * 1.3) * 5)} ${492 - i * 8}) rotate(${i % 2 ? 30 : -150})" d="M0 0C3 -6 11 -6 12 0C9 5 3 5 0 0Z"/>`)}</g>`.replace(/(\.\d)00/g, '$1');

/** 아래쪽을 맞춰 자르므로, 짧은 화면에서는 하늘이 줄어든다. */
export const mansion = () => `<svg class="mansion" viewBox="0 0 400 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${DEFS}
<rect y="-400" width="400" height="401" fill="#101c38"/><rect width="400" height="600" fill="url(#m-sky)"/>
<g fill="#fff3cf">${times(46, () => star(range(4, 396), range(6, 300), range(0.8, 2.6)))}</g><g fill="#fff8de" class="twinkle">${times(9, () => star(range(10, 390), range(10, 230), range(3, 5)))}</g>
<circle cx="312" cy="142" r="150" fill="url(#m-halo)"/><circle cx="312" cy="142" r="60" fill="url(#m-moon)"/>
<g fill="#e9c989" opacity=".5" transform="translate(16 -26)"><ellipse cx="276" cy="150" rx="13" ry="11"/><ellipse cx="314" cy="184" rx="17" ry="14"/><ellipse cx="318" cy="142" rx="7" ry="6"/><ellipse cx="282" cy="194" rx="8" ry="6"/><ellipse cx="258" cy="176" rx="5" ry="6"/></g>
<g class="drift">${cloud(336, 186, 0.95, '#3d6482', '#dfe6c8')}${cloud(40, 262, 0.8, '#2f5475', '#87aab6')}</g>
<path d="M0 452C40 420 84 436 120 424C170 404 214 430 262 418C312 402 350 424 400 408V600H0Z" fill="#33616f"/>
<path d="M0 478C50 456 90 470 140 462C220 448 300 476 400 446V600H0Z" fill="#264f58"/>
<g fill="#1f434f">${times(15, (i) => { const x = i * 29 + range(-8, 8); const h = range(26, 52); return `<path d="M${f(x)} 474l-13 0l8 -${f(h * 0.4)}h-5l7 -${f(h * 0.32)}h-4l7 -${f(h * 0.4)}l7 ${f(h * 0.4)}h-4l7 ${f(h * 0.32)}h-5l8 ${f(h * 0.4)}Z"/>`; })}</g>
<g transform="translate(32 94) scale(.82)" class="smoke" fill="none" stroke="#c7d8d4" stroke-linecap="round" opacity=".5"><path d="M309 226C300 212 318 204 308 190C300 178 314 170 308 158" stroke-width="7"/></g>
<g transform="translate(34.700 92.200) scale(.82)">${house()}</g>
<path d="M-10 506C60 488 130 498 200 500C270 498 340 486 410 504V600H-10Z" fill="url(#m-ground)"/>
<path d="M163 512C168 536 150 560 120 604H284C250 560 232 536 233 512Z" fill="url(#m-path)"/>
<g fill="#2c4a55" opacity=".5">${times(24, (i) => { const y = 520 + i * 3.4; const half = 26 + (y - 515) * 0.75; return `<ellipse cx="${f(198 + range(-half, half))}" cy="${f(y)}" rx="${f(4 + i * 0.32)}" ry="${f(1.6 + i * 0.1)}"/>`; })}</g>
<path class="fog" d="M-60 500C40 484 90 512 200 500C300 488 380 512 470 496V514C380 526 300 506 200 518C90 526 40 502 -60 518Z" fill="url(#m-fog)"/>
${tufts(26, 512, 535, ['#3d7363', '#33665e'])}${tree()}${fence()}
<path d="M-10 556C60 546 100 556 134 566C140 580 130 592 120 604H-10ZM410 554C340 546 300 556 266 566C262 580 274 592 284 604H410Z" fill="#17303b"/>
${tufts(34, 556, 600, ['#24494c', '#1d3c45', '#2f5b57'])}
<g transform="translate(330 574)"><path d="M-4 0C-3 -8 -3 -10 -4 -14H4C3 -10 3 -8 4 0Z" fill="#ecdcb4"/><path d="M-13 -12C-12 -26 12 -26 13 -12C6 -9 -6 -9 -13 -12Z" fill="#c4604a" stroke="#3a1f26" stroke-width="1.400"/><circle cx="-4" cy="-17" r="2.400" fill="#ffe7bd"/><circle cx="5" cy="-15" r="1.800" fill="#ffe7bd"/></g>
<g transform="translate(348 580) scale(.7)"><path d="M-4 0C-3 -8 -3 -10 -4 -14H4C3 -10 3 -8 4 0Z" fill="#ecdcb4"/><path d="M-13 -12C-12 -26 12 -26 13 -12C6 -9 -6 -9 -13 -12Z" fill="#d07a4e" stroke="#3a1f26" stroke-width="1.400"/><circle cx="1" cy="-18" r="2.400" fill="#ffe7bd"/></g>
</svg>`.replace(/(\.\d)00\b/g, '$1');
