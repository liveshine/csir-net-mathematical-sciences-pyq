import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'public/assets-hd');

const THEME = {
  bg: '#ffffff',
  surface: '#f7f8fc',
  accentTint: '#eef2ff',
  accentSoft: 'rgba(52, 91, 232, 0.11)',
  waterFill: '#dbe7ff',
  waterStroke: '#345be8',
  ink: '#172033',
  secondary: '#4a566d',
  muted: '#778196',
  line: '#dde3ef',
  grid: '#edf0f7',
  accent: '#345be8',
  fontSans: "'DM Sans', 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  fontMath: "Georgia, 'Times New Roman', serif",
};

function wrapSvg(width, height, title, body) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${title}">
  <title>${title}</title>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="12" fill="${THEME.bg}" stroke="${THEME.line}" stroke-width="1.5" />
${body}
</svg>
`;
}

// 1. Q003: Time vs Speed data table
function makeQ003Stem01() {
  const w = 360;
  const h = 364;
  const x0 = 24;
  const y0 = 20;
  const tableW = w - 48;
  const colSplit = x0 + tableW * 0.5;
  const headerH = 68;
  const rowH = 36;
  const rows = [
    ['1', '1.5'],
    ['2', '3.0'],
    ['3.', '4.5'],
    ['.', '.'],
    ['.', '.'],
    ['24', '36.0'],
    ['25', '37.5'],
  ];
  const tableH = headerH + rows.length * rowH;

  const rowLines = rows.map(([t, s], idx) => {
    const ry = y0 + headerH + idx * rowH;
    const fill = idx % 2 === 1 ? THEME.surface : THEME.bg;
    const isDot = t === '.';
    return `  <rect x="${x0}" y="${ry}" width="${tableW}" height="${rowH}" fill="${fill}" />
  <line x1="${x0}" y1="${ry}" x2="${x0 + tableW}" y2="${ry}" stroke="${THEME.line}" stroke-width="1.2" />
  <text x="${x0 + 18}" y="${ry + 23}" font-family="${THEME.fontSans}" font-size="${isDot ? 18 : 15}" font-weight="${isDot ? 700 : 500}" fill="${THEME.ink}">${t}</text>
  <text x="${x0 + tableW - 18}" y="${ry + 23}" text-anchor="end" font-family="${THEME.fontSans}" font-size="${isDot ? 18 : 15}" font-weight="${isDot ? 700 : 600}" fill="${isDot ? THEME.ink : THEME.accent}">${s}</text>`;
  }).join('\n');

  return wrapSvg(w, h, 'Time (minutes) vs Speed (m/sec) data table', `
  <defs>
    <clipPath id="q3-clip">
      <rect x="${x0}" y="${y0}" width="${tableW}" height="${tableH}" rx="8" />
    </clipPath>
  </defs>
  <g clip-path="url(#q3-clip)">
    <rect x="${x0}" y="${y0}" width="${tableW}" height="${headerH}" fill="${THEME.accentTint}" />
${rowLines}
    <line x1="${colSplit}" y1="${y0}" x2="${colSplit}" y2="${y0 + tableH}" stroke="${THEME.line}" stroke-width="1.2" />
  </g>
  <rect x="${x0}" y="${y0}" width="${tableW}" height="${tableH}" rx="8" fill="none" stroke="${THEME.secondary}" stroke-width="1.4" />
  <text x="${x0 + 18}" y="${y0 + 28}" font-family="${THEME.fontSans}" font-size="15" font-weight="700" fill="${THEME.ink}">Time</text>
  <text x="${x0 + 18}" y="${y0 + 49}" font-family="${THEME.fontSans}" font-size="13.5" font-weight="500" fill="${THEME.secondary}">(minutes)</text>
  <text x="${x0 + tableW - 18}" y="${y0 + 28}" text-anchor="end" font-family="${THEME.fontSans}" font-size="15" font-weight="700" fill="${THEME.ink}">Speed</text>
  <text x="${x0 + tableW - 18}" y="${y0 + 49}" text-anchor="end" font-family="${THEME.fontSans}" font-size="13.5" font-weight="500" fill="${THEME.secondary}">(m/sec)</text>
`);
}

// Helper for Q004 waveform plots
function makeQ004Waveform({ labelSub, title, paths, fills = [] }) {
  const w = 380;
  const h = 210;
  const axX = 76;
  const axY = 108;
  const axTop = 26;
  const axBot = 188;
  const axRight = 352;

  const fillEls = fills.map((d) => `  <path d="${d}" fill="${THEME.accentSoft}" />`).join('\n');
  const strokeEls = paths.map((d) => `  <path d="${d}" fill="none" stroke="${THEME.accent}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />`).join('\n');

  return wrapSvg(w, h, title, `
  <line x1="${axX}" y1="${axTop + 26}" x2="${axRight}" y2="${axTop + 26}" stroke="${THEME.grid}" stroke-width="1" stroke-dasharray="4 4" />
  <line x1="${axX}" y1="${axBot - 24}" x2="${axRight}" y2="${axBot - 24}" stroke="${THEME.grid}" stroke-width="1" stroke-dasharray="4 4" />
  ${fillEls}
  <line x1="${axX}" y1="${axTop}" x2="${axX}" y2="${axBot}" stroke="${THEME.ink}" stroke-width="2" stroke-linecap="round" />
  <line x1="${axX}" y1="${axY}" x2="${axRight}" y2="${axY}" stroke="${THEME.ink}" stroke-width="2" stroke-linecap="round" />
  ${strokeEls}
  <text transform="translate(46, ${axY + 18}) rotate(-90)" text-anchor="middle" font-family="${THEME.fontMath}" font-size="17" font-style="italic" font-weight="700" fill="${THEME.ink}">V<tspan font-family="${THEME.fontSans}" font-style="normal" font-weight="600" font-size="12" dy="4">${labelSub}</tspan></text>
`);
}

