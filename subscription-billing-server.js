'use strict';

const { randomUUID, randomBytes, createHmac, timingSafeEqual } = require('node:crypto');
const catalog = require('./subscription-catalog-server');
const rewards = require('./subscription-rewards-server');
const {isSandbox, trialOffer} = require('./subscription-runtime-server');

const providers = ['finik','freedomPay'];
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const codePattern = /^[A-Z0-9][A-Z0-9-]{2,23}$/;
const statuses = ['paid','declined','cancelled','refunded'];
const ttl = 15 * 60_000;
const codeOf = value => typeof value==='string' ? value.trim().toUpperCase() : '';
const integer = (value,min,max) => Number.isSafeInteger(value) && value>=min && value<=max;
const promotions = user => user?.subscriptionPromotions22 || {revision:0,items:[]};
const orderData = ({proofKey, ...order}) => order;

function changePromotion(state, input) {
  const code = codeOf(input.code);
  const {kind,value,role,maxUses,active} = input;
  if (!codePattern.test(code) || rewards.codeReserved(code) || !['percent','fixed'].includes(kind) ||
      !integer(value,1,kind==='percent'?100:1000000) || !integer(maxUses,1,1000000) ||
      !['student','teacher','all'].includes(role) || typeof active!=='boolean') return null;
  const prior = state.items.find(item=>item.code===code);
  if (!prior && state.items.length>=200 || prior && maxUses<prior.used) return null;
  return {code,kind,value,role,maxUses,active,used:prior?.used || 0};
}

function quote(config, state, role, offerId, rawCode, account) {
  const plan = catalog.paid[role];
  const offer = config.plans[plan]?.offers.find(item=>item.id===offerId);
  if (!offer) return null;
  const code = codeOf(rawCode);
  const award = rewards.codeReserved(code) ? rewards.discount(account,role,code) : null;
  const promo = code && state.items.find(row=>row.code===code);
  if (rawCode && !(award || promo?.active && promo.used<promo.maxUses && [role,'all'].includes(promo.role))) return null;
  const reduction = award ? Math.floor(offer.price*award[1].value/100) :
    !promo ? 0 : promo.kind==='fixed' ? promo.value : Math.floor(offer.price*promo.value/100);
  const discount = Math.min(offer.price,reduction);
  return {mode:isSandbox()?'sandbox':'preview',currency:'KGS',plan,offer,discount,total:offer.price-discount,
    revision:config.revision,promotionRevision:state.revision,promo:code || null,...(award && {rewardId:award[0]})};
}

const sign = (order,event) => createHmac('sha256',order.proofKey).update(JSON.stringify(event)).digest();
function confirmEvent(order, event, signature) {
  if (!Buffer.isBuffer(signature) || signature.length!==32 || !timingSafeEqual(sign(order,event),signature)) return false;
  return event.id===order.id && event.provider===order.provider && event.currency==='KGS' &&
    event.total===order.total && statuses.includes(event.outcome);
}

