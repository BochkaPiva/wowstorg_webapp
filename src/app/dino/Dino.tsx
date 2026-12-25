import { prizeArt } from "@/lib/park-art";
import { prizeCovers } from "@/lib/park";
import { hair, pendants, dresses } from "./collection";
import { portrait } from "./portrait";
import { Pixel } from "./Pixel";
import { paints, shadows, type Character } from "./pet";
const star =
  '<path d="M0 -16L5 -5L17 -4L8 4L11 16L0 10L-11 16L-8 4L-17 -4L-5 -5Z" fill="#ffdb47" stroke-width="4"/>';
const hats = [
  "",
  '<path fill="#ff755f" d="M108 121Q114 36 200 36Q286 36 292 121Z"/><path stroke="#b53a45" fill="none" stroke-width="4" d="M157 109Q157 54 192 38M243 109Q243 54 208 38"/><circle cx="200" cy="31" r="20" fill="#ffcd40"/><path d="M103 106Q200 73 297 106Q311 112 300 139Q200 112 100 139Q89 112 103 106Z" fill="#ff9271"/><g transform="translate(200 108) scale(.8)">' +
    star +
    "</g>",
  '<path d="M137 98L127 39L170 63L200 24L230 63L273 39L263 98Q200 82 137 98Z" fill="#ffca34"/><path d="M188 68L200 54L212 68L200 82Z" fill="#fb6287"/>',
  '<path fill="#ff525b" d="M109 117Q146 14 216 29Q291 26 321 100L276 74L289 114Z"/><circle cx="323" cy="102" r="23" fill="white"/><path d="M110 100Q200 68 290 100Q314 116 294 133Q200 109 106 133Q86 116 110 100Z" fill="white"/>',
  '<path fill="#4388ed" d="M108 119Q108 40 200 39Q282 39 294 119Z"/><circle fill="#ffb227" cx="200" cy="38" r="8"/><path fill="#2860c2" d="M105 110Q205 88 292 110Q354 137 246 125L106 131Z"/><g transform="translate(200 75)">' +
    star +
    "</g>",
  '<path d="M211 50L222 30" stroke-width="14"/><path fill="#f54265" d="M107 123C64 110 86 43 198 47C282 20 333 92 289 116Z"/><path d="M111 106Q210 82 291 102L293 119Q195 109 111 126Z" fill="#9e2351"/>',
  '<path fill="#8acd4f" d="M105 124Q120 44 200 54Q280 44 295 124Q204 104 105 124Z"/>' +
    [150, 250]
      .map(
        (x) =>
          '<circle cx="' +
          x +
          '" cy="55" r="30" fill="#9ae65c"/><circle cx="' +
          x +
          '" cy="54" r="18" fill="#fff"/><circle cx="' +
          x +
          '" cy="54" r="6"/>',
      )
      .join("") +
    '<path d="M177 85Q200 105 223 85" fill="none"/>',
  '<path d="M104 117L110 22L167 57Q200 47 233 57L290 22L296 117Q202 96 104 117Z" fill="#56486e"/><path d="M119 41L127 78L149 65ZM281 41L273 78L251 65Z" stroke-width="3" fill="#ffacc4"/><path fill="none" stroke="#fff" d="M183 83Q192 94 200 83Q209 94 217 83"/>',
  '<path d="M121 98L139 42Q200 22 261 42L277 98Z" fill="#ffda59"/><path fill="#32bda6" d="M126 78Q200 58 274 78L277 100H122Z"/><path d="M76 120Q119 64 280 90L325 120Q200 108 76 120Z" fill="#ffd158"/>',
  '<path d="M136 97L121 23Q200 5 279 23L263 97Z" fill="#403455"/><path d="M133 71Q200 56 267 71L264 96H136Z" fill="#eb547c"/><ellipse cx="200" cy="100" rx="112" ry="15" fill="#564772"/>',
  '<path d="M123 111L116 81C59 63 104 4 158 34C170 2 230 2 242 34C298 3 337 64 284 81L277 111Z" fill="#fff"/><path d="M118 91Q205 79 282 91L282 120Q200 108 118 120Z" fill="#f2edfc"/>',
  '<path d="M117 95Q113 5 151 26Q199 48 243 25Q277 9 287 94Z" fill="#b97142"/><path d="M116 67Q200 83 283 65L290 98H110Z" fill="#784333"/><path d="M71 77Q127 112 200 90Q278 106 329 77Q328 138 201 117Q72 136 71 77Z" fill="#eba55e"/><g transform="translate(200 79)">' +
    star +
    "</g>",
  '<circle cx="129" cy="60" r="36" fill="#ad6549"/><circle cx="271" cy="60" r="36" fill="#ad6549"/><path d="M102 124Q105 33 200 36Q294 33 298 124Q200 103 102 124Z" fill="#ca8655"/><path d="M158 76v7M242 76v7" stroke-width="9"/><ellipse cx="200" cy="88" rx="25" ry="19" fill="#ffdcac"/><path d="M193 84h14l-7 6Z"/>',
  '<path d="M126 101L167 19Q176 6 204 13L279 46L218 49L275 104Z" fill="#443488"/><ellipse cx="200" cy="109" rx="124" ry="18" fill="#7165dc"/><g transform="translate(183 62)">' +
    star +
    '</g><circle cx="220" cy="80" r="7" fill="#fff"/>',
  '<path d="M101 111Q200 38 299 111" fill="none" stroke="#377546" stroke-width="14"/>' +
    [0, 1, 2, 3, 4]
      .map(
        (i) =>
          '<g transform="translate(' +
          (116 + 42 * i) +
          " " +
          (72 + 7 * (i - 2) ** 2) +
          ')" stroke-width="4"><path d="M-16 0a10 10 0 0 1 9 -15a10 10 0 0 1 17 0a10 10 0 0 1 6 16a10 10 0 0 1 -14 14a10 10 0 0 1 -18 -15Z" fill="' +
          (i % 2 ? "#ffc6db" : "#fff") +
          '"/><circle r="8" fill="#ffbb24"/></g>',
      )
      .join(""),
  '<path d="M93 142Q82 33 200 33Q318 33 307 142Q200 83 93 142Z" fill="#8e553b"/><path d="M96 89H304" stroke-width="18"/>' +
    [151, 249]
      .map(
        (x) =>
          '<g transform="translate(' +
          x +
          ' 86)"><rect x="-43" y="-28" width="86" height="55" rx="21" fill="#d9944c"/><rect x="-32" y="-18" width="64" height="35" rx="13" fill="#89d5f5"/><path d="M-19 5l11 -13" stroke="white"/></g>',
      )
      .join(""),
  '<path d="M118 108Q31 41 200 38Q369 41 282 108Z" fill="#fff"/><path d="M119 95Q200 72 281 95L278 117Q200 100 122 117Z" fill="#2659a1"/><path d="M200 56v40m-19 -15q19 27 38 0M190 67h20" fill="none" stroke="#efb136"/>',
  ...hair,
];
const headband =
  '<g fill="none"><path stroke-width="24" d="M79 168C66 5 334 5 321 168"/><path stroke="#8570ea" stroke-width="12" d="M79 168C66 5 334 5 321 168"/></g>';
