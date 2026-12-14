import type { ReactNode } from "react";
import styles from "./section-header.module.css";

/** Shared list-page identity; filters remain below, outside the heading. */
export function SectionHeader({ title, description, actions, children, tabs, metrics, mascot = "orders", links, compact }: {
  title: string; description?: string; actions?: ReactNode; children?: ReactNode;
  tabs?: ReactNode; links?: ReactNode;
  compact?: boolean;
  metrics?: Array<{ label: string; value: ReactNode }>;
  mascot?: "work" | "projects" | "contractors" | "inventory" | "admin" | "orders" | "loyalty";
}) {
  return <header className={styles.header} data-pr-heading={mascot}>
    <div className={compact ? `${styles.hero} ${styles.compact}` : styles.hero}>
      <div className={styles.copy}><h1>{title}</h1>{description ? <p>{description}</p> : null}
        {metrics?.length ? <div className={styles.metrics} aria-label="Сводка раздела">{metrics.map(metric => <span key={metric.label}><strong>{metric.value}</strong>{metric.label}</span>)}</div> : null}
        {actions ? <div className={styles.actions}>{actions}</div> : null}
        {tabs ? <div className={styles.tabs}>{tabs}</div> : null}
        {links ? <nav className={styles.links} aria-label="Связанные разделы">{links}</nav> : null}
      </div>
    </div>
    {children ? <div className={styles.bottom}>{children}</div> : null}
  </header>;
}
