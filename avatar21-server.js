'use strict';

const sharp = require('sharp');
const maxBytes = 10 * 1024 * 1024;
const types = new Map([['image/jpeg','jpeg'],['image/png','png'],['image/webp','webp']]);
const pngSignature = Buffer.from([137,80,78,71,13,10,26,10]);

function matchesSignature(bytes,type) {
  if (type==='image/png') return bytes.subarray(0,8).equals(pngSignature);
  if (type==='image/jpeg') return bytes[0]===255 && bytes[1]===216 && bytes[2]===255;
  return bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP';
}

function cropBounds(width,height,{x=.5,y=.5,zoom=1}={}) {
  const size = Math.max(1,Math.floor(Math.min(width,height)/zoom));
  return {left:Math.round((width-size)*x),top:Math.round((height-size)*y),width:size,height:size};
}

async function optimize(bytes,type,crop) {
  if (!Buffer.isBuffer(bytes) || bytes.length>maxBytes || !types.has(type) || !matchesSignature(bytes,type))
    throw Error('IMAGE_INVALID');
  const decoder = sharp(bytes,{limitInputPixels:24_000_000,failOn:'warning'});
  const info = await decoder.metadata();
  if (info.format!==types.get(type) || (info.pages || 1)>1) throw Error('IMAGE_INVALID');
  const {data, info:{width,height,channels}} = await decoder.rotate()
    .resize({width:1800,height:1800,fit:'inside',withoutEnlargement:true}).raw().toBuffer({resolveWithObject:true});
  const clean = await sharp(data,{raw:{width,height,channels}}).extract(cropBounds(width,height,crop))
    .resize(384,384,{withoutEnlargement:true}).webp({quality:80}).toBuffer();
  return 'data:image/webp;base64,'+clean.toString('base64');
}

function install(app,{express,auth,route,write,limit}) {
  const path = '/api/account/profile-photo';
  const parse = express.raw({type:[...types.keys()],limit:maxBytes,inflate:false});
  const invalid = (res,code='IMAGE_INVALID',status=400)=>res.status(status).json({code});
  const guarded = (req,res,next)=>{
    if (req.get('X-AGARTUU-Profile')!==req.account.profileId) return invalid(res,'PROFILE_CHANGED',409);
    limit(req,res,next,req.account.profileId);
  };
  const save = async (req,res,photo)=>{
    await write(res,req.account.email,async({users,put},reply)=>{
      const user = users[req.account.email];
      const profile = {...user.profile16,photo};
      await put(req.account.email,{...user,profile16:profile});
      reply.json({ok:true,profile});
    });
  };
  app.post(path,auth,guarded,(req,res,next)=>parse(req,res,error=>{
    if (error) return invalid(res,error.status===413?'IMAGE_TOO_LARGE':'IMAGE_INVALID',error.status===413?413:400);
    next();
  }),route(async(req,res)=>{
    const contentType = req.get('Content-Type')?.split(';',1)[0].trim().toLowerCase();
    const x=Number(req.query.x ?? .5), y=Number(req.query.y ?? .5), zoom=Number(req.query.zoom ?? 1);
    if (![x,y,zoom].every(Number.isFinite) || x<0 || y<0 || x>1 || y>1 || zoom<1 || zoom>3)
      return invalid(res);
    let photo;
    try { photo = await optimize(req.body,contentType,{x,y,zoom}); }
    catch { return invalid(res); }
    await save(req,res,photo);
  }));
  app.delete(path,auth,guarded,route((req,res)=>save(req,res,'')));
}

module.exports = {install,optimize,cropBounds,maxBytes,types};