const earcups = [0, 1]
  .map(
    (i) =>
      '<g transform="' +
      (i ? "translate(400 0) scale(-1 1)" : "") +
      '"><rect x="67" y="128" width="43" height="77" rx="20" fill="#423273"/><rect x="52" y="136" width="38" height="61" rx="17" fill="#a89bff"/><path d="M64 153v17" stroke="#f0eaff" stroke-width="5"/></g>',
  )
  .join("");
const necks = [
  "",
  '<path fill="#ffb91e" d="M161 263Q152 301 122 315L143 341Q178 327 194 273Z"/><path fill="#ffda38" d="M125 243Q200 267 275 243Q290 275 264 282Q200 301 136 282Q110 275 125 243Z"/>',
  '<path d="M200 274Q140 225 157 299Q161 314 200 281Q239 314 243 299Q260 225 200 274Z" fill="#f45372"/><circle cx="200" cy="277" r="12" fill="#ffbb34"/>',
  '<path d="M129 245L200 330L272 245Z" fill="#39bea1"/><path d="M155 262L200 315L244 262" fill="none" stroke="#e1fff1"/>',
  '<path d="M145 248L200 311L255 248" fill="none" stroke="#ea486b" stroke-width="16"/><circle cx="200" cy="311" r="23" fill="#ffb41c"/><g transform="translate(200 311) scale(.8)">' +
    star +
    "</g>",
  '<path fill="#3661be" d="M178 253H222L210 276L222 337L200 355L178 337L190 276Z"/><path d="M190 276H210M186 314L212 300" stroke-width="4"/>',
  Array.from(
    { length: 11 },
    (_, i) =>
      '<circle cx="' +
      (135 + i * 13) +
      '" cy="' +
      (250 + 48 * Math.sin((Math.PI * i) / 10)) +
      '" r="10" stroke-width="3" fill="#fffafa"/>',
  ).join(""),
  headband + earcups,
  '<path d="M183 274L143 344L176 336L191 359L205 286L224 359L242 333L262 340L220 272Z" fill="#bd285d"/><path fill="#ff679c" d="M194 270Q123 211 135 293Q137 324 194 286L208 286Q277 327 265 263Q262 238 207 270Z"/><circle cx="200" cy="277" r="17" fill="#ffb6bb"/>',
  '<path d="M129 245L177 330H223L271 245" fill="none" stroke-width="12"/><rect x="146" y="298" width="108" height="67" rx="12" fill="#574968"/><path d="M155 301H245" stroke="#ddddee" stroke-width="10"/><circle cx="200" cy="331" r="27" fill="#b6f1ff"/><circle cx="200" cy="331" r="15" fill="#3e4273"/><path d="M213 319l-11 11" stroke="white"/>',
  '<path d="M145 250Q200 386 255 250" fill="none" stroke="#ffb02f" stroke-width="10"/><path d="M176 319L200 303L224 319L200 352Z" fill="#40dad3"/><path d="M185 319h30" stroke="#aefffa"/>',
  '<path d="M113 247L209 329L286 243Q207 281 113 247Z" fill="#ed585b"/><path d="M154 271l53 40 46 -40" fill="none" stroke="white"/><circle cx="273" cy="263" r="15" fill="#ffba32"/>',
  ...pendants,
];
const mittens = [
  "",
  ...[
    "#f65a5d",
    "#ffcb40",
    "#47a2ff",
    "#593694",
    "#57d1b3",
    "#faf3df",
    "#ffc125",
    "#bce6ff",
    "#e94357",
    "#5344bd",
  ].map((color, i) => {
    const mitt =
      '<path fill="' +
      color +
      '" d="M3 42Q-19 64 6 65Q26 96 49 69Q61 49 40 31Z"/>';
    const band = (fill: string) =>
      '<path d="M0 36L40 23Q53 25 48 41L6 55Q-5 53 0 36Z" fill="' +
      fill +
      '"/>';
    if (i === 4)
      return [3, 14]
        .map(
          (y) =>
            '<g transform="translate(0 ' +
            y +
            ') scale(1 .8)">' +
            band(y === 3 ? color : "#fda548") +
            "</g>",
        )
        .join("");
    if (i === 1) return band(color);
    return (
      mitt +
      band(
        [
          "#fff5ee",
          "",
          "#284d84",
          "#d28cff",
          "",
          "#405794",
          "#2d2334",
          "#5288eb",
          "#64b764",
          "#fff",
        ][i],
      ) +
      [
        "",
        "",
        "",
        "",
        "",
        "",
        '<path d="M6 62l42 -15" stroke-width="10"/>',
        '<path d="M22 51l7 21M14 64l22 -6M15 54l21 14" stroke="#fff" stroke-width="4"/>',
        '<path d="M15 59v1m12 5v1m7 -13v1" stroke="#ffdc7e" stroke-width="5"/>',
        '<path d="M12 53l9 17M22 50l9 17M32 47l9 17" stroke="#fff" stroke-width="4"/>',
      ][i] +
      (i === 3
        ? '<g transform="translate(28 60) scale(.6)">' + star + "</g>"
        : i === 5
          ? '<path stroke-width="4" d="M9 35L33 27" stroke="#ffce46"/>'
          : "")
    );
  }),
];
const glasses = [
  "",
  ...[
    "#ffbf2f",
    "#653d39",
    "#ff5175",
    "#34234d",
    "#278fac",
    "#935ce7",
    "#ffab18",
    "#459961",
    "#f06c53",
  ].map((frame, i) => {
    const path =
      i === 5
        ? "M-39 -16L0 -37L38 -16L38 16L0 36L-39 16Z"
        : i === 6
          ? "M-42 -14L-26 -32L27 -32L42 -14L35 24L0 35L-35 24Z"
          : i === 7
            ? "M-45 -26Q-5 -36 45 -26L26 22Q0 45 -26 22Z"
            : i === 8
              ? "M-40 0a40 29 0 1 0 80 0a40 29 0 1 0 -80 0"
              : i === 2
                ? "M0 37C-72 -7 -28 -55 0 -24C29 -55 72 -7 0 37Z"
                : i === 3
                  ? "M-42 -26H42Q36 39 0 34Q-36 32 -42 -26Z"
                  : i === 1
                    ? "M-36 -30H36V14Q36 35 0 35Q-36 35 -36 14Z"
                    : "M-36 0a36 36 0 1 0 72 0a36 36 0 1 0 -72 0";
    return (
      '<path d="M178 162Q200 148 222 162" fill="none" stroke-width="9"/>' +
      [147, 253]
        .map(
          (x) =>
            '<g transform="translate(' +
            x +
            ' 163)"><path d="' +
            path +
            '" stroke-width="12" fill="' +
            (i === 3 ? "#372c50" : i >= 5 ? frame : "#fff") +
            '" fill-opacity="' +
            (i === 3 ? 0.9 : i >= 5 ? 0.45 : 0.1) +
            '"/><path d="' +
            path +
            '" stroke-width="7" stroke="' +
            frame +
            '" fill="none"/><path d="M-19 -7L-9 -17" stroke="white" opacity=".8" stroke-width="4"/></g>',
        )
        .join("")
    );
  }),
];
const fabric = [
  "",
  "#f7f6ef",
  "#449baa",
  "#ea6675",
  "#ffffff",
  "#d2ddee",
  "#ffc62d",
  "#f15e70",
  "#302d47",
  "#8153d8",
  "#e79fb2",
  "#97543c",
  "#313369",
];
const prints = [
  "",
  '<path d="M137 309H263M132 338H268M138 367H262" stroke="#265393" stroke-width="14"/><path d="M145 266L200 307L255 266" fill="#2162ab"/>',
  '<path d="M143 259L171 344H229L257 259" stroke="#174758" stroke-width="15"/><rect x="160" y="315" width="80" height="58" rx="16" fill="#80dcca"/><circle cx="176" cy="303" r="7" fill="#ffdc44"/><circle cx="224" cy="303" r="7" fill="#ffdc44"/>',
  '<path d="M180 267V311M220 267V311" stroke="#fff"/><path d="M145 369Q164 351 166 332H234Q237 351 255 369Z" fill="#bd3152" stroke-width="4"/>',
  '<path d="M152 253L200 293L248 253M132 352h136" stroke="#2f9461" stroke-width="14" fill="none"/><circle cx="232" cy="316" r="15" fill="#d2ed63"/><path stroke="white" d="M224 308q13 12 15 14"/>',
  '<rect x="153" y="293" width="94" height="65" rx="13" fill="#546282"/><rect x="166" y="306" rx="4" width="68" height="17" fill="#9aedff"/><circle cx="180" cy="339" r="7" fill="#f44"/><path d="M204 339h21" stroke="white"/>',
  '<path d="M200 269V386M134 325l42 12M266 325l-42 12" stroke="#b36926"/><path d="M167 272l33 26 33 -26" fill="#ff8926"/>',
  '<path d="M141 345Q200 385 259 345L250 372Q200 400 150 372Z" fill="#60c583"/><path d="M171 305l-2 7M211 296l-2 7M233 326v7M192 333v7"/>',
  '<path d="M157 261L200 357L243 261Z" fill="#fff"/><path d="M125 280L191 354L157 261M275 280L209 354L243 261" fill="#555069"/><circle cx="200" cy="373" r="5" fill="white"/>',
  ["#f05c64", "#ffca3d", "#65ddcf"]
    .map(
      (color, i) =>
        '<path d="M' +
        (146 + i * 15) +
        " 352a" +
        (54 - i * 15) +
        " " +
        (54 - i * 15) +
        " 0 0 1 " +
        (108 - i * 30) +
        ' 0" stroke="' +
        color +
        '" fill="none" stroke-width="15"/>',
    )
    .join(""),
  '<path d="M154 252L230 348M246 252L170 348" stroke="#ffedcc" stroke-width="17"/><path d="M131 329H269V361H131Z" fill="#953d6b"/>',
  '<path d="M200 257V386M137 269L179 321L200 272L221 321L263 269" fill="#f9dbbb"/><path d="M141 340h41v25h-41zM218 340h41v25h-41z" fill="#b07652" stroke-width="4"/>',
  '<g transform="translate(200 323) scale(2.2)">' +
    star +
    '</g><path d="M145 305h8m95 -10h6m-9 54h8m-97 9h8" stroke="white"/>',
];
function garment(i: number, w: number) {
  if (!i) return "";
  if (i >= fabric.length)
    return (
      '<g transform="translate(200 0) scale(' +
      w / 76 +
      ' 1) translate(-200 0)">' +
      dresses[i - fabric.length] +
      "</g>"
    );
  const shape =
    "M155 242Q111 281 127 365Q200 408 273 365Q289 281 245 242Q200 275 155 242Z";
  return (
    '<g transform="translate(200 0) scale(' +
    w / 76 +
    ' 1) translate(-200 0)"><path fill="' +
    fabric[i] +
    '" d="' +
    shape +
    '"/><g stroke-width="4">' +
    prints[i] +
    '</g><path fill="none" d="M127 365Q200 408 273 365"/></g>'
  );
}
const shirts = [...fabric.map((_, i) => garment(i, 76)), ...dresses];
const sets = [[], hats, necks, mittens, glasses, shirts];
const crops = [
  "",
  "57 1 286 148",
  "94 205 212 175",
  "-19 11 89 87",
  "90 106 220 119",
  "95 227 210 177",
];
export function ItemArt({ slot, index }: { slot: number; index: number }) {
  if (!slot)
    return (
      <span
        className="dn-swatch"
        style={{
          background: paints[index],
          boxShadow: "inset 0 -8px " + shadows[index],
        }}
      />
    );
  return (
    <Pixel
      className="dn-item"
      width={56}
      height={44}
      viewBox={
        slot === 2 && index === 7
          ? "37 2 326 223"
          : slot === 5 && index >= fabric.length
            ? "62 225 276 198"
            : crops[slot]
      }
      ink={
        '<g fill="#2e1033" stroke="#2e1033" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">' +
        sets[slot][index] +
        "</g>"
      }
    />
  );
}
// Only fixed SVG fragments and numeric indices from the local wardrobe are used here.
type Appearance = {
  look: number[];
  sat: number;
  mood: number;
  age: number;
  heavy?: boolean;
  gear?: number[];
  seated?: boolean;
  asleep?: boolean;
  character?: Character | null;
};
function drawing({
  gear = [],
  look,
  sat,
  mood,
  age,
  heavy = false,
  seated = false,
  asleep = false,
  character = null,
}: Appearance) {
  const [skin, hat, neck, hands, specs = 0, shirt = 0] = look.map((v, i) => {
    if (gear.some(id => prizeCovers(id, i))) return 0;
    return v;
  }),
    C = paints[skin],
    D = shadows[skin],
    small = sat < 25,
    full = heavy,
    w = (small ? 57 : full ? 102 : 76) + age * 4,
    H = !asleep && (heavy || mood < 40),
    mid = asleep || mood < 70,
    X = 200 - w,
    Y = 200 + w;
  function arm(s: number) {
    if (seated) {
      // В позе сидя обе ладони на одной высоте с нижними концами подвесов.
      const joint = 200 - Math.min(w, 92);
      const glove = hands && ![2, 5].includes(hands);
      const fist =
        '<path d="M85 269C67 251 36 265 39 291C41 313 67 320 83 307Q96 295 85 285L90 279Z"/>' +
        '<path d="M40 280L55 281M42 293L56 294M85 285Q78 278 69 285" fill="none" stroke-width="5"/>';
      return (
        '<g transform="' +
        (s ? "translate(400 0) scale(-1 1)" : "") +
        '">' +
        '<path d="M' +
        (joint + 15) +
        " 283 Q" +
        (joint - 13) +
        " 302 80 271 L57 305 Q89 343 " +
        (joint + 9) +
        ' 327"/>' +
        (glove ? "" : fist) +
        (hands
          ? '<g transform="translate(126 298) rotate(125)">' +
            mittens[hands] +
            "</g>"
          : "") +
        "</g>"
      );
    }
    return (
      "<g " +
      (s
        ? 'class="arm" style="transform-origin:' + (Y - 7) + 'px 282px"'
        : "") +
      '><g transform="translate(' +
      (s ? Y - 7 : X + 7) +
      " 282) scale(" +
      (s ? 1 : -1) +
      ' 1)"><path fill="' +
      C +
      '" d="M-7 11Q10 -15 31 16Q57 52 33 67Q11 81 1 43Q-5 31 -7 11Z"/>' +
      mittens[hands] +
      "</g></g>"
    );
  }
  const ink = "#301038",
    zoom = [1, 0.88, 0.78][age];
  const mirror = (shape: string) =>
    shape + '<g transform="translate(400 0) scale(-1 1)">' + shape + "</g>";
  const headphones = !asleep && neck === 7;
  const top = headphones ? headband + hats[hat] + earcups : hats[hat];
  const face = (closed = 0) =>
    portrait(
      C,
      D,
      character,
      closed,
      H ? "sad" : asleep ? "sleep" : mid ? "calm" : "grin",
      !hat && !headphones,
    ) +
    (asleep ? "" : glasses[specs]) +
    top;
  if (asleep) {
    const rest =
      '<path fill="' +
      D +
      '" d="M99 389Q101 210 246 210Q386 227 362 369Q342 421 252 418L108 415Z"/><path stroke="none" d="M188 240Q314 162 358 304L314 342Z"/>' +
      '<path stroke="#fff3ff" opacity=".36" fill="none" d="M253 221Q301 221 329 254"/>' +
      '<g transform="translate(165 372) rotate(-11) scale(.89) translate(-200 -247)">' +
      face(2) +
      "</g>" +
      '<path fill="' +
      D +
      '" d="M358 300Q391 436 201 415Q168 410 204 394Q280 385 301 324Z"/><path d="M350 304Q361 393 205 405Q282 384 295 334Z" stroke="none"/>' +
      '<path d="M88 408Q101 376 138 392Q160 418 123 418H91Z"/>';
    return { rest, C, ink };
  }
  const tail = seated
    ? '<path fill="' +
      D +
      '" d="M225 354Q314 390 366 330Q391 310 365 364Q342 402 230 393Z"/>'
    : '<path fill="' +
      D +
      '" d="M286 367L278 304L312 329L320 294L340 308L350 279L369 306Q353 383 286 367Z"/><path fill="' +
      D +
      '" d="M211 329Q310 381 355 304Q379 268 368 321Q355 408 214 395Z"/><path stroke="none" d="M286 347Q340 342 365 297Q345 368 279 369Z"/>';
  const body =
    '<path fill="' +
    D +
    '" d="M139 342Q107 366 113 412L183 410L200 378L218 410H286Q294 366 261 342Z"/>' +
    '<g transform="translate(200 0) scale(' +
    w / 76 +
    ' 1) translate(-200 0)">' +
    '<path fill="' +
    D +
    '" d="M163 228Q110 292 123 355Q139 427 230 399Q327 360 237 228Z"/>' +
    '<ellipse stroke="none" cx="195" cy="319" rx="67" ry="75"/><ellipse cx="200" cy="333" rx="56" ry="65" fill="#ffd488" stroke-width="6"/><ellipse fill="#ffeab5" stroke="none" cx="194" cy="322" rx="46" ry="48"/><path d="M148 319Q202 334 252 319M151 351Q200 365 249 351" stroke="#eaa261" stroke-width="5" fill="none"/></g>' +
    garment(shirt, w);
  const feet = mirror(
    seated
      ? '<ellipse cx="139" cy="404" rx="43" ry="49"/><ellipse cx="139" cy="416" rx="26" ry="23" stroke="none" fill="#ffb497"/><path stroke-width="5" fill="#fff6d8" d="M105 384Q110 352 125 379Q135 346 146 378Q164 351 170 387Q139 377 105 384Z"/>'
      : '<path d="M112 395Q146 372 176 394Q193 406 182 419H105Q93 406 112 395Z"/><path fill="#fff1d2" stroke-width="5" d="M104 418Q103 388 122 417Q126 390 142 417Z"/>',
  );
  const head = "translate(200 252) scale(" + zoom + ") translate(-200 -252)";
  return { C, ink, Y, arm, face, feet, tail, head, body, neck };
}

