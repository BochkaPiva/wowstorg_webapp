"use client";

import {Sheet} from "../_ui/Mobile";

export function OrderDecision({name, period, cancel, release, onClose, onConfirm, busy, error}: {
  name: string; period: string; cancel: boolean; release?: boolean;
  onClose:()=>void; onConfirm:()=>void; busy:boolean; error:string|null;
}) {
  return <Sheet centered title={cancel?"Отменить заявку?":"Всё вернули в норме?"} onClose={onClose} beforeClose={()=>!busy}>
    <div className="grid min-w-0 gap-4 text-sm">
      <div>
        <h3 className="text-lg font-bold wrap-anywhere">{name}</h3>
        <p className="text-zinc-600">{period}</p>
      </div>
      <p>{cancel
        ? (release?"Резерв освободится. Заявка и её история останутся в архиве.":"Заявка перейдёт в архив. История сохранится.")
        : "Склад получит заявку на приёмку. Если есть повреждения или недостача, укажите состояние по позициям."}</p>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      <button type="button" className="pr-primary" style={cancel?{background:"#ac284a"}:undefined} disabled={busy} onClick={onConfirm}>
        {busy?"Сохраняем…":cancel?"Отменить заявку":"Всё в норме, отправить на приёмку"}
      </button>
      <button type="button" className="min-h-11 font-semibold" disabled={busy} onClick={onClose}>Назад</button>
    </div>
  </Sheet>
}
