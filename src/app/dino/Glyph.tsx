const art = {
  infinity: (
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      d="M0 7H2V5H7V6H9V8H11V6H13V5H18V7H20V13H18V15H13V14H11V12H9V14H7V15H2V13H0ZM2 8V12H3V13H6V12H7V11H8V9H7V8H6V7H3V8ZM18 8V12H17V13H14V12H13V11H12V9H13V8H14V7H17V8Z"
    />
  ),
  food: (
    <>
      <path
        fill="#ff5750"
        d="M9 6H5V7H3V9H2V14H3V16H4V18H6V19H9V18H11V19H15V17H17V14H18V9H17V7H15V6H12V7H9Z"
      />
      <path
        fill="#b6234c"
        stroke="none"
        d="M4 15H7V16H13V15H15V12H17V14H16V16H14V18H12V17H8V18H6V17H5Z"
      />
      <path d="M10 7V4H9V3H8V2" />
      <path fill="#75d66b" d="M10 6V4H12V2H17V4H15V5H14V6Z" />
      <path stroke="#fff2c3" d="M5 12V9H7" />
    </>
  ),
  heart: (
    <>
      <path
        fill="#ff4564"
        d="M2 5H4V3H8V4H9V5H11V4H12V3H16V5H18V11H16V13H14V15H12V17H11V18H9V17H8V15H6V13H4V11H2Z"
      />
      <path
        stroke="none"
        fill="#bd1c57"
        d="M3 9H5V11H7V13H9V14H11V12H13V10H15V8H17V11H15V13H13V15H11V17H9V15H7V13H5V11H3Z"
      />
      <path d="M4 9V6H6V5H8" stroke="#fff9de" />
    </>
  ),
  happy: (
    <>
      <path
        fill="#ffd04e"
        d="M2 7H3V5H5V3H7V2H13V3H15V5H17V7H18V13H17V15H15V17H13V18H7V17H5V15H3V13H2Z"
      />
      <path d="M6 7V10M13 7V10M5 12H7V14H12V12H14" strokeWidth="1.6" />
      <path d="M5 6H7V5H10" stroke="#fff" />
    </>
  ),
  energy: (
    <>
      <path fill="#ffbd37" d="M10 1H16L11 8H17L6 19L9 12H3Z" />
      <path stroke="#fff896" strokeWidth="2" d="M12 2L7 10H13" />
    </>
  ),
  bath: (
    <>
      <path
        fill="#67bdff"
        d="M2 12H3V10H5V8H11V6H16V8H18V10H19V15H17V17H4V16H2Z"
      />
      <path fill="#94eeff" d="M2 4H3V3H7V4H8V7H7V8H3V7H2ZM10 2H13V5H10Z" />
      <path d="M5 14V11H8M13 9H15V11" stroke="#fff" />
    </>
  ),
  sleep: (
    <>
      <path
        fill="#ffca3e"
        d="M11 2H7V3H5V4H4V6H2V13H3V15H5V17H7V18H13V17H15V15H17V12H13V11H11V9H9V4H11Z"
      />
      <path fill="#ffdd4e" d="M15 2L16 5L19 6L16 7L15 10L14 7L11 6L14 5Z" />
      <path stroke="#fff7b1" d="M5 12V7H6V5H8" />
    </>
  ),
  walk: (
    <>
      <path fill="#4fb284" d="M1 17L8 4L11 10L14 5L19 17Z" />
      <path fill="#fff" d="M5 10L8 4L11 10L8 9ZM12 9L14 5L16 9Z" />
      <path stroke="#254865" d="M9 14L11 10" />
      <rect x="13" y="1" width="3" height="3" fill="#ffd153" stroke="none" />
    </>
  ),
  wear: (
    <>
      <path
        fill="#b08bfd"
        d="M2 6H4V4H7V3H8V5H12V3H14V4H16V6H18V11H15V18H5V11H2Z"
      />
      <path d="M5 8V12M15 8V12M6 16H14" stroke="#784ab9" />
      <path d="M11 9H14V12H11Z" fill="#ffde63" strokeWidth="1" />
    </>
  ),
  coin: (
    <>
      <path
        fill="#ffa63b"
        d="M6 2H14V4H16V6H18V14H16V16H14V18H6V16H4V14H2V6H4V4H6Z"
      />
      <rect
        x="5"
        y="5"
        width="10"
        height="10"
        fill="#ffdf54"
        stroke="#dc7e1a"
      />
      <path d="M9 6H11V14H9Z" fill="#ef8513" stroke="none" />
      <path d="M4 9V6H6V4H10" stroke="#fffa99" />
    </>
  ),
};
export function Glyph({ name }: { name: keyof typeof art }) {
  return (
    <svg
      aria-hidden="true"
      width="32"
      height="32"
      viewBox="0 0 20 20"
      shapeRendering="crispEdges"
      fill="none"
      stroke="#431535"
      strokeWidth="1.25"
      strokeLinejoin="round"
    >
      {art[name]}
    </svg>
  );
}
