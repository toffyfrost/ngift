import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function netlifyOgPlugin(siteUrl: string): Plugin {
  const normalized = siteUrl.replace(/\/$/, '');
  return {
    name: 'netlify-og-url',
    transformIndexHtml(html) {
      if (!normalized) return html;
      return html
        .replaceAll('content="/og-cover-v2.jpg"', `content="${normalized}/og-cover-v2.jpg"`)
        .replaceAll('property="og:url" content="/"', `property="og:url" content="${normalized}/"`);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const siteUrl = env.URL || env.DEPLOY_PRIME_URL || env.VITE_SITE_URL || '';
  return {
    plugins: [react(), tailwindcss(), netlifyOgPlugin(siteUrl)],
  };
});