// One source of geometry for the room and the 80 × 96 sprites used in the park.
function wrap(C: string, ink: string, markup: string, origin?: string) {
  return '<g fill="' + C + '" stroke="' + ink +
    '" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">' +
    (origin ? '<g transform="' + origin + '">' + markup + "</g>" : markup) + "</g>";
}

// Keep the layer order identical on the client and in the shared park sprite.
function accessories({ gear = [], age, asleep, seated }: Appearance) {
  const ink = (ids: number[]) => ids.filter(id => gear.includes(id)).map(id => prizeArt[id]).join("");
  const scale = [1, 0.88, 0.78][age] ?? 1;
  const head = ink([13,0,4,9,11,12,15]);
  return {
    body: asleep ? "" : ink([5,1,16,14,6,3,8,2]),
    head: head && !asleep ? '<g transform="translate(40 50.4) scale('+scale+') translate(-40 -50.4)">'+head+'</g>' : "",
    feet: asleep || seated ? "" : ink([7,10]),
  };
}

export function parkPortrait(props: Appearance) {
  const d = drawing({...props, asleep:false, seated:false});
  if(!d.face) throw Error("Unexpected sleeping pose");
  const { C, ink, arm, face, feet, tail, head, body, neck }=d;
  const gear = accessories({...props, asleep:false, seated:false});
  const overlay = (markup:string) => '<g transform="scale(5)">'+markup+'</g>';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="288" viewBox="0 0 400 480" shape-rendering="crispEdges">'+
    wrap(C,ink,tail+body+arm(0)+arm(1)+(neck!==7&&neck>0?necks[neck]:""))+
    overlay(gear.body)+wrap(C,ink,face(),head)+overlay(gear.head)+wrap(C,ink,feet)+overlay(gear.feet)+'</svg>';
}

