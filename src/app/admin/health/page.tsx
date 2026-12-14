"use client";

import { AppShell } from "@/app/_ui/AppShell";
import { SystemHealth } from "@/app/_ui/SystemHealth";
import { useAuth } from "@/app/providers";

export default function HealthPage() {
  const {state} = useAuth();
  return <AppShell title="Состояние системы">
    {state.status==="authenticated" && state.user.role==="WOWSTORG" ?
      <div className="cc-page"><h1 className="cc-head">Состояние системы</h1><SystemHealth detail /></div> : <p>Раздел доступен только сотрудникам ВАУСТОРГ.</p>}
  </AppShell>;
}
