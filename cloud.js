/* Rotta Canonica: email account (optional) + device push for new episodes (no login required). */
'use strict';
const AUTH_SDK='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.8/+esm';
const AUTH_STATE={state:'loading',message:'Verifica accesso email…',user:null,recovery:false};
const PUSH_STATE={ready:false,enabled:false,busy:false,message:'Verifica notifiche…',vapidPublicKey:''};
const DEVICE_KEY='rotta-canonica-device-id';
let authClient=null,authBusy=false,publicConfig=null;

function cloudState(){return {...AUTH_STATE}}
function pushState(){return {...PUSH_STATE}}

function authChanged(){
 if(typeof tab==='undefined'||typeof render!=='function')return;
 if(AUTH_STATE.recovery&&tab!=='settings'&&typeof setTab==='function'){setTab('settings');return}
 if(tab==='settings')render();
}

function deviceId(){
 try{
  let id=localStorage.getItem(DEVICE_KEY);
  if(!id||!/^[0-9a-f-]{36}$/i.test(id)){
   id=(crypto.randomUUID?crypto.randomUUID():('xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{
    const r=Math.random()*16|0;return (c==='x'?r:(r&0x3|0x8)).toString(16);
   })));
   localStorage.setItem(DEVICE_KEY,id);
  }
  return id;
 }catch{return null}
}

function urlBase64ToUint8Array(base64String){
 const padding='='.repeat((4-base64String.length%4)%4);
 const base64=(base64String+padding).replace(/-/g,'+').replace(/_/g,'/');
 const raw=atob(base64);const out=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
 return out;
}

function cloudPanel(){
 const s=cloudState(),ready=s.state==='ready',signed=!!s.user;
 const status=signed?'Connesso: '+(s.user.email||'account verificato'):ready?'Opzionale: accedi solo se vuoi un account. Non serve per le notifiche.':s.message;
 let body='';
 if(s.recovery&&ready){
  body='<form class="cloud-email-form" data-cloud-form="password-update">'+
  '<label class="cloud-email-label" for="cloud-new-password">Nuova password</label>'+
  '<input id="cloud-new-password" type="password" name="newPassword" autocomplete="new-password" required minlength="8" placeholder="Minimo 8 caratteri">'+
  '<button type="submit" class="button primary small" data-cloud-action="update-password">Imposta nuova password</button></form>';
 }else if(signed){
  body='<div class="cloud-account-card"><p><b>Email:</b> '+cleanText(s.user.email||'')+'</p>'+
   '<button class="button small secondary" type="button" data-cloud-action="logout">Esci dall’account</button></div>';
 }else if(ready){
  body='<form class="cloud-email-form" data-cloud-form="account">'+
  '<label class="cloud-email-label" for="cloud-email">Indirizzo email</label>'+
  '<input id="cloud-email" name="email" type="email" inputmode="email" autocomplete="username" required placeholder="nome@esempio.it">'+
  '<label class="cloud-email-label" for="cloud-password">Password</label>'+
  '<input id="cloud-password" name="password" type="password" autocomplete="current-password" required minlength="8" placeholder="Almeno 8 caratteri">'+
  '<div class="cloud-email-row"><button class="button primary small" type="submit" data-cloud-action="login">Accedi</button>'+
  '<button class="button secondary small" type="button" data-cloud-action="register">Crea account</button></div>'+
  '<div class="cloud-auth-help"><button class="button secondary small" type="button" data-cloud-action="forgot">Password dimenticata?</button>'+
  '<button class="button secondary small" type="button" data-cloud-action="resend">Reinvia email di verifica</button></div></form>';
 }
 const note=ready
  ?'L’account email è opzionale e non attiva le notifiche. Per i nuovi episodi usa il pannello “Notifiche nuovi episodi” qui sopra. I progressi restano sul dispositivo (usa Esporta/Importa per spostarli).'
  :'Puoi usare l’app e le notifiche sul dispositivo anche senza effettuare l’accesso.';
 return '<section class="paper-panel cloud-panel" aria-label="Account email"><h3>'+art('compass')+' Account email (opzionale)</h3>'+
  '<p class="cloud-status" role="status">'+cleanText(status)+'</p>'+body+'<p class="smallprint">'+note+'</p></section>';
}