// 2. Q004-STEM-01: Half-wave positive pulses (V_input)
function makeQ004Stem01() {
  const y0 = 108;
  const arch1 = `M 76 ${y0} C 94 36, 152 36, 170 ${y0}`;
  const flatMid = `M 170 ${y0} L 250 ${y0}`;
  const arch2 = `M 250 ${y0} C 268 36, 326 36, 344 ${y0}`;
  return makeQ004Waveform({
    labelSub: 'input',
    title: 'Input waveform V_input showing positive half-sine pulses',
    fills: [`${arch1} Z`, `${arch2} Z`],
    paths: [arch1, flatMid, arch2],
  });
}

// 3. Q004-STEM-02: Diode & Resistor Circuit
function makeQ004Stem02() {
  const w = 400;
  const h = 230;
  return wrapSvg(w, h, 'Diode and resistor circuit diagram with V_input and V_output', `
  <!-- Wires -->
  <line x1="74" y1="54" x2="162" y2="54" stroke="${THEME.ink}" stroke-width="2.4" stroke-linecap="round" />
  <line x1="212" y1="54" x2="296" y2="54" stroke="${THEME.ink}" stroke-width="2.4" stroke-linecap="round" />
  <line x1="74" y1="184" x2="296" y2="184" stroke="${THEME.ink}" stroke-width="2.4" stroke-linecap="round" />
  <line x1="296" y1="54" x2="296" y2="82" stroke="${THEME.ink}" stroke-width="2.4" stroke-linecap="round" />
  <line x1="296" y1="156" x2="296" y2="184" stroke="${THEME.ink}" stroke-width="2.4" stroke-linecap="round" />

  <!-- Diode (triangle pointing right + cathode bar) -->
  <polygon points="162,32 162,76 210,54" fill="${THEME.accentTint}" stroke="${THEME.accent}" stroke-width="2.6" stroke-linejoin="round" />
  <line x1="212" y1="30" x2="212" y2="78" stroke="${THEME.accent}" stroke-width="3" stroke-linecap="round" />

  <!-- Vertical zig-zag resistor -->
  <polyline points="296,82 285,89 307,100 285,112 307,124 285,136 307,147 296,156" fill="none" stroke="${THEME.accent}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />

  <!-- Terminal dots -->
  <circle cx="74" cy="54" r="4.5" fill="${THEME.ink}" />
  <circle cx="74" cy="184" r="4.5" fill="${THEME.ink}" />
  <circle cx="296" cy="54" r="4.5" fill="${THEME.ink}" />
  <circle cx="296" cy="184" r="4.5" fill="${THEME.ink}" />

  <!-- Labels -->
  <text x="64" y="124" text-anchor="middle" font-family="${THEME.fontMath}" font-size="19" font-style="italic" font-weight="700" fill="${THEME.ink}">V<tspan font-family="${THEME.fontSans}" font-style="normal" font-weight="600" font-size="13" dy="4">input</tspan></text>
  <text x="348" y="124" text-anchor="middle" font-family="${THEME.fontMath}" font-size="19" font-style="italic" font-weight="700" fill="${THEME.ink}">V<tspan font-family="${THEME.fontSans}" font-style="normal" font-weight="600" font-size="13" dy="4">output</tspan></text>
`);
}

// 4. Q004-OPT-1: Negative half-wave pulses
function makeQ004Opt1() {
  const y0 = 108;
  const arch1 = `M 76 ${y0} C 94 180, 152 180, 170 ${y0}`;
  const flatMid = `M 170 ${y0} L 250 ${y0}`;
  const arch2 = `M 250 ${y0} C 268 180, 326 180, 344 ${y0}`;
  return makeQ004Waveform({
    labelSub: 'output',
    title: 'Option 1 output waveform: negative half-sine pulses',
    fills: [`${arch1} Z`, `${arch2} Z`],
    paths: [arch1, flatMid, arch2],
  });
}

// 5. Q004-OPT-2: Full-wave rectified continuous positive arches
function makeQ004Opt2() {
  const y0 = 108;
  const arch1 = `M 76 ${y0} C 94 36, 152 36, 170 ${y0}`;
  const arch2 = `M 170 ${y0} C 188 36, 246 36, 264 ${y0}`;
  const arch3 = `M 264 ${y0} C 282 36, 330 36, 350 62`;
  const arch3Fill = `${arch3} L 350 ${y0} Z`;
  return makeQ004Waveform({
    labelSub: 'output',
    title: 'Option 2 output waveform: full-wave continuous positive arches',
    fills: [`${arch1} Z`, `${arch2} Z`, arch3Fill],
    paths: [arch1, arch2, arch3],
  });
}

