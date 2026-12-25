import { memo, type CSSProperties } from "react";
import { Pixel } from "./Pixel";

function Window({ night: n }: { night: boolean }) {
  const edge = n ? "#45356c" : "#a55759",
    cream = n ? "#9e92d6" : "#fff6cd",
    shade = n ? "#7160ae" : "#efaf7b";
  return (
    <Pixel scenery width={86} height={109} className="dn-window">
      <path
        d="M3 103V40a40 39 0 0 1 80 0v63Z"
        fill={cream}
        stroke={edge}
        strokeWidth="2"
      />
      <defs>
        <clipPath id="arch">
          <path d="M9 96V42a34 34 0 0 1 68 0v54Z" />
        </clipPath>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor={n ? "#202461" : "#70cafe"} />
          <stop offset="1" stopColor={n ? "#7561bb" : "#ffefcc"} />
        </linearGradient>
      </defs>
      <g clipPath="url(#arch)">
        <rect width="86" height="99" fill="url(#sky)" />
        {n ? (
          <>
            <path d="M53 21a11 11 0 1 0 12 15Q49 36 53 21" fill="#fff3be" />
            {Array.from({ length: 23 }, (_, i) => (
              <path
                key={i}
                d="M1 0h1v1h1v1H2v1H1V2H0V1H1Z"
                transform={
                  "translate(" +
                  (((i * 17) % 61) + 12) +
                  " " +
                  (16 + ((i * 11) % 53)) +
                  ") scale(" +
                  (i % 3 ? 0.5 : 1) +
                  ")"
                }
                fill="#fcf4ff"
              />
            ))}
          </>
        ) : (
          <>
            <circle cx="55" cy="31" r="14" fill="#ffefa8" opacity=".36" />
            <circle cx="55" cy="31" r="10" fill="#fff9db" />
            <path
              fill="#fffee8"
              d="M0 43h10v-4h5v-4h8v3h5v5h6v3h8v3H0Zm52 14h5v-3h5v-5h9v-4h14v13H52Z"
            />
          </>
        )}
        <path
          d="M4 73L26 51L50 73L67 62L89 76V99H0"
          fill={n ? "#514298" : "#8d9ed8"}
        />
        <path
          d="M14 63L26 51L37 62L30 60L27 62L24 58Z"
          fill={n ? "#897acd" : "#ffecec"}
        />
        <path
          d="M0 83Q14 63 42 75Q65 63 90 70V98H0"
          fill={n ? "#33407b" : "#5cb997"}
        />
        <path d="M0 84Q40 68 88 84V100H0" fill={n ? "#435690" : "#abd977"} />
        {[14, 25, 61, 69, 74].map((x, i) => (
          <path
            key={x}
            transform={"translate(" + x + " " + (74 + ((i * 5) % 8)) + ")"}
            d="M0 -10L-3 -3h2l-4 6h10L1 -3h2Z"
            fill={n ? "#212b5a" : "#378c78"}
          />
        ))}
        <path stroke={edge} strokeWidth="6" d="M43 0V100M5 53H82" />
        <path stroke={cream} strokeWidth="4" d="M43 0V100M5 53H82" />
      </g>
      <path
        d="M9 96V42a34 34 0 0 1 68 0v54Z"
        stroke={edge}
        strokeWidth="1.6"
        fill="none"
      />
      {[false, true].map((m) => (
        <g
          key={String(m)}
          transform={m ? "translate(86 0) scale(-1 1)" : undefined}
        >
          <path
            d="M0 3H28V17H26V29H23V39H20V48H17V55H14V64H11V72H13V83H16V98H0"
            fill={shade}
            stroke={edge}
            strokeWidth="2.6"
          />
          <path
            d="M1 6H8V24H6V45H4V60H1ZM12 7H22V18H20V28H18V39H16V45H13V51H10V39H12V26H14V13H12ZM4 69H10V81H12V96H8V87H6V81H4Z"
            fill={cream}
          />
          <path
            d="M0 5H26V9H0ZM0 60H13V68H0"
            fill={n ? "#ac80a5" : "#ffb53e"}
            stroke={edge}
            strokeWidth="2"
          />
          <rect
            x="1"
            y="62"
            width="9"
            height="2"
            fill={n ? "#e8b9da" : "#fff693"}
          />
        </g>
      ))}
      <path d="M0 98H86V105H0" fill={shade} stroke={edge} strokeWidth="2" />
      <rect x="1" y="99" width="84" height="3" fill={cream} />
    </Pixel>
  );
}
function Shelf({ night: n }: { night: boolean }) {
  const ink = n ? "#352853" : "#934550",
    mid = n ? "#67528a" : "#da8060",
    light = n ? "#9675a1" : "#ffbc75",
    rim = n ? "#c68b92" : "#ffdd90";
  return (
    <Pixel scenery width={69} height={123} className="dn-shelf">
      <path d="M10 7H53V58H10Z" fill="#56245c" opacity=".2" />
      <g stroke={ink} strokeWidth="2.6" fill={light}>
        <rect x="8" y="2" width="42" height="51" />
        <rect x="11" y="5" width="36" height="45" fill={rim} />
        <rect
          x="14"
          y="8"
          width="30"
          height="39"
          fill={n ? "#413a88" : "#9760cf"}
          strokeWidth="1"
        />
        <path
          fill={n ? "#ffd36b" : "#ffda42"}
          stroke="#c36449"
          strokeWidth="1"
          d="M29 14L33 23L43 24L36 31L38 41L29 36L20 41L22 31L15 24L25 23Z"
        />
        <path
          d="M25 26v4M33 26v4M27 31v2h4v-2"
          strokeWidth="2.2"
          fill="none"
          stroke="#512454"
        />
        <path fill={mid} d="M3 111H11V119H3ZM56 111H64V119H56Z" />
        <rect x="2" y="76" width="64" height="38" fill={mid} />
        {[0, 1].map((i) => (
          <g transform={"translate(0 " + i * 15 + ")"} key={i}>
            <rect x="5" y="81" width="58" height="14" />
            <path d="M6 83H62" stroke={rim} />
            <path d="M6 93H62" stroke={mid} />
            <rect x="31" y="86" width="6" height="4" fill={rim} />
          </g>
        ))}
        <path d="M0 75H68V80H0Z" fill={rim} />
        <path d="M37 69H61V74H37Z" fill="#9070da" />
        <path d="M40 64H59V69H40Z" fill="#ff8e81" />
        <path d="M37 59H57V64H37Z" fill="#ffd77f" />
        <path
          stroke={n ? "#282955" : "#385563"}
          d="M13 66V63Q4 64 4 56Q4 51 9 54V58H13V51Q17 45 21 51V59H24V55Q29 50 30 56Q31 64 21 64V68Z"
          fill={n ? "#497481" : "#49a774"}
        />
        <path d="M16 51V61M7 55V58" stroke={n ? "#69afa6" : "#a1e883"} />
        <path d="M7 65H27L25 75H9Z" fill="#aa79e4" />
        <path d="M9 68H25" stroke="#e4adff" />
      </g>
    </Pixel>
  );
}
function Lamp({ night: n }: { night: boolean }) {
  return (
    <Pixel scenery width={42} height={106} className="dn-lamp">
      <path stroke="#60314b" strokeWidth="3" d="M21 0V79" />
      <g stroke="#643457" strokeWidth="2">
        <circle cx="21" cy="97" r="7" fill={n ? "#fffdd0" : "#ffe692"} />
        <path d="M17 79V75H25V79Q34 80 39 97H3Q8 80 17 79Z" fill="#e98758" />
        <path
          d="M8 91Q12 80 20 80H24Q30 80 33 91Z"
          fill={n ? "#ffdf81" : "#ffc54e"}
          stroke="none"
        />
        <path d="M14 86l4-4" stroke="#fff1a9" />
        <path d="M4 95H38" stroke="#ffb45e" />
      </g>
    </Pixel>
  );
}

