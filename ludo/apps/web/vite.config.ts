import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { inspectSupabaseConfig, summarizeSupabaseConfig } from './src/supabaseConfig';

/**
 * Validates the Supabase build-time variables so a misconfigured value is
 * visible in the build log instead of only in the browser after deploy.
 *
 * Set SUPABASE_ENV_STRICT=1 to turn the diagnostics into a build failure.
 */
function reportSupabaseEnv(mode: string) {
  const fileEnv = loadEnv(mode, process.cwd(), 'VITE_');
  const report = inspectSupabaseConfig(
    process.env.VITE_SUPABASE_URL ?? fileEnv.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY ?? fileEnv.VITE_SUPABASE_ANON_KEY
  );

  if (report.ok) {
    console.log(`[supabase env] ok — ${summarizeSupabaseConfig(report)}`);
    console.log(
      '[supabase env] The deployed origin must be listed under Authentication → URL Configuration (Site URL and Redirect URLs) or the OAuth hand-off returns to the Supabase API host.'
    );
  } else {
    for (const issue of report.issues) console.error(`[supabase env] ${issue}`);
    console.error('[supabase env] Google sign-in will be disabled in this build.');
  }
  for (const warning of report.warnings) console.warn(`[supabase env] ${warning}`);

  if (!report.ok && process.env.SUPABASE_ENV_STRICT === '1') {
    throw new Error(`Supabase environment is invalid: ${report.issues.join(' ')}`);
  }
}

function resolveSiteOrigin(mode: string): string {
  const fileEnv = loadEnv(mode, process.cwd(), 'VITE_');
  const explicit =
    process.env.VITE_SITE_URL ??
    process.env.VITE_PUBLIC_ORIGIN ??
    fileEnv.VITE_SITE_URL ??
    fileEnv.VITE_PUBLIC_ORIGIN;
  if (explicit?.trim()) {
    return explicit.trim().replace(/\/+$/, '');
  }
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return `https://${vercelProd.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  }
  return 'http://localhost:5173';
}

export default defineConfig(({ mode }) => {
  reportSupabaseEnv(mode);
  const siteOrigin = resolveSiteOrigin(mode);

  return {
    plugins: [
      react(),
      {
        name: 'inject-og-origin',
        transformIndexHtml(html) {
          return html.replace(/__CHAKRA_SITE_ORIGIN__/g, siteOrigin);
        },
      },
    ],
    server: {
      port: 5173,
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (id.includes('socket.io-client') || id.includes('engine.io-client')) {
              return 'socket-io';
            }
            if (id.includes('/pixi.js/') || id.includes('/@pixi/')) {
              return 'pixi';
            }
            if (id.includes('/@supabase/')) {
              return 'supabase';
            }
            if (id.includes('/@astryxdesign/') || id.includes('/qrcode/')) {
              return 'ui-kit';
            }
            if (
              id.includes('/react/') ||
              id.includes('/react-dom/') ||
              id.includes('/scheduler/')
            ) {
              return 'react-vendor';
            }
          },
        },
      },
      chunkSizeWarningLimit: 800,
    },
  };
});