function install(app,{auth,route,write,read,role,ownerEmail}) {
  const path = '/api/account/subscription';
  const fail = (res,status,code) => res.status(status).json({code,error:'Жазылуунун маалыматын текшериңиз.'});
  const current = async () => ownerEmail() ? await read(ownerEmail()) : null;
  const sandboxOnly = (req,res,next) => isSandbox() ? next() : fail(res,404,'SANDBOX_DISABLED');
  function bound(req,res,next) {
    if (req.body?.profileId!==req.account.profileId) return fail(res,409,'PROFILE_CHANGED');
    next();
  }
  app.get('/api/plans',route(async (req,res)=>{
    const account = req.get('Cookie') ? await app.locals.ortGetAccount(req) : null;
    const actual = account ? role(account.email,account.user) : null;
    const requested=req.query.viewMode;
    const preview=actual==='admin' && ['teacher','student'].includes(requested) ||
      actual==='teacher' && requested==='student';
    const audience=preview?requested:actual;
    const data = catalog.view(catalog.settings(await current()));
    const plans = audience==='admin' ? data.plans : data.plans.filter(plan=>plan.role===audience);
    res.vary('Cookie').set('Cache-Control','private, no-store').json({...data,plans,audience,...(preview?{preview:true}:{}),sandbox:isSandbox()});
  }));
  app.get(path,auth,route(async (req,res)=>{
    const {email,user} = req.account;
    const actual = role(email,user);
    const access = catalog.access(catalog.settings(await current()),user,actual,Date.now(),isSandbox());
    const welcome = trialOffer(user,actual);
    const trialEnd = user.welcome22?.[actual]?.expiresAt;
    const remind = access.expiresAt===trialEnd && Date.parse(trialEnd)-Date.now()<=864e5 && Date.parse(trialEnd)>Date.now();
    res.json({...access,welcome,trialEndingSoon:remind,history:(user.subscriptions22?.history || []).filter(event=>event.plan===catalog.paid[actual]).slice(-25).reverse()});
  }));
  app.post(path+'/welcome',auth,sandboxOnly,bound,route(async(req,res)=>{
    const {email} = req.account;
    await write(res,email,async({users,put},reply)=>{
      const user = users[email], actual = role(email,user);
      const offer = trialOffer(user,actual);
      if (req.body.role!=null && req.body.role!==actual || req.body.plan!=null && req.body.plan!==catalog.paid[actual])
        return fail(reply,403,'PLAN_ROLE');
      if (!offer) return fail(reply,409,'GIFT_UNAVAILABLE');
      const state = catalog.applyGrant(user,actual,'grant',offer.days);
      const {expiresAt} = state.grants[actual];
      const activatedAt = state.history.at(-1).date;
      const welcome22 = {...user.welcome22,[actual]:{activatedAt,expiresAt}};
      state.history.at(-1).source = 'welcome';
      await put(email,{...user,welcome22,subscriptions22:state});
      reply.json({expiresAt,days:offer.days,role:actual});
    });
  }));
  app.post(path+'/quote',auth,bound,route(async (req,res)=>{
    const owner = await current();
    const config = catalog.settings(owner);
    if (req.body.revision!==config.revision) return fail(res,409,'PLAN_CONFLICT');
    const {email,user} = req.account;
    const info = quote(config,promotions(owner),role(email,user),req.body.offer,isSandbox()?req.body.promo:undefined,user);
    if (!info) return fail(res,400,'PLAN_INVALID');
    res.json(info);
  }));
  app.get(path+'/orders',auth,sandboxOnly,(req,res)=>{
    const {email,user} = req.account;
    const activeRole = role(email,user);
    res.json({orders:(user.testOrders22 || []).filter(order=>order.role===activeRole).slice(-25).reverse().map(orderData)});
  });
  app.get(path+'/orders/:id/test-qr',auth,sandboxOnly,route(async(req,res)=>{
    const {email,user} = req.account;
    const order = (user.testOrders22 || []).find(row=>row.id===req.params.id && row.role===role(email,user));
    if (order?.provider!=='finik' || order.state!=='pending' || Date.parse(order.expiresAt)<=Date.now())
      return fail(res,404,'ORDER_MISSING');
    const origin = process.env.RENDER==='true' ? 'https://agartuu-staging.onrender.com' : req.protocol+'://'+req.get('host');
    const target = new URL('/checkout.html',origin);
    target.searchParams.set('order',order.id);
    const image = await require('qrcode').toBuffer(target.href,{width:192,margin:2});
    res.type('png').send(image);
  }));
  app.post(path+'/orders',auth,sandboxOnly,bound,route(async (req,res)=>{
    const {requestId,provider,offer,promo,revision,promotionRevision,total} = req.body;
    if (!uuid.test(requestId || '') || !providers.includes(provider)) return fail(res,400,'ORDER_INVALID');
    const {email} = req.account;
    await write(res,null,async({users,put},reply)=>{
      const user = users[email], owner = users[ownerEmail()], config = catalog.settings(owner);
      const orders = user.testOrders22 || [];
      const actual = role(email,user);
      const existing = orders.find(row=>row.requestId===requestId);
      if (existing) {
        if (existing.role!==actual || existing.provider!==provider || existing.offerId!==offer || existing.total!==total ||
            existing.promo!==(codeOf(promo) || null)) return fail(reply,409,'ORDER_INVALID');
        return reply.json(orderData(existing));
      }
      const state = promotions(owner);
      const pricing = quote(config,state,actual,offer,promo,user);
      if (!pricing || pricing.revision!==revision || (pricing.promo && !pricing.rewardId && pricing.promotionRevision!==promotionRevision) ||
          pricing.total!==total) return fail(reply,409,'PLAN_CONFLICT');
      if (orders.length>=250) return fail(reply,409,'ORDER_LIMIT');
      const now = Date.now();
      const order = {id:randomUUID(),requestId,provider,role:actual,plan:pricing.plan,offerId:offer,
        days:pricing.offer.days,price:pricing.offer.price,discount:pricing.discount,total:pricing.total,currency:'KGS',
        promo:pricing.promo,...(pricing.rewardId && {rewardId:pricing.rewardId}),state:'pending',createdAt:new Date(now).toISOString(),expiresAt:new Date(now+ttl).toISOString(),
        proofKey:randomBytes(32).toString('hex')};
      await put(email,{...user,testOrders22:[...orders,order]});
      reply.status(201).json(orderData(order));
    });
  }));
  app.post(path+'/orders/:id/simulate',auth,sandboxOnly,bound,route(async(req,res)=>{
    const {outcome} = req.body;
    if (!statuses.includes(outcome)) return fail(res,400,'ORDER_INVALID');
    const {email} = req.account;
    await write(res,null,async({users,put},reply)=>{
      const user = users[email], owner = users[ownerEmail()];
      const orders = user.testOrders22 || [];
      const actual = role(email,user);
      const order = orders.find(row=>row.id===req.params.id && row.role===actual && row.plan===catalog.paid[actual]);
      if (!order) return fail(reply,404,'ORDER_MISSING');
      if (order.state===outcome) return reply.json(orderData(order));
      const refund = outcome==='refunded';
      if (refund ? order.state!=='paid' : order.state!=='pending' || Date.parse(order.expiresAt)<=Date.now())
        return fail(reply,409,'ORDER_STATE');
      const event = {id:order.id,provider:order.provider,currency:order.currency,total:order.total,outcome};
      // Only this local simulator produces provider events. No provider endpoints or credentials are used.
      if (!confirmEvent(order,event,sign(order,event))) return fail(reply,400,'ORDER_INVALID');
      let account = user;
      if ((outcome==='paid' || refund) && order.rewardId) {
        const award = user.educationRewards22?.[order.rewardId];
        if (!award || award.code!==order.promo || (refund ? award.orderId!==order.id : award.orderId))
          return fail(reply,409,'PROMO_UNAVAILABLE');
        account = {...user,educationRewards22:{...user.educationRewards22,[order.rewardId]:{
          ...award,orderId:refund?null:order.id
        }}};
      } else if ((outcome==='paid' || refund) && order.promo) {
        const state = promotions(owner);
        const used = Number(outcome==='paid') || -1;
        const promo = state.items.find(item=>item.code===order.promo);
        if (!promo || outcome==='paid' && (!promo.active || promo.used>=promo.maxUses || ![order.role,'all'].includes(promo.role)))
          return fail(reply,409,'PROMO_UNAVAILABLE');
        await put(ownerEmail(),{...owner,subscriptionPromotions22:{...state,items:state.items.map(item=>
          item.code===promo.code ? {...item,used:Math.max(0,item.used+used)} : item)}});
      }
      const creditBase = outcome==='paid' ? user.subscriptions22?.grants?.[order.role]?.expiresAt : order.creditBase;
      const saved = {...order,state:outcome,creditBase,[refund?'refundedAt':'settledAt']:new Date().toISOString()};
      await put(email,{...account,testOrders22:orders.map(row=>row.id===saved.id ? saved : row)});
      reply.json(orderData(saved));
    });
  }));
}

module.exports = { install,promotions,changePromotion,confirmEvent };
