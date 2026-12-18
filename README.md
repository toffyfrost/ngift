# ngift — New Year 2027 Interactive Gift Card

Interactive New Year 2027 greeting card studio built with **React + Vite + Tailwind CSS v4 + Motion + TypeScript**, ready to deploy on **Netlify** via GitHub.

## Features
- Custom **ngift** luxury champagne-gold emblem & wordmark (`public/ngift-logo.svg`)
- Live split-screen card studio + full-screen recipient preview mode
- Bilingual **TH / EN** card support + optional custom greeting message
- Cinematic 3-stage gift opening with Motion (`motion/react`) + ambient stardust & burst Canvas
- Instant shareable `#gift=...` links, LINE share integration, and high-resolution **1080×1800 PNG** export
- Automatic Netlify `og:image` URL injection during build via `vite.config.ts` (`process.env.URL`)

## Local Development
```bash
npm install
npm run dev
```

## Deploy to Netlify via GitHub
1. Create a new repository on GitHub (e.g. `ngift`).
2. Push this folder to GitHub:
   ```bash
   git remote add origin https://github.com/<your-username>/ngift.git
   git branch -M main
   git push -u origin main
   ```
3. Open Netlify → **Add new site** → **Import an existing project** → select your GitHub repo.
4. Netlify automatically detects `netlify.toml` (`npm run build` → `dist/`).
5. Change your site name under **Site configuration → Change site name** to `ngift` (or your preferred subdomain).