function Planks({ night: n }: { night: boolean }) {
  return (
    <Pixel scenery width={280} height={136} className="dn-planks" stretch>
      <rect width="280" height="136" fill={n ? "#79658d" : "#efab7c"} />
      {[0, 17, 41, 72, 110].map((y, i) => {
        const h = [17, 24, 31, 38, 47][i];
        return (
          <g
            key={y}
            transform={"translate(0 " + y + ")"}
            stroke={n ? "#584979" : "#ce785c"}
            strokeWidth="1.2"
          >
            <rect width="280" height={h} fill={n ? "#6c6092" : "#f6b17a"} />
            <path
              d="M0 2H280"
              stroke={n ? "#9981b6" : "#ffd794"}
              strokeWidth="2"
            />
            {Array.from({ length: 9 }, (_, j) => {
              const x = (j - 4) * (46 + y * 0.13) + 140 + (i % 2) * 20;
              return (
                <g
                  key={j}
                  transform={
                    "translate(" + x + " 0) skewX(" + (x - 140) * 0.19 + ")"
                  }
                >
                  <path
                    d={"M0 0v" + h + "h3V0"}
                    fill={n ? "#9483ac" : "#ffda95"}
                    stroke="none"
                  />
                  <path d={"M0 0v" + h} />
                  <path
                    d={"M6 " + h * 0.35 + "h9m4 2h4M27 " + h * 0.65 + "h11"}
                    stroke={n ? "#8b75a0" : "#ffcc8b"}
                  />
                </g>
              );
            })}
          </g>
        );
      })}
      <path d="M0 0H280V6H0" fill="#6d3254" opacity=".22" />
      <path
        d="M0 4L170 70L241 70L54 4ZM66 4L251 70H280V57L126 4Z"
        fill={n ? "#a9b9ff" : "#fff6b3"}
        opacity={n ? ".18" : ".53"}
      />
    </Pixel>
  );
}
export const Rug = memo(function Rug() {
  return (
    <Pixel scenery width={154} height={40} className="dn-mat" stretch>
      <ellipse cx="77" cy="22" rx="76" ry="18" fill="#ad5754" />
      <ellipse cx="77" cy="20" rx="76" ry="18" fill="#ffaf60" />
      <ellipse cx="77" cy="18" rx="76" ry="17" fill="#ffebae" />
      <ellipse
        cx="77"
        cy="18"
        rx="70"
        ry="14"
        stroke="#ef9959"
        strokeWidth="1.6"
        strokeDasharray="4 3"
        fill="#fff1bf"
      />
      <ellipse cx="77" cy="19" rx="38" ry="7" fill="#ecac6c" />
      <ellipse cx="77" cy="19" rx="29" ry="5" fill="#c67a62" />
    </Pixel>
  );
});
const Interior = memo(function Interior({
  night = false, theme,
}: {
  theme?:string;
  night?: boolean;
}) {
  return (
    <div className={"dn-interior" + (night ? " dn-midnight" : "")}>
      <Pixel scenery width={264} height={224} className="dn-wall" stretch>
        <defs>
          <linearGradient id="wall" x2="0" y2="1">
            <stop stopColor={night ? "#47458c" : theme==="fir"?"#377579":theme==="amber"?"#f39c61":theme==="mint"?"#89ded3":theme==="blue"?"#6873be":"#f2bce1"} />
            <stop offset="1" stopColor={night ? "#8883c7" : theme==="fir"?"#cdece0":theme==="amber"?"#fff1b3":theme==="mint"?"#ffe6b3":theme==="blue"?"#cfb9ef":"#ffceab"} />
          </linearGradient>
          <pattern
            id="mark"
            patternUnits="userSpaceOnUse"
            width="32"
            height="28"
          >
            <path d="M0 0h2v2H0ZM16 12h2v2h-2Z" fill="#fff" opacity=".19" />
          </pattern>
        </defs>
        <rect width="264" height="224" fill="url(#wall)" />
        <rect width="264" height="224" fill="url(#mark)" />
        {theme && Array.from({length:12},(_,k)=>
          <g key={k} transform={"translate("+(15+k*22)+" "+(54+((k*17)%6)*12)+")"}>
            {theme==="fir" ? <><path fill="#246356" d="M-1 -7h2v2h2v3H2v1h2v3H3v1h2v2H1v2h-2V5h-4V3h2V2h-1v-3h2v-1h-1v-3h2z"/><path fill="#fffde6" d="M-1 -7h2v2h2v1h-6v-1h2zM-4 -1h3v1h-3z"/></> :
              theme==="amber" ? <path fill="#fff1ba" d="M-1 -6h2v4h2v1h3v2H2v2H1v3h-2V2h-2V1h-3v-2h4v-2h1z"/> :
              theme==="blue"?<path fill="#fff4b9" d="M-4 -4h4v2h-2v4h4v-2h2v4h-8zM3 -4h2v2H3z"/>:<path fill="#419595" opacity=".48" d="M0 0v-4h5v2H3v2H1v3H-1V1H-4v-4h2v2h2z"/>}
          </g>)}
        <path
          d="M0 90L206 224H240L0 50ZM0 103L187 224H142L0 139Z"
          opacity={night ? ".09" : ".26"}
          fill={night ? "#bec3ff" : "#fff5b5"}
        />
      </Pixel>
      <Planks night={night} />
      {night && (
        <Pixel scenery width={96} height={114} className="dn-lamplight">
          <path fill="#ffc171" opacity=".17" d="M38 0H58L96 108H0Z" />
          <path fill="#ffc171" opacity=".16" d="M40 0H56L84 86H12Z" />
          <path fill="#ffe193" opacity=".18" d="M41 0H55L72 58H24Z" />
        </Pixel>
      )}
      <Window night={night} />
      <Shelf night={night} />
      <Lamp night={night} />
    </div>
  );
});
export function Scenery({ sleepMs,theme }: { sleepMs?: number;theme?:string }) {
  return (
    <div
      className="dn-world"
      data-night={!!sleepMs || undefined}
      style={{ "--night": sleepMs + "ms" } as CSSProperties}
      aria-hidden="true"
    >
      <Interior theme={theme} />
      {sleepMs && <Interior night theme={theme}/>}
    </div>
  );
}
