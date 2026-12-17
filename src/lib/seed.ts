/** Процедурные иллюстрации для стартового архива (карты и токены из макета). */
const W = 2048, H = 1152;
const torch = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="110" fill="url(#g)"/><circle cx="${x}" cy="${y}" r="9" fill="#ffcf70"/>`;
const table = (x: number, y: number, r = 34) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#6b4a2b" stroke="#2a1b0e" stroke-width="5"/><circle cx="${x}" cy="${y}" r="${r - 12}" fill="#7d5a37"/>`;

export function dungeonMapSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs><pattern id="s" width="64" height="64" patternUnits="userSpaceOnUse"><rect width="64" height="64" fill="#3b2f24"/><rect x="2" y="2" width="60" height="60" fill="#47392b" stroke="#2a2018" stroke-width="2"/></pattern>
<radialGradient id="g"><stop offset="0" stop-color="#ffb54a" stop-opacity=".5"/><stop offset="1" stop-color="#ffb54a" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="#120d09"/>
<g stroke="#0a0604" stroke-width="10" fill="url(#s)">
<rect x="128" y="128" width="768" height="512"/><rect x="896" y="320" width="320" height="128"/><rect x="1216" y="192" width="640" height="448"/>
<rect x="448" y="640" width="128" height="256"/><rect x="192" y="896" width="1280" height="192"/><rect x="1664" y="640" width="128" height="256"/><rect x="1536" y="896" width="384" height="192"/></g>
${table(320, 280)}${table(520, 460)}${table(700, 260)}${table(760, 500, 28)}
<rect x="144" y="144" width="40" height="470" fill="#5b3d22" stroke="#2a1b0e" stroke-width="4"/>
${[0, 1, 2, 3].map((i) => `<circle cx="1330" cy="${300 + i * 90}" r="26" fill="#5a4a38" stroke="#251a10" stroke-width="4"/>`).join('')}
<rect x="1560" y="260" width="240" height="320" fill="#2b2b36" stroke="#0a0a10" stroke-width="6"/><path d="M1580 280h200v280h-200z" fill="none" stroke="#6a6a80" stroke-width="3" stroke-dasharray="14 10"/>
${torch(140, 140)}${torch(880, 140)}${torch(1230, 205)}${torch(1840, 205)}${torch(210, 910)}${torch(1450, 910)}
<g fill="#b6a58a" opacity=".5">${[300, 480, 700, 1000, 1300].map((x, i) => `<circle cx="${x}" cy="${1000 + (i % 2) * 40}" r="${8 + (i % 3) * 3}"/>`).join('')}</g>
<rect x="1580" y="940" width="60" height="40" fill="#8a6a2e" stroke="#2a1b0e" stroke-width="4"/><rect x="1590" y="950" width="40" height="8" fill="#d6b45a"/>
</svg>`;
}

export function forestMapSvg() {
  const trees = Array.from({ length: 150 }, (_, i) => { const x = (i * 197) % W, y = (i * 389) % H; const r = 34 + ((i * 13) % 34); return `<circle cx="${x}" cy="${y}" r="${r}" fill="hsl(${105 + (i % 5) * 6},${34 + (i % 4) * 5}%,${15 + (i % 6) * 3}%)" stroke="#0e1a0d" stroke-width="3"/>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#223a22"/>${trees}