// 6. Q004-OPT-3: Positive half-wave pulses (same shape as V_input)
function makeQ004Opt3() {
  const y0 = 108;
  const arch1 = `M 76 ${y0} C 94 36, 152 36, 170 ${y0}`;
  const flatMid = `M 170 ${y0} L 250 ${y0}`;
  const arch2 = `M 250 ${y0} C 268 36, 326 36, 344 ${y0}`;
  return makeQ004Waveform({
    labelSub: 'output',
    title: 'Option 3 output waveform: positive half-sine pulses',
    fills: [`${arch1} Z`, `${arch2} Z`],
    paths: [arch1, flatMid, arch2],
  });
}

// 7. Q004-OPT-4: Full AC sine wave (positive then negative then positive)
function makeQ004Opt4() {
  const y0 = 108;
  const pos1 = `M 76 ${y0} C 94 36, 152 36, 170 ${y0}`;
  const neg1 = `M 170 ${y0} C 188 180, 246 180, 264 ${y0}`;
  const pos2 = `M 264 ${y0} C 282 36, 330 36, 350 62`;
  return makeQ004Waveform({
    labelSub: 'output',
    title: 'Option 4 output waveform: full sinusoidal wave',
    fills: [`${pos1} Z`, `${neg1} Z`, `${pos2} L 350 ${y0} Z`],
    paths: [pos1, neg1, pos2],
  });
}

// 8. Q005-STEM-01: Three flasks (A), (B), (C) with equal base diameter & equal water height
function makeQ005Stem01() {
  const w = 640;
  const h = 248;
  const baseY = 178;
  const topY = 38;
  const waterY = 74;
  const baseW = 116;

  // Centers of (A), (B), (C)
  const cxA = 108;
  const cxB = 318;
  const cxC = 528;

  // Flask A: vertical walls (same width top and bottom = 116)
  const aLeft = cxA - baseW / 2;
  const aRight = cxA + baseW / 2;

  // Flask B: conical (base = 116, narrows inward toward top: top width = 48)
  const bBaseL = cxB - baseW / 2;
  const bBaseR = cxB + baseW / 2;
  const bTopL = cxB - 24;
  const bTopR = cxB + 24;
  // Interpolate water width at waterY between baseY and topY
  const tWater = (baseY - waterY) / (baseY - topY);
  const bWaterL = bBaseL + (bTopL - bBaseL) * tWater;
  const bWaterR = bBaseR + (bTopR - bBaseR) * tWater;

  // Flask C: flared outward (base = 116, widens toward top: top width = 166)
  const cBaseL = cxC - baseW / 2;
  const cBaseR = cxC + baseW / 2;
  const cTopL = cxC - 83;
  const cTopR = cxC + 83;
  const cWaterL = cBaseL + (cTopL - cBaseL) * tWater;
  const cWaterR = cBaseR + (cTopR - cBaseR) * tWater;

  const waterPattern = `
  <defs>
    <pattern id="water-lines" width="16" height="10" patternUnits="userSpaceOnUse">
      <rect width="16" height="10" fill="${THEME.waterFill}" />
      <line x1="2" y1="5" x2="10" y2="5" stroke="${THEME.waterStroke}" stroke-opacity="0.22" stroke-width="1.2" stroke-linecap="round" />
    </pattern>
  </defs>`;

  const drip = (cx) => `
  <line x1="${cx - 4}" y1="${baseY}" x2="${cx + 4}" y2="${baseY}" stroke="${THEME.bg}" stroke-width="3.2" />
  <path d="M ${cx} ${baseY + 2} C ${cx - 3.5} ${baseY + 7}, ${cx - 3.5} ${baseY + 11}, ${cx} ${baseY + 11} C ${cx + 3.5} ${baseY + 11}, ${cx + 3.5} ${baseY + 7}, ${cx} ${baseY + 2} Z" fill="${THEME.accent}" />`;

  return wrapSvg(w, h, 'Three flasks (A), (B), and (C) with equal base diameter and equal initial water height', `
${waterPattern}
  <!-- Dashed equal-height guide -->
  <line x1="34" y1="${waterY}" x2="606" y2="${waterY}" stroke="${THEME.line}" stroke-width="1.1" stroke-dasharray="5 5" />

  <!-- Flask (A) -->
  <polygon points="${aLeft},${waterY} ${aRight},${waterY} ${aRight},${baseY} ${aLeft},${baseY}" fill="url(#water-lines)" />
  <line x1="${aLeft}" y1="${waterY}" x2="${aRight}" y2="${waterY}" stroke="${THEME.waterStroke}" stroke-width="2" />
  <polyline points="${aLeft},${topY} ${aLeft},${baseY} ${aRight},${baseY} ${aRight},${topY}" fill="none" stroke="${THEME.ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
  ${drip(cxA)}
  <text x="${cxA}" y="220" text-anchor="middle" font-family="${THEME.fontSans}" font-size="17" font-weight="700" fill="${THEME.ink}">(A)</text>

  <!-- Flask (B) -->
  <polygon points="${bWaterL.toFixed(1)},${waterY} ${bWaterR.toFixed(1)},${waterY} ${bBaseR},${baseY} ${bBaseL},${baseY}" fill="url(#water-lines)" />
  <line x1="${bWaterL.toFixed(1)}" y1="${waterY}" x2="${bWaterR.toFixed(1)}" y2="${waterY}" stroke="${THEME.waterStroke}" stroke-width="2" />
  <polyline points="${bTopL},${topY} ${bBaseL},${baseY} ${bBaseR},${baseY} ${bTopR},${topY}" fill="none" stroke="${THEME.ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
  ${drip(cxB)}
  <text x="${cxB}" y="220" text-anchor="middle" font-family="${THEME.fontSans}" font-size="17" font-weight="700" fill="${THEME.ink}">(B)</text>

  <!-- Flask (C) -->
  <polygon points="${cWaterL.toFixed(1)},${waterY} ${cWaterR.toFixed(1)},${waterY} ${cBaseR},${baseY} ${cBaseL},${baseY}" fill="url(#water-lines)" />
  <line x1="${cWaterL.toFixed(1)}" y1="${waterY}" x2="${cWaterR.toFixed(1)}" y2="${waterY}" stroke="${THEME.waterStroke}" stroke-width="2" />
  <polyline points="${cTopL},${topY} ${cBaseL},${baseY} ${cBaseR},${baseY} ${cTopR},${topY}" fill="none" stroke="${THEME.ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
  ${drip(cxC)}
  <text x="${cxC}" y="220" text-anchor="middle" font-family="${THEME.fontSans}" font-size="17" font-weight="700" fill="${THEME.ink}">(C)</text>
`);
}

