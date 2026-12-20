"use client";

import { Sheet } from "../_ui/Mobile";
import Image from "next/image";
import React from "react";
import { useJsonResource } from "@/lib/use-json-resource";

import { AppShell } from "@/app/_ui/AppShell";
import { PartnerSkeleton } from "@/app/_ui/Skeleton";
import { useAuth } from "@/app/providers";
import {
  achievementImageSrc,
  levelLabel,
  type AchievementLevelUi,
} from "@/lib/achievements-display";

type AchievementLevel = AchievementLevelUi;
type AchievementCardData = {
  code: string;
  title: string;
  description: string;
  value: number;
  level: AchievementLevel;
  nextLevel: AchievementLevel | null;
  nextThreshold: number | null;
  progressPercentToNext: number | null;
  thresholds: { bronze: number; silver: number; gold: number };
};

type AchievementSnapshot = {
  cards: AchievementCardData[];
  unreadNotifications: number;
};

export default function AchievementsPage() {
  const { state } = useAuth();
  const isGreenwich =
    state.status === "authenticated" && state.user.role === "GREENWICH";

  const { data, loading, error,refresh } = useJsonResource<AchievementSnapshot>(
    isGreenwich ? "/api/greenwich/achievements" : null,
    "Ошибка загрузки достижений",
  );

  const [unlocked,setUnlocked]=React.useState(false);
  const [selected,setSelected]=React.useState<AchievementCardData|null>(null);
  const cards=data?.cards??[];
  const earned=cards.filter(card=>card.level!=="NONE");
  const best=["GOLD","SILVER","BRONZE"].find(level=>earned.some(card=>card.level===level));
  return <AppShell title="Мои достижения">
    {!isGreenwich?<p>Раздел доступен только сотрудникам Grinvich.</p>:<>
      <h1 className="pr-title">Мои достижения</h1>
      <p className="fest-date">Ваши награды и прогресс</p>
      {loading?<PartnerSkeleton kind="collection"/>:error?<div role="alert">{error} <button onClick={()=>void refresh()}>Повторить</button></div>:<>
        <div className="gv-panel gv-collection">
          <header><h2>{earned.length} из {cards.length} получено</h2>{best && <b>{levelLabel(best as AchievementLevel)}</b>}</header>
          <progress aria-label="Получено достижений" max={cards.length||1} value={earned.length}/>
          {!!data?.unreadNotifications && <small>Новых уведомлений {data.unreadNotifications}</small>}
        </div>
        <div className="gv-tabs">{["Все","Полученные"].map((label,i)=>
          <button key={label} aria-pressed={unlocked===!!i} onClick={()=>setUnlocked(!!i)}>{label}</button>)}</div>
        <div className="gv-medals">
          {(unlocked?earned:cards).map(card=><button key={card.code} className="gv-panel gv-medal" onClick={()=>setSelected(card)}>
            <Image unoptimized width={60} height={60} src={achievementImageSrc(card.code,card.level)} alt="" className={card.level==="NONE"?"grayscale opacity-50":""}/>
            <span><strong>{card.title}</strong><small>{card.description}</small>
              <progress aria-label="До следующего уровня" value={card.progressPercentToNext??(card.level==="GOLD"?100:0)} max={100}/>
              <small>{card.nextThreshold!=null?card.value+" / "+card.nextThreshold:levelLabel(card.level)}</small>
            </span>
          </button>)}
          {unlocked&&!earned.length && <p>Полученных наград пока нет</p>}
        </div>
      </>}
      {selected && <Sheet centered title={selected.title} onClose={()=>setSelected(null)}>
        <div className="space-y-3">
          <Image unoptimized width={112} height={112} src={achievementImageSrc(selected.code,selected.level)} alt=""/>
          <h3>{levelLabel(selected.level)} · {selected.value}</h3>
          <p>{selected.description}</p>
          <p>Бронза {selected.thresholds.bronze} · Серебро {selected.thresholds.silver} · Золото {selected.thresholds.gold}</p>
          {selected.nextThreshold!=null?<p>Следующий уровень при {selected.nextThreshold} · {selected.progressPercentToNext??0}%</p>:<p>Максимальный уровень достигнут</p>}
        </div>
      </Sheet>}
    </>}
  </AppShell>;
}
