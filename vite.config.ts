import { defineConfig, runnerImport, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import svgr from 'vite-plugin-svgr';
import { fileURLToPath } from 'node:url';
// Load the catalog only when building documents, independently of the browser entry.
const catalogEntry = '/tasks/catalog-pages.ts';
type CatalogModule = typeof import('./tasks/catalog-pages');
function catalogPages(): Plugin {
  return {
    name: 'museum-catalog-documents',
    async generateBundle() {
      const { module } = await runnerImport<CatalogModule>(catalogEntry, { configFile: false, envDir: false });
      this.emitFile({ type: 'asset', fileName: 'catalog/records.json', source: JSON.stringify(module.catalogNameIndex()) });
      for (const [fileName, source] of module.catalogDocuments()) this.emitFile({ type: 'asset', fileName, source });
    },
    configureServer(server) {
      server.middlewares.use('/catalog', async (request, response, next) => {
        try {
          const pathname = new URL(request.url || '/', 'http://localhost').pathname;
          const { catalogDocuments, catalogNameIndex } = await server.ssrLoadModule(catalogEntry) as CatalogModule;
          if (pathname === '/records.json') {
            response.setHeader('Content-Type', 'application/json; charset=utf-8');
            response.end(JSON.stringify(catalogNameIndex()));
            return;
          }
          const html = catalogDocuments().get(`catalog${pathname === '/' ? '/index.html' : pathname}`);
          if (!html) return next();
          response.setHeader('Content-Type', 'text/html; charset=utf-8');
          response.end(html);
        } catch (error) { next(error); }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: './',
  optimizeDeps: { entries: ['index.html'] },
  plugins: [catalogPages(), react(), svgr({ svgrOptions: { icon: true, exportType: 'named', namedExport: 'ReactComponent' } })],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { manifest: true },
  // Exercise the public, configuration-free site without reading production credentials.
  ...(mode === 'e2e' ? { envDir: false, define: {
    'import.meta.env.VITE_SUPABASE_URL': '""',
    'import.meta.env.VITE_SUPABASE_ANON_KEY': '""',
    'import.meta.env.VITE_SENTRY_DSN': '""',
  } } : {}),
}));
