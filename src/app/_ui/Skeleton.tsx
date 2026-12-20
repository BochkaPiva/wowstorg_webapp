import React from "react";
import "./loading.css";
import { Launch } from "./Playroom";

export function Skeleton({ className = "" }: { className?: string }) {
  return <span className={["ui-skeleton", className].join(" ")} aria-hidden="true" />;
}

export function LoadingRegion({
  children,
  label = "Загрузка данных",
  className = "",
}: {
  children: React.ReactNode;
  label?: string;
  className?: string;
}) {
  return (
    <div className={className} role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function ListSkeleton({ rows = 5, className = "" }: { rows?: number; className?: string }) {
  return (
    <LoadingRegion className={["ui-listSkeleton", className].join(" ")}>
      {Array.from({ length: rows }, (_, index) => (
        <div className="ui-listSkeleton__row" key={index}>
          <Skeleton className="ui-listSkeleton__mark" />
          <div className="ui-listSkeleton__copy">
            <Skeleton className="ui-listSkeleton__title" />
            <Skeleton className="ui-listSkeleton__meta" />
          </div>
          <Skeleton className="ui-listSkeleton__data" />
          <Skeleton className="ui-listSkeleton__action" />
        </div>
      ))}
    </LoadingRegion>
  );
}

export function DashboardSkeleton({ operations = false }: { operations?: boolean }) {
  return (
    <LoadingRegion className="ui-dashboardSkeleton" label="Загрузка дашборда">
      <div className={operations ? "ops-overview sk-overview" : "ui-dashboardSkeleton__summary"}>
        {Array.from({ length: operations ? 3 : 4 }, (_, index) => (
          <div className={operations ? "ops-metric" : undefined} key={index}>
            <Skeleton className="ui-dashboardSkeleton__label" />
            <Skeleton className="ui-dashboardSkeleton__value" />
          </div>
        ))}
      </div>
      <div className="ui-dashboardSkeleton__split">
        <div className="ui-dashboardSkeleton__panel">
          <Skeleton className="ui-dashboardSkeleton__heading" />
          <ListSkeleton rows={3} />
        </div>
        <div className="ui-dashboardSkeleton__panel">
          <Skeleton className="ui-dashboardSkeleton__heading" />
          <ListSkeleton rows={3} />
        </div>
      </div>
    </LoadingRegion>
  );
}

function Identity() {
  return <div className="sk-identity">
    <Skeleton className="sk-mark"/>
    <div><Skeleton className="sk-title"/><Skeleton className="sk-caption"/></div>
  </div>;
}

function Actions() {
  return <div className="sk-actions"><Skeleton/><Skeleton/></div>;
}

export function CartSkeleton() {
  return <LoadingRegion label="Загрузка корзины" className="cf-grid">
    <div className="sk-stack">
      <div className="sk-panel"><Identity/></div>
      <div className="sk-panel"><Skeleton className="sk-title"/><Identity/><Actions/></div>
    </div>
    <div className="sk-panel">
      <Skeleton className="sk-title"/>
      {[0,1,2].map(i=><div key={i} className="sk-facts"><Skeleton/><Skeleton/></div>)}
      <Actions/>
    </div>
  </LoadingRegion>;
}

function Progress() {
  return <div className="sk-progress">
    {Array.from({ length: 7 }, (_, index) => <Skeleton key={index}/>)}
  </div>;
}

export function WorkQueueSkeleton({ warehouse=false }: {warehouse?:boolean}) {
  return <LoadingRegion className="sk-stack" label={warehouse?"Загрузка заявок":"Загрузка рабочей очереди"}>
    {!warehouse && <Skeleton className="sk-title"/>}
    {Array.from({length:3},(_,i)=><div key={i} className="sk-panel sk-queue">
      <Identity/>
      <div className="sk-facts"><Skeleton/><Skeleton/></div>
      <Progress/>
      <Actions/>
    </div>)}
  </LoadingRegion>;
}

export function ProjectPreviewSkeleton(){
  return <LoadingRegion label="Загрузка деталей проекта" className="sk-preview">
    <div className="sk-finance">
      <Skeleton className="sk-caption"/>
      <div>{[0,1,2].map(i=><div key={i}><Skeleton/><Skeleton/></div>)}</div>
    </div>
    {[0,1].map(i=><div key={i}><Skeleton className="sk-caption"/><Skeleton className="sk-title"/></div>)}
  </LoadingRegion>;
}

export function ProjectListSkeleton(){
  return <LoadingRegion className="sk-stack" label="Загрузка проектов">
    {[0,1,2,3].map(i=><div key={i} className="sk-panel sk-project">
      <Identity/>
      <div><Skeleton/><Skeleton/></div>
      <div><Skeleton/><Skeleton/></div>
      <div><Skeleton/><Skeleton/></div>
    </div>)}
  </LoadingRegion>;
}

export function EstimateSkeleton(){
  return <LoadingRegion label="Загрузка сметы" className="sk-estimate">
    <div className="sk-tools"><Skeleton className="sk-title"/><Actions/></div>
    <div className="sk-table">
      <div className="sk-facts"><Skeleton/><Skeleton/></div>
      {[0,1,2,3].map(i=><div key={i} className="sk-cells">
        <Skeleton/><Skeleton/><Skeleton/><Skeleton/><Skeleton/>
      </div>)}
    </div>
  </LoadingRegion>;
}

export function ProjectDetailSkeleton() {
  return <LoadingRegion className="sk-stack" label="Загрузка проекта">
    <div className="sk-project-head">
      <Skeleton className="sk-title"/><Skeleton className="sk-caption"/>
      <Actions/><Actions/>
    </div>
    <div className="sk-tabs"><Skeleton/><Skeleton/><Skeleton/><Skeleton/></div>
    <div className="sk-panel"><Skeleton className="sk-title"/><EstimateSkeleton/></div>
  </LoadingRegion>;
}

export function OrderListSkeleton(){
  return <LoadingRegion className="sk-stack" label="Загрузка заявок">
    {[0,1,2].map(i=><div key={i} className="sk-panel sk-orders">
      <Identity/><div className="sk-facts"><Skeleton/><Skeleton/></div><Actions/>
    </div>)}
  </LoadingRegion>;
}

export function OrderDetailSkeleton({ embed = false }: { embed?:boolean }) {
  return <LoadingRegion className="sk-stack" label="Загрузка заявки">
    <div className="sk-panel sk-order">
      <Skeleton className="sk-caption"/>
      <Identity/>
      <div className="sk-facts"><Skeleton/><Skeleton/></div>
      <Actions/>
      {!embed && <Progress/>}
    </div>
    <div className="sk-panel"><Skeleton className="sk-title"/><ListSkeleton rows={3}/></div>
  </LoadingRegion>;
}

export function PartnerSkeleton({kind}:{kind:"rating"|"nearest"|"medals"|"collection"|"bonus"}){
  return <LoadingRegion className="sk-partner" label="Загружаем данные">
    {kind==="rating" && <><Skeleton className="sk-title"/><div className="sk-facts"><Skeleton/><Skeleton/></div><Skeleton className="sk-track"/></>}
    {kind==="nearest" && <Identity/>}
    {kind==="medals" && <div className="sk-medals">{[0,1,2,3,4,5].map(i=><Skeleton key={i}/>)}</div>}
    {kind==="collection" && <><div className="sk-panel"><Skeleton className="sk-caption"/><Skeleton className="sk-track"/></div><Actions/>
      <div className="gv-medals">{[0,1,2,3].map(i=><div key={i} className="sk-panel"><Identity/></div>)}</div></>}
    {kind==="bonus" && <><Skeleton className="sk-title"/><Skeleton className="sk-caption"/><div className="sk-project-head"><Skeleton className="sk-title"/><Skeleton className="sk-caption"/><Actions/></div><div className="sk-panel"><div className="sk-facts"><Skeleton/><Skeleton/><Skeleton/></div></div></>}
  </LoadingRegion>;
}

export function AppWorkspaceSkeleton() {
  return <Launch label="Загрузка рабочего пространства" />;
}

export function BoardSkeleton() {
  const columns = [
    { accent: "#94a3b8", cards: 2 },
    { accent: "#c084fc", cards: 4 },
    { accent: "#facc15", cards: 1 },
    { accent: "#5eead4", cards: 3 },
  ];

  return (
    <LoadingRegion className="ui-boardSkeleton" label="Загрузка доски задач">
      {columns.map((column, columnIndex) => (
        <section
          key={columnIndex}
          style={{ "--ui-board-skeleton-accent": column.accent } as React.CSSProperties}
        >
          <div className="ui-boardSkeleton__head">
            <div>
              <Skeleton className="ui-boardSkeleton__heading" />
              <Skeleton className="ui-boardSkeleton__add" />
            </div>
            <Skeleton className="ui-boardSkeleton__control" />
          </div>
          <div className="ui-boardSkeleton__cards">
            {Array.from({ length: column.cards }, (_, cardIndex) => (
              <div key={cardIndex}>
                <div className="ui-boardSkeleton__cardHead">
                  <Skeleton className="ui-boardSkeleton__check" />
                  <Skeleton className="ui-boardSkeleton__title" />
                  <Skeleton className="ui-boardSkeleton__more" />
                </div>
                {(columnIndex + cardIndex) % 3 !== 0 ? (
                  <Skeleton className="ui-boardSkeleton__sticker" />
                ) : null}
                {(columnIndex + cardIndex) % 2 === 0 ? (
                  <div className="ui-boardSkeleton__progress">
                    <Skeleton />
                    <Skeleton />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ))}
    </LoadingRegion>
  );
}
