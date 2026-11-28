// Engineered by uncoalesced
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin, type ResolvedConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const PUBLIC_ASSET_BUCKETS = new Set(['logo', 'sprites', 'sfx', 'fonts']);

const MIME_TYPES: Record<string, string> = {
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.wav': 'audio/wav',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function copyBucketFiles(srcDir: string, dstDir: string): void {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      copyBucketFiles(srcPath, dstPath);
    } else if (!entry.name.toLowerCase().endsWith('.md')) {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function createAssetsMiddleware(assetsRoot: string) {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const rawUrl = req.url;
    if (!rawUrl || !rawUrl.startsWith('/assets/')) {
      next();
      return;
    }

    const pathname = rawUrl.split('?')[0];
    let decoded: string;
    try {
      decoded = decodeURIComponent(pathname.slice('/assets/'.length));
    } catch {
      res.statusCode = 400;
      res.end('Bad Request');
      return;
    }

    const segments = decoded.split('/').filter(Boolean);
    if (segments.length < 2 || !PUBLIC_ASSET_BUCKETS.has(segments[0])) {
      next();
      return;
    }

    const resolved = path.resolve(assetsRoot, ...segments);
    const normalizedRoot = assetsRoot.endsWith(path.sep) ? assetsRoot : `${assetsRoot}${path.sep}`;
    if (!resolved.startsWith(normalizedRoot)) {
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }

    if (
      resolved.toLowerCase().endsWith('.md') ||
      !fs.existsSync(resolved) ||
      !fs.statSync(resolved).isFile()
    ) {
      next();
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    res.setHeader('Content-Type', MIME_TYPES[ext] ?? 'application/octet-stream');
    fs.createReadStream(resolved).pipe(res);
  };
}

function centralAssetsPlugin(): Plugin {
  let rootDir = process.cwd();
  let outDir = 'dist';

  return {
    name: 'namma-mart-central-assets',
    configResolved(config: ResolvedConfig) {
      rootDir = config.root;
      outDir = config.build.outDir;
    },
    configureServer(server) {
      const assetsRoot = path.resolve(rootDir, 'assets');
      server.middlewares.use(createAssetsMiddleware(assetsRoot));
    },
    configurePreviewServer(server) {
      const assetsRoot = path.resolve(rootDir, 'assets');
      server.middlewares.use(createAssetsMiddleware(assetsRoot));
    },
    closeBundle() {
      const assetsRoot = path.resolve(rootDir, 'assets');
      const distAssetsRoot = path.resolve(rootDir, outDir, 'assets');
      for (const bucket of PUBLIC_ASSET_BUCKETS) {
        copyBucketFiles(path.join(assetsRoot, bucket), path.join(distAssetsRoot, bucket));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), centralAssetsPlugin()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
