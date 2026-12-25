"use client";

import { YearButton, YearContext, YearStory } from "../home/MyYear";
import { Garland } from "./Festive";
import { WinterSwitch } from "./Winter";
import { Icon, Wordmark } from "./Playroom";
import { Dock, openDialog, useBasket, useDragDismiss, useExit } from "./Mobile";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React from "react";
import { accountVisit } from "../dino/account";

import { InAppNotifications } from "@/app/_ui/InAppNotifications";
import { AppWorkspaceSkeleton } from "@/app/_ui/Skeleton";
import { useAuth } from "@/app/providers";
import { BackLink } from "./BackLink";
import { sectionBackHref, sectionBackLabel } from "@/lib/section-return";

export const ShellMenu = React.createContext<(source: HTMLElement) => void>(() => {});

function DinoSidebarToggle() {
  const [folded, setFolded] = React.useState(() => {
    try {
      return localStorage.getItem("wow.dino.sidebar") === "folded";
    } catch {
      return false;
    }
  });
  const label = folded ? "Развернуть меню сайта" : "Свернуть меню сайта";
  return (
    <button
      className="dn-site-toggle"
      type="button"
      aria-expanded={!folded}
      aria-controls="dino-site-menu"
      title={label}
      aria-label={label}
      onClick={() => {
        setFolded(!folded);
        try {
          localStorage.setItem("wow.dino.sidebar", folded ? "open" : "folded");
        } catch {
          // The current session still works with storage disabled.
        }
      }}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
        <rect x="2" y="4" width="20" height="16" rx="3" />
        <path d="M9 4v16" />
        <path d={folded ? "m14 9 3 3-3 3" : "m17 9-3 3 3 3"} />
      </svg>
    </button>
  );
}

function Brand({partner}:{partner:boolean}) {
  return <Link href="/home" aria-label={(partner?"Grinvich":"ВАУСТОРГ")+", на главную"}><Wordmark partner={partner}/></Link>;
}

function AccountFooter({name, logout}: {name: string; logout: () => void}) {
  return (
    <div className="app-sidebar__footer">
      <span title={name}>{name}</span>
      <button type="button" onClick={logout}><Icon name="logout" size={17}/>Выйти</button>
    </div>
  );
}

function Navigation({ role, onNavigate }: { role: string; onNavigate?: () => void }) {
  const path = usePathname();
  const count = useBasket();
  const staff = role === "WOWSTORG";
  const entries = [
    ["/home", "Главная", "home"],
    ...(staff ? [
      ["/work", "Рабочая очередь", "doc"],
      ["/projects", "Проекты", "calendar"],
      ["/warehouse/queue", "Заявки", "doc"],
    ] as const : []),
    ["/catalog", "Каталог", "grid"],
    ["/cart", "Корзина" + (count ? " (" + count + ")" : ""), "bag"],
    ...(staff ? [
      ["/contractors", "Подрядчики", "grid"],
      ["/proposals", "Коммерческие предложения", "doc"],
      ["/tasks", "Задачи", "check"],
      ["/inventory/items", "Инвентарь", "bag"],
      ["/admin/analytics", "Аналитика", "chart"],
      ["/admin", "Администрирование", "filter"],
    ] as const : [
      ["/orders", "Мои заявки", "doc"],
      ["/bonuses", "Мои бонусы", "spark"],
      ["/achievements", "Достижения", "check"],
    ] as const)
  ] as const;
  const section = path.startsWith("/inventory/") || /^\/warehouse\/(repair|losses)/.test(path) ? "/inventory/items"
    : staff && path.startsWith("/orders/") ? "/warehouse/queue" : path.startsWith("/estimates/") ? "/work" : path;
  return <nav className="pr-nav" aria-label="Основная навигация">
    {entries.map(([href, label, icon]) => (
      <Link key={href} href={href} onClick={onNavigate} aria-current={section === href || (section.startsWith(href + "/") && !(href==="/admin" && path.startsWith("/admin/analytics"))) ? "page" : undefined}>
        <Icon name={icon}/>{label}
      </Link>
    ))}
    <Link href="/dino" onClick={onNavigate} aria-current={path === "/dino" ? "page" : undefined}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><ellipse cx="12" cy="5" rx="2.1" ry="3"/><ellipse cx="5" cy="9" rx="2.1" ry="3"/><ellipse cx="19" cy="9" rx="2.1" ry="3"/><path d="M12 11C8 11 4 16 5 19S10 20 12 20S18 22 19 19S16 11 12 11Z"/></svg>
      Мой Дино
    </Link>
    {path === "/dino" && !staff && <div className="dn-sub">
      <a href="#growth" onClick={onNavigate}>Взросление</a>
      <a href="#inventory" onClick={onNavigate}>Инвентарь</a>
      <a href="#outfit" onClick={onNavigate}>Магазин</a>
    </div>}
    {role === "GREENWICH" && <YearButton onOpen={onNavigate}/>}
  </nav>;
}

