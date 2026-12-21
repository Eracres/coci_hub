import "server-only";
import { z } from "zod";
import {redirect} from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {getTrafficTestConfig} from "@/lib/analytics/traffic-gate";
import {trafficSources,type TrafficDays} from "@/lib/analytics/traffic-contract";

const count=z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const day=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>{
  const time=Date.parse(v+"T00:00:00Z");
  return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===v;
});
const rank=z.object({id:z.string().uuid(),title:z.string(),slug:z.string(),views:count.positive()});
const dataSchema=z.object({
 days:z.union([z.literal(7),z.literal(30),z.literal(90)]),today:day,start:day,
 total:count,previousTotal:count,measuredDays:count,previousMeasuredDays:count,todayViews:count,capacityReached:z.boolean(),
 series:z.array(z.object({day,views:count.positive().nullable(),previousDay:day,previousViews:count.positive().nullable()})).max(90),
 sources:z.array(z.object({source:z.enum(trafficSources),views:count.positive()})).max(5),
 recipes:z.array(rank).max(5),categories:z.array(rank).max(5),
});
export type AdminTrafficData=z.infer<typeof dataSchema>;
export type TrafficResult={status:"disabled"|"unavailable"}|{status:"ready";data:AdminTrafficData};
const dayMs=86400000;
function validData(d:AdminTrafficData,days:TrafficDays) {
 const time=(v:string)=>Date.parse(v+"T00:00:00Z");
 return d.days===days&&d.series.length===days&&time(d.today)-time(d.start)===(days-1)*dayMs&&
  d.series.every((p,i)=>time(p.day)===time(d.start)+i*dayMs&&time(p.day)-time(p.previousDay)===days*dayMs)&&
  d.total===d.series.reduce((s,p)=>s+(p.views??0),0)&&d.previousTotal===d.series.reduce((s,p)=>s+(p.previousViews??0),0)&&
  d.measuredDays===d.series.filter(p=>p.views!==null).length&&d.previousMeasuredDays===d.series.filter(p=>p.previousViews!==null).length&&
  d.todayViews===(d.series.at(-1)?.views??0)&&
  d.total===d.sources.reduce((s,p)=>s+p.views,0)&&new Set(d.sources.map(p=>p.source)).size===d.sources.length&&
  d.recipes.reduce((s,p)=>s+p.views,0)+d.categories.reduce((s,p)=>s+p.views,0)<=d.total;
}
export async function getAdminTrafficData(days:TrafficDays):Promise<TrafficResult> {
  if(!await getTrafficTestConfig())return {status:"disabled"};
  const supabase=await createClient();
  const {data:claims,error:claimsError}=await supabase.auth.getClaims();
  const userId=claims?.claims?.sub;
  if(claimsError||!userId)redirect("/login");
  const {data:profile,error:profileError}=await supabase.from("profiles").select("role").eq("id",userId).single();
  if(profileError||profile?.role!=="admin")redirect("/");
  const {data,error}=await supabase.rpc("admin_get_traffic_v1",{p_days:days});
  if(error)return {status:"unavailable"};
  const parsed=dataSchema.safeParse(data);
  if(!parsed.success||!validData(parsed.data,days))return {status:"unavailable"};
  return {status:"ready",data:parsed.data};
}
