'use strict';

const catalogue = {
  studentFree: {
    role: 'student',
    name: 'STUDENT FREE',
    offers: [],
    limits: { shortTestsPerDay: 2, topicTestsPerDay: 2, practiceQuestionsPerDay: 15 },
    features: ['theory', 'freeVideos', 'basicProgress', 'olympiadPractice', 'aiTutor']
  },
  studentPremium: {
    role: 'student',
    name: 'STUDENT PREMIUM',
    offers: [299, 799, 1399, 2499],
    limits: { shortTestsPerDay: null, topicTestsPerDay: null, practiceQuestionsPerDay: null },
    features: ['theory', 'allVideos', 'basicProgress', 'olympiadPractice', 'aiTutor', 'fullMock', 'questionBank',
      'schoolSubjects', 'detailedAnalytics', 'studyPlan', 'adaptivePractice', 'flashcards', 'offlineStudy']
  },
  teacherFree: {
    role: 'teacher',
    name: 'TEACHER FREE',
    offers: [],
    limits: { activeGroups: 1, activeStudentsPerGroup: 20, tournamentsPerMonth: 5, participantsPerTournament: 15,
      questionsPerTest: 15, authorTestsPerMonth: 3, assignmentsPerWeek: 3 },
    features: ['basicJournal', 'objectiveGrading', 'basicProgress', 'aiTeacher']
  },
  teacherPro: {
    role: 'teacher',
    name: 'TEACHER PRO',
    offers: [599, 1599, 2999, 4999],
    limits: { activeGroups: null, activeStudentsPerGroup: null, tournamentsPerMonth: null, participantsPerTournament: 100,
      questionsPerTest: 150, authorTestsPerMonth: null, assignmentsPerWeek: null },
    features: ['basicJournal', 'objectiveGrading', 'basicProgress', 'aiTeacher', 'advancedJournal', 'detailedAnalytics',
      'olympiadPractice', 'testBuilder', 'documentImport', 'teachingMaterials', 'whiteboard', 'teamGames', 'resultExport',
      'certificates', 'parentReports']
  }
};
const terms = [30, 90, 180, 360];
const examPacks = [{ id: 'ort-one', count: 1, price: 49 }, { id: 'ort-three', count: 3, price: 119 }];
const free = { student: 'studentFree', teacher: 'teacherFree' };
const paid = { student: 'studentPremium', teacher: 'teacherPro' };
const studentEssentials = ['assignedWork', 'teacherTournaments', 'earnedCertificates', 'studentDiary'];
const day = 24 * 60 * 60 * 1000;
const roleFeatures = role => [...new Set([...catalogue[free[role]].features, ...catalogue[paid[role]].features])];

function defaults() {
  return {
    revision: 0,
    plans: Object.fromEntries(Object.entries(catalogue).map(([id, row])=>[id, {
      limits: { ...row.limits },
      features: roleFeatures(row.role).filter(feature=>row.features.includes(feature)),
      offers: row.offers.map((price, index)=>({id: id + '-' + terms[index], days: terms[index], price}))
    }])),
    examPacks: examPacks.map(row=>({ ...row }))
  };
}

const inRange = (value, min, max)=>Number.isSafeInteger(value) && value>=min && value<=max;
const object = value=>value && typeof value==='object' && !Array.isArray(value);
const sameKeys = (value, keys)=>object(value) && Object.keys(value).length===keys.length && keys.every(key=>Object.hasOwn(value,key));
function normalize(input) {
  const base = defaults();
  if (!sameKeys(input, ['plans','examPacks']) || !sameKeys(input.plans,Object.keys(catalogue))) return null;
  const plans = {};
  for (const [id, plan] of Object.entries(input.plans)) {
    const spec = base.plans[id];
    const { role } = catalogue[id];
    const allowedFeatures = roleFeatures(role);
    if (!sameKeys(plan,['limits','features','offers']) || !sameKeys(plan.limits,Object.keys(spec.limits)) ||
        !Array.isArray(plan.features) || new Set(plan.features).size!==plan.features.length ||
        plan.features.some(feature=>!allowedFeatures.includes(feature)) ||
        !Array.isArray(plan.offers) || plan.offers.length!==spec.offers.length) return null;
    const limits = {};
    for (const [key, limit] of Object.entries(plan.limits)) {
      if (limit!==null && !inRange(limit,0,10000)) return null;
      limits[key] = limit;
    }
    const offers = [];
    for (const reference of spec.offers) {
      const offer = plan.offers.find(row=>row?.id===reference.id);
      if (!sameKeys(offer,['id','days','price']) || !inRange(offer.days,1,730) || !inRange(offer.price,1,1000000)) return null;
      offers.push({id: reference.id, days: offer.days, price: offer.price});
    }
    if (new Set(offers.map(row=>row.days)).size!==offers.length) return null;
    plans[id] = { limits, features: allowedFeatures.filter(feature=>plan.features.includes(feature)), offers };
  }
  if (!Array.isArray(input.examPacks) || input.examPacks.length!==examPacks.length) return null;
  const packs = [];
  for (const reference of examPacks) {
    const pack = input.examPacks.find(row=>row?.id===reference.id);
    if (!sameKeys(pack,['id','count','price']) || pack.count!==reference.count || !inRange(pack.price,1,1000000)) return null;
    packs.push({id: reference.id, count: reference.count, price: pack.price});
  }
  return { plans, examPacks: packs };
}

