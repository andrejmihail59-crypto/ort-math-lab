(() => {
  // The topic page loads this script before the shared navigation.
  async function init() {
    const account = await window.AGARTUU16?.account;
    if (!['teacher','admin'].includes(account?.viewMode)) return;
    const show = () => document.querySelectorAll('[data-teacher14]').forEach(e => e.hidden=false);
    show();
    new MutationObserver(show).observe(document.body,{childList:true,subtree:true});
  }
  document.addEventListener('DOMContentLoaded', () => init().catch(()=>{}), {once:true});
})();