function pushNotifyPanel(){
 const p=pushState();
 const supported=typeof navigator!=='undefined'&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
 if(!supported){
  return '<div class="setting-item"><div><b>Notifiche push</b><small>Questo browser non supporta le push in background. Resta attivo l’avviso all’apertura.</small></div></div>';
 }
 if(!p.ready){
  return '<div class="setting-item"><div><b>Notifiche push</b><small>'+cleanText(p.message||'Verifica in corso…')+'</small></div></div>';
 }
 if(!p.enabled&&!PUSH_STATE.vapidPublicKey){
  return '<div class="setting-item"><div><b>Notifiche push</b><small>Servizio non ancora disponibile sul server. Usa comunque l’avviso all’apertura.</small></div></div>';
 }
 const on=!!(typeof extra!=='undefined'&&extra.pushEnabled)||p.enabled;
 return '<div class="setting-item"><div><b>Push in background</b><small>'+(on?'Attive su questo dispositivo.':'Una sola conferma: ti avvisiamo anche a app chiusa (controllo settimanale).')+'</small></div>'+
  (on
   ?'<button class="button small secondary" data-action="push-disable"'+(p.busy?' disabled':'')+'>Disattiva push</button>'
   :'<button class="button small primary" data-action="push-enable"'+(p.busy?' disabled':'')+'>Attiva push</button>')+
  '</div>';
}

function credentials(form,needPassword=true){
 const email=String(form&&form.querySelector('[name="email"]')?.value||'').trim().toLowerCase();
 const password=String(form&&form.querySelector('[name="password"]')?.value||'');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Inserisci un indirizzo email valido');
 if(needPassword&&password.length<8)throw Error('La password deve contenere almeno 8 caratteri');
 return {email,password};
}

async function authAction(action,el){
 if(authBusy)return;
 if(!authClient||AUTH_STATE.state!=='ready'){toast('Accesso email non ancora configurato');return}
 authBusy=true;
 try{
  const form=el?.closest('form');
  if(action==='register'){
   const {email,password}=credentials(form);
   const {data,error}=await authClient.auth.signUp({email,password,options:{emailRedirectTo:location.origin+'/'}});
   if(error)throw error;
   if(data?.session){AUTH_STATE.user=data.session.user;toast('Account creato. Accesso effettuato.')}
   else toast('Se l’indirizzo è valido, riceverai un’email per confermare la registrazione. Controlla anche spam. Per le notifiche non serve l’account: usa “Notifiche nuovi episodi”.');
  }else if(action==='login'){
   const {email,password}=credentials(form);
   const {data,error}=await authClient.auth.signInWithPassword({email,password});
   if(error)throw error;
   AUTH_STATE.user=data.user||null;toast('Accesso effettuato');
  }else if(action==='logout'){
   const {error}=await authClient.auth.signOut();if(error)throw error;
   AUTH_STATE.user=null;AUTH_STATE.recovery=false;toast('Uscita effettuata. I dati locali restano invariati.');
  }else if(action==='forgot'){
   const {email}=credentials(form,false);
   const {error}=await authClient.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/'});
   if(error)throw error;
   toast('Se esiste un account, riceverai un’email per reimpostare la password.');
  }else if(action==='resend'){
   const {email}=credentials(form,false);
   const {error}=await authClient.auth.resend({type:'signup',email,options:{emailRedirectTo:location.origin+'/'}});
   if(error)throw error;
   toast('Se la verifica è in sospeso, riceverai una nuova email. Controlla spam.');
  }else if(action==='update-password'){
   const password=String(form?.querySelector('[name="newPassword"]')?.value||'');
   if(password.length<8)throw Error('La nuova password deve contenere almeno 8 caratteri');
   const {error}=await authClient.auth.updateUser({password});if(error)throw error;
   AUTH_STATE.recovery=false;toast('Password aggiornata');
  }
 }catch(err){
  const code=String(err?.code||'').toLowerCase();
  const msg=code.includes('invalid_credentials')?'Email o password non corretti':code.includes('email_not_confirmed')?'Verifica prima la tua email (o usa le notifiche senza account)':String(err?.message||'Operazione non riuscita');
  toast('Account: '+msg.slice(0,130));console.warn('Supabase email auth:',code||err);
 }finally{authBusy=false;authChanged()}
}

