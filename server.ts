import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import {createServer as createViteServer} from 'vite';
import './src/server/db.ts';
import {attachOptionalUser} from './src/server/middleware/auth.ts';
import {verifyCsrfProtection} from './src/server/services/security.ts';
import authRoutes from './src/server/routes/auth.ts';
import assistantRoutes from './src/server/routes/assistant.ts';
import botRoutes from './src/server/routes/bot.ts';
import directoryRoutes from './src/server/routes/directory.ts';
import profileRoutes from './src/server/routes/profile.ts';
import adminRoutes from './src/server/routes/admin.ts';
import knowledgeRoutes from './src/server/routes/knowledge.ts';

async function startServer(): Promise<void> {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.use(express.json({limit: '2mb'}));
  app.use(express.urlencoded({extended: true, limit: '2mb'}));

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Attach authenticated session & enforce CSRF check on mutating API routes
  app.use('/api', attachOptionalUser);
  app.use('/api', verifyCsrfProtection);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'zakon-poryadok-rk',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/assistant', assistantRoutes);
  app.use('/api/bot', botRoutes);
  app.use('/api', directoryRoutes);
  app.use('/api', profileRoutes);
  app.use('/api', knowledgeRoutes);
  app.use('/api/admin', adminRoutes);

  const httpServer = http.createServer(app);

  if (!isProd) {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    if (hmrDisabled) {
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send(
          `export class ErrorOverlay{constructor(){}close(){}}\nexport function createHotContext(){return{accept(){},dispose(){},prune(){},invalidate(){},on(){},off(){},send(){},data:{}};}\nexport function updateStyle(id,css){let el=document.querySelector(\`style[data-vite-dev-id="\${id}"]\`);if(!el){el=document.createElement('style');el.setAttribute('data-vite-dev-id',id);document.head.appendChild(el);}el.textContent=css;}\nexport function removeStyle(id){const el=document.querySelector(\`style[data-vite-dev-id="\${id}"]\`);if(el)el.remove();}\nexport function injectQuery(id){return id;}\n`,
        );
      });
    }
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: hmrDisabled ? false : {server: httpServer},
        ws: hmrDisabled ? false : {server: httpServer},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.info(`Закон и Порядок РК server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
