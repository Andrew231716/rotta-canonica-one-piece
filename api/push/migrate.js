// One-shot / protected schema fix for push subscriptions. Auth: CRON_SECRET.
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','no-store, private');
 if(req.method!=='POST'&&req.method!=='GET')return res.status(405).json({error:'Metodo non consentito'});
 const supplied=req.headers.authorization||'';
 if(!process.env.CRON_SECRET||supplied!=='Bearer '+process.env.CRON_SECRET)return res.status(401).json({error:'Non autorizzato'});
 const conn=process.env.POSTGRES_URL||process.env.POSTGRES_URL_NON_POOLING||process.env.DATABASE_URL;
 if(!conn)return res.status(503).json({error:'POSTGRES_URL assente'});
 const steps=[];
 try{
  const {Client}=require('pg');
  // Supabase pooler often presents a cert chain Node rejects; disable verification for this admin path only.
  const prevTls=process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  process.env.NODE_TLS_REJECT_UNAUTHORIZED='0';
  const client=new Client({connectionString:conn,ssl:{rejectUnauthorized:false}});
  try{
   await client.connect();
  }finally{
   if(prevTls===undefined)delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
   else process.env.NODE_TLS_REJECT_UNAUTHORIZED=prevTls;
  }
  steps.push('connected');
  try{
   await client.query('alter table if exists public.rotta_push_subscriptions alter column user_id drop not null');
   steps.push('user_id nullable');
  }catch(e){steps.push('nullable: '+e.message)}
  for(const role of ['service_role','authenticator','postgres','supabase_admin']){
   try{
    await client.query('grant select, insert, update, delete on table public.rotta_push_subscriptions to '+role);
    steps.push('grant '+role);
   }catch(e){steps.push('grant '+role+': '+e.message)}
  }
  try{
   await client.query('grant usage on schema public to service_role');
   steps.push('usage service_role');
  }catch(e){steps.push('usage: '+e.message)}
  const check=await client.query(`select grantee, privilege_type from information_schema.role_table_grants where table_name='rotta_push_subscriptions' order by grantee, privilege_type`);
  await client.end();
  return res.status(200).json({ok:true,steps,grants:check.rows});
 }catch(e){
  return res.status(503).json({error:e.message,steps});
 }
};
