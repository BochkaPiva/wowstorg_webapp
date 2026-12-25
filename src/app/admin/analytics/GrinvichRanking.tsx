"use client";

import { useState } from "react";
import type { RequisiteAnalyticsData } from "@/server/admin-analytics";
import { Empty, Panel } from "./AnalyticsUI";
import s from "./analytics.module.css";

export function GrinvichRanking({ rows }: { rows: RequisiteAnalyticsData["tops"]["grinvich"] }) {
  const [expanded, setExpanded] = useState(false);
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const leaders = rows.filter(row => row.rank <= 5);
  return (
    <Panel title="Grinvich · топ по заявкам" action={<span className={s.orderTotal}>Всего заявок · {total}</span>}>
      {!rows.length ? <Empty>За этот период заявок Grinvich нет.</Empty> : (
        <>
          <table className={s.ranking} aria-label="Сотрудники Grinvich по количеству заявок">
            <thead>
              <tr><th scope="col">Место</th><th scope="col">Сотрудник</th><th scope="col">Заявок</th><th scope="col">Закрыто</th></tr>
            </thead>
            <tbody>
              {(expanded ? rows : leaders).map(row => (
                <tr key={row.userId}>
                  <td><span data-first={row.rank === 1}>{row.rank}</span></td>
                  <th scope="row">{row.name}</th>
                  <td>
                    <div className={s.orderCount}>
                      <span aria-hidden="true"><i style={{ width: (row.total / rows[0].total) * 100 + "%" }} /></span>
                      <strong>{row.total}</strong>
                    </div>
                  </td>
                  <td>{row.closed}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {leaders.length < rows.length && (
            <button type="button" className={s.quiet} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
              {expanded ? "Свернуть" : "Все сотрудники · " + rows.length}
            </button>
          )}
        </>
      )}
      <p className={s.note}>По дате окончания аренды. Учитываем заявки в проектах и вне них, без отмен и допвыдач.</p>
    </Panel>
  );
}
