"use client";
import {useEffect,useRef} from "react";
import {classifyReferrer,type TrafficKind} from "@/lib/analytics/traffic-contract";

// Document-local only: no cookies, persistent session or visitor ID.
let seenTrackedPage=false;
export function TrafficPageViewClient({kind,contentId}:{kind:TrafficKind;contentId:string|null}) {
  const sent=useRef<string|null>(null);
  useEffect(()=>{
    const key=kind+":"+contentId;
    function observe(){
      if(sent.current===key||document.visibilityState!=="visible")return;
      if((navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl||navigator.doNotTrack==="1")return;
      sent.current=key;
      const navigation=performance.getEntriesByType("navigation")[0];
      let internal=seenTrackedPage;
      if(!internal&&navigation?.name){
        try{internal=new URL(navigation.name).pathname!==window.location.pathname;}catch{/* no inferred internal route */}
      }
      seenTrackedPage=true;
      const source=classifyReferrer(document.referrer,window.location.origin,internal);
      // Do not transmit referrer URL, path, query, cookies, or any user identity.
      void fetch("/api/analytics/test-pageview",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind,contentId,source}),credentials:"omit",referrerPolicy:"no-referrer",keepalive:true,cache:"no-store"}).catch(()=>{});
    }
    observe();
    document.addEventListener("visibilitychange",observe);
    return ()=>document.removeEventListener("visibilitychange",observe);
  },[kind,contentId]);
  return null;
}
