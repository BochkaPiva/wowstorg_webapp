import {
  rewardStart,
  bands,
  perfectBonus,
  reviewBonus,
} from "@/lib/dino-rewards";
import type { Pet } from "./pet";
import { Glyph } from "./Glyph";

export function Wallet({
  p,
  partner,
  unlimited,
  parkCoins,
  loading,
  error,
  retry,
  shop,
}: {
  p: Pet;
  partner: boolean;
  unlimited: boolean;
  parkCoins: number;
  loading: boolean;
  error: boolean;
  retry: () => void;
  shop: () => void;
}) {
  const completed = p.receipts.reduce((sum, o) => sum + o.base, 0);
  const quality = p.receipts.filter((o) => o.perfect).length * perfectBonus;
  const reviews = p.receipts.filter((o) => o.review).length * reviewBonus;
  const cared = p.daily.length > 0;
  return (
    <div className="dn-wallet">
      <h2>Мои монеты</h2>
      <strong className="dn-balance">
        <Glyph name="coin" />
        {unlimited ? (
          <>
            <Glyph name="infinity" />
            <span>Без лимита</span>
          </>
        ) : (
          p.coins
        )}
      </strong>
      {unlimited ? (
        <p>
          Для команды ВАУСТОРГА магазин бесплатный. Свитер «Звездопад» — за 8
          снимков в альбоме.
        </p>
      ) : (
        <dl>
          <div>
            <dt>Вход сегодня</dt>
            <dd>+1</dd>
          </div>
          <div>
            <dt>Первый уход за день</dt>
            <dd>{cared ? "+1" : "Можно получить +1"}</dd>
          </div>
        </dl>
      )}
      {partner && (
        <>
          <details>
            <summary>
              За заявки и оценки <b>+{completed + quality + reviews}</b>
            </summary>
            <dl>
              <div>
                <dt>Закрытые заявки</dt>
                <dd>+{completed}</dd>
              </div>
              <div>
                <dt>Идеальный возврат</dt>
                <dd>+{quality}</dd>
              </div>
              <div>
                <dt>Оценки сервиса</dt>
                <dd>+{reviews}</dd>
              </div>
            </dl>
          </details>
          {loading ? (
            <p role="status">Проверяем заявки…</p>
          ) : error ? (
            <p role="status">
              Не удалось обновить награды.{" "}
              <button onClick={retry}>Повторить</button>
            </p>
          ) : null}
        </>
      )}
      <button className="dn-submit" onClick={shop}>
        Выбрать наряд
      </button>
      {partner && (
        <details>
          <summary>Сколько даёт заявка</summary>
          <p>
            Считаем аренду после скидок за весь срок. Доставка и монтаж в расчёт
            не входят.
          </p>
          <dl>
            {bands.map(([min, coins], i) => (
              <div key={min}>
                <dt>
                  {i === 0
                    ? "До " + bands[1][0].toLocaleString("ru-RU")
                    : "От " + min.toLocaleString("ru-RU")}{" "}
                  ₽
                </dt>
                <dd>+{coins}</dd>
              </div>
            ))}
          </dl>
          <p>
            Ещё <b>+{perfectBonus}</b> за полный возврат без замечаний и
            просрочки. За первую оценку заявки <b>+{reviewBonus}</b> при любом
            числе звёзд.
          </p>
          <p>
            Учитываем закрытые заявки, созданные с{" "}
            {new Date(rewardStart).toLocaleString("ru-RU", {
              timeZone: "Asia/Omsk",
              day: "numeric",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
            по Омску. Дополнительные выдачи отдельно не оплачиваются.
          </p>
        </details>
      )}
      <p>
        За игры и награды сезона получено монет — {parkCoins}. Прогресс хранится в
        аккаунте.
        {!unlimited && " Новый день начинается в полночь по Омску."}
      </p>
    </div>
  );
}