// 9. Q007-STEM-01: Vapour Pressure Curve (0..600 K, 0..9 bar)
function makeQ007Stem01() {
  const w = 540;
  const h = 420;
  const left = 84;
  const right = 504;
  const top = 58;
  const bottom = 342;
  const plotW = right - left;
  const plotH = bottom - top;

  const px = (t) => left + (t / 600) * plotW;
  const py = (p) => bottom - (p / 9) * plotH;

  let gridSvg = '';
  for (let p = 0; p <= 9; p += 1) {
    const y = py(p).toFixed(1);
    if (p > 0 && p < 9) {
      gridSvg += `  <line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="${THEME.grid}" stroke-width="1" />\n`;
    }
    gridSvg += `  <line x1="${left - 5}" y1="${y}" x2="${left}" y2="${y}" stroke="${THEME.ink}" stroke-width="1.3" />\n`;
    gridSvg += `  <text x="${left - 11}" y="${(py(p) + 4.5).toFixed(1)}" text-anchor="end" font-family="${THEME.fontSans}" font-size="12.5" font-weight="600" fill="${THEME.secondary}">${p}</text>\n`;
  }
  for (let t = 0; t <= 600; t += 100) {
    const x = px(t).toFixed(1);
    if (t > 0 && t < 600) {
      gridSvg += `  <line x1="${x}" y1="${top}" x2="${x}" y2="${bottom}" stroke="${THEME.grid}" stroke-width="1" />\n`;
    }
    gridSvg += `  <line x1="${x}" y1="${bottom}" x2="${x}" y2="${bottom + 5}" stroke="${THEME.ink}" stroke-width="1.3" />\n`;
    gridSvg += `  <text x="${x}" y="${bottom + 22}" text-anchor="middle" font-family="${THEME.fontSans}" font-size="12.5" font-weight="600" fill="${THEME.secondary}">${t}</text>\n`;
  }

  // Smooth vapour-pressure curve accurately matched to the scan:
  // (100,0.5) -> (200,0.72) -> (250,0.95) -> (300,1.35) -> (350,1.98) -> (400,3.0) -> (440,4.3) -> (468,5.8) -> (485,8.0)
  const pts = [
    [100, 0.48],
    [160, 0.6],
    [220, 0.8],
    [275, 1.12],
    [325, 1.62],
    [365, 2.25],
    [400, 3.0],
    [432, 3.98],
    [456, 5.05],
    [473, 6.25],
    [484, 8.0],
  ].map(([t, p]) => [px(t), py(p)]);

  // Build smooth Catmull-Rom to cubic Bezier path
  const smoothPath = (points) => {
    let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i += 1) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];
      const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
      const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
      const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
      const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  };

  const curveD = smoothPath(pts);

  return wrapSvg(w, h, 'Vapour pressure curve: Vapour pressure of solvent (bar) vs Temperature (K)', `
  <text x="${(left + right) / 2}" y="34" text-anchor="middle" font-family="${THEME.fontSans}" font-size="15.5" font-weight="800" letter-spacing="0.8" fill="${THEME.ink}">VAPOUR PRESSURE CURVE</text>
  <rect x="${left}" y="${top}" width="${plotW}" height="${plotH}" fill="${THEME.bg}" />
${gridSvg}
  <rect x="${left}" y="${top}" width="${plotW}" height="${plotH}" fill="none" stroke="${THEME.ink}" stroke-width="2" />
  <path d="${curveD}" fill="none" stroke="${THEME.accent}" stroke-width="3" stroke-linecap="round" />
  <text x="${(left + right) / 2}" y="394" text-anchor="middle" font-family="${THEME.fontSans}" font-size="13.5" font-weight="700" letter-spacing="0.4" fill="${THEME.ink}">TEMPERATURE (K)</text>
  <text transform="translate(28, ${(top + bottom) / 2}) rotate(-90)" text-anchor="middle" font-family="${THEME.fontSans}" font-size="13.5" font-weight="700" letter-spacing="0.4" fill="${THEME.ink}">VAPOUR PRESSURE OF SOLVENT (bar)</text>
`);
}

