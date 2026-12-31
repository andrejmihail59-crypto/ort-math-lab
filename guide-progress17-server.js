'use strict';

const chapters = new Set(['A','B','C','D','E','algebra','geometry','logic','strategy','workshop','official','videos',
  'deep-cmp3','deep-percent','deep-analogy','deep-read_argument','deep-punct']);

const guideState = user => user.guideProgress17 || { position: null, saved: [] };

function installGuideProgress(app, { auth, route, write, bad }) {
  const endpoint = '/api/account/guide-progress';
  app.get(endpoint, auth, (req, res) => res.json(guideState(req.account.user)));
  app.post(endpoint, auth, route(async (req, res) => {
    const { action, chapter, saved, position } = req.body || {};
    const invalid = () => bad(res, 'Сабак же аракет жараксыз.');
    if (action==='opened') {
      const {kind,id}=req.body;
      const {canonical}=require('./curriculum193');
      const key=typeof id==='string' && id.length<=100 ? canonical(id) : null;
      const known = key && (kind==='topic' ? Object.hasOwn(require('./bank-server').byId,key) ||
        (await app.locals.ortPublishedLessons()).some(row=>row.id===key) : kind==='video' &&
        (await app.locals.ortPublishedVideos()).some(row=>row.id===key));
      if (!known || req.body.profileId!==req.account.profileId) return invalid();
      const {email}=req.account;
      await write(res,email,async({users,put},reply)=>{
        const user=users[email];
        if (user.studyPosition21?.kind!==kind || user.studyPosition21?.id!==key)
          await put(email,{...user,studyPosition21:{kind,id:key}});
        reply.json({ok:true});
      });
      return;
    }
    if (action === 'position' || action === 'bookmark') {
      if (!chapters.has(chapter) || (action === 'bookmark' && typeof saved !== 'boolean')) return invalid();
    } else if (action === 'import') {
      if ((position !== null && !chapters.has(position)) || !Array.isArray(saved) || saved.length > chapters.size ||
          !saved.every(id => chapters.has(id))) return invalid();
    } else return invalid();
    if (req.body.profileId !== req.account.profileId) return bad(res, 'Аккаунт өзгөргөн.', 409);
    const { email } = req.account;
    await write(res, email, async ({ users, put }, reply) => {
      const user = users[email], previous = guideState(user);
      let guideProgress17;
      if (action === 'import') {
        if (user.guideProgress17) return reply.json(previous);
        guideProgress17 = { position, saved: [...new Set(saved)] };
      } else if (action === 'position') {
        guideProgress17 = { ...previous, position: chapter };
      } else {
        const bookmarks = new Set(previous.saved);
        if (saved) bookmarks.add(chapter); else bookmarks.delete(chapter);
        guideProgress17 = { ...previous, saved: [...bookmarks] };
      }
      await put(email, { ...user, guideProgress17 });
      reply.json(guideProgress17);
    });
  }));
}

module.exports = { installGuideProgress };
