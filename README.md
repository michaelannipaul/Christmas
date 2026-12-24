# Winter Living Room · Procedural LED Matrix

A real-time procedural pixel-art / LED dot-matrix winter living room animation paired with a synchronized live code inspector, procedural Web Audio music-box & hearth synthesizer, and zero-backend shareable greeting cards.

## Features

- **220×150 Procedural Scene + WebGL2 LED Dot-Matrix Post-Processing:** Every logical pixel is rendered as a soft round LED dot with subtle dark gaps, additive bloom/glow, and animated film grain at 30–60 FPS.
- **30-Second Choreographed Loop (`story(t)`):** Transitions seamlessly from cool blue moonlight & falling snow → a white-hot spark igniting 88 fairy lights & the tree star → roaring firelight with floor sheen, cocoa steam, and a breathing tabby cat → fading embers & reset.
- **Synchronized Live Code Inspector:** Dark-mode IDE pane with `livingroom.ts` and `music.ts` tabs, syntax highlighting, live FPS indicator, and smooth auto-scrolling to the currently executing function.
- **Zero-Asset Web Audio Synthesizer:** Procedural music-box melody synchronized to the 88 bulbs, plus synthesized fireplace crackle and warm hearth room tone.
- **Zero-Backend Customizable Messages & Shareable Links:** Press `E` (or click **Customize**) to edit the recipient, message, signature, and mood preset live, then copy a personalized `#m=...` URL to share with anyone. Edit `src/config/defaultMessage.ts` to change the default landing-page greeting.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

## 1-Click Deployment

### Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Framework Preset: **Vite** · Build Command: `npm run build` · Output Directory: `dist`.
4. Click **Deploy**.

### Deploy to Netlify

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start)

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Select **Add new site → Import an existing project** in [Netlify](https://app.netlify.com/start).
3. Build Command: `npm run build` · Publish Directory: `dist`.
4. Click **Deploy site**.

### GitHub Pages

`vite.config.ts` is preconfigured with `base: './'`, so `dist/` can be served from any root or subpath without extra configuration.