// Helper for Q011 acceleration vs distance option graphs
function makeQ011Option(title, curveSvg) {
  const w = 260;
  const h = 230;
  const left = 64;
  const right = 232;
  const top = 24;
  const bottom = 180;

  return wrapSvg(w, h, title, `
  <line x1="${left}" y1="${top + 32}" x2="${right}" y2="${top + 32}" stroke="${THEME.grid}" stroke-width="1" stroke-dasharray="4 4" />
  <line x1="${left}" y1="${top + 88}" x2="${right}" y2="${top + 88}" stroke="${THEME.grid}" stroke-width="1" stroke-dasharray="4 4" />
  <line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" stroke="${THEME.ink}" stroke-width="2.2" stroke-linecap="round" />
  <line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" stroke="${THEME.ink}" stroke-width="2.2" stroke-linecap="round" />
  ${curveSvg}
  <text transform="translate(36, ${(top + bottom) / 2}) rotate(-90)" text-anchor="middle" font-family="${THEME.fontSans}" font-size="15" font-weight="600" fill="${THEME.ink}">acceleration</text>
  <text x="${(left + right) / 2}" y="208" text-anchor="middle" font-family="${THEME.fontSans}" font-size="15" font-weight="600" fill="${THEME.ink}">distance</text>
`);
}

function makeQ011Opt1() {
  return makeQ011Option(
    'Option 1: acceleration increases linearly from origin with distance',
    `<line x1="64" y1="180" x2="212" y2="34" stroke="${THEME.accent}" stroke-width="3" stroke-linecap="round" />`,
  );
}

function makeQ011Opt2() {
  return makeQ011Option(
    'Option 2: acceleration curves upward parabolically from origin with distance',
    `<path d="M 64 180 Q 154 176, 212 36" fill="none" stroke="${THEME.accent}" stroke-width="3" stroke-linecap="round" />`,
  );
}

function makeQ011Opt3() {
  return makeQ011Option(
    'Option 3: acceleration decreases linearly with distance',
    `<line x1="64" y1="54" x2="202" y2="180" stroke="${THEME.accent}" stroke-width="3" stroke-linecap="round" />`,
  );
}

function makeQ011Opt4() {
  return makeQ011Option(
    'Option 4: constant horizontal acceleration vs distance',
    `<line x1="64" y1="62" x2="224" y2="62" stroke="${THEME.accent}" stroke-width="3" stroke-linecap="round" />`,
  );
}

// 14. Q012-STEM-01: Cumulative Profit (%) vs Years (0..5, 0..10)
function makeQ012Stem01() {
  const w = 440;
  const h = 340;
  const left = 84;
  const right = 408;
  const top = 34;
  const bottom = 276;
  const plotW = right - left - 20;
  const plotH = bottom - top - 24;

  const px = (yr) => left + (yr / 5) * plotW;
  const py = (pct) => bottom - (pct / 10) * plotH;

  let ticksSvg = '';
  for (let pct = 0; pct <= 10; pct += 1) {
    const y = py(pct).toFixed(1);
    const isMajor = pct % 5 === 0;
    if (isMajor && pct > 0) {
      ticksSvg += `  <line x1="${left}" y1="${y}" x2="${right - 10}" y2="${y}" stroke="${THEME.grid}" stroke-width="1" />\n`;
    }
    ticksSvg += `  <line x1="${left}" y1="${y}" x2="${left + (isMajor ? 9 : 5)}" y2="${y}" stroke="${THEME.ink}" stroke-width="${isMajor ? 1.6 : 1.1}" />\n`;
    if (isMajor) {
      ticksSvg += `  <text x="${left - 12}" y="${(py(pct) + 4.5).toFixed(1)}" text-anchor="end" font-family="${THEME.fontSans}" font-size="13.5" font-weight="600" fill="${THEME.secondary}">${pct}</text>\n`;
    }
  }
  for (let yr = 0; yr <= 5; yr += 1) {
    const x = px(yr).toFixed(1);
    if (yr > 0) {
      ticksSvg += `  <line x1="${x}" y1="${bottom}" x2="${x}" y2="${bottom - 9}" stroke="${THEME.ink}" stroke-width="1.6" />\n`;
      ticksSvg += `  <line x1="${x}" y1="${top + 14}" x2="${x}" y2="${bottom - 9}" stroke="${THEME.grid}" stroke-width="1" />\n`;
    }
    ticksSvg += `  <text x="${x}" y="${bottom + 24}" text-anchor="middle" font-family="${THEME.fontSans}" font-size="13.5" font-weight="600" fill="${THEME.secondary}">${yr}</text>\n`;
  }

  const data = [
    [0, 0],
    [1, 5],
    [2, 7],
    [3, 10],
    [4, 10],
  ];
  const polyPts = data.map(([yr, pct]) => `${px(yr).toFixed(1)},${py(pct).toFixed(1)}`).join(' ');
  const areaD = `M ${px(0).toFixed(1)} ${py(0).toFixed(1)} ` +
    data.slice(1).map(([yr, pct]) => `L ${px(yr).toFixed(1)} ${py(pct).toFixed(1)}`).join(' ') +
    ` L ${px(4).toFixed(1)} ${py(0).toFixed(1)} Z`;

  const dots = data.slice(1).map(([yr, pct]) => (
    `  <circle cx="${px(yr).toFixed(1)}" cy="${py(pct).toFixed(1)}" r="4.5" fill="${THEME.bg}" stroke="${THEME.accent}" stroke-width="2.6" />`
  )).join('\n');

  return wrapSvg(w, h, 'Cumulative Profit (%) vs Years (0 to 5)', `
  <path d="${areaD}" fill="${THEME.accentSoft}" />
${ticksSvg}
  <line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" stroke="${THEME.ink}" stroke-width="2.2" stroke-linecap="round" />
  <line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" stroke="${THEME.ink}" stroke-width="2.2" stroke-linecap="round" />
  <polyline points="${polyPts}" fill="none" stroke="${THEME.accent}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
${dots}
  <text transform="translate(32, ${(top + bottom) / 2}) rotate(-90)" text-anchor="middle" font-family="${THEME.fontSans}" font-size="15" font-weight="700" fill="${THEME.ink}">Profit (%)</text>
  <text x="${left + plotW / 2}" y="324" text-anchor="middle" font-family="${THEME.fontSans}" font-size="13.5" font-weight="600" fill="${THEME.muted}">Years</text>
`);
}

