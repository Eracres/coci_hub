import {getTrafficTestConfig} from "@/lib/analytics/traffic-gate";
import type {TrafficKind} from "@/lib/analytics/traffic-contract";
import {TrafficPageViewClient} from "./traffic-page-view-client";

export async function TrafficPageView({kind,contentId=null}:{kind:TrafficKind;contentId?:string|null}) {
  if(!await getTrafficTestConfig())return null;
  return <TrafficPageViewClient kind={kind} contentId={contentId}/>;
}
