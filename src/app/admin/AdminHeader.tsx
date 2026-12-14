import type {ReactNode} from "react";

export function AdminHeader({title,actions,tabs,children,metrics,description}:{
  title:string;actions?:ReactNode;tabs?:ReactNode;children?:ReactNode;description?:string;
  mascot?:string;metrics?:Array<{label:string;value:ReactNode}>;
}) {
  return <header className="cc-page cc-adminHeader">
    <div className="cc-head"><h1>{title}</h1>{actions && <div className="cc-row">{actions}</div>}</div>
    {title==="Очистка данных" && <p className="cc-notice">{description}</p>}
    {metrics?.length ? <div className="cc-adminStats">{metrics.map(({label,value},i)=>
      <div key={label} className={["cc-lav","cc-peach","cc-mint"][i%3]}><span>{label}</span><strong>{value}</strong></div>)}</div> : null}
    {children}{tabs && <div className="cc-reportTabs">{tabs}</div>}
  </header>;
}
