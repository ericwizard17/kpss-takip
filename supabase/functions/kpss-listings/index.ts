import { scanAll, SNAPSHOT } from "./sources.mjs";

const PROJECT_URL = Deno.env.get("SUPABASE_URL") || "https://rgwcxiodragwttipeqeh.supabase.co";
const LEGACY_SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
function keyValues(name: string): string[] {
  try { return Object.values(JSON.parse(Deno.env.get(name) || "{}")).filter((v): v is string => typeof v === "string"); } catch { return []; }
}
const serviceKey = LEGACY_SERVICE || keyValues("SUPABASE_SECRET_KEYS")[0] || "";
// Publishable keys identify a public client; they are not private authorization credentials.
const publicKeys = new Set(["sb_publishable_mXRxUla4kLTie5k4UuOPPA_xUKwajUn", ...keyValues("SUPABASE_PUBLISHABLE_KEYS"), Deno.env.get("SUPABASE_ANON_KEY") || ""].filter(Boolean));
const table = "kpss_listing_cache";
const ttl = 5 * 60 * 1000;
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "apikey, authorization, content-type, x-client-info",
  "access-control-max-age": "600",
};
function json(data: unknown, status = 200) {
 return Response.json(data, {status, headers: {...cors,"cache-control":"no-store"}});
}
function headers() {
 const h: Record<string,string> = { apikey: serviceKey, "content-type":"application/json", accept:"application/json" };
 if (serviceKey.startsWith("eyJ")) h.authorization = "Bearer "+serviceKey;
 return h;
}
async function rest(query: string, init: RequestInit = {}) {
 if (!serviceKey) throw new Error("Database credential unavailable");
 const res = await fetch(PROJECT_URL+"/rest/v1/"+table+query,{...init,headers:{...headers(),...(init.headers||{})},signal:AbortSignal.timeout(10000)});
 if (!res.ok) throw new Error("Cache request failed: "+res.status);
 if(res.status===204)return null;
 return res.json();
}
function staleFallback() {
 return { ...SNAPSHOT, fetchedAt:new Date().toISOString(), sources:SNAPSHOT.sources.map(s=>({...s,status:"error",previousAt:SNAPSHOT.items.some(i=>i.source===s.id)?SNAPSHOT.fetchedAt:null})) };
}
function mergeFresh(fresh: any, cached: any) {
 const items = [...fresh.items];
 for(const source of fresh.sources) {
   if(source.status==="error") {
     const old = cached.sources.find((s:any)=>s.id===source.id);
     source.previousAt=old?.updatedAt||old?.previousAt||(cached.snapshot&&cached.items.some((x:any)=>x.source===source.id)?cached.fetchedAt:null);
     items.push(...cached.items.filter((x:any)=>x.source===source.id));
   }
 }
 return { ...fresh, items, snapshot:false };
}
async function getListings() {
 const rows = await rest("?id=eq.1&select=id,payload,refresh_after,updated_at");
 const row=rows?.[0];
 if(!row)throw new Error("Cache row missing");
 const previous=row.payload&&Array.isArray(row.payload.items)&&Array.isArray(row.payload.sources)?row.payload:staleFallback();
 const now=new Date();
 if(new Date(row.refresh_after)>now)return previous;
 // Atomic lease: only the request that successfully updates an expired row scans sources.
 const refreshAfter=new Date(now.getTime()+ttl).toISOString();
 const claim=await rest("?id=eq.1&refresh_after=lte."+encodeURIComponent(now.toISOString())+"&select=id",{
   method:"PATCH",headers:{prefer:"return=representation"},body:JSON.stringify({refresh_after:refreshAfter})
 });
 if(!Array.isArray(claim)||claim.length!==1)return previous;
 const fresh=await scanAll();
 const payload=mergeFresh(fresh,previous);
 // The lease avoids parallel writes and prevents source fan-out during repeated page views.
 await rest("?id=eq.1&refresh_after=eq."+encodeURIComponent(refreshAfter),{
   method:"PATCH",headers:{prefer:"return=minimal"},body:JSON.stringify({payload,updated_at:new Date().toISOString()})
 });
 return payload;
}
Deno.serve(async(req: Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="GET")return json({error:"Method not allowed"},405);
 if(!publicKeys.has(req.headers.get("apikey")||""))return json({error:"Public API key required"},401);
 try{return json(await getListings())}
 catch(error){console.error("KPSS cache unavailable",error instanceof Error?error.message:"unknown");return json(staleFallback())}
});