function settings(user) {
  const saved = user?.subscriptionCatalog22;
  if (!inRange(saved?.revision,1,Number.MAX_SAFE_INTEGER-1)) return defaults();
  const clean = normalize({ plans: saved.plans, examPacks: saved.examPacks });
  return clean ? { revision: saved.revision, ...clean } : defaults();
}

function view(config, admin = false) {
  return {
    mode: 'preview', currency: 'KGS', revision: config.revision,
    plans: Object.entries(config.plans).map(([id, plan])=>({
      id, role: catalogue[id].role, name: catalogue[id].name, ...plan,
      features: id.startsWith('student') ? [...studentEssentials,...plan.features] : plan.features
    })),
    ...(admin && {settings: {plans: config.plans, examPacks: config.examPacks},
      featuresByRole: Object.fromEntries(Object.keys(free).map(role=>[role,
        roleFeatures(role)
      ]))})
  };
}

function access(config, account, role, now = Date.now()) {
  const state = account?.subscriptions22;
  const revision = state?.revision || 0;
  if (!Object.hasOwn(free,role)) return { role: role ?? null, revision, plan: null, expiresAt: null };
  const grant = state?.grants?.[role];
  const isPaid = grant?.plan === paid[role] && Date.parse(grant.expiresAt) > now;
  const id = isPaid ? paid[role] : free[role];
  const plan = config.plans[id];
  return {
    role, revision, plan: id, name: catalogue[id].name, expiresAt: isPaid ? grant.expiresAt : null,
    limits: plan.limits, features: role==='student' ? [...studentEssentials, ...plan.features] : plan.features
  };
}

function applyGrant(user, role, action, days, now = Date.now()) {
  if (!Object.hasOwn(paid,role) || !['grant','revoke'].includes(action) ||
      (action==='grant' && !inRange(days,1,730))) return null;
  const previous = user.subscriptions22 || {};
  const grants = { ...previous.grants };
  const original = grants[role];
  if (action==='revoke' && !original) return null;
  if (action==='grant') {
    const starting = Math.max(now, Date.parse(original?.expiresAt) || 0);
    grants[role] = {plan: paid[role], expiresAt: new Date(starting + days*day).toISOString()};
  } else delete grants[role];
  const event = {
    action, plan: paid[role], date: new Date(now).toISOString(),
    priorExpiry: original?.expiresAt || null, expiresAt: grants[role]?.expiresAt || null,
    ...(action==='grant' && {days})
  };
  return {
    revision: (previous.revision || 0)+1, grants, history: [...(previous.history || []),event]
  };
}

function install(app, {auth, route, read, role, ownerEmail}) {
  const config = async () => settings(ownerEmail() ? await read(ownerEmail()) : null);
  app.get('/api/plans', route(async (_req,res)=>{
    res.set('Cache-Control','no-store').json(view(await config()));
  }));
  app.get('/api/account/subscription', auth, route(async (req,res)=>{
    const {email,user} = req.account;
    const current = await config();
    res.json({ ...access(current,user,role(email,user)), history:(user.subscriptions22?.history || []).slice(-25).reverse() });
  }));
  app.post('/api/account/subscription/quote', auth, route(async (req,res)=>{
    const { email, user, profileId } = req.account;
    if (req.body?.profileId!==profileId) return res.status(409).json({code:'PROFILE_CHANGED'});
    const current = await config();
    if (req.body?.revision!==current.revision) return res.status(409).json({code:'PLAN_CONFLICT'});
    const id = paid[role(email,user)];
    const offer = current.plans[id]?.offers.find(row=>row.id===req.body?.offer);
    if (!offer) return res.status(400).json({code:'PLAN_INVALID'});
    res.json({ mode:'preview', currency:'KGS', plan:id, offer, total:offer.price, revision:current.revision });
  }));
}

module.exports = { settings, normalize, view, access, applyGrant, install };
