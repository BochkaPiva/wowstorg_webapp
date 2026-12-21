import { Dino } from "./Dino";
import { moments, type Pet } from "./pet";
import { Icon } from "../_ui/Playroom";

export function AlbumIcon() {
  return (
    <svg
      viewBox="0 0 40 40"
      width="30"
      height="30"
      fill="none"
      stroke="#332050"
      strokeWidth="2.4"
      strokeLinejoin="round"
    >
      <rect
        x="3"
        y="9"
        width="27"
        height="26"
        rx="4"
        transform="rotate(-12 3 9)"
        fill="#ffd162"
      />
      <rect x="10" y="8" width="26" height="26" rx="4" fill="#fff" />
      <path d="M14 27v-15h18v15Z" fill="#bbb1fc" stroke="none" />
      <path d="M14 27l7-9 5 5 3-2 3 6Z" fill="#6941ca" stroke="none" />
      <circle cx="27" cy="16" r="2.6" fill="#fff8b4" stroke="none" />
    </svg>
  );
}
type Shot = Pet["album"][number];
export function Album({
  p,
  memory,
  select,
  wear,
}: {
  p: Pet;
  memory: Shot | null;
  select: (m: Shot) => void;
  wear: (look: number[]) => void;
}) {
  const full = p.album.length === moments.length;
  const prizeLook = p.outfit.map((v, i) => (i === 5 ? 12 : v));
  const chosen = memory?.look ?? (full ? prizeLook : null);
  return (
    <div className="dg-body db-album">
      <h2>
        Альбом{" "}
        <span>
          {p.album.length} / {moments.length}
        </span>
      </h2>
      <p>
        {full
          ? "Все снимки собраны. В гардеробе ждёт «Звездопад»."
          : "Открой восемь снимков и получи свитер «Звездопад». Каждый снимок запоминает наряд Дино."}
      </p>
      <div className="db-shots">
        {moments.map(([id, title, hint]) => {
          const shot = p.album.find((s) => s.id === id);
          return (
            <button
              key={id}
              data-moment={id}
              disabled={!shot}
              aria-label={shot ? title : hint}
              aria-pressed={memory?.id === id}
              onClick={() => shot && select(shot)}
            >
              {shot ? (
                <>
                  <div className="db-photo">
                    <Dino
                      seated={id === "walk"}
                      sat={58}
                      mood={85}
                      asleep={id === "nap"}
                      age={shot.age}
                      look={shot.look}
                      character={p.character}
                    />
                    <svg
                      viewBox="0 0 100 100"
                      aria-hidden="true"
                      className="db-ink"
                      fill="#fff"
                    >
                      {id === "head" && (
                        <path
                          fill="#ff6898"
                          d="M17 30C-5 16 13 6 17 17C24 5 37 19 17 30Z"
                        />
                      )}
                      {id === "nose" && (
                        <path
                          fill="none"
                          stroke="white"
                          strokeWidth="3"
                          strokeLinecap="round"
                          d="M82 34l6-6m-5 13 10-1m-11 8 7 5"
                        />
                      )}
                      {id === "belly" && (
                        <path d="M12 49l2 8 6 2-6 2-2 8-2-8-6-2 6-2zM83 14l2 10 8 2-8 2-2 10-2-10-8-2 8-2z" />
                      )}
                      {id === "tail" && (
                        <path
                          d="M77 59Q91 57 88 44M81 65Q98 63 94 51"
                          fill="none"
                          stroke="white"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                      )}
                      {id === "meal" && (
                        <g stroke="#492147" strokeWidth="2">
                          <path
                            d="M22 74q-19-8-12 11t18 6q14-20-6-17"
                            fill="#ff6568"
                          />
                          <path d="M22 74q0-12 9-10q2 7-9 10" fill="#55ce83" />
                        </g>
                      )}
                      {id === "bath" && (
                        <g
                          opacity=".9"
                          stroke="white"
                          strokeWidth="1.6"
                          fill="#92ddff"
                        >
                          <circle cx="13" cy="31" r="8" />
                          <circle cx="82" cy="80" r="10" />
                          <circle cx="88" cy="62" r="5" />
                          <circle cx="13" cy="74" r="5" />
                        </g>
                      )}
                      {id === "nap" && (
                        <path
                          fill="#ffea9c"
                          d="M86 6a11 11 0 1 0 10 16Q81 21 86 6Z"
                        />
                      )}
                    </svg>
                  </div>
                  <span>{title}</span>
                </>
              ) : (
                <>
                  <AlbumIcon />
                  <span>{hint}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
      {chosen && (
        <div className="db-action">
          <small>
            {memory
              ? new Date(memory.at).toLocaleDateString("ru-RU", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  timeZone: "Asia/Omsk",
                })
              : "Награда"}
          </small>
          <button onClick={() => wear(chosen)}>
            {memory ? "Надеть этот образ" : "Надеть свитер"}
            <Icon name="arrow" size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
