const media = matchMedia('(prefers-color-scheme: dark)');
const $ = (id) => document.getElementById(id);

function addOption(list, name, value, text) {
  const label = document.createElement('label');
  const input = Object.assign(document.createElement('input'), { type: 'radio', name, value });
  const span = Object.assign(document.createElement('span'), { textContent: text });
  label.append(input);
  if (name === 'theme') label.append(document.createElement('i'));
  label.append(span);
  list.append(label);
}

const syncOutput = (id, value) => {
  const out = $(`${id}-out`);
  if (out) out.textContent = String(value);
};

// Photos are scaled down so they fit in extension storage.
async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
  const canvas = Object.assign(document.createElement('canvas'), {
    width: Math.round(bitmap.width * scale),
    height: Math.round(bitmap.height * scale),
  });
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

chrome.storage.sync.get(DEFAULTS, (settings) => {
  chrome.storage.local.get({ image: '' }, ({ image }) => {
    normalize(settings, THEMES, DEFAULTS);
    for (const [id, theme] of Object.entries(THEMES)) addOption($('themes'), 'theme', id, theme.name);
    for (const [id, name] of Object.entries(SCENES)) addOption($('wallpapers'), 'wallpaper', id, name);
    let stop = () => {};

    const paint = () => {
      const isDark = settings.mode === 'dark' || (settings.mode === 'auto' && media.matches);
      document.documentElement.dataset.cwu = isDark ? 'dark' : 'light';
      $('cwu-tokens').textContent = buildCss(settings.theme, isDark);
      for (const input of $('themes').querySelectorAll('input')) {
        const p = THEMES[input.value][isDark ? 'dark' : 'light'];
        input.nextElementSibling.style.background = `linear-gradient(110deg, ${p[0]} 40%, ${p[5]} 40% 72%, ${p[7]} 72%)`;
      }
      document.querySelector('.preview').style.backgroundImage = image ? `url("${image}")` : '';
      $('clear').hidden = !image;
      syncOutput('strength', settings.strength);
      syncOutput('intensity', settings.intensity);
      $('wallpaper-hint').textContent = settings.motion ? 'Pointer-aware motion' : 'Motion paused';
      stop();
      stop = runScene($('preview'), settings.wallpaper, sceneColors(settings.theme, isDark), settings.motion, settings.intensity);
    };

    for (const input of document.querySelectorAll('input:not([type="file"])')) {
      const key = input.name || input.id;
      if (input.type === 'radio') input.checked = input.value === settings[key];
      else if (input.type === 'checkbox') input.checked = settings[key];
      else input.value = settings[key];
      const handleChange = () => {
        if (input.type === 'radio') settings[key] = input.value;
        else if (input.type === 'checkbox') settings[key] = input.checked;
        else settings[key] = Number(input.value);
        chrome.storage.sync.set({ [key]: settings[key] });
        paint();
      };
      input.addEventListener('change', handleChange);
      if (input.type === 'range') input.addEventListener('input', handleChange);
    }

    $('photo').addEventListener('change', async ({ target }) => {
      const file = target.files[0];
      if (!file) return;
      try {
        const data = await shrink(file);
        await chrome.storage.local.set({ image: data });
        image = data;
        $('status').textContent = '';
        paint();
      } catch {
        $('status').textContent = 'That photo could not be saved. Try a smaller JPG or PNG.';
      }
      target.value = '';
    });

    $('clear').addEventListener('click', async () => {
      await chrome.storage.local.remove('image');
      image = '';
      paint();
    });

    media.addEventListener('change', paint);
    paint();
  });
});
