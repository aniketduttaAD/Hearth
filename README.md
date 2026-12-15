# Hearth: Warm themes for claude.ai

Twenty themes in light and dark, thirteen live wallpapers that respond to your pointer, motion intensity controls, and your own photo as a background.

Unofficial extension. Not affiliated with Anthropic.

## Install (developer)

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose this folder.
4. After updating, reload the Hearth card, then reload any open claude.ai tabs.

## Features

- **Themes** — Graphite, Obsidian, Slate, Mist, Arctic, Rosewood, Blush, Coral, Ember, Amber, Clay, Stone, Sage, Moss, Eucalyptus, Lagoon, Dusk, Midnight, Ink, Nocturne
- **Live wallpapers** — Waves, Shapes, Stars, Aurora, Rain, Sparks, Petals, Fog, Orbit, Jellyfish, Koi, Planes, Lanterns (plus None)
- **Appearance** — Auto (follows Claude), Light, or Dark
- **Animations** — Toggle plus intensity slider; respects `prefers-reduced-motion`
- **Artifacts** — Off / Gentle / Full theming inside Claude artifacts

## Chrome Web Store

See [`store/STORE_LISTING.md`](store/STORE_LISTING.md) for listing copy, screenshots, and the publish checklist.

```bash
./scripts/package.sh   # → dist/hearth-5.1.0.zip
```

Host [`privacy.html`](privacy.html) on a public HTTPS URL for the store’s privacy policy field. [`terms.html`](terms.html) and the [MIT LICENSE](LICENSE) ship with the extension and are linked from the popup footer.

## Limits

- **Theme inside artifacts:** Full (default) swaps neutral backgrounds and text; Gentle only colours artifacts with no colours of their own; Off shows true colours.
- Colours override Claude’s design tokens. Layout selectors can change when Anthropic updates the site.
- **Auto** follows Claude’s own appearance setting.

## Check

```bash
node test.js
```

Contrast is checked for every theme and mode; wallpaper scenes are smoke-tested.