// 15. Q017-STEM-01: Open-ocean temperature (°C) vs Increasing depth
function makeQ017Stem01() {
  const w = 420;
  const h = 340;
  const left = 152;
  const mid = 268;
  const right = 384;
  const top = 84;
  const bottom = 310;

  return wrapSvg(w, h, 'Open-ocean temperature (°C) vs increasing depth profile', `
  <text x="${mid}" y="34" text-anchor="middle" font-family="${THEME.fontSans}" font-size="15.5" font-weight="700" fill="${THEME.ink}">Temperature (°C)</text>

  <!-- Subtle depth zone shading -->
  <rect x="${left}" y="${top}" width="${right - left}" height="${bottom - top}" fill="${THEME.surface}" />

  <!-- Top horizontal axis (-5, 0, 5) -->
  <line x1="${left}" y1="${top}" x2="${right}" y2="${top}" stroke="${THEME.ink}" stroke-width="2.2" stroke-linecap="round" />
  <line x1="${left}" y1="${top - 9}" x2="${left}" y2="${top}" stroke="${THEME.ink}" stroke-width="2" />
  <line x1="${mid}" y1="${top - 9}" x2="${mid}" y2="${top}" stroke="${THEME.ink}" stroke-width="2" />
  <line x1="${right}" y1="${top - 9}" x2="${right}" y2="${top}" stroke="${THEME.ink}" stroke-width="2" />

  <text x="${left}" y="${top - 16}" text-anchor="middle" font-family="${THEME.fontSans}" font-size="14" font-weight="600" fill="${THEME.secondary}">-5</text>
  <text x="${mid}" y="${top - 16}" text-anchor="middle" font-family="${THEME.fontSans}" font-size="14" font-weight="700" fill="${THEME.ink}">0</text>
  <text x="${right}" y="${top - 16}" text-anchor="middle" font-family="${THEME.fontSans}" font-size="14" font-weight="600" fill="${THEME.secondary}">5</text>

  <!-- Left depth spine -->
  <line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" stroke="${THEME.ink}" stroke-width="2.2" stroke-linecap="round" />

  <!-- Plotted temperature-depth profile at 0 °C -->
  <line x1="${mid}" y1="${top + 2}" x2="${mid}" y2="${bottom}" stroke="${THEME.accent}" stroke-width="3.2" stroke-linecap="round" />

  <!-- Left Surface / Increasing depth indicator -->
  <text x="80" y="${top - 2}" text-anchor="middle" font-family="${THEME.fontSans}" font-size="14.5" font-weight="600" fill="${THEME.ink}">Surface</text>
  <line x1="108" y1="${top + 8}" x2="108" y2="162" stroke="${THEME.secondary}" stroke-width="1.8" stroke-linecap="round" />
  <text x="68" y="186" text-anchor="middle" font-family="${THEME.fontSans}" font-size="14" font-weight="600" fill="${THEME.secondary}">Increasing</text>
  <text x="68" y="208" text-anchor="middle" font-family="${THEME.fontSans}" font-size="14" font-weight="600" fill="${THEME.secondary}">depth</text>
  <line x1="108" y1="224" x2="108" y2="${bottom - 6}" stroke="${THEME.secondary}" stroke-width="1.8" stroke-linecap="round" />
  <polygon points="103,${bottom - 10} 113,${bottom - 10} 108,${bottom}" fill="${THEME.secondary}" />
`);
}

