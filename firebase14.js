import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {getAuth, browserSessionPersistence,setPersistence,createUserWithEmailAndPassword,signInWithEmailAndPassword,signInWithPopup,GoogleAuthProvider,sendEmailVerification,sendPasswordResetEmail,signOut} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
const config={apiKey:'AIzaSyCUy1G7TNGrzsmd_8u2hUQHzqTuH-8HX7o',authDomain:'ort-math-lab-kg.firebaseapp.com',projectId:'ort-math-lab-kg',storageBucket:'ort-math-lab-kg.firebasestorage.app',messagingSenderId:'981238718148',appId:'1:981238718148:web:ff0b0a05c6a898df0bf391'};
const auth=getAuth(initializeApp(config));
const $=id=>document.getElementById(id);let pendingUser=null;
const status=t=>$('authStatus').textContent=t;
const requestedRole=()=>sessionStorage.getItem('ort14_requested_role')==='teacher'?'teacher':'student';
const actionSettings={url:location.origin+'/login14.html'};
function readable(e){return ({'auth/invalid-credential':'Email же пароль туура эмес.','auth/email-already-in-use':'Бул email Firebase-де бар. Кирүү баскычын колдон.','auth/weak-password':'Пароль жетиштүү узун болсун.','auth/invalid-email':'Email дарегин туура жаз.','auth/too-many-requests':'Аракеттер көп болду. Кийин кайра сына.','auth/popup-blocked':'Браузер Google терезесин бөгөттөдү. Popup уруксат бер.','auth/network-request-failed':'Интернетти текшер.'})[e.code]||e.message||'Ката кетти.'}
async function run(fn){const buttons=[...document.querySelectorAll('#loginForm button')];buttons.forEach(b=>b.disabled=true);try{await fn()}catch(e){status(readable(e))}finally{buttons.forEach(b=>b.disabled=false)}}
async function finish(user,legacyPassword){pendingUser=user;await user.reload();if(!user.emailVerified){$('verifyBox').hidden=false;status('Email дарегиңди ырастап, анан «Ырастоону текшер» бас.');return}const idToken=await user.getIdToken(true);const r=await fetch('/api/account/firebase',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken,legacyPassword,requestedRole:requestedRole()})});const j=await r.json();if(!r.ok){if(j.code==='LEGACY'){$('legacyBox').hidden=false;status(j.error);return}throw Error(j.error||'Серверге кирүү ишке ашкан жок.')}window.ORT_PROFILE12.activate(j.profileId);sessionStorage.removeItem('ort14_requested_role');location.replace('index.html')}
try{await setPersistence(auth,browserSessionPersistence)}catch(e){status('Браузер аккаунт сессиясын сактай алган жок.');throw e}
$('roleTitle').textContent=requestedRole()==='teacher'?'Мугалим катары катталуу / кирүү':'Окуучу катары катталуу / кирүү';
$('loginForm').onsubmit=e=>{e.preventDefault();run(async()=>{const u=(await signInWithEmailAndPassword(auth,$('email').value.trim(),$('password').value)).user;$('password').value='';await finish(u)})};
$('register').onclick=()=>run(async()=>{if($('password').value.length<10)throw Error('Пароль кеминде 10 белгиден турсун.');const u=(await createUserWithEmailAndPassword(auth,$('email').value.trim(),$('password').value)).user;$('password').value='';pendingUser=u;await sendEmailVerification(u,actionSettings);await finish(u)});
$('google').onclick=()=>run(async()=>{const u=(await signInWithPopup(auth,new GoogleAuthProvider())).user;await finish(u)});
$('reset').onclick=()=>run(async()=>{if(!$('email').value.trim())throw Error('Email жаз.');await sendPasswordResetEmail(auth,$('email').value.trim(),actionSettings);status('Эгер Firebase аккаунту бар болсо, почтага шилтеме жөнөтүлдү.')});
$('resend').onclick=()=>run(async()=>{if(!pendingUser)throw Error('Кайра кир.');await sendEmailVerification(pendingUser,actionSettings);status('Ырастоо каты жөнөтүлдү.')});
$('verifyCheck').onclick=()=>run(async()=>{if(!pendingUser)throw Error('Кайра кир.');await finish(pendingUser)});
$('linkOld').onclick=()=>run(async()=>{if(!pendingUser)throw Error('Кайра кир.');const p=$('legacyPassword').value;$('legacyPassword').value='';await finish(pendingUser,p)});
$('cancelAuth').onclick=()=>run(async()=>{await signOut(auth);pendingUser=null;$('verifyBox').hidden=true;$('legacyBox').hidden=true;status('Башка аккаунт менен кирсең болот.')});
