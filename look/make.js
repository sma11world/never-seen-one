// The same file is in every sma11world tool. It runs the "make one" page.
// Each tool only brings TOOL in tool/page.js: size, draw(canvas, number) that gives back a sentence, and sometimes next(number) or watch(canvas, number, alive).
(function () {
  const $ = id => document.getElementById(id), canvas = $('picture'), MAX = 9999999, wait = ms => new Promise(r => setTimeout(r, ms));
  let now = 0, want = 0, busy = false, turn = 0;
  canvas.width = canvas.height = TOOL.size; $('watch').hidden = !TOOL.watch;
  const clean = n => Math.max(1, Math.min(MAX, Math.floor(n) || 1)), any = () => 1 + Math.floor(Math.random() * 99999);
  const fromLink = () => /^#\d{1,7}$/.test(location.hash) ? clean(+location.hash.slice(1)) : 0;
  function say(text) { $('say').textContent = text; canvas.setAttribute('aria-label', text); }
  async function show(n) {
    want = clean(n); turn++; if (busy) return; busy = true;
    while (want) {
      const n = now = want; want = 0; $('number').value = n; history.replaceState(null, '', '#' + n);
      $('save').disabled = $('watch').disabled = true; canvas.classList.add('busy'); $('say').textContent = 'Making it. This can take a few seconds.'; await wait(40);
      try { say(await TOOL.draw(canvas, n)); $('save').disabled = $('watch').disabled = false; }
      catch (e) { console.error(e); say('Your browser could not make this one. Try a recent Chrome, Firefox or Safari.'); }
      canvas.classList.remove('busy');
    }
    busy = false;
  }
  $('another').onclick = () => show(TOOL.next ? TOOL.next(want || now) : (want || now) % MAX + 1);
  $('number').onchange = e => show(+e.target.value);
  $('watch').onclick = async () => { const me = ++turn; $('watch').disabled = true; await TOOL.watch(canvas, now, () => me === turn, say); if (me === turn) $('watch').disabled = false; };
  $('save').onclick = () => { const n = now; canvas.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = TOOL.name.replace(/ /g, '-') + '-' + n + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png'); };
  addEventListener('hashchange', () => { const n = fromLink(); if (n && n !== now) show(n); });
  if (!/shoot/.test(location.search) && location.hash !== '#none') show(fromLink() || any()); // shoot.mjs opens this page too, and draws by itself
})();
