// Tells an open page of the PUBLIC web build that a newer build has been published (owner, 2026-12-31: "an annoying
// popup appears at the top if an update is detected"). The check re-reads js/core/build.js (under 100 bytes), which
// tools/publish.sh stamps: on load, every five minutes, and when the tab is looked at again. A build string other than
// the one running puts a bar across the top that can't be closed; its button reloads (the game saves on unload).
// publish.sh also names every script and stylesheet ?v=<build>, so the reload can't mix in cached old files.
// Off for files opened from disk and for development copies. Zip copies are not supported (owner, same day).
// Test: node tools/update-check-test.js
(function () {
  const EVERY = 5 * 60 * 1000;
  const on = /^https?:$/.test(location.protocol) && G.BUILD !== 'development copy';
  function show(build) {
    if (document.getElementById('update-bar')) return;
    console.log('[update] a newer build is published: ' + build + ' (running ' + G.BUILD + ')');
    const bar = document.createElement('div'), go = document.createElement('button');
    bar.id = 'update-bar'; bar.setAttribute('role', 'alert'); bar.textContent = '!!  A new version is out.  !!';
    go.textContent = 'reload'; go.onclick = () => location.reload();
    bar.appendChild(go); document.body.appendChild(bar); document.body.classList.add('has-update');
  }
  async function check() {
    if (!on) return;
    try {
      const r = await fetch('js/core/build.js?now=' + Date.now(), { cache: 'no-store' });
      const m = r.ok && (await r.text()).match(/G\.BUILD = '([^']+)'/);
      if (m && m[1] !== G.BUILD) show(m[1]);
      else if (!m) console.log('[update] could not read the published build (status ' + r.status + ')');
    } catch (e) { console.log('[update] check failed (offline?): ' + e.message); }   // the next one tries again
  }
  G.update = { check };
  if (!on) return;
  check(); setInterval(check, EVERY);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
})();
