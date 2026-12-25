import type { Coupon } from "@/lib/greenwich-coupon";

export function TicketMark({ kind }: { kind: Coupon["kind"] }) {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
        {kind === "MONTHLY" ? (
          <g transform="rotate(-14 24 24)">
            <path d="M4 10h40v9a5 5 0 0 0 0 10v9H4v-9a5 5 0 0 0 0-10Z" fill="#ffdd69" />
            <path d="M30 11v4m0 6v5m0 6v5M13 29l10-10" />
            <circle cx="14" cy="20" r="1" />
            <circle cx="22" cy="28" r="1" />
          </g>
        ) : kind === "LEGEND" ? (
          <>
            <path fill="#ffda65" d="m5 14 10 8 9-14 9 14 10-8-4 21H9Z" />
            <path d="M11 40h26m-13-17v5" />
          </>
        ) : kind === "RATING_BOOST" ? (
          <>
            <path d="m5 23 19-17 19 17-6 6-13-11-13 11Z" fill="#ffda65" />
            <path d="m11 39 13-11 13 11" />
          </>
        ) : (
          <>
            <path d="M24 41 7 24C-2 12 13 1 24 14 35 1 50 12 41 24Z" fill="#ff9c9d" />
            <path d="M18 23h12m-6-6v12" />
          </>
        )}
      </g>
    </svg>
  );
}
