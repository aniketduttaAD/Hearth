// node test.js : every palette stays readable and generates well-formed CSS.
const assert = require('node:assert');
const { THEMES, DEFAULTS, buildCss, hsl, sceneColors } = require('./themes.js');

const lum = (hex) =>
  [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

assert.strictEqual(hsl('#ff0000'), '0.0 100.0% 50.0%');
assert.strictEqual(hsl('#ffffff'), '0.0 0.0% 100.0%');

for (const [id, theme] of Object.entries(THEMES)) {
  for (const mode of ['light', 'dark']) {
    const [page, raised, side, text, muted, accent, onAccent] = theme[mode];
    for (const bg of [page, raised, side]) {
      assert(contrast(text, bg) >= 7, `${id} ${mode} text on ${bg}`);
      assert(contrast(muted, bg) >= 4.5, `${id} ${mode} muted on ${bg}: ${contrast(muted, bg)}`);
      assert(contrast(accent, bg) >= 4.5, `${id} ${mode} accent on ${bg}: ${contrast(accent, bg)}`);
    }
    assert(contrast(onAccent, accent) >= 4.5, `${id} ${mode} on-accent`);
    const css = buildCss(id, mode === 'dark');
    assert(!/undefined|NaN/.test(css), `${id} ${mode} css`);
  }
}
const { SCENES, createScene, wrap, normalize } = require('./scenes.js');
const old = normalize({ theme: 'seafoam', wallpaper: 'ripple', artifacts: false, intensity: 999 }, THEMES, DEFAULTS);
assert.strictEqual(old.theme, 'graphite');
assert.strictEqual(old.wallpaper, 'waves');
assert.strictEqual(old.artifacts, 'full');
assert.strictEqual(old.intensity, 100);
assert.strictEqual(wrap(-15, 100, 10), 105);
assert.strictEqual(wrap(50, 100, 10), 50);
// Every scene draws without throwing and never feeds the canvas a non-number.
const ctx = new Proxy({}, {
  get: (_, key) => (...args) => {
    assert(args.every((a) => typeof a !== 'number' || Number.isFinite(a)), `${String(key)} got ${args}`);
    return { addColorStop() {} };
  },
  set: () => true,
});
for (const name of Object.keys(SCENES)) {
  createScene(name, ctx, 1200, 800)(12.5, sceneColors('sage', true), 0.4, -0.4);
}
// Load the content scripts against stubs: no paint before settings, and a timer that busy pages cannot starve.
const vm = require('node:vm');
const load = (file, extra) => {
  const got = [];
  const writes = [];
  const timers = [];
  let observer;
  const element = () => ({ setAttribute() {}, getAttribute: () => null, removeAttribute() {}, remove() {}, append() {}, style: {}, getContext: () => ({}) });
  vm.runInNewContext(require('node:fs').readFileSync(`${__dirname}/${file}`, 'utf8'), {
    DEFAULTS, THEMES, normalize,
    window: { top: null },
    document: { documentElement: element(), body: null, createElement: element },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    MutationObserver: class { constructor(run) { observer = run; } observe() {} },
    setTimeout: (run) => timers.push(run),
    chrome: { storage: {
      sync: { get: (_, done) => got.push(done) },
      local: { get: (_, done) => done({ image: '', isDark: false }), set: (v) => writes.push(v) },
      onChanged: { addListener() {} },
    } },
    ...extra,
  });
  return { got, writes, timers, observe: (changes) => observer(changes) };
};

const page = load('content.js', { buildCss, runScene: () => () => {}, sceneColors });
page.observe([]);
assert.strictEqual(page.writes.length, 0, 'painted before settings loaded');

const frame = load('artifact.js');
frame.got[0]({ ...DEFAULTS });
frame.timers.shift()();
const change = (nodeType, removed = 0) => [{ addedNodes: [{ nodeType }], removedNodes: Array(removed) }];
frame.observe(change(3, 1));
assert.strictEqual(frame.timers.length, 0, 'rewritten text re-themed');
frame.observe(change(1));
frame.observe(change(3));
assert.strictEqual(frame.timers.length, 1, 'pending run was restarted');

// Editors redraw any node whose attributes change under them, which moves the scroll position. Never tag inside one.
class HTMLElement {
  constructor(editable) { this.editable = editable; this.tags = 0; this.childNodes = []; }
  closest() { return this.editable ? this : null; }
  setAttribute() { this.tags++; }
  removeAttribute() {}
}
const plain = new HTMLElement(false);
const inEditor = new HTMLElement(true);
const body = Object.assign(new HTMLElement(false), { querySelectorAll: () => [plain, inEditor] });
const probe = { clearRect() {}, fillRect() {}, getImageData: () => ({ data: [255, 255, 255, 255] }) };
const node = () => ({ setAttribute() {}, removeAttribute() {}, remove() {}, append() {}, style: {}, getContext: () => probe });
const added = [];
const doc = load('artifact.js', {
  HTMLElement, buildCss, innerWidth: 100, innerHeight: 100,
  getComputedStyle: () => ({ backgroundImage: 'none', backgroundColor: '#fff', color: '#000' }),
  document: {
    documentElement: { ...node(), append: (el) => added.push(el) }, body, createElement: node, querySelector: () => null,
    styleSheets: [{ cssRules: [
      { selectorText: '.row:hover', style: { backgroundColor: '#171b24' } },
      { selectorText: '.card', style: { backgroundColor: '#171b24' } },
      { selectorText: '.item', style: {}, cssRules: [{ selectorText: '&:hover', style: { backgroundColor: '#171b24' } }] },
    ] }],
  },
});
doc.got[0]({ ...DEFAULTS, wallpaper: 'none' });
doc.timers.shift()();
assert(plain.tags > 0, 'page element not themed');
assert.strictEqual(inEditor.tags, 0, 'wrote attributes inside an editor');
const css = added.at(-1).textContent;
assert(css.includes(':is(.row:hover){'), 'hover background not overridden');
assert(css.includes(':is(:is(.item):hover){'), 'nested hover not overridden');
assert(!css.includes(':is(.card)'), 'overrode a resting rule');

console.log('ok', Object.keys(THEMES).length, 'themes', Object.keys(SCENES).length - 1, 'wallpapers');
