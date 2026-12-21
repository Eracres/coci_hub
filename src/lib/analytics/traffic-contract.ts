import { z } from "zod";

export const trafficKinds=["home","recipe_index","category_index","recipe","category"] as const;
export type TrafficKind=typeof trafficKinds[number];
export const trafficSources=["direct_unknown","internal","search","social","referral"] as const;
export type TrafficSource=typeof trafficSources[number];
export const trafficPayload=z.strictObject({
  kind:z.enum(trafficKinds),
  contentId:z.string().uuid().nullable(),
  source:z.enum(trafficSources),
}).refine(value=>(value.kind==="recipe"||value.kind==="category")===Boolean(value.contentId));
export type TrafficPayload=z.infer<typeof trafficPayload>;
export type TrafficDays=7|30|90;
export function parseTrafficDays(value:string|string[]|undefined):TrafficDays {
  const raw=Array.isArray(value)?value[0]:value;
  return raw==="7"?7:raw==="90"?90:30;
}
export function classifyReferrer(referrer:string,currentOrigin:string,internal:boolean):TrafficSource {
  if(internal)return "internal";
  if(!referrer)return "direct_unknown";
  try{
    const url=new URL(referrer);
    if(url.protocol!=="http:"&&url.protocol!=="https:")return "direct_unknown";
    if(url.origin===currentOrigin)return "internal";
    const host=url.hostname.toLowerCase();
    const matches=(names:string[])=>names.some(name=>host===name||host.endsWith("."+name));
    if(matches(["google.com","google.es","google.fr","google.co.uk","bing.com","duckduckgo.com","yahoo.com","ecosia.org","search.brave.com"]))return "search";
    if(matches(["facebook.com","fb.com","instagram.com","pinterest.com","pinterest.es","tiktok.com","x.com","twitter.com","reddit.com","youtube.com","youtu.be","t.co","whatsapp.com","telegram.org","t.me","linkedin.com"]))return "social";
    return "referral";
  }catch{return "direct_unknown";}
}