export function AppShell({
  title,
  children,
  backHref,
}: {
  title: string;
  children: React.ReactNode;
  backHref?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { state, refresh } = useAuth();
  const visitorId = state.status === "authenticated" ? state.user.id : null;
  React.useEffect(() => {
    if (!visitorId) return;
    const visit = () => { if (!document.hidden) accountVisit(visitorId); };
    visit();
    window.addEventListener("focus", visit);
    document.addEventListener("visibilitychange", visit);
    return () => {
      window.removeEventListener("focus", visit);
      document.removeEventListener("visibilitychange", visit);
    };
  }, [visitorId, pathname]);
  const [yearOpen, setYearOpen] = React.useState(false);
  const [navOpen, setNavOpen] = React.useState(false);
  const [navPathname, setNavPathname] = React.useState(pathname);
  const drawer = React.useRef<HTMLDialogElement>(null);
  const dismiss = useExit(drawer, () => setNavOpen(false));
  const drag = useDragDismiss(dismiss);
  const drawerClose = React.useRef<HTMLButtonElement>(null);
  const restoreNavFocus = React.useRef<HTMLElement | null>(null);

  // Close before committing the new route, including browser back/forward.
  if (navPathname !== pathname) {
    setNavPathname(pathname);
    setYearOpen(false);
    setNavOpen(false);
  }

  React.useEffect(() => {
    if (state.status === "anonymous") router.replace("/login");
  }, [router, state.status]);

  React.useEffect(() => {
    const selector = "details[data-ui-popup][open]";

    function dismissOutside(event: Event) {
      const path = event.composedPath();
      document.querySelectorAll<HTMLDetailsElement>(selector).forEach((popup) => {
        if (!path.includes(popup)) popup.open = false;
      });
    }

    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const focused = document.activeElement;
      const popup = focused?.closest<HTMLDetailsElement>(selector)
        ?? (focused === document.body ? document.querySelector<HTMLDetailsElement>(selector) : null);
      if (!popup) return;
      event.preventDefault();
      event.stopPropagation();
      popup.open = false;
      popup.querySelector<HTMLElement>(":scope > summary")?.focus({ preventScroll: true });
    }

    function dismissAfterAction(event: MouseEvent) {
      if (event.defaultPrevented || !(event.target instanceof Element)) return;
      const action = event.target.closest("button:not(:disabled), a[href]");
      const popup = action?.closest<HTMLDetailsElement>('details[data-ui-popup="actions"][open]');
      if (!popup) return;
      const restoreFocus = popup.contains(document.activeElement);
      popup.open = false;
      if (restoreFocus) popup.querySelector<HTMLElement>(":scope > summary")?.focus({ preventScroll: true });
    }

    document.addEventListener("pointerdown", dismissOutside, true);
    document.addEventListener("focusin", dismissOutside, true);
    document.addEventListener("keydown", dismissOnEscape);
    document.addEventListener("click", dismissAfterAction);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside, true);
      document.removeEventListener("focusin", dismissOutside, true);
      document.removeEventListener("keydown", dismissOnEscape);
      document.removeEventListener("click", dismissAfterAction);
    };
  }, []);

  React.useLayoutEffect(() => {
    if (!navOpen) {
      restoreNavFocus.current?.focus({ preventScroll: true });
      restoreNavFocus.current = null;
      return;
    }

    const dialog = drawer.current;
    const close = dialog ? openDialog(dialog) : undefined;
    drawerClose.current?.focus({ preventScroll: true });
    return close;
  }, [navOpen]);

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    } finally {
      await refresh();
      router.replace("/login");
    }
  }

  if (state.status !== "authenticated") {
    return <AppWorkspaceSkeleton />;
  }

  const showBack = !["/dino", "/home", "/work", "/catalog", "/cart", "/projects", "/tasks", "/orders", "/warehouse/queue", "/inventory/items", "/admin", "/contractors", "/proposals"].includes(pathname) || Boolean(backHref);
  const returnHref = backHref ?? sectionBackHref(pathname, state.user.role);
  const headerSubtitle = state.user.role === "GREENWICH"
    ? state.user.displayName
    : `${state.user.displayName} · ВАУСТОРГ`;

  return (
    <YearContext.Provider value={setYearOpen}>
    <div className="app-shell" data-section={pathname.split("/")[1]} data-center={state.user.role==="WOWSTORG" && (/^\/(home|work|admin)(\/|$)/.test(pathname) || pathname==="/warehouse/queue") || undefined}>
      {pathname === "/dino" && <DinoSidebarToggle />}
      <aside className="app-sidebar" id={pathname === "/dino" ? "dino-site-menu" : undefined} inert={navOpen}>
        <Brand partner={state.user.role==="GREENWICH"}/>
        <Navigation role={state.user.role} />
        <AccountFooter name={state.user.displayName} logout={logout}/>
      </aside>

      <div className="app-workspace" inert={navOpen}>
        <header className="app-topbar">
          <Brand partner={state.user.role==="GREENWICH"}/>
          <span className="sr-only">{title}</span>
          <div className="app-topbar__actions">
            <WinterSwitch compact/>
            <InAppNotifications enabled />
            <button type="button" onClick={e => { restoreNavFocus.current = e.currentTarget; setNavOpen(true); }} className="pr-avatar" title={headerSubtitle} aria-label="Открыть меню" aria-expanded={navOpen}>
              {state.user.role==="WOWSTORG" ? <Icon name="menu" /> : state.user.displayName.trim().slice(0,1).toUpperCase()}
            </button>
          </div>
        </header>
        {pathname === "/home" && <Garland/>}

        <div className="app-content">
          <main className="app-content__main">
            {showBack ? <nav className="app-pageReturn" aria-label="Возврат к разделу"><BackLink href={returnHref}>{sectionBackLabel(returnHref)}</BackLink></nav> : null}
            {pathname === "/dino" ? (
              <ShellMenu.Provider value={source => { restoreNavFocus.current = source; setNavOpen(true); }}>
                {children}
              </ShellMenu.Provider>
            ) : children}
          </main>
        </div>
      </div>

      <Dock staff={state.user.role === "WOWSTORG"} open={navOpen} onMore={() => { restoreNavFocus.current = document.querySelector(".pr-dock button"); setNavOpen(true); }} />
      {yearOpen && state.user.role==="GREENWICH" && <YearStory key={state.user.id} name={state.user.displayName} onClose={()=>setYearOpen(false)}/>}
      {navOpen ? (
        <dialog ref={drawer} onCancel={event=>{event.preventDefault(); dismiss();}} className="app-drawer" aria-modal="true" aria-label="Навигация">
          <button className="app-drawer__backdrop" type="button" tabIndex={-1} onClick={dismiss} aria-label="Закрыть меню" />
          <aside ref={drag} className="app-drawer__panel" onKeyDown={(event) => {
            if (event.key !== "Tab") return;
            const targets = event.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)");
            if (event.shiftKey && event.target === targets[0]) {
              event.preventDefault();
              targets[targets.length - 1]?.focus();
            } else if (!event.shiftKey && event.target === targets[targets.length - 1]) {
              event.preventDefault();
              targets[0]?.focus();
            }
          }}>
            <div className="app-drawer__head">
              <Brand partner={state.user.role==="GREENWICH"}/>
              <button ref={drawerClose} className="app-iconButton" type="button" onClick={dismiss} aria-label="Закрыть меню">×</button>
            </div>
            <div className="pr-drawer-scroll">
              <Navigation role={state.user.role} onNavigate={() => setNavOpen(false)} />
              <WinterSwitch />
            </div>
            <AccountFooter name={state.user.displayName} logout={logout}/>
          </aside>
        </dialog>
      ) : null}
    </div>
    </YearContext.Provider>
  );
}
