// Контуры в координатах спрайта. При примерке и на миниатюре используется один рисунок.
const rose = (x: number, y: number, color: string) =>
  `<g transform="translate(${x} ${y})" stroke-width="5">
    <path fill="${color}" d="M-22 6Q-30 -15 -14 -16Q-3 -33 14 -20Q31 -19 23 1Q26 19 10 21Q-9 30 -22 6Z"/>
    <path d="M-15 -6Q-8 -20 9 -11Q20 2 5 10L-8 5L0 -2" fill="none" stroke="#a93367"/>
    <path d="M-15 -10h8" stroke="#fff4e6"/>
  </g>`;
const petals = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})" stroke="none"><path fill="#fff9db" d="M-6 -16h12v10h10v12h-10v10h-12v-10h-10v-12h10Z"/><path fill="#ffab32" d="M-6 -6h12v12h-12Z"/></g>`;

export const hair = [
  // Венок
  `<path stroke-width="6" fill="#3f996b" d="M88 131L95 98L81 77L115 80L117 44L153 57L162 25L199 50L232 24L248 57L283 42L282 75L314 68L306 99L318 127L276 108L247 106L204 87L161 105L122 111Z"/>
  <path stroke="none" fill="#9fe462" d="M91 83l30 13 -14 5ZM124 53l19 16 -16 4ZM174 40l19 15 -17 7ZM274 55l-20 19 15 1ZM307 78l-24 20 15 -3Z"/>
  ${rose(123, 96, "#ff7390")}${rose(200, 63, "#ff637c")}${rose(278, 94, "#ff8ba6")}
  ${petals(159, 78)}${petals(240, 77)}`,
  // Шёлковый бант
  `<g transform="translate(244 69) rotate(14)" stroke-width="7">
  <path fill="#b62354" d="M0 -10L-65 42L-34 38L-25 52L0 9L34 46L40 31L73 36Z"/>
  <path fill="#fa385e" d="M0 -10C-65 -61 -91 -50 -75 6Q-76 45 -5 10Q72 44 72 6C88 -58 55 -55 0 -10Z"/>
  <path d="M-44 -10L-7 0L-40 11M41 -9L12 1L40 11" fill="#bd2661" stroke="none"/>
  <rect x="-16" y="-18" width="32" height="35" rx="10" fill="#ff899f"/>
  <path fill="none" d="M-64 -17L-60 -27H-43M48 -28h14M-9 -9h8" stroke="#ffe2ce"/>
  </g>`,
  // Диадема
  `<path stroke-width="6" fill="#ffd067" d="M102 101L134 98L131 57L163 79L200 16L237 79L269 57L266 98L298 101L275 118Q200 93 125 118Z"/>
  <path fill="#5ecfff" stroke-width="6" d="M200 38L222 75L200 100L178 75Z"/><path stroke="white" d="M191 75l8 -13"/>
  <path fill="#fffde7" stroke-width="5" d="M132 87l14 13 14 -13 -14 -13ZM240 87l14 13 14 -13 -14 -13Z"/>`,
  // Заколки
  [0, 1]
    .map(
      (
        i,
      ) => `<g transform="translate(${i ? 400 : 0} 0) scale(${i ? -1 : 1} 1)" stroke-width="6">
    <path d="M85 103C54 49 101 29 128 82C150 24 201 45 160 96C186 137 143 150 126 113C106 151 64 132 85 103Z" fill="#bc88ff"/>
    <path d="M95 73L122 93L99 98ZM144 87L161 65L151 88Z" fill="#ffe4fb" stroke="none"/>
    <path d="M116 86l14 24" stroke="#ffcc4a" stroke-width="12"/></g>`,
    )
    .join(""),
];

export const pendants = [
  `<path fill="none" stroke-width="10" stroke="#ffc44e" d="M144 247Q160 288 200 301Q240 288 256 247"/>
  <path stroke-width="6" fill="#fc466f" d="M200 337L171 307Q162 278 200 290Q238 278 229 307Z"/><path d="M182 302l6 -5" stroke="white"/>`,
  `<path fill="#fff9ea" stroke-width="6" d="M137 246L200 263L263 246Q272 329 200 288Q128 329 137 246Z"/>${rose(200, 286, "#ff7594")}`,
];

const skirt = (color: string, shade: string, hem: string) =>
  `<path fill="${color}" d="M130 323H270L308 388Q200 419 92 388Z"/>
  <path fill="${shade}" stroke="none" d="M157 333L142 389L116 384ZM180 350L179 397H157ZM243 333L258 389L284 384ZM220 350L221 397H243Z"/>
  <path stroke="${hem}" stroke-width="9" fill="none" d="M106 376Q200 400 294 376"/>`;
const waist = (color: string) =>
  `<path stroke-width="5" fill="${color}" d="M125 306Q200 320 275 306V328Q200 341 125 328Z"/>`;
const blouse = (color: string) =>
  `<path fill="${color}" d="M124 323Q114 274 151 236L200 249L249 236Q286 274 276 323Z"/>`;

export const dresses = [
  blouse("#fff2ce") +
    '<path fill="#f34058" stroke-width="6" d="M131 258H155L169 285H231L245 258H269L258 320H142Z"/>' +
    skirt("#ff455e", "#bd254a", "#ffcd9a") +
    waist("#be2747") +
    '<path fill="#fff9dc" stroke="none" d="M135 349h12v12h-12ZM169 340h12v12h-12ZM194 361h12v12h-12ZM219 340h12v12h-12ZM253 349h12v12h-12Z"/><path d="M193 300h14" stroke="#ffdb63"/>',
  blouse("#239d8b") +
    skirt("#40cbb1", "#1b867f", "#ffefad") +
    waist("#ffb343") +
    petals(200, 292) +
    petals(149, 355) +
    petals(200, 367) +
    petals(251, 355),
  blouse("#ff95c1") +
    '<path fill="#fb67a3" d="M132 330L268 330L320 373Q305 399 273 391Q236 414 200 396Q161 414 127 391Q95 399 80 373Z"/>' +
    '<path fill="#ffd7ea" stroke-width="5" d="M128 321H272L315 361L275 380L244 367L200 386L156 367L125 380L85 361Z"/>' +
    '<path fill="#ff92cc" stroke="none" d="M155 326L109 357L131 363ZM171 335L182 362L200 368L215 363L229 335ZM245 326L291 357L269 363Z"/>' +
    waist("#f0427c") +
    rose(200, 321, "#ff87af"),
  blouse("#f5fbff") +
    '<path fill="#497cc9" d="M136 262L200 285L264 262L244 294L200 311L156 294Z" stroke-width="5"/>' +
    skirt("#4077db", "#25409f", "#effaff") +
    waist("#264992") +
    '<path fill="#fc545e" stroke-width="5" d="M200 285L165 271V307L200 296L235 307V271Z"/>',
  blouse("#3d3284") +
    '<path fill="#46349d" d="M125 315H275Q311 341 323 392Q200 425 77 392Q89 341 125 315Z"/>' +
    '<path fill="#7965dc" stroke="#29215f" stroke-width="5" d="M183 326L145 394L100 384L134 326ZM217 326L255 394L300 384L266 326Z"/>' +
    '<path fill="none" stroke="#ffd260" d="M90 382Q200 412 310 382"/>' +
    waist("#ffbc4c") +
    '<path fill="#ffe697" stroke="none" d="M200 335L207 354L227 361L207 368L200 388L193 368L173 361L193 354ZM147 345h13v13h-13ZM240 345h13v13h-13ZM177 278h10v10h-10ZM213 278h10v10h-10Z"/>',
];