async function currentPushSubscription(){
 if(!('serviceWorker' in navigator))return null;
 const reg=await navigator.serviceWorker.ready;
 return reg.pushManager.getSubscription();
}

async function refreshPushState(){
 try{
  const sub=await currentPushSubscription();
  PUSH_STATE.enabled=!!sub;
  if(typeof extra!=='undefined'){
   extra.pushEnabled=!!sub;
   if(typeof saveExtra==='function')saveExtra();
  }
 }catch{PUSH_STATE.enabled=false}
}

async function enableDevicePush(){
 if(PUSH_STATE.busy)return;
 if(!PUSH_STATE.vapidPublicKey){toast('Notifiche push non configurate sul server');return}
 PUSH_STATE.busy=true;authChanged();
 try{
  const permission=await Notification.requestPermission();
  if(permission!=='granted'){toast('Permesso notifiche non concesso');return}
  const reg=await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  if(!sub){
   sub=await reg.pushManager.subscribe({
    userVisibleOnly:true,
    applicationServerKey:urlBase64ToUint8Array(PUSH_STATE.vapidPublicKey)
   });
  }
  const json=sub.toJSON();
  const headers={'Content-Type':'application/json'};
  try{
   const session=authClient?(await authClient.auth.getSession()).data?.session:null;
   if(session?.access_token)headers.Authorization='Bearer '+session.access_token;
  }catch{}
  const id=deviceId();
  const response=await fetch('/api/push/subscription',{
   method:'POST',
   headers,
   body:JSON.stringify({endpoint:json.endpoint,keys:json.keys,deviceId:id}),
   cache:'no-store'
  });
  if(!response.ok){
   const err=await response.json().catch(()=>({}));
   throw Error(err.error||('HTTP '+response.status));
  }
  if(typeof extra!=='undefined'){
   extra.pushEnabled=true;
   extra.notifyNewEpisodes=true;
   saveExtra();
  }
  PUSH_STATE.enabled=true;
  toast('Notifiche push attivate su questo dispositivo');
 }catch(err){
  console.warn('Push enable',err);
  toast('Push: '+String(err.message||err).slice(0,120));
 }finally{PUSH_STATE.busy=false;authChanged()}
}

async function disableDevicePush(){
 if(PUSH_STATE.busy)return;
 PUSH_STATE.busy=true;authChanged();
 try{
  const sub=await currentPushSubscription();
  if(sub){
   const json=sub.toJSON();
   const headers={'Content-Type':'application/json'};
   try{
    const session=authClient?(await authClient.auth.getSession()).data?.session:null;
    if(session?.access_token)headers.Authorization='Bearer '+session.access_token;
   }catch{}
   await fetch('/api/push/subscription',{
    method:'DELETE',
    headers,
    body:JSON.stringify({endpoint:json.endpoint,deviceId:deviceId()}),
    cache:'no-store'
   }).catch(()=>{});
   await sub.unsubscribe().catch(()=>{});
  }
  if(typeof extra!=='undefined'){extra.pushEnabled=false;saveExtra()}
  PUSH_STATE.enabled=false;
  toast('Notifiche push disattivate');
 }catch(err){
  toast('Push: '+String(err.message||err).slice(0,120));
 }finally{PUSH_STATE.busy=false;authChanged()}
}