<path d="M-40 900 C 500 760 900 980 1200 640 S 1800 380 2100 300" fill="none" stroke="#6b5233" stroke-width="150" stroke-linecap="round"/>
<path d="M-40 900 C 500 760 900 980 1200 640 S 1800 380 2100 300" fill="none" stroke="#8a6c45" stroke-width="110" stroke-linecap="round" stroke-dasharray="3 24"/>
<rect x="900" y="560" width="120" height="60" transform="rotate(-24 960 590)" fill="#5c3d20" stroke="#1d1208" stroke-width="5"/><circle cx="940" cy="640" r="24" fill="#3b2a18" stroke="#1d1208" stroke-width="4"/><circle cx="1040" cy="560" r="24" fill="#3b2a18" stroke="#1d1208" stroke-width="4"/></svg>`;
}

const tok = (bg: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192"><defs><radialGradient id="b" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="#14100c"/></radialGradient></defs><rect width="192" height="192" fill="url(#b)"/>${body}</svg>`;
export const tokenArt = {
  hero: tok('#6d7fa6', `<path d="M96 30 L150 52 V100 C150 132 124 154 96 166 C68 154 42 132 42 100 V52Z" fill="#cfc8b8" stroke="#2a2a38" stroke-width="6"/><path d="M96 30 V166 M42 84 H150" stroke="#8B2626" stroke-width="12"/><circle cx="96" cy="84" r="14" fill="#B08D57" stroke="#2a2a38" stroke-width="4"/>`),
  goblin: tok('#5e8f35', `<path d="M30 78 L66 70 L60 108Z M162 78 L126 70 L132 108Z" fill="#6aa23c" stroke="#16260c" stroke-width="5"/><ellipse cx="96" cy="100" rx="48" ry="54" fill="#76b043" stroke="#16260c" stroke-width="6"/><ellipse cx="78" cy="92" rx="9" ry="12" fill="#ffd34d"/><ellipse cx="114" cy="92" rx="9" ry="12" fill="#ffd34d"/><circle cx="78" cy="94" r="4" fill="#111"/><circle cx="114" cy="94" r="4" fill="#111"/><path d="M70 128 Q96 150 122 128" stroke="#16260c" stroke-width="6" fill="none"/><path d="M80 130 l6 12 l6 -12 M100 130 l6 12 l6 -12" fill="#f2eedb"/>`),
  skeleton: tok('#4a4a58', `<ellipse cx="96" cy="86" rx="50" ry="54" fill="#e8e2d0" stroke="#1c1c24" stroke-width="6"/><rect x="68" y="128" width="56" height="34" rx="8" fill="#e8e2d0" stroke="#1c1c24" stroke-width="6"/><ellipse cx="76" cy="84" rx="14" ry="17" fill="#15151b"/><ellipse cx="116" cy="84" rx="14" ry="17" fill="#15151b"/><path d="M90 106 L96 118 L102 106Z" fill="#15151b"/><path d="M80 134v22M96 134v22M112 134v22" stroke="#1c1c24" stroke-width="5"/>`),
  dragon: tok('#9b2323', `<path d="M44 60 L24 18 L74 48Z M148 60 L168 18 L118 48Z" fill="#e6d7ae" stroke="#2b0808" stroke-width="5"/><path d="M96 28 C150 34 168 90 150 132 C140 154 118 168 96 170 C74 168 52 154 42 132 C24 90 42 34 96 28Z" fill="#c23a2a" stroke="#2b0808" stroke-width="6"/><path d="M74 110 Q96 98 118 110 L112 136 Q96 144 80 136Z" fill="#a22a1e" stroke="#2b0808" stroke-width="5"/><ellipse cx="72" cy="84" rx="12" ry="8" fill="#ffc83d" transform="rotate(-18 72 84)"/><ellipse cx="120" cy="84" rx="12" ry="8" fill="#ffc83d" transform="rotate(18 120 84)"/><circle cx="86" cy="120" r="4" fill="#2b0808"/><circle cx="106" cy="120" r="4" fill="#2b0808"/>`),
  blade: tok('#3a3a50', `<path d="M138 34 L160 56 L84 132 L62 110Z" fill="#cfd6e4" stroke="#14141c" stroke-width="6"/><path d="M62 110 L84 132 L66 150 L44 128Z" fill="#8B2626" stroke="#14141c" stroke-width="6"/><path d="M40 152 L56 136" stroke="#B08D57" stroke-width="12" stroke-linecap="round"/><path d="M150 40l-62 62" stroke="#fff" stroke-opacity=".5" stroke-width="4"/>`),
};