// 16-19. Q019 Reaction kinetics option graphs (0..6 Time, 0..12 Y-axis, line from (0,9.4) to (5,5.5))
function makeQ019Option({ title, yLabelSvg }) {
  const w = 360;
  const h = 250;
  const left = 84;
  const right = 336;
  const top = 24;
  const bottom = 186;
  const plotW = right - left;
  const plotH = bottom - top;

  const px = (t) => left + (t / 6) * plotW;
  const py = (v) => bottom - (v / 12) * plotH;

  let gridSvg = '';
  for (let v = 0; v <= 12; v += 2) {
    const y = py(v).toFixed(1);
    if (v > 0 && v < 12) {
      gridSvg += `  <line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="${THEME.grid}" stroke-width="1" />\n`;
    }
    gridSvg += `  <text x="${left - 10}" y="${(py(v) + 4).toFixed(1)}" text-anchor="end" font-family="${THEME.fontSans}" font-size="12" font-weight="600" fill="${THEME.secondary}">${v}</text>\n`;
  }
  for (let t = 0; t <= 6; t += 1) {
    const x = px(t).toFixed(1);
    if (t > 0 && t < 6) {
      gridSvg += `  <line x1="${x}" y1="${top}" x2="${x}" y2="${bottom}" stroke="${THEME.grid}" stroke-width="1" />\n`;
    }
    gridSvg += `  <text x="${x}" y="${bottom + 18}" text-anchor="middle" font-family="${THEME.fontSans}" font-size="12" font-weight="600" fill="${THEME.secondary}">${t}</text>\n`;
  }

  return wrapSvg(w, h, title, `
  <rect x="${left}" y="${top}" width="${plotW}" height="${plotH}" fill="${THEME.bg}" />
${gridSvg}
  <rect x="${left}" y="${top}" width="${plotW}" height="${plotH}" fill="none" stroke="${THEME.ink}" stroke-width="1.9" />
  <line x1="${px(0).toFixed(1)}" y1="${py(9.4).toFixed(1)}" x2="${px(5).toFixed(1)}" y2="${py(5.5).toFixed(1)}" stroke="${THEME.accent}" stroke-width="3" stroke-linecap="round" />
  <text x="${(left + right) / 2}" y="232" text-anchor="middle" font-family="${THEME.fontSans}" font-size="13.5" font-weight="700" fill="${THEME.ink}">Time</text>
  ${yLabelSvg}
`);
}

function makeQ019Opt1() {
  return makeQ019Option({
    title: 'Option 1: (Concentration)² vs Time linear decay',
    yLabelSvg: `<text transform="translate(30, 105) rotate(-90)" text-anchor="middle" font-family="${THEME.fontSans}" font-size="13.5" font-weight="700" fill="${THEME.ink}">(Concentration)<tspan font-size="9.5" dy="-5">2</tspan></text>`,
  });
}

function makeQ019Opt2() {
  return makeQ019Option({
    title: 'Option 2: Log Concentration vs Time linear decay',
    yLabelSvg: `<text transform="translate(30, 105) rotate(-90)" text-anchor="middle" font-family="${THEME.fontSans}" font-size="13.5" font-weight="700" fill="${THEME.ink}">Log Concentration</text>`,
  });
}

function makeQ019Opt3() {
  return makeQ019Option({
    title: 'Option 3: Concentration⁻¹ vs Time linear decay',
    yLabelSvg: `<text transform="translate(30, 105) rotate(-90)" text-anchor="middle" font-family="${THEME.fontSans}" font-size="13.5" font-weight="700" fill="${THEME.ink}">Concentration<tspan font-size="9.5" dy="-5">-1</tspan></text>`,
  });
}

function makeQ019Opt4() {
  return makeQ019Option({
    title: 'Option 4: Concentration vs Time linear decay',
    yLabelSvg: `<text transform="translate(30, 105) rotate(-90)" text-anchor="middle" font-family="${THEME.fontSans}" font-size="13.5" font-weight="700" fill="${THEME.ink}">Concentration</text>`,
  });
}