export function Dino(props:Appearance) {
  const {seated=false}=props;
  const d=drawing(props);
  const layer = (markup: string, name: string, origin?: string) => (
    <Pixel width={80} height={96} viewBox="0 0 400 480" className={name}
      ink={wrap(d.C,d.ink,markup,origin)} />
  );
  if(!d.face) {
    const rest=d.rest;
    return (
      <span className="dn-art">
        <span className="dn-body dn-curled">{layer(rest, "dn-resting")}</span>
      </span>
    );
  }
  const { Y, arm, face, feet, tail, head, body, neck }=d;
  const gear = accessories(props);
  const accessory = (markup:string, name="dn-trophy") => markup &&
    <Pixel width={80} height={96} viewBox="0 0 80 96" ink={markup} className={name} />;
  return (
    <span className="dn-art">
      <span className="dn-body">
        {layer(tail, "tail")}
        <span className="breath">
          {layer(body + arm(0), "dn-base-body")}
          <span
            className={seated ? "dn-grip" : "arm"}
            style={{ transformOrigin: (Y - 7) / 4 + "% 59%" }}
          >
            {layer(arm(1), "dn-paw")}
          </span>
          {neck !== 7 && neck > 0 && layer(necks[neck], "dn-neck")}
          {accessory(gear.body, props.gear?.includes(5) ? "dn-trophy cloak" : "dn-trophy")}
          <span className="head">
            {layer(face(2), "dn-shut", head)}
            {layer(face(), "eyes", head)}
            {layer(face(1), "dn-winking", head)}
            {accessory(gear.head)}
          </span>
        </span>
        {layer(feet, seated ? "dn-sole" : "dn-feet")}
        {accessory(gear.feet)}
      </span>
    </span>
  );
}
