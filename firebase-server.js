'use strict';
// Verify Firebase ID tokens against Google's published signing certificates.
// No service-account key needed. Does not perform Firebase revocation checks.
const crypto=require('crypto');
const project='ort-math-lab-kg';
let certs={},expires=0,pending=null;
async function keys(){if(Date.now()<expires)return certs;if(!pending)pending=(async()=>{const r=await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',{signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('CERTS');const j=await r.json();if(!j||typeof j!=='object')throw Error('CERTS');certs=j;const max=Number((r.headers.get('cache-control')||'').match(/max-age=(\d+)/)?.[1]||0);expires=Date.now()+Math.min(max,3600)*1000;return certs;})().finally(()=>pending=null);return pending}
async function verify(token){if(typeof token!=='string'||token.length>12000||!/^[-\w]+\.[-\w]+\.[-\w]+$/.test(token))throw Error('TOKEN');const [h,p,s]=token.split('.'),header=JSON.parse(Buffer.from(h,'base64url')),body=JSON.parse(Buffer.from(p,'base64url'));const now=Math.floor(Date.now()/1000);if(header.alg!=='RS256'||typeof header.kid!=='string'||body.aud!==project||body.iss!=='https://securetoken.google.com/'+project||typeof body.sub!=='string'||!body.sub||body.sub.length>128||!Number.isInteger(body.exp)||body.exp<=now||!Number.isInteger(body.iat)||body.iat>now+30||!Number.isInteger(body.auth_time)||body.auth_time>now+30||now-body.auth_time>900||body.email_verified!==true||typeof body.email!=='string'||body.firebase?.tenant)throw Error('CLAIMS');const k=await keys();if(!Object.hasOwn(k,header.kid)||typeof k[header.kid]!=='string'||!crypto.verify('RSA-SHA256',Buffer.from(h+'.'+p),k[header.kid],Buffer.from(s,'base64url')))throw Error('SIGNATURE');return body;}
async function checkSigningKeys() {
 const documents=await keys();
 return Object.values(documents).some(value=>{
  try{return new crypto.X509Certificate(value).publicKey.asymmetricKeyType==='rsa';}
  catch{return false;}
 });
}
module.exports={verify,checkSigningKeys};