// 20. Q112-STEM-01: Probability distribution table for X under theta_1 and theta_2
function makeQ112Stem01() {
  const w = 480;
  const h = 166;
  const x0 = 20;
  const y0 = 18;
  const colWidths = [132, 77, 77, 77, 77];
  const tableW = colWidths.reduce((a, b) => a + b, 0);
  const rowH = 42;
  const tableH = rowH * 3;

  const colX = [x0];
  for (let i = 0; i < colWidths.length; i += 1) {
    colX.push(colX[i] + colWidths[i]);
  }
  const colCenter = (idx) => colX[idx] + colWidths[idx] / 2;

  const vLines = colX.slice(1, -1).map((x) => (
    `  <line x1="${x}" y1="${y0}" x2="${x}" y2="${y0 + tableH}" stroke="${THEME.line}" stroke-width="1.2" />`
  )).join('\n');

  const row1 = ['.01', '.04', '.05', '.90'];
  const row2 = ['.80', '.10', '.05', '.05'];

  return wrapSvg(w, h, 'Probability distribution table for X under parameters theta_1 and theta_2', `
  <defs>
    <clipPath id="q112-clip">
      <rect x="${x0}" y="${y0}" width="${tableW}" height="${tableH}" rx="8" />
    </clipPath>
  </defs>
  <g clip-path="url(#q112-clip)">
    <rect x="${x0}" y="${y0}" width="${tableW}" height="${rowH}" fill="${THEME.accentTint}" />
    <rect x="${x0}" y="${y0 + rowH}" width="${tableW}" height="${rowH}" fill="${THEME.bg}" />
    <rect x="${x0}" y="${y0 + rowH * 2}" width="${tableW}" height="${rowH}" fill="${THEME.surface}" />
    <line x1="${x0}" y1="${y0 + rowH}" x2="${x0 + tableW}" y2="${y0 + rowH}" stroke="${THEME.line}" stroke-width="1.3" />
    <line x1="${x0}" y1="${y0 + rowH * 2}" x2="${x0 + tableW}" y2="${y0 + rowH * 2}" stroke="${THEME.line}" stroke-width="1.2" />
${vLines}
  </g>
  <rect x="${x0}" y="${y0}" width="${tableW}" height="${tableH}" rx="8" fill="none" stroke="${THEME.secondary}" stroke-width="1.4" />

  <!-- Header -->
  <text x="${x0 + 18}" y="${y0 + 27}" font-family="${THEME.fontSans}" font-size="15.5" font-weight="700" fill="${THEME.ink}">Parameter</text>
  ${['1', '2', '3', '4'].map((n, i) => `  <text x="${colCenter(i + 1)}" y="${y0 + 27}" text-anchor="middle" font-family="${THEME.fontSans}" font-size="15.5" font-weight="800" fill="${THEME.accent}">${n}</text>`).join('\n')}

  <!-- Row 1: theta_1 -->
  <text x="${x0 + 18}" y="${y0 + rowH + 27}" font-family="${THEME.fontMath}" font-size="17" font-style="italic" font-weight="700" fill="${THEME.ink}">θ<tspan font-family="${THEME.fontSans}" font-style="normal" font-size="11.5" dy="4">1</tspan></text>
  ${row1.map((v, i) => `  <text x="${colCenter(i + 1)}" y="${y0 + rowH + 27}" text-anchor="middle" font-family="${THEME.fontSans}" font-size="15.5" font-weight="600" fill="${THEME.ink}">${v}</text>`).join('\n')}

  <!-- Row 2: theta_2 -->
  <text x="${x0 + 18}" y="${y0 + rowH * 2 + 27}" font-family="${THEME.fontMath}" font-size="17" font-style="italic" font-weight="700" fill="${THEME.ink}">θ<tspan font-family="${THEME.fontSans}" font-style="normal" font-size="11.5" dy="4">2</tspan></text>
  ${row2.map((v, i) => `  <text x="${colCenter(i + 1)}" y="${y0 + rowH * 2 + 27}" text-anchor="middle" font-family="${THEME.fontSans}" font-size="15.5" font-weight="600" fill="${THEME.ink}">${v}</text>`).join('\n')}
`);
}

const GENERATORS = {
  'CSIR-MS-2011-JUNE-FIG-Q003-STEM-01': makeQ003Stem01,
  'CSIR-MS-2011-JUNE-FIG-Q004-STEM-01': makeQ004Stem01,
  'CSIR-MS-2011-JUNE-FIG-Q004-STEM-02': makeQ004Stem02,
  'CSIR-MS-2011-JUNE-FIG-Q004-OPT-1': makeQ004Opt1,
  'CSIR-MS-2011-JUNE-FIG-Q004-OPT-2': makeQ004Opt2,
  'CSIR-MS-2011-JUNE-FIG-Q004-OPT-3': makeQ004Opt3,
  'CSIR-MS-2011-JUNE-FIG-Q004-OPT-4': makeQ004Opt4,
  'CSIR-MS-2011-JUNE-FIG-Q005-STEM-01': makeQ005Stem01,
  'CSIR-MS-2011-JUNE-FIG-Q007-STEM-01': makeQ007Stem01,
  'CSIR-MS-2011-JUNE-FIG-Q011-OPT-1': makeQ011Opt1,
  'CSIR-MS-2011-JUNE-FIG-Q011-OPT-2': makeQ011Opt2,
  'CSIR-MS-2011-JUNE-FIG-Q011-OPT-3': makeQ011Opt3,
  'CSIR-MS-2011-JUNE-FIG-Q011-OPT-4': makeQ011Opt4,
  'CSIR-MS-2011-JUNE-FIG-Q012-STEM-01': makeQ012Stem01,
  'CSIR-MS-2011-JUNE-FIG-Q017-STEM-01': makeQ017Stem01,
  'CSIR-MS-2011-JUNE-FIG-Q019-OPT-1': makeQ019Opt1,
  'CSIR-MS-2011-JUNE-FIG-Q019-OPT-2': makeQ019Opt2,
  'CSIR-MS-2011-JUNE-FIG-Q019-OPT-3': makeQ019Opt3,
  'CSIR-MS-2011-JUNE-FIG-Q019-OPT-4': makeQ019Opt4,
  'CSIR-MS-2011-JUNE-FIG-Q112-STEM-01': makeQ112Stem01,
};

await mkdir(outDir, { recursive: true });
for (const [assetId, makeFn] of Object.entries(GENERATORS)) {
  const svg = makeFn();
  await writeFile(resolve(outDir, `${assetId}.svg`), svg, 'utf8');
}

console.log(`Generated ${Object.keys(GENERATORS).length} HD theme-matched SVG assets in public/assets-hd/ (4 logarithm/antilogarithm reference tables intentionally untouched).`);
