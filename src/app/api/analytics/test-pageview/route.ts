import {createClient} from "@supabase/supabase-js";
import {getTrafficTestConfig} from "@/lib/analytics/traffic-gate";
import {trafficPayload} from "@/lib/analytics/traffic-contract";

export const runtime="nodejs";
const maxBody=512;
const reply=(status:number)=>new Response(null,{status,headers:{"Cache-Control":"no-store"}});
// Local process guard only. The database also enforces a global daily acceptance ceiling.
let minute=-1;
let attempts=0;
function withinRate(now:number) {
  const current=Math.floor(now/60000);
  if(current!==minute){minute=current;attempts=0;}
  if(attempts>=120)return false;
  attempts++;
  return true;
}
async function boundedBody(request:Request) {
  const len=request.headers.get("content-length");
  if(len!==null&&(!/^\d+$/.test(len)||Number(len)>maxBody))return null;
  if(!request.body)return null;
  const reader=request.body.getReader();
  const decoder=new TextDecoder("utf-8",{fatal:true});
  let size=0,text="";
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>maxBody){await reader.cancel();return null;}
      text+=decoder.decode(value,{stream:true});
    }
    text+=decoder.decode();
    return trafficPayload.safeParse(JSON.parse(text));
  }catch{return null;}
  finally{reader.releaseLock();}
}
export async function POST(request:Request) {
  const config=await getTrafficTestConfig();
  if(!config)return reply(404);
  if(new URL(request.url).origin!==config.origin||request.headers.get("origin")!==config.origin||
    (request.headers.has("sec-fetch-site")&&request.headers.get("sec-fetch-site")!=="same-origin"))return reply(403);
  if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return reply(415);
  if(!withinRate(Date.now()))return reply(429);
  const payload=await boundedBody(request);
  if(!payload?.success)return reply(400);
  const {kind,contentId,source}=payload.data;
  try{
    // Dedicated TEST credential, never returned to client or used for dashboard reads.
    const supabase=createClient(config.url,config.secret,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}});
    const {data,error}=await supabase.rpc("record_traffic_pageview_v1",{p_kind:kind,p_content_id:contentId,p_source:source});
    if(error)return reply(503);
    return reply(data==="recorded"?202:data==="capacity"?429:data==="rejected"?400:503);
  }catch{return reply(503);}
}
