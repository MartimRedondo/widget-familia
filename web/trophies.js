"use strict";
// Desenhos dos troféus. Todos pousam em y=130, numa caixa de 120 x 132.
const SHAPES = { cake: "Bolo", cloche: "Campânula", chef: "Chapéu de chef", star: "Estrela", mask: "Máscara", crown: "Coroa", heart: "Coração", gift: "Presente", note: "Música", tree: "Pinheiro", cup: "Taça" };
let uid = 0, idp = "g";
const STILL = matchMedia("(prefers-reduced-motion:reduce)").matches;
const CLOTH = ["M60 -3C82 -3 98 9 103 29C106 56 110 90 114 124C105 131 95 121 88 127C81 133 76 122 68 128C60 133 55 122 46 128C39 132 34 122 27 127C21 131 12 131 6 124C10 90 14 56 17 29C22 9 38 -3 60 -3Z", "M60 -3C82 -3 98 9 103 29C107 56 112 90 116 122C107 126 98 127 90 125C83 123 78 129 70 126C62 123 57 129 48 126C41 123 35 128 28 124C21 122 14 130 8 126C11 90 13 56 17 29C22 9 38 -3 60 -3Z"];
const FOLDS = ["M44 10C38 50 33 90 29 121M62 6C63 50 59 90 57 122M80 14C85 54 88 90 91 119", "M44 10C37 50 35 90 32 120M62 6C62 50 62 90 60 122M80 14C84 54 90 90 94 118"];
// Ondula entre dois desenhos do mesmo pano. k desencontra os panos uns dos outros.
const flutter = ([a, b], k, t = 4.6) => STILL ? "" : `<animate attributeName="d" dur="${t}s" begin="-${(k * 1.3) % t}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1" values="${a};${b};${a}"/>`;
function trophy(s, covered) {
  const i = idp + ++uid, M = `url(#${i})`, D = `url(#${i}d)`;
  const defs = `<defs><linearGradient id="${i}"><stop offset="0" style="stop-color:var(--m3)"/><stop offset=".22" style="stop-color:var(--m2)"/><stop offset=".38" style="stop-color:var(--m1)"/><stop offset=".55" style="stop-color:var(--m2)"/><stop offset="1" style="stop-color:var(--m3)"/></linearGradient><linearGradient id="${i}d"><stop offset="0" style="stop-color:var(--m3)"/><stop offset=".5" style="stop-color:var(--m2)"/><stop offset="1" style="stop-color:var(--m3)"/></linearGradient><linearGradient id="${i}c"><stop offset="0" style="stop-color:var(--cl2)"/><stop offset=".35" style="stop-color:var(--cloth)"/><stop offset=".7" style="stop-color:var(--cloth)"/><stop offset="1" style="stop-color:var(--cl2)"/></linearGradient></defs>`;
  const stem = `<path fill="${M}" d="M55 78H65C64 92 67 98 78 103V108H42V103C53 98 56 92 55 78Z"/>`;
  const plinth = `<path style="fill:var(--pl)" d="M36 108H84L88 130H32Z"/><path style="fill:var(--plate)" d="M48 114H72V123H48Z"/>`;
  const line = (d, w = 1.6) => `<path d="${d}" fill="none" style="stroke:var(--m3)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const hi = d => `<path d="${d}" style="fill:var(--m1)" opacity=".75"/>`;
  const shape = {
    cake: `${stem}<ellipse cx="60" cy="78" rx="40" ry="6" fill="${D}"/><ellipse cx="60" cy="76" rx="40" ry="5" fill="${M}"/>
      <path fill="${M}" d="M29 50H91V74C80 79 40 79 29 74Z"/><path fill="${D}" d="M29 48C40 43 80 43 91 48V56C89 63 84 63 82 57C80 66 73 66 71 58C69 64 63 64 61 58C59 68 51 68 49 58C47 63 41 63 39 57C37 62 31 62 29 56Z"/>
      <path fill="${M}" d="M42 27H78V46C70 50 50 50 42 46Z"/><path fill="${D}" d="M42 26C50 21 70 21 78 26V32C76 38 71 38 69 33C67 40 61 40 59 34C57 38 52 38 50 33C48 37 43 37 42 32Z"/>
      <circle cx="60" cy="16" r="7" fill="${M}"/>${line("M60 9C61 5 64 3 68 3", 2)}`,
    cloche: `${stem}<ellipse cx="60" cy="78" rx="46" ry="7" fill="${D}"/><ellipse cx="60" cy="75" rx="46" ry="6" fill="${M}"/>
      <path fill="${M}" d="M24 72C24 40 40 24 60 24S96 40 96 72C84 78 36 78 24 72Z"/>${line("M25 66C38 72 82 72 95 66")}${hi("M38 58C39 44 45 36 53 32C48 40 45 48 45 60Z")}
      <path fill="${D}" d="M56 18H64V25H56Z"/><circle cx="60" cy="13" r="7" fill="${M}"/>`,
    star: (() => {
      let f = "";
      for (let k = 0; k < 10; k++) {
        const P = j => { const a = (j * 36 - 90) * Math.PI / 180, r = j % 2 ? 16 : 37; return (60 + r * Math.cos(a)).toFixed(1) + " " + (45 + r * Math.sin(a)).toFixed(1); };
        f += `<path d="M60 45L${P(k)}L${P(k + 1)}Z" style="fill:var(--${["m1", "m3", "m2", "m3", "m2", "m3", "m1", "m2", "m1", "m2"][k]})"/>`;
      }
      return `<path fill="${M}" d="M56 60H64C63 90 67 98 78 103V108H42V103C53 98 57 90 56 60Z"/>${f}`;
    })(),
    mask: `${stem}<path fill="${M}" d="M24 14C38 21 82 21 96 14C99 52 86 82 60 84C34 82 21 52 24 14Z"/>
      <path style="fill:var(--pl)" d="M34 38C38 28 50 28 53 38C47 34 40 34 34 38ZM67 38C70 28 82 28 86 38C80 34 73 34 67 38ZM36 52C48 59 72 59 84 52C82 69 72 76 60 76S38 69 36 52Z"/>${line("M58 40C57 46 55 48 58 50C60 51 63 50 64 48")}${hi("M30 22C36 24 42 25 47 25C40 26 34 28 31 33Z")}`,
    tree: `${stem}${[[8, 40, 21], [26, 62, 30], [46, 86, 39]].reverse().map(([a, b, w]) => `<path fill="${M}" d="M60 ${a}L${60 + w} ${b}C${60 + w / 2} ${b + 6} ${60 - w / 2} ${b + 6} ${60 - w} ${b}Z"/><path style="fill:var(--m3)" opacity=".35" d="M60 ${a}L${60 + w} ${b}C${60 + w * .7} ${b + 4} ${60 + w * .4} ${b + 5} 66 ${b + 4}Z"/>`).join("")}<circle cx="60" cy="7" r="5" style="fill:var(--m1)"/>`,
    crown: `${stem}<path fill="${M}" d="M30 28L44 50L60 14L76 50L90 28L86 78H34Z"/><path fill="${D}" d="M32 68H88L87 82H33Z"/>${[[30, 26], [60, 12], [90, 26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${M}"/>`).join("")}<g style="fill:var(--m1)"><circle cx="45" cy="75" r="3"/><circle cx="60" cy="75" r="3"/><circle cx="75" cy="75" r="3"/></g>`,
    heart: `${stem}<path fill="${M}" d="M60 86C24 62 18 42 24 26C31 9 53 10 60 28C67 10 89 9 96 26C102 42 96 62 60 86Z"/>${hi("M33 40C31 29 36 21 44 21C38 26 36 31 36 41Z")}`,
    gift: `${stem}<path fill="${M}" d="M28 42H92V82H28Z"/><path fill="${D}" d="M23 30H97V44H23Z"/><path style="fill:var(--m1)" opacity=".85" d="M54 30H66V82H54Z"/><g fill="none" stroke="${D}" stroke-width="6" stroke-linejoin="round"><path d="M60 29C40 28 34 10 45 9C54 8 59 18 60 29C61 18 66 8 75 9C86 10 80 28 60 29Z"/></g>`,
    chef: `${stem}<path fill="${M}" d="M34 56C16 54 16 28 36 28C40 8 80 8 84 28C104 28 104 54 86 56V72H34Z"/><path fill="${D}" d="M34 68C50 73 70 73 86 68V82C70 87 50 87 34 82Z"/>${line("M48 42V62M60 40V64M72 42V62")}`,
    note: `${stem}<path fill="${M}" d="M44 18L88 8V62H80V28L52 34V72H44Z"/><ellipse cx="41" cy="73" rx="13" ry="10" fill="${M}"/><ellipse cx="77" cy="64" rx="13" ry="10" fill="${M}"/>`,
    cup: `<g fill="none" stroke="${D}" stroke-width="6"><path d="M34 22C10 16 12 54 42 58"/><path d="M86 22C110 16 108 54 78 58"/></g>${stem}<path fill="${M}" d="M30 10H90C92 50 80 80 60 82C40 80 28 50 30 10Z"/><ellipse cx="60" cy="10" rx="30" ry="4.5" fill="${D}"/>`,
  }[s] || "";
  const cloth = `<g class="cloth"><path fill="url(#${i}c)" d="${CLOTH[0]}">${flutter(CLOTH, uid)}</path><path d="${FOLDS[0]}" fill="none" style="stroke:var(--cl2)" stroke-width="3" stroke-linecap="round" opacity=".65">${flutter(FOLDS, uid)}</path><path d="M29 28C25 56 21 92 18 114" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".22"/></g>`;
  return `<svg class="tr" viewBox="0 0 120 132" aria-hidden="true">${defs}<g class="body">${plinth}${shape}<mask id="${i}m" style="mask-type:alpha">${shape}</mask><g mask="url(#${i}m)"><path class="glint" d="M-30 0H-14L-34 132H-50Z" fill="#fff" opacity=".55"/></g></g>${covered ? cloth : ""}</svg>`;
}
const GHOST = `<svg class="tr" viewBox="0 0 120 132" aria-hidden="true"><path d="M30 10H90C92 50 80 80 65 82C64 92 67 98 78 103V108H84L88 130H32L36 108H42V103C53 98 56 92 55 82C40 80 28 50 30 10ZM31 22C10 16 12 54 38 56M89 22C110 16 108 54 82 56" fill="none" stroke="currentColor" stroke-width="2.5" stroke-dasharray="6 5" stroke-linecap="round" opacity=".7"/></svg>`;
