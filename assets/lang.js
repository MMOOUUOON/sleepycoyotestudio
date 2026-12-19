// Language: a choice made in the menu is remembered; a first visit to an English page goes to the
// visitor's own language when we have it. Other language pages never redirect, so shared links hold.
(() => {
  const L = ['ko', 'ja', 'zh', 'es', 'fr', 'pt'], p = location.pathname;
  const cur = L.find(l => p.startsWith('/' + l + '/')) || 'en';
  let saved; try { saved = localStorage.lang; } catch { }
  addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[hreflang]'); if (a) try { localStorage.lang = a.hreflang.slice(0, 2); } catch { } });
  if (cur !== 'en') return;
  const want = saved || (navigator.languages || [navigator.language]).map(x => (x || '').slice(0, 2).toLowerCase()).find(x => x === 'en' || L.includes(x));
  if (want && want !== 'en') location.replace('/' + want + p + location.search + location.hash);
})();
