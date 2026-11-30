'use strict';
const {createECDH,createPrivateKey,sign}=require('node:crypto');
function config(){const url=process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||'',publicKey=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||'',secret=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY||'';if(!/^https:\/\//.test(url)||!publicKey||!secret)throw Error('Backend non configurato');return{url:url.replace(/\/$/,''),publicKey,secret}}
async function userFromToken(token){const c=config();if(!token||token.length>5000)throw Object.assign(Error('Token richiesto'),{status:401});const r=await fetch(c.url+'/auth/v1/user',{headers:{apikey:c.publicKey,Authorization:'Bearer '+token},cache:'no-store'});if(!r.ok)throw Object.assign(Error('Sessione non valida'),{status:401});const user=await r.json();if(!user?.id)throw Object.assign(Error('Account richiesto'),{status:401});return user}
async function db(method,table,query='',payload){const c=config(),headers={apikey:c.secret,Authorization:'Bearer '+c.secret,Accept:'application/json','Content-Type':'application/json',Prefer:'return=representation'};if(method==='POST')headers.Prefer='resolution=merge-duplicates,return=representation';const response=await fetch(c.url+'/rest/v1/'+table+query,{method,headers,body:payload===undefined?undefined:JSON.stringify(payload),cache:'no-store'});const txt=await response.text();if(!response.ok)throw Error('Database: HTTP '+response.status+' '+(txt||'').slice(0,160));return txt?JSON.parse(txt):[]}
let schemaReady=false;
async function ensurePushSchema(){
 if(schemaReady)return;
 const conn=process.env.POSTGRES_URL||process.env.POSTGRES_URL_NON_POOLING||process.env.DATABASE_URL;
 if(!conn){schemaReady=true;return}
 try{
  const {Client}=require('pg');
  const prevTls=process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  process.env.NODE_TLS_REJECT_UNAUTHORIZED='0';
  const client=new Client({connectionString:conn,ssl:{rejectUnauthorized:false}});
  try{
   await client.connect();
   await client.query('alter table if exists public.rotta_push_subscriptions alter column user_id drop not null');
   for(const role of ['service_role','authenticator','postgres']){
    try{await client.query('grant select, insert, update, delete on table public.rotta_push_subscriptions to '+role)}catch{}
   }
   try{await client.query('grant usage on schema public to service_role')}catch{}
   await client.end();
  }finally{
   if(prevTls===undefined)delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
   else process.env.NODE_TLS_REJECT_UNAUTHORIZED=prevTls;
  }
 }catch(err){
  console.error('ensurePushSchema',err.message);
 }
 schemaReady=true;
}
async function ensureDeviceUser(deviceId){
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(deviceId||''))
  throw Object.assign(Error('Identificativo dispositivo non valido'),{status:400});
 const c=config();
 const email=('device-'+deviceId.replace(/-/g,'').toLowerCase().slice(0,32)+'@example.com');
 const headers={apikey:c.secret,Authorization:'Bearer '+c.secret,Accept:'application/json','Content-Type':'application/json'};
 const created=await fetch(c.url+'/auth/v1/admin/users',{method:'POST',headers,body:JSON.stringify({
  email,
  email_confirm:true,
  user_metadata:{rotta_push_device:deviceId}
 }),cache:'no-store'});
 const createdText=await created.text();
 if(created.ok){
  try{
   const body=JSON.parse(createdText);
   const id=body?.id||body?.user?.id;
   if(id)return id;
  }catch{}
 }
 console.error('ensureDeviceUser create',created.status,createdText.slice(0,240));
 // Already exists: resolve by email (GoTrue admin filter) then fall back to a short list scan.
 const byEmail=await fetch(c.url+'/auth/v1/admin/users?email='+encodeURIComponent(email),{headers,cache:'no-store'});
 if(byEmail.ok){
  const body=await byEmail.json();
  const users=Array.isArray(body?.users)?body.users:(Array.isArray(body)?body:[]);
  const hit=users.find(u=>String(u.email||'').toLowerCase()===email)||users[0];
  if(hit?.id)return hit.id;
  if(body?.id)return body.id;
 }
 const listed=await fetch(c.url+'/auth/v1/admin/users?page=1&per_page=200',{headers,cache:'no-store'});
 if(listed.ok){
  const body=await listed.json();
  const users=Array.isArray(body?.users)?body.users:(Array.isArray(body)?body:[]);
  const hit=users.find(u=>String(u.email||'').toLowerCase()===email);
  if(hit?.id)return hit.id;
 }
 throw Object.assign(Error('Device user: HTTP '+created.status+' '+(createdText||'').slice(0,80)),{status:503});
}
function endpointSafe(endpoint){if(typeof endpoint!=='string'||endpoint.length>2300)return false;try{const u=new URL(endpoint);if(u.protocol!=='https:'||u.username||u.password||u.port)return false;const host=u.hostname;return ['fcm.googleapis.com','updates.push.services.mozilla.com','push.services.mozilla.com','wns2.notify.windows.com'].includes(host)||host.endsWith('.push.apple.com')||host.endsWith('.notify.windows.com')}catch{return false}}
function b64url(b){return Buffer.from(b).toString('base64url')}
function vapidToken(endpoint){const publicVapid=process.env.VAPID_PUBLIC_KEY,privateVapid=process.env.VAPID_PRIVATE_KEY,sub=process.env.VAPID_SUBJECT;if(!publicVapid||!privateVapid||!/^mailto:[^@]+@[^@]+\.[^@]+$/.test(sub||''))throw Error('VAPID non configurato');const ecdh=createECDH('prime256v1');ecdh.setPrivateKey(Buffer.from(privateVapid,'base64url'));const bytes=ecdh.getPublicKey(null,'uncompressed');if(b64url(bytes)!==publicVapid)throw Error('La coppia VAPID non corrisponde');const jwk={kty:'EC',crv:'P-256',d:privateVapid,x:b64url(bytes.subarray(1,33)),y:b64url(bytes.subarray(33,65))};const key=createPrivateKey({key:jwk,format:'jwk'});const aud=new URL(endpoint).origin;const header=b64url(JSON.stringify({alg:'ES256',typ:'JWT'})),body=b64url(JSON.stringify({aud,exp:Math.floor(Date.now()/1000)+3600,sub}));const signing=header+'.'+body;return signing+'.'+sign('sha256',Buffer.from(signing),{key,dsaEncoding:'ieee-p1363'}).toString('base64url')}
async function sendPush(endpoint){
 const jwt=vapidToken(endpoint);
 // Empty body: browsers accept VAPID-only pings; the service worker uses a default message.
 return fetch(endpoint,{method:'POST',headers:{Authorization:'vapid t='+jwt+', k='+process.env.VAPID_PUBLIC_KEY,TTL:'86400','Content-Length':'0'},body:null,signal:AbortSignal.timeout(7000)})
}
function vapidPublicKey(){return process.env.VAPID_PUBLIC_KEY||''}
module.exports={config,userFromToken,db,endpointSafe,sendPush,ensureDeviceUser,ensurePushSchema,vapidPublicKey};
