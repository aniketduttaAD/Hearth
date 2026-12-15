// Theming inside artifact frames. Everything is one stylesheet, one attribute set and one canvas, so it fully reverses.
//   gentle: colours only artifacts that chose none themselves.
//   full:   also swaps neutral (white/grey/black) backgrounds and text. Brand colours, images and drawings stay.
(() => {
  if (window === window.top) return; // only artifacts embedded in a page

  const root = document.documentElement;
  const style = document.createElement('style');
  style.id = 'cwu-artifact';
  const wall = document.createElement('canvas');
  wall.id = 'cwu-artifact-wall';
  wall.setAttribute('aria-hidden', 'true');
  wall.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646';
  const probe = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  let settings = { ...DEFAULTS };
  let isDark = false;
  let timer = 0;
  let wallKey = '';
  let stopScene = () => {};

  // Any CSS colour (rgb, oklch, color-mix ...) to [r, g, b, alpha].
  const rgba = (color) => {
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = color;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const lum = (c) => c.slice(0, 3)
    .map((v) => v / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  const isNeutral = (c) => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) < 28;
  const hasOwnBackground = (el) => {
    const s = getComputedStyle(el);
    return s.backgroundImage !== 'none' || rgba(s.backgroundColor)[3] > 0.05;
  };
  const hasText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  // Editors watch their own DOM and redraw (and scroll) when anyone else writes to it.
  const EDITOR = '.ProseMirror, [contenteditable]:not([contenteditable="false"])';
  const elements = () => [...document.body.querySelectorAll('*')].filter((el) => el instanceof HTMLElement).slice(0, 3000);

  // True when some text that sits directly on the page would be hard to read on the theme colour.
  function unreadable(page) {
    return [document.body, ...elements()].some((el) => {
      if (!hasText(el)) return false;
      for (let node = el; node && node !== document.body; node = node.parentElement) {
        if (hasOwnBackground(node)) return false;
      }
      return contrast(rgba(getComputedStyle(el).color), page) < 4.5;
    });
  }

  // Tags only see colours at rest, so the author's neutral :hover backgrounds are overridden by selector.
  function hoverSelectors(rules, parent = '') {
    return [...rules].flatMap((rule) => {
      let selector = rule.selectorText;
      if (selector && parent) selector = selector.replaceAll('&', `:is(${parent})`);
      const found = [];
      if (selector?.includes(':hover') && !selector.includes('::')) {
        let color = rule.style.backgroundColor || rule.style.background;
        const name = /^var\((--[\w-]+)/.exec(color)?.[1];
        if (name) color = getComputedStyle(root).getPropertyValue(name).trim();
        if (color && !color.includes('var(') && !['transparent', 'none', 'inherit'].includes(color)) {
          const c = rgba(color);
          if (c[3] > 0.5 && isNeutral(c)) found.push(selector);
        }
      }
      return rule.cssRules ? found.concat(hoverSelectors(rule.cssRules, selector || parent)) : found;
    });
  }
  const hoverRules = (color) => [...document.styleSheets].flatMap((sheet) => {
    try {
      return hoverSelectors(sheet.cssRules);
    } catch {
      return []; // cross-origin stylesheets cannot be read
    }
  }).map((selector) => `\nhtml[data-cwu] :is(${selector}){background-color:${color}!important}`).join('');

  // Reads the author's colours (our stylesheet is detached) and tags what to swap.
  function tag(palette) {
    const [page, raised] = palette;
    const accent = rgba(palette[5]);
    const surface = new Map(); // element -> theme colour behind it, or null for the author's own colour or image
    const area = innerWidth * innerHeight;
    for (const el of [document.body, ...elements()]) {
      if (el.closest(EDITOR)) continue; // the theme variables still colour editor content
      el.removeAttribute('data-cwu-bg');
      el.removeAttribute('data-cwu-fg');
      const s = getComputedStyle(el);
      const bg = rgba(s.backgroundColor);
      let behind = el === document.body ? page : surface.get(el.parentElement) ?? (surface.has(el.parentElement) ? null : page);
      if (s.backgroundImage !== 'none') behind = null;
      else if (bg[3] > 0.5) {
        if (isNeutral(bg)) {
          const big = el === document.body || el.offsetWidth * el.offsetHeight > area * 0.5;
          el.setAttribute('data-cwu-bg', big ? 'page' : 'raised');
          behind = big ? page : raised;
        } else behind = null;
      }
      surface.set(el, behind);
      if (!behind || !(hasText(el) || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName))) continue;
      const fg = rgba(s.color);
      const under = rgba(behind);
      if (isNeutral(fg)) el.setAttribute('data-cwu-fg', fg[3] < 0.75 || (fg[0] > 90 && fg[0] < 170) ? 'muted' : 'text');
      else if (contrast(fg, under) < 4.5) el.setAttribute('data-cwu-fg', contrast(accent, under) >= 4.5 ? 'accent' : 'text');
    }
  }

  function paintWall() {
    // One wallpaper per artifact: skip small frames and wrappers that only hold another frame.
    const on = settings.enabled && settings.artifacts !== 'off' && settings.wallpaper !== 'none'
      && innerWidth > 280 && innerHeight > 200 && !document.querySelector('iframe');
    const key = on ? [settings.theme, isDark, settings.wallpaper, settings.strength, settings.motion, settings.intensity].join() : '';
    if (on && !wall.isConnected) root.append(wall);
    if (key === wallKey) return;
    wallKey = key;
    stopScene();
    stopScene = () => {};
    if (!on) return wall.remove();
    wall.style.opacity = String((settings.strength / 100) * 0.6); // light enough to read through
    stopScene = runScene(wall, settings.wallpaper, sceneColors(settings.theme, isDark), settings.motion, settings.intensity);
  }

  function apply() {
    normalize(settings, THEMES, DEFAULTS);
    style.remove();
    root.removeAttribute('data-cwu');
    if (!document.body) return;
    paintWall();
    if (!settings.enabled || settings.artifacts === 'off') return;
    const palette = THEMES[settings.theme][isDark ? 'dark' : 'light'];
    const [page, raised, , text, muted, accent] = palette;
    const details = `html{accent-color:${accent};scrollbar-color:${accent} transparent}::selection{background:color-mix(in srgb,${accent} 30%,transparent)}`;
    let rules;
    if (settings.artifacts === 'full') {
      tag(palette);
      rules = `html{background:${page}!important;color:${text};color-scheme:${isDark ? 'dark' : 'light'}}
[data-cwu-bg=page]{background-color:${page}!important}[data-cwu-bg=raised]{background-color:${raised}!important;border-color:color-mix(in srgb,${text} 16%,transparent)!important}
[data-cwu-fg=text]{color:${text}!important}[data-cwu-fg=muted]{color:${muted}!important}[data-cwu-fg=accent]{color:${accent}!important}`
        + hoverRules(`color-mix(in srgb,${accent} 9%,${raised})`);
    } else {
      const untouched = !hasOwnBackground(root) && !hasOwnBackground(document.body);
      rules = untouched ? `:where(html){background:${page};color:${text}}:where(a:not([class])){color:${accent}}` : '';
    }
    // Claude's own viewer UI reads these variables; other artifacts ignore them.
    style.textContent = buildCss(settings.theme, isDark) + details + rules;
    root.setAttribute('data-cwu', isDark ? 'dark' : 'light');
    root.append(style);
    if (settings.artifacts === 'gentle' && rules && unreadable(rgba(page))) style.textContent = details;
  }

  // A pending run is never pushed back, so content that changes nonstop still gets themed.
  const schedule = () => {
    timer ||= setTimeout(() => {
      timer = 0;
      apply();
    }, 300);
  };
  // New elements or newly filled ones need tagging. Rewriting existing text (typing, clocks) does not.
  const needsRetheme = (changes) => changes.some(({ addedNodes, removedNodes }) =>
    [...addedNodes].some((n) => n.nodeType === 1 || (n.nodeType === 3 && !removedNodes.length)));

  chrome.storage.sync.get(DEFAULTS, (stored) => {
    settings = stored;
    chrome.storage.local.get({ isDark: false }, (local) => {
      isDark = local.isDark;
      schedule();
      // Artifacts often render after load.
      new MutationObserver((changes) => needsRetheme(changes) && schedule())
        .observe(document.body ?? root, { childList: true, subtree: true });
    });
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    for (const [key, { newValue }] of Object.entries(changes)) {
      if (area === 'sync') settings[key] = newValue ?? DEFAULTS[key];
      else if (key === 'isDark') isDark = newValue;
    }
    schedule();
  });
})();
