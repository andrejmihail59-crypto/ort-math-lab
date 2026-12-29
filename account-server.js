/* 12.0: private account store, idempotent result history. PostgreSQL when DATABASE_URL is configured.
   Scores are client-reported practice results, not certified grades. */
const fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const {createSessionStore,initializeSessions}=require('./session-server');
const {initializeLiveRooms,openLiveRoomStore}=require('./live-rooms-server');
const {initializeCertificates,openCertificates}=require('./certificates-server');
const {initializeAssessmentHistory,assessmentHistory}=require('./assessment-history17-server');
const {createAccountStore,accountWritesEnabled}=require('./account-store-server');
const {classroomDetails,createActions}=require('./classroom16-server');
const admin16=require('./admin-server');
const tariff=require('./subscription-runtime-server');
const {resolveFlags}=require('./smart-flags-server');
const signature17=require('./signature17-server');
const scrypt=require('util').promisify(crypto.scrypt);
const keys=['ort_platform_6_state','ort_math_lab_kg_v2','ort_topics_progress_v1','ort_tutor73_progress','ort_smart10_state'];
const labels={A:['1. Колонкалар',34],B:['2. Математика',33],C:['3. Аналогия жана сүйлөм толуктоо',63],D:['4. Окуп түшүнүү',58],E:['5. Грамматика',57]};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const emailOf=x=>String(x||'').trim().toLowerCase();
const profileId=e=>crypto.createHash('sha256').update(e).digest('hex').slice(0,32);
function cleanResult(r){
 if(!r||typeof r!=='object'||!/^[-a-zA-Z0-9_]{1,80}$/.test(String(r.id||'')))return null;
 const total=r.total,correct=r.correct;if(!Number.isInteger(total)||total<1||total>500||!Number.isInteger(correct)||correct<0||correct>total)return null;
 const score=r.score,maxScore=r.maxScore||245;if(!Number.isInteger(maxScore)||maxScore<1||maxScore>500||!Number.isInteger(score)||score<0||score>maxScore)return null;
 const breakdown=[];for(const b of Array.isArray(r.breakdown)?r.breakdown.slice(0,5):[]){if(!b||!own(labels,b.id)||breakdown.some(x=>x.id===b.id)||!Number.isInteger(b.total)||b.total<0||b.total>500||!Number.isInteger(b.correct)||b.correct<0||b.correct>b.total)continue;const [name,max]=labels[b.id];breakdown.push({id:b.id,name,max,total:b.total,correct:b.correct,percent:b.total?Math.round(b.correct/b.total*100):0,score:b.total?b.correct/b.total*max:0})}
 const day=/^\d{4}-\d{2}-\d{2}$/.test(String(r.day||''))?String(r.day):new Date().toISOString().slice(0,10);
 const completedAt=typeof r.completedAt==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(r.completedAt)&&Number.isFinite(Date.parse(r.completedAt))?new Date(r.completedAt).toISOString():null;
 const elapsed=Number.isInteger(r.elapsed)&&r.elapsed>=0&&r.elapsed<=604800?r.elapsed:null;
 const unanswered=Number.isInteger(r.unanswered)&&r.unanswered>=0&&r.unanswered<=total-correct?r.unanswered:null;
 const short=['quick','short-exam'].includes(r.mode);
 const shortMeta=short ? {
  ...(['ky','ru'].includes(r.language)&&{language:r.language}),
  ...(['all','easy','medium','hard','advanced'].includes(r.shortLevel)&&{shortLevel:r.shortLevel}),
  ...(Number.isInteger(r.shortStreak)&&r.shortStreak>=0&&r.shortStreak<=correct&&{shortStreak:r.shortStreak})
 } : {};
 return {id:String(r.id),completedAt,elapsed,unanswered,...shortMeta,mode:['full','exam','short-exam','mistakes','assignment','coach','daily','practice','quick'].includes(r.mode)?r.mode:'full',student:String(r.student||'Окуучу').slice(0,80),date:String(r.date||day).slice(0,80),day,correct,total,percent:Math.round(correct/total*100),score,maxScore,breakdown,timeout:!!r.timeout,items:[],remoteSummary:true};
}
module.exports=function(app,express){
 const cloud=!!process.env.DATABASE_URL,storage=cloud?'postgres':process.env.RENDER?'ephemeral':'local';
 const dir=path.resolve(process.env.ORT_DATA_DIR||path.join(os.homedir(),'.ort-math-lab-7')),db=path.join(dir,'accounts.json');
 let pool=null,readyError=null,lastFirebaseVerification=null;
 const attempts=new Map();
 if(cloud){
  const {Pool}=require('pg');
  pool=new Pool({connectionString:process.env.DATABASE_URL,max:3,connectionTimeoutMillis:10000,idleTimeoutMillis:30000});
  pool.on('error',e=>console.error('ORT DB pool:',e.code||e.name));
 }
 const accountStore=createAccountStore({pool,file:db,snapshot});
 let sessions;
 const ready=(async()=>{
  if(!cloud)fs.mkdirSync(dir,{recursive:true,mode:0o700});
  await accountStore.ready(async client=>{
   await initializeSessions(client);
   await initializeLiveRooms(client);
   await initializeCertificates(client);
   await initializeAssessmentHistory(client);
  });
  sessions=createSessionStore(dir,pool);
  await sessions.ready;
 })().catch(e=>{readyError=e;console.error('ORT account storage unavailable:',e.code||e.name)});
 const {read,readAll,directory,store}=accountStore;
 // Do not acknowledge an HTTP write or set a session cookie until COMMIT succeeds.
 async function write(res,scope,work){
  let status=200,body;
  const cookies=[];
  const reply={
   status(code){status=code;return this},
   json(value){body=value;return this},
   cookie(...args){cookies.push(args);return this}
  };
  await store(scope,ctx=>{
   const actor=res.req?.account?.email;
   if(actor&&admin16.blocked(ctx.users[actor]))return reply.status(403).json({error:'Аккаунт убактылуу бөгөттөлгөн.'});
   return work(ctx,reply);
  });
  for(const cookie of cookies)res.cookie(...cookie);
  if(body!==undefined)res.status(status).json(body);
 }
 async function get(req){
  await ready;
  if(readyError)throw readyError;
  const email=await sessions.get(req);
  const user=email?await read(email):null;
  return user&&!admin16.blocked(user)?{email,user,profileId:profileId(email)}:null;
 }
 app.locals.ortLiveRoomStorage=async()=>{
  await ready;
  if(readyError)throw readyError;
  return openLiveRoomStore(dir,pool);
 };
 let certificates;
 app.locals.ortCertificateStore=async()=>{
  await ready;
  if(readyError)throw readyError;
  return certificates||=(openCertificates(dir,pool).catch(error=>{certificates=null;throw error}));
 };
 app.locals.ortGetAccount=get;
 app.locals.ortSmartFlags=async()=>{
  await ready;
  if(readyError)throw readyError;
  const email=emailOf(process.env.ORT_ADMIN_EMAIL);
  if(!email)return resolveFlags();
  const flags=pool
   ?(await pool.query("SELECT payload->'smartFlags16' AS flags FROM public.ort_accounts_v12 WHERE email=$1",[email])).rows[0]?.flags
   :(await read(email))?.smartFlags16;
  return resolveFlags(flags||{});
 };
 function limit(req,res,next,identity=req.ip){let k=identity+':'+req.path,x=attempts.get(k)||{start:Date.now(),n:0};if(Date.now()-x.start>900000)x={start:Date.now(),n:0};x.n++;attempts.set(k,x);if(x.n>20)return res.status(429).json({error:'Көп аракет. 15 мүнөттөн кийин кайра сына.'});next()}
 setInterval(()=>{const n=Date.now();for(const [k,v] of attempts)if(n-v.start>900000)attempts.delete(k)},60000).unref();
 function auth(req,res,next){get(req).then(a=>{if(!a)return res.status(401).json({error:'Аккаунтка кайра кир.'});req.account=a;next()}).catch(e=>fail(res,e))}
 function fail(res,e){console.error('ORT account request:',e.code||e.name);if(!res.headersSent)res.status(503).json({error:'Серверге сактоо ишке ашкан жок. Жергиликтүү көчүрмөнү сакта.'})}
 function route(fn){return (req,res)=>Promise.resolve().then(()=>fn(req,res)).catch(e=>fail(res,e))}
 app.use(['/api/account','/api/v15'],(req,res,next)=>{
  if(req.method==='GET'||req.method==='HEAD')return next();
  const pdfUpload=req.method==='POST' && req.baseUrl==='/api/account' && req.path==='/admin/pdf-source' && req.is('application/pdf');
  const avatarUpload=req.method==='POST' && req.baseUrl==='/api/account' && req.path==='/profile-photo' && req.is(['image/png','image/jpeg','image/webp']);
  if(!(pdfUpload||avatarUpload||req.is('application/json'))||['cross-site','same-site'].includes(req.get('Sec-Fetch-Site')))return res.status(403).json({error:'Сурам кабыл алынган жок.'});
  const origin=req.get('Origin');
  if(origin){
   try{if(new URL(origin).host!==req.get('host'))return res.status(403).json({error:'Сурам кабыл алынган жок.'});}
   catch{return res.status(403).json({error:'Сурам кабыл алынган жок.'});}
  }
  next();
 });
 app.use('/api/account',express.json({limit:'3mb'}),async(req,res,next)=>{res.set('Cache-Control','no-store');await ready;if(readyError)return res.status(503).json({error:'Маалымат базасы жеткиликсиз. Администратор DATABASE_URL жөндөөсүн текшерсин.'});next()});
 app.get('/api/account/status',route(async(req,res)=>res.json({ok:true,storage,durable:storage!=='ephemeral',writeReady:!cloud||await accountWritesEnabled(pool)})));
 app.post('/api/account/register',(req,res)=>res.status(410).json({error:'Жаңы аккаунтту Firebase аркылуу катта.'}));
 app.post('/api/account/login',(req,res)=>res.status(410).json({error:'Жаңы кирүү барагын колдон. Мурдагы аккаунтту ошол жерден бириктир.'}));
 app.post('/api/account/firebase',limit,route(async(req,res)=>{
  let claims;try{claims=await require('./firebase-server').verify(req.body?.idToken);lastFirebaseVerification=new Date().toISOString()}catch(e){return res.status(401).json({error:'Firebase токени жараксыз, email ырасталган эмес же кызмат жеткиликсиз. Кайра кир.'})}
  const email=emailOf(claims.email),uid=claims.sub;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>200)return res.status(400).json({error:'Email жараксыз.'});
  await write(res,null,async({users,put,client},res)=>{
   if(claims.exp*1000<=Date.now())return res.status(401).json({error:'Токендин мөөнөтү өттү.'});
   let u=users[email];const linked=Object.entries(users).find(([e,x])=>x.firebaseUid===uid&&e!==email);if(linked)return res.status(409).json({error:'Email өзгөргөн. Администраторго кайрыл.'});
   if(admin16.blocked(u))return res.status(403).json({error:'Аккаунт убактылуу бөгөттөлгөн.'});
   if(u?.firebaseUid&&u.firebaseUid!==uid)return res.status(409).json({error:'Бул email башка аккаунтка байланган.'});
   if(u&&!u.firebaseUid){
    const password=String(req.body?.legacyPassword||'');if(!password||password.length>128||!u.salt||!u.hash)return res.status(409).json({code:'LEGACY',error:'Мурдагы аккаунт бар. Аны бириктирүү үчүн эски паролду жаз.'});
    const actual=await scrypt(password,u.salt,64),hash=Buffer.from(u.hash,'hex');if(hash.length!==64||!crypto.timingSafeEqual(actual,hash))return res.status(401).json({code:'LEGACY',error:'Мурдагы пароль туура эмес.'});
    if(claims.exp*1000<=Date.now())return res.status(401).json({error:'Токендин мөөнөтү өттү.'});
    // Keep profile ID, backups, roles, scores, groups and history unchanged. Remove old credential.
    const {salt,hash:oldHash,...rest}=u;u={...rest,firebaseUid:uid,verified:true};await put(email,u);
    await sessions.revokeAccount(email,client);
   }else if(!u){u={firebaseUid:uid,verified:true,role:'student',profile16:{language:'ky'},registeredAt:new Date().toISOString(),welcome22:{student:'available'},backup:null,updated:null,results:[]};if(!await put(email,u,true))return res.status(409).json({error:'Кайра кир.'})}
   u={...u,lastActiveAt:new Date().toISOString()};await put(email,u);
   await sessions.issue(req,res,email,req.body?.remember===true,client);res.json({ok:true,email,profileId:profileId(email),storage,role:role(email,u),language:u.profile16?.language==='ru'?'ru':'ky',verified:true});
  });
 }));
 app.get('/api/account/me',route(async(req,res)=>{
  const a=await get(req);
  if(a&&admin16.dateMs(a.user.lastActiveAt)<Date.now()-15*60*1000){
   await store(a.email,async({users,put})=>{
    const user=users[a.email];
    if(user&&!admin16.blocked(user)&&admin16.dateMs(user.lastActiveAt)<Date.now()-15*60*1000)
     await put(a.email,{...user,lastActiveAt:new Date().toISOString()});
   }).catch(error=>{if(error.code!=='55000')throw error});
  }
  res.json({email:a?.email||null,profileId:a?.profileId||null,updated:a?.user.updated||null,role:a?role(a.email,a.user):null,
   superAdmin:!!a&&role(a.email,a.user)==='admin',canActivateAdmin:!!a&&admin16.eligible(a.email,a.user)&&a.user.adminGranted!==true,
   verified:!!a?.user.verified,profile:a?{...a.user.profile16,language:a.user.profile16?.language==='ru'?'ru':'ky'}:null,storage,firebaseEnabled:true,tariffs:tariff.isSandbox()});
 }));

 app.post('/api/account/logout',route(async(req,res)=>{await sessions.revoke(req);sessions.clear(req,res);res.json({ok:true})}));
 app.post('/api/account/logout-all',auth,route(async(req,res)=>{
  await sessions.revokeAccount(req.account.email);
  sessions.clear(req,res);
  res.json({ok:true});
 }));
 app.get('/api/account/backup',auth,(req,res)=>res.json({backup:req.account.user.backup||null,updated:req.account.user.updated||null}));
 app.post('/api/account/backup',auth,route(async(req,res)=>{const {email}=req.account,b=req.body?.backup;if(req.body?.expectedEmail&&req.body.expectedEmail!==email)return res.status(409).json({error:'Аккаунт өзгөргөн.'});if(!b||typeof b!=='object'||Array.isArray(b)||!Object.keys(b).every(k=>keys.includes(k))||!Object.values(b).every(v=>typeof v==='string'))return res.status(400).json({error:'Көчүрмө жараксыз.'});try{Object.values(b).forEach(v=>JSON.parse(v))}catch{return res.status(400).json({error:'JSON жараксыз.'})}await write(res,email,async({users,put},res)=>{const u=users[email];if((req.body.expectedUpdated??null)!==(u.updated??null))return res.status(409).json({error:'Сервердеги резерв өзгөргөн. Адегенде жүктөп текшер.'});const updated=new Date().toISOString();await put(email,{...u,backup:b,updated});res.json({ok:true,updated,storage})})}));
 function resultHistory(user){
  let legacy=[];
  try { const rows=JSON.parse(user.backup?.ort_platform_6_state||'{}').history; if(Array.isArray(rows))legacy=rows; }catch{}
  const all=new Map();
  for(const row of [...legacy,...(user.results||[])]){const result=cleanResult(row);if(result)all.set(result.id,result);}
  return [...all.values()];
 }
 app.get('/api/account/results',auth,(req,res)=>{
   const current=profileId(req.account.email);
   const expected=req.get('X-AGARTUU-Profile');
   if(expected!==undefined&&expected!==current)
     return res.status(409).json({error:'Аккаунт өзгөргөн'});
   res.json({results:resultHistory(req.account.user),storage,profileId:current});
 });
 app.post('/api/account/results',auth,route(async(req,res)=>{const {email}=req.account;if(req.body?.profileId!==profileId(email))return res.status(409).json({error:'Аккаунт өзгөргөн.'});const rows=req.body?.results;if(!Array.isArray(rows)||rows.length>100||rows.some(x=>!cleanResult(x)))return res.status(400).json({error:'Жыйынтыктар жараксыз.'});await write(res,email,async({users,put},res)=>{const u=users[email],m=new Map((u.results||[]).map(x=>[String(x.id),x]));let added=0;for(const r of rows){const c=cleanResult(r);if(!m.has(c.id)){m.set(c.id,c);added++}}if(m.size>10000)return res.status(413).json({error:'Жыйынтыктар чегине жетти. CSV резерв жаса.'});if(added)await put(email,{...u,results:[...m.values()]});res.json({ok:true,added,storage})})})); /* v13: existing account rows and IDs are deliberately retained. */
 const {role}=admin16;
 app.locals.ortCertificateSignatures=async organizer=>{
  const director=emailOf(process.env.ORT_ADMIN_EMAIL);
  const accounts=[...new Set([director,organizer].filter(Boolean))];
  if(!accounts.length)return {version:17};
  const rows=pool
   ?Object.fromEntries((await pool.query('SELECT email, payload FROM public.ort_accounts_v12 WHERE email=ANY($1::text[])',[accounts])).rows.map(row=>[row.email,row.payload]))
   :Object.fromEntries(await Promise.all(accounts.map(async email=>[email,await read(email)])));
  const consent=(email,roles)=>{
   const user=rows[email];
   return user&&!admin16.blocked(user)&&roles.includes(role(email,user))?signature17.activeSignature(user):null;
  };
  return {version:17,director:consent(director,['admin']),organizer:consent(organizer,['teacher','admin'])};
 };

 app.locals.ortAccountRole=async req=>{const a=await get(req);return a?role(a.email,a.user):null};
 const mailEnabled=()=>false;

 const bad=(res,error,status=400)=>res.status(status).json({error});
 const tidy=(s,n=80)=>String(s||'').trim().slice(0,n);
 const daily=()=>new Date().toISOString().slice(0,10);
 async function snapshot(email,u,client){const day=daily(),payload={results:u.results||[],backup:u.backup||null,updated:new Date().toISOString()};if(cloud){await client.query('INSERT INTO public.ort_backups_v13(email,day,payload) VALUES($1,$2,$3::jsonb) ON CONFLICT(email,day) DO UPDATE SET payload=excluded.payload',[email,day,JSON.stringify(payload)]);await client.query('DELETE FROM public.ort_backups_v13 WHERE email=$1 AND day < CURRENT_DATE - 6',[email]);}else{const file=path.join(dir,'backup-'+profileId(email)+'.json');fs.writeFileSync(file+'.tmp',JSON.stringify(payload),{mode:0o600});fs.renameSync(file+'.tmp',file)}}
 app.post('/api/account/auto-backup',auth,limit,route(async(req,res)=>{const {email}=req.account;await store(email,({users,client})=>snapshot(email,users[email],client));res.json({ok:true})}));
 app.get('/api/account/auto-backup',auth,route(async(req,res)=>{const email=req.account.email;let payload=null;if(cloud){const r=await pool.query('SELECT payload FROM public.ort_backups_v13 WHERE email=$1 ORDER BY day DESC LIMIT 1',[email]);payload=r.rows[0]?.payload||null}else{const f=path.join(dir,'backup-'+profileId(email)+'.json');if(fs.existsSync(f))payload=JSON.parse(fs.readFileSync(f,'utf8'))}res.json({payload})}));
 function summary(user){
  const rows=resultHistory(user).filter(row=>row.maxScore===245&&['full','exam','short-exam'].includes(row.mode))
   .sort((a,b)=>a.day.localeCompare(b.day));
  return {count:rows.length,best:rows.length?Math.max(...rows.map(row=>row.score)):null,last:rows.at(-1)?.score??null,
   average:rows.length?Math.round(rows.reduce((sum,row)=>sum+row.score,0)/rows.length):null,
   progress:rows.slice(-20).map(({id,day,score})=>({id,day,score}))};
 }
 function groupsOf(users,email){return Object.entries(users).flatMap(([owner,u])=>(u.groups13||[]).filter(g=>owner===email||(g.members||[]).some(m=>m.email===email)).map(g=>({owner,g})))}
 async function groupsForDashboard(email){
  if(!pool){
   const accounts=await readAll();
   return groupsOf(accounts,email).filter(({owner,g})=>owner!==email&&!g.archivedAt&&
    !admin16.blocked(accounts[owner])&&['teacher','admin'].includes(role(owner,accounts[owner]))).slice(0,3).map(({g})=>({group:g}));
  }
  const {rows}=await pool.query(`SELECT email AS owner, g AS "group", payload->'role' AS role, payload->'blockedUntil16' AS "blockedUntil16", payload->'firebaseUid' AS "firebaseUid", payload->'verified' AS verified, payload->'adminGranted' AS "adminGranted" FROM public.ort_accounts_v12
   CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(payload->'groups13')='array' THEN payload->'groups13' ELSE '[]'::jsonb END) AS groups(g)
   WHERE email<>$1 AND g->>'archivedAt' IS NULL AND g->'members' @> jsonb_build_array(jsonb_build_object('email',$1::text))
   ORDER BY email,g->>'id' LIMIT 3`,[email]);
  return rows.filter(({owner, ...account})=>!admin16.blocked(account)&&['teacher','admin'].includes(role(owner,account)));
 }
 async function rankingAccounts(emails){
  const rows=pool?(await pool.query(`SELECT email, jsonb_build_object(
    'ranking13',payload->'ranking13','assessment17',jsonb_build_object('history',payload#>'{assessment17,history}'),
    'dailyChallenge18',payload->'dailyChallenge18','blockedUntil16',payload->'blockedUntil16') AS account
   FROM public.ort_accounts_v12 WHERE email=ANY($1::text[]) AND payload#>>'{ranking13,enabled}'='true'`,[emails])).rows
   :await Promise.all(emails.map(async email=>({email,account:await read(email)})));
  return Object.fromEntries(rows.filter(({account})=>account&&!admin16.blocked(account)).map(({email,account})=>[email,account]));
 }
 // A class can share one public IP. Apply the daily challenge limit to the verified identity.
 const dashboardLimit=(req,res,next)=>limit(req,res,next,req.account.profileId);
 require('./dashboard18-server').install(app,{auth,limit:dashboardLimit,route,write,bad,resultHistory,groupsForDashboard,rankingAccounts});
 const tariffs=tariff.create({read,role,ownerEmail:admin16.ownerEmail});
 app.locals.ortTariffs=tariffs;
 app.locals.ortNewTournament=async (email,questions,saveRoom)=>{
  const config=await tariffs.snapshot();
  if(!config)return {};
  return store(email,async({users,put,client})=>{
   const user=users[email],actual=role(email,user);
   if(!user||admin16.blocked(user)||!['teacher','admin'].includes(actual))return {error:'Мугалим укугу керек.'};
   const plan=tariffs.plan(config,email,user);
   if(!tariff.within(plan,'questionsPerTest',questions))return tariff.limitBody('questionsPerTest');
   const next=actual==='admin'?user:tariff.spend(user,'tournamentsPerMonth',plan.limits.tournamentsPerMonth);
   if(!next)return tariff.limitBody('tournamentsPerMonth');
   if(next!==user)await put(email,next);
   await saveRoom(client,plan?.limits?.participantsPerTournament);
   return {persisted:true};
  });
 };
 app.post('/api/account/subscription/topic-start',auth,route(async(req,res)=>{
  const config=await tariffs.snapshot();
  if(!config)return res.json({ok:true});
  const {email,profileId}=req.account;
  if(req.body?.profileId!==profileId)return res.status(409).json({code:'PROFILE_CHANGED'});
  const {mode,questions,requestId}=req.body;
  if(!/^[a-f0-9-]{36}$/.test(requestId || '')||!['test','practice','ort','similar','errors','coach'].includes(mode)||!Number.isInteger(questions)||questions<1||questions>150)
   return bad(res,'Маалымат жараксыз.');
  const key=['test','coach'].includes(mode)?'topicTestsPerDay':'practiceQuestionsPerDay';
  await write(res,email,async({users,put},reply)=>{
   const user=users[email],plan=tariffs.plan(config,email,user);
   const next=plan?.role==='student'?tariff.spend(user,key,plan.limits[key],key==='topicTestsPerDay'?1:questions,Date.now(),requestId):user;
   if(!next)return tariff.denied(reply,key);
   if(next!==user)await put(email,next);
   reply.json({ok:true});
  });
 }));
 const classroomAction=createActions({role,groupsOf,bad,tariffs});
 app.get('/api/account/classroom',auth,route(async(req,res)=>{const {email}=req.account,users=await readAll(),u=users[email],r=role(email,u);const groups=groupsOf(users,email).map(({owner,g})=>({id:g.id,name:g.name,owned:owner===email,teacherName:users[owner]?.profile16?.name||'',archivedAt:g.archivedAt||null,...classroomDetails(g,owner===email&&r!=='student',email),code:owner===email&&r!=='student'?g.code:undefined,members:owner===email&&r!=='student'?(g.members||[]).map(m=>({id:profileId(m.email),alias:m.alias,...summary(users[m.email]||{})})):undefined}));res.json({role:r,verified:!!u.verified,groups,roleRequests:r==='admin'?Object.entries(users).filter(([,account])=>account.requestedRole==='teacher'&&account.role!=='teacher').map(([email,account])=>({email,name:account.profile16?.name||''})):undefined,adminStats:r==='admin'?{accounts:Object.keys(users).length,teachers:Object.entries(users).filter(([e,x])=>role(e,x)==='teacher').length,groups:Object.values(users).reduce((n,x)=>n+(x.groups13||[]).length,0)}:undefined})}));
 app.post('/api/account/classroom',auth,limit,route(async(req,res)=>{const email=req.account.email,b=req.body||{};await write(res,null,async({users,put},res)=>{const u=users[email],r=role(email,u),a=b.action;
 if(await classroomAction(users,put,email,b,res))return;
 if(a==='create'){if(!['teacher','admin'].includes(r))return bad(res,'Мугалим укугу керек.',403);const name=tidy(b.name);if(!tariff.within(tariffs.plan(tariffs.locked(users),email,u),'activeGroups',(u.groups13||[]).filter(g=>!g.archivedAt).length+1))return tariff.denied(res,'activeGroups');if(!name||(u.groups13||[]).length>=50)return bad(res,'Группа аты же саны жараксыз.');const g={id:crypto.randomUUID(),name,code:crypto.randomBytes(6).toString('hex').toUpperCase(),members:[]};await put(email,{...u,groups13:[...(u.groups13||[]),g]});return res.json({ok:true})}
 if(a==='rename'){
  if(!['teacher','admin'].includes(r))return bad(res,'Мугалим укугу керек.',403);
  const group=(u.groups13||[]).find(g=>g.id===b.id),name=tidy(b.name);
  if(!group||!name)return bad(res,'Группа же аталыш жараксыз.');
  await put(email,{...u,groups13:u.groups13.map(g=>g.id===group.id?{...g,name}:g)});
  return res.json({ok:true});
 }
 if(a==='join'){const code=tidy(b.code,20).toUpperCase(),alias=tidy(b.alias,40);if(!alias||alias.includes('@')||b.consent!==true)return bad(res,'Псевдоним жана баллдарды бөлүшүүгө макулдук керек.');const found=Object.entries(users).flatMap(([owner,x])=>(x.groups13||[]).map(g=>({owner,g}))).find(x=>x.g.code===code&&!x.g.archivedAt);if(!found||found.owner===email||(admin16.blocked(users[found.owner])||!['teacher','admin'].includes(role(found.owner,users[found.owner]))))return bad(res,'Группа табылган жок.');const {owner,g}=found,ou=users[owner];if(!g.members.some(m=>m.email===email)&&!tariff.within(tariffs.plan(tariffs.locked(users),owner,ou),'activeStudentsPerGroup',g.members.length+1))return tariff.denied(res,'activeStudentsPerGroup');if(g.members.length>=200&&!g.members.some(m=>m.email===email))return bad(res,'Группа толду.');await put(owner,{...ou,groups13:ou.groups13.map(x=>x.id===g.id?{...x,members:[...x.members.filter(m=>m.email!==email),{email,alias,joinedAt:g.members.find(member=>member.email===email)?.joinedAt||new Date().toISOString()}]}:x)});return res.json({ok:true})}
 if(a==='leave'){const found=groupsOf(users,email).find(x=>x.g.id===b.id&&x.owner!==email);if(!found)return bad(res,'Группа табылган жок.');const {owner,g}=found,ou=users[owner];await put(owner,{...ou,groups13:ou.groups13.map(x=>x.id===g.id?{...x,members:x.members.filter(m=>m.email!==email)}:x)});return res.json({ok:true})}
 if(a==='delete-group'){if(!['teacher','admin'].includes(r))return bad(res,'Уруксат жок.',403);await put(email,{...u,groups13:(u.groups13||[]).filter(g=>g.id!==b.id)});return res.json({ok:true})}
 if(a==='ranking'){const alias=tidy(b.alias,40);if(b.enabled===true&&(!alias||alias.includes('@')))return bad(res,'Email эмес псевдоним жаз.');await put(email,{...u,ranking13:{enabled:b.enabled===true,alias}});return res.json({ok:true})}
 return bad(res,'Белгисиз аракет.');})}));

 admin16.install(app,{auth,route,write,read,readAll,directory,limit,bad,profileId,summary,groupsOf,cleanResult,sessions:()=>sessions,
  health:async()=>({server:'ok',render:Boolean(process.env.RENDER),storage,writeReady:!cloud||await accountWritesEnabled(pool),lastFirebaseVerification})});
 app.post('/api/account/language',auth,route(async(req,res)=>{
  const language=req.body?.language;
  if(req.body?.profileId!==undefined&&req.body.profileId!==req.account.profileId)return bad(res,'Аккаунт өзгөргөн.',409);
  if(!['ky','ru'].includes(language))return bad(res,'Тил жараксыз.');
  const {email}=req.account;
  await write(res,email,async({users,put},res)=>{
   const user=users[email];
   await put(email,{...user,profile16:{...user.profile16,language}});
   res.json({language});
  });
 }));
 require('./smart-study-server').installSmartStudy(app,{auth,route,write,bad});
 const assessments=assessmentHistory(pool);
 require('./assessment17-server').install(app,{auth,route,write,bad,archive:assessments});
 require('./achievement21-server').install(app,{auth,route,limit,archive:assessments,readAll});
 require('./guide-progress17-server').installGuideProgress(app,{auth,route,write,bad});
 require('./topic-learning193-server').install(app,{auth,route,write,bad});
 require('./learning20-server').install(app,{auth,route,write,bad});
 require('./challenge23-server').install(app,{auth,route,write,role,limit:dashboardLimit,find:accountStore.findChallenge});
 require('./journey23-server').install(app,{auth,route,write,bad,role,limit:dashboardLimit,resultHistory});
 require('./ai20-server').install(app,{auth,route,bad,write,store,read,directory,profileId,role,archive:assessments});
 require('./practice-exposure194-server').install(app,{auth,route,write,bad});
 signature17.install(app,{auth,route,write,role,bad,limit,profileId});
 require('./mistakes17-server').install(app,{auth,route,write,bad});
 require('./notifications17-server').install(app,{auth,route,write,readAll,groupsOf,role,bad,pendingApplication:admin16.pendingApplication});
 require('./avatar21-server').install(app,{express,auth,route,write,limit});
 require('./learning16-server').install(app,{auth,route,write,store,read,readAll,role,bad});
 require('./paper-variants-server').install(app,{auth,route,write,store,read,readAll,role,bad,profileId});
 require('./cup-server').install(app,{auth,route,write,store,read,readAll,role,bad});
 require('./school-program22-server').install(app,{auth,route,write,role});
};
module.exports.cleanResult=cleanResult;
