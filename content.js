// Applies the chosen theme to claude.ai and keeps it applied as the app re-renders.
(() => {
  const root = document.documentElement;
  const media = matchMedia('(prefers-color-scheme: dark)');
  const style = document.createElement('style');
  style.id = 'cwu-tokens';

  let settings = { ...DEFAULTS };
  let ready = false; // stored settings are in; until then DEFAULTS must not be painted
  let siteMode = root.getAttribute('data-mode'); // what claude.ai itself last asked for
  let ourMode = null; // what we wrote, to tell our writes from the site's

  // On <html>, not <body>, so the app's re-renders never remove it.
  const wall = document.createElement('canvas');
  wall.id = 'cwu-wall';
  wall.setAttribute('aria-hidden', 'true');
  let image = '';
  let wallKey = '';
  let sentDark = null;
  let stopScene = () => {};

  function paintWall(isDark) {
    const on = settings.enabled && (settings.wallpaper !== 'none' || image !== '');
    const key = on ? [settings.theme, isDark, settings.wallpaper, settings.strength, settings.motion, settings.intensity, image.length, image.slice(-40)].join() : '';
    setAttr('data-cwu-wall', on ? 'on' : null);
    if (on && !wall.isConnected) root.append(wall);
    if (key === wallKey) return;
    wallKey = key;
    stopScene();
    stopScene = () => {};
    if (!on) return wall.remove();
    const page = THEMES[settings.theme]?.[isDark ? 'dark' : 'light'][0] ?? 'transparent';
    // A wash of the page colour over the photo keeps text readable.
    const wash = `color-mix(in srgb, ${page} ${100 - settings.strength * 0.6}%, transparent)`;
    wall.style.backgroundImage = image ? `linear-gradient(${wash}, ${wash}), url("${image}")` : 'none';
    wall.style.opacity = image ? '1' : String(settings.strength / 100);
    stopScene = runScene(wall, settings.wallpaper, sceneColors(settings.theme, isDark), settings.motion, settings.intensity);
  }

  const setAttr = (name, value) => {
    if (root.getAttribute(name) === value) return;
    if (value === null) root.removeAttribute(name);
    else root.setAttribute(name, value);
  };

  function apply() {
    if (!ready) return;
    normalize(settings, THEMES, DEFAULTS);
    if (!settings.enabled) {
      if (ourMode !== null) setAttr('data-mode', siteMode);
      ourMode = null;
      setAttr('data-cwu', null);
      setAttr('data-cwu-motion', null);
      style.remove();
      paintWall(false);
      return;
    }

    if (settings.mode === 'auto') {
      if (ourMode !== null) setAttr('data-mode', siteMode);
      ourMode = null;
    } else {
      ourMode = settings.mode;
      setAttr('data-mode', ourMode);
    }

    const mode = root.getAttribute('data-mode');
    const isDark = mode === 'dark' || (mode !== 'light' && media.matches);
    const css = buildCss(settings.theme, isDark);
    if (style.textContent !== css) style.textContent = css;
    if (!style.isConnected) root.append(style);
    setAttr('data-cwu', isDark ? 'dark' : 'light');
    setAttr('data-cwu-motion', settings.motion ? 'on' : null);
    paintWall(isDark);
    // Artifact frames can't see the page, so tell them which mode is showing.
    if (isDark !== sentDark) chrome.storage.local.set({ isDark: (sentDark = isDark) });
  }

  new MutationObserver(() => {
    const mode = root.getAttribute('data-mode');
    if (ourMode === null || mode !== ourMode) siteMode = mode;
    apply();
  }).observe(root, { attributes: true, attributeFilter: ['data-mode', 'data-cwu'], childList: true });

  media.addEventListener('change', apply);

  chrome.storage.sync.get(DEFAULTS, (stored) => {
    settings = stored;
    ready = true;
    apply();
  });
  chrome.storage.local.get({ image: '' }, (stored) => {
    image = stored.image;
    apply();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.image) {
      image = changes.image.newValue ?? '';
      apply();
    }
    if (area !== 'sync') return;
    for (const [key, { newValue }] of Object.entries(changes)) settings[key] = newValue ?? DEFAULTS[key];
    apply();
  });
})();
