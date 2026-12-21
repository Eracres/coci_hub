import "server-only";
import {getAppOrigin} from "@/lib/auth/email-confirmation";
import {assertPublicSupabaseKey} from "@/lib/supabase/public-key";

const url="https://vvceibaxtpljppibrwyk.supabase.co";
export async function getTrafficTestConfig() {
  if(process.env.NODE_ENV!=="development"||
    process.env.COCIHUB_TRAFFIC_TEST_ENABLED!=="1"||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/,"")!==url)return null;
  try{
    assertPublicSupabaseKey(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
    const origin=await getAppOrigin();
    if(origin!=="http://localhost:3000"&&origin!=="http://127.0.0.1:3000")return null;
    const secret=process.env.COCIHUB_TRAFFIC_TEST_SECRET_KEY;
    if(!secret||!/^sb_secret_[A-Za-z0-9_-]+$/.test(secret))return null;
    return {origin,url,secret};
  }catch{return null;}
}
