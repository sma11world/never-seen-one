// page.js tells look/make.js how this tool makes one picture.
const TOOL = {
  name: 'never seen one', size: 1200,
  async draw(canvas, n) { const said = drawHorse(canvas, n); return '“' + (typeof said === 'string' ? said : describeHorse(n).text) + '”'; },
  next(n) { const start = Math.floor(n / 48) * 48; return start + (n - start + 1) % 48 || 1; } // 48 ideas in a row before one comes back
};
