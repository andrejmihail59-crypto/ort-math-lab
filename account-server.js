/* Account storage: server-side, private directory. Deploy with HTTPS and a persistent volume. */
const fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const {promisify}=require('util');const scrypt=promisify(crypto.scrypt);
module.exports=function(app,express){
 const dir=path.resolve(process.env.ORT_DATA_DIR||path.join(os.homedir(),'.ort-math-lab-7'));
 fs.mkdirSync(dir,{recursive:true,mode:0o700});const db=path.join(dir,'accounts.json');
 let users={};if(fs.existsSync(db))users=JSON.parse(fs.readFileSync(db,'utf8'));
 const sessions=new Map(),attempts=new Map();
 function save(){const tmp=db+'.tmp';fs.writeFileSync(tmp,JSON.stringify(users),{mode:0o600});fs.renameSync(tmp,db)}
 const cookieName='ort7session';
 function token(req){return (req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1)||''}
 function get(req){const s=sessions.get(token(req));if(!s||s.until<Date.now()){sessions.delete(token(req));return null}return users[s.email]?{email:s.email,user:users[s.email]}:null}
 app.locals.ortGetAccount=get;
 function issue(req,res,email){const t=crypto.randomBytes(32).toString('hex');sessions.set(t,{email,until:Date.now()+7*86400000});res.cookie(cookieName,t,{httpOnly:true,sameSite:'strict',secure:req.secure||process.env.ORT_HTTPS==='1',maxAge:7*86400000,path:'/'});}
 function limited(req,res,next){let k=req.ip;let x=attempts.get(k)||{start:Date.now(),n:0};if(Date.now()-x.start>15*60000)x={start:Date.now(),n:0};x.n++;attempts.set(k,x);if(x.n>20)return res.status(429).json({error:'Көп аракет. 15 мүнөттөн кийин кайра сына.'});next()}
 setInterval(()=>{let n=Date.now();for(const [k,v] of sessions)if(v.until<n)sessions.delete(k);for(const [k,v] of attempts)if(n-v.start>15*60000)attempts.delete(k)},60000).unref();
 app.use('/api/account',express.json({limit:'3mb'}),(req,res,next)=>{res.set('Cache-Control','no-store');next()});
 app.post('/api/account/register',limited,async(req,res)=>{try{const email=String(req.body?.email||'').trim().toLowerCase(),password=String(req.body?.password||'');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>200||password.length<10||password.length>128)return res.status(400).json({error:'Email туура болсун, пароль 10–128 белгиден турсун.'});if(users[email])return res.status(409).json({error:'Бул аккаунт бар.'});const salt=crypto.randomBytes(16).toString('hex'),hash=(await scrypt(password,salt,64)).toString('hex');if(users[email])return res.status(409).json({error:'Бул аккаунт бар.'});users[email]={salt,hash,backup:null,updated:null};save();issue(req,res,email);res.json({ok:true,email})}catch(e){res.status(500).json({error:'Сактоо ишке ашкан жок.'})}});
 app.post('/api/account/login',limited,async(req,res)=>{try{const email=String(req.body?.email||'').trim().toLowerCase(),password=String(req.body?.password||'');if(password.length>128)return res.status(400).json({error:'Email же пароль туура эмес.'});const u=users[email];const actual=await scrypt(password,u?.salt||'invalid-salt',64);if(!u||!crypto.timingSafeEqual(actual,Buffer.from(u.hash,'hex')))return res.status(401).json({error:'Email же пароль туура эмес.'});issue(req,res,email);res.json({ok:true,email,updated:u.updated})}catch(e){res.status(500).json({error:'Кирүү ишке ашкан жок.'})}});
 app.get('/api/account/me',(req,res)=>{const a=get(req);res.json({email:a?.email||null,updated:a?.user.updated||null})});
 app.post('/api/account/logout',(req,res)=>{sessions.delete(token(req));res.clearCookie(cookieName,{path:'/'});res.json({ok:true})});
 app.get('/api/account/backup',(req,res)=>{const a=get(req);if(!a)return res.status(401).json({error:'Адегенде кир.'});res.json({backup:a.user.backup,updated:a.user.updated})});
 app.post('/api/account/backup',(req,res)=>{const a=get(req);if(!a)return res.status(401).json({error:'Адегенде кир.'});if(req.body?.expectedEmail&&req.body.expectedEmail!==a.email)return res.status(409).json({error:'Аккаунт өзгөргөн.'});let b=req.body?.backup;if(!b||typeof b!=='object'||Array.isArray(b)||!Object.keys(b).every(k=>['ort_platform_6_state','ort_math_lab_kg_v2','ort_topics_progress_v1','ort_tutor73_progress','ort_smart10_state'].includes(k))||!Object.values(b).every(x=>typeof x==='string'))return res.status(400).json({error:'Көчүрмө жараксыз.'});try{for(const v of Object.values(b))JSON.parse(v);if((req.body.expectedUpdated??null)!==(a.user.updated??null))return res.status(409).json({error:'Сервердеги резерв өзгөргөн. Адегенде калыбына келтирип же текшерип ал.'});a.user.backup=b;a.user.updated=new Date().toISOString();save();res.json({ok:true,updated:a.user.updated})}catch(e){res.status(500).json({error:'Көчүрмө сакталган жок.'})}});
};