async function checkNewEpisodeAlerts(forceToast){
 if(typeof extra==='undefined'||!extra.notifyNewEpisodes)return;
 try{
  const response=await fetch('/data/episodes-latest.json',{cache:'no-store'});
  if(!response.ok)return;
  const data=await response.json();
  const latest=Number(data.latest);
  if(!Number.isInteger(latest))return;
  const prev=Number(extra.lastNotifiedEpisode)||1155;
  if(latest>prev){
   const body=latest===prev+1
    ?('È uscito l’episodio '+latest)
    :('Nuove puntate fino all’episodio '+latest);
   if('Notification' in window&&Notification.permission==='granted'){
    try{new Notification('Rotta Canonica',{body,tag:'rotta-new-episode'})}catch{}
   }else if(forceToast||typeof toast==='function'){
    toast(body);
   }
   extra.lastNotifiedEpisode=latest;
   saveExtra();
  }else if(forceToast){
   toast('Nessuna nuova puntata rispetto all’ultimo controllo (ep. '+latest+')');
  }else if(latest>0&&(!extra.lastNotifiedEpisode||extra.lastNotifiedEpisode<1155)){
   extra.lastNotifiedEpisode=latest;
   saveExtra();
  }
 }catch(err){console.warn('New episode check',err)}
}

async function initializeCloud(){
 try{
  const response=await fetch('/api/public-config',{cache:'no-store'});if(!response.ok)throw Error('Configurazione non raggiungibile');
  const config=await response.json();
  publicConfig=config;
  PUSH_STATE.vapidPublicKey=config.vapidPublicKey||'';
  PUSH_STATE.ready=true;
  PUSH_STATE.message=config.pushEnabled?'Notifiche push disponibili':'Push non configurato';
  if(config.pushEnabled)await refreshPushState();

  if(!config.enabled||!/^https:\/\/[^/]+\.supabase\.co\/?$/.test(config.supabaseUrl||'')||!config.publishableKey){
   AUTH_STATE.state='unconfigured';AUTH_STATE.message='Accesso email da configurare (opzionale)';
  }else{
   const {createClient}=await import(AUTH_SDK);
   authClient=createClient(config.supabaseUrl,config.publishableKey,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}});
   authClient.auth.onAuthStateChange((event,session)=>{
    AUTH_STATE.user=session?.user||null;
    if(event==='PASSWORD_RECOVERY')AUTH_STATE.recovery=true;
    if(event==='SIGNED_OUT')AUTH_STATE.recovery=false;
    setTimeout(authChanged,0);
   });
   const {data,error}=await authClient.auth.getSession();if(error)throw error;
   AUTH_STATE.user=data.session?.user||null;AUTH_STATE.state='ready';AUTH_STATE.message='Accesso email disponibile (opzionale)';
  }
 }catch(error){
  AUTH_STATE.state='unconfigured';AUTH_STATE.message='Accesso temporaneamente non disponibile';
  PUSH_STATE.ready=true;PUSH_STATE.message='Configurazione non raggiungibile';
  console.warn('Cloud init:',error);
 }
 finally{
  authChanged();
  setTimeout(()=>checkNewEpisodeAlerts(false),1600);
 }
}

document.addEventListener('click',event=>{
 const button=event.target.closest('[data-cloud-action]');if(!button||button.type==='submit')return;
 event.preventDefault();authAction(button.dataset.cloudAction,button);
});
document.addEventListener('submit',event=>{
 const form=event.target.closest('[data-cloud-form]');if(!form)return;event.preventDefault();
 const action=form.dataset.cloudForm==='password-update'?'update-password':'login';
 authAction(action,form.querySelector('button[type="submit"]')||form);
});
window.RottaAuth={status:cloudState};
window.RottaPush={status:pushState,enable:enableDevicePush,disable:disableDevicePush};
window.addEventListener('load',initializeCloud,{once:true});
