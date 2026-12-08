'use strict';
(function(g){
// QR must point to the server where the room was created; never replace localhost with an arbitrary URL.
function publicOrigin(value){try{const u=new URL(value);const h=u.hostname.toLowerCase().replace(/\.$/,'');if(u.protocol!=='https:'||u.username||u.password||u.port&&u.port!=='443'||!h.includes('.')||/^(\d+\.){3}\d+$/.test(h)||h.includes(':')||/\.(local|lan|localhost|internal|test|invalid|example|home|onion|localdomain)$/.test(h))return null;return u.origin}catch{return null}}
function roomLink(base,code){const u=new URL('/join.html',base);u.searchParams.set('room',code);return u.href}
function hostLink(base,topic){const u=new URL('/multiplayer.html',base);if(topic)u.searchParams.set('topic',topic);return u.href}
const api={publicOrigin,roomLink,hostLink};if(typeof module==='object'&&module.exports)module.exports=api;else g.ORT_QR_MODE=api;
})(typeof window!=='undefined'?window:globalThis);
