// Engineered by uncoalesced
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

const ALLOWED_HEX = new Set([
  '091433',
  '394f3d',
  'ebd6b4',
  '9c451b',
  '561118',
  '14203f',
  '363b4d',
  'a79c8e',
]);

const TAILWIND_COLOR_BAN =
  /\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)\b/;

const SLOP_CLASS_BAN =
  /\b(?:bg-gradient-[a-z-]+|linear-gradient|radial-gradient|backdrop-blur(?:-[a-z0-9]+)?|shadow-(?:xs|sm|md|lg|xl|2xl|inner)|drop-shadow(?:-[a-z0-9]+)?|rounded-(?:lg|xl|2xl|3xl|full)|animate-bounce|animate-ping)\b/;

const EXTERNAL_CDN_BAN =
  /(?:fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com)/i;

const BANNED_COPY_BAN = /swalpa\s+adjust/i;
const DASH_BAN = /[\u2013\u2014]/;
const EMOJI_BAN = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
      results.push(...walk(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

function stripCodeComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/\/\/[^\n]*/g, '');
}

const violations = [];

function flag(file, line, rule, sample) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  violations.push(`${rel}:${line} [${rule}] ${sample}`);
}

function scanLines(file, raw, fn) {
  const lines = raw.split(/\r?\n/);
  lines.forEach((lineText, idx) => fn(lineText, idx + 1));
}

// 1. Scan code files (src/ and index.html)
const codeFiles = [
  ...(fs.existsSync(path.join(ROOT, 'index.html')) ? [path.join(ROOT, 'index.html')] : []),
  ...walk(path.join(ROOT, 'src')).filter((f) => /\.(ts|tsx|css|html)$/.test(f)),
];

for (const file of codeFiles) {
  const raw = fs.readFileSync(file, 'utf8');
  const codeOnly = file.endsWith('.html') ? raw : stripCodeComments(raw);

  scanLines(file, raw, (lineText, lineNo) => {
    if (BANNED_COPY_BAN.test(lineText)) flag(file, lineNo, 'banned-name', 'banned phrase');
    if (DASH_BAN.test(lineText)) flag(file, lineNo, 'banned-dash', 'em-dash or en-dash');
    if (EMOJI_BAN.test(lineText)) flag(file, lineNo, 'banned-emoji', 'unicode emoji');
    if (EXTERNAL_CDN_BAN.test(lineText)) flag(file, lineNo, 'external-cdn', lineText.trim());
  });

  scanLines(file, codeOnly, (lineText, lineNo) => {
    for (const m of lineText.matchAll(/#([0-9a-fA-F]{3,8})\b/g)) {
      const hex = m[1].toLowerCase();
      // Allow SVG id/anchor references like #root if not 3/6/8 hex, wait: #root doesn't match [0-9a-fA-F]
      if (!ALLOWED_HEX.has(hex)) {
        flag(file, lineNo, 'off-palette-hex', `#${m[1]}`);
      }
    }
    for (const m of lineText.matchAll(/\b0x([0-9a-fA-F]{6})\b/g)) {
      const hex = m[1].toLowerCase();
      if (!ALLOWED_HEX.has(hex)) {
        flag(file, lineNo, 'off-palette-0x', `0x${m[1]}`);
      }
    }
    const tw = lineText.match(TAILWIND_COLOR_BAN);
    if (tw) flag(file, lineNo, 'default-tailwind-color', tw[0]);

    const slop = lineText.match(SLOP_CLASS_BAN);
    if (slop) flag(file, lineNo, 'banned-slop-style', slop[0]);
  });
}

// 2. Scan docs, delegation, README.md for copy hygiene
const docFiles = [
  ...(fs.existsSync(path.join(ROOT, 'README.md')) ? [path.join(ROOT, 'README.md')] : []),
  ...walk(path.join(ROOT, 'docs')).filter((f) => /\.md$/.test(f)),
  ...walk(path.join(ROOT, 'delegation')).filter((f) => /\.md$/.test(f)),
];

for (const file of docFiles) {
  const raw = fs.readFileSync(file, 'utf8');
  scanLines(file, raw, (lineText, lineNo) => {
    if (BANNED_COPY_BAN.test(lineText)) flag(file, lineNo, 'banned-name', 'banned phrase');
    if (DASH_BAN.test(lineText)) flag(file, lineNo, 'banned-dash', 'em-dash or en-dash');
    if (EMOJI_BAN.test(lineText)) flag(file, lineNo, 'banned-emoji', 'unicode emoji');
  });
}

if (violations.length > 0) {
  console.error(`DESIGN_GATE_FAILED (${violations.length} violation(s)):`);
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}

console.log(`DESIGN_GATE_OK (${codeFiles.length} code files, ${docFiles.length} doc files checked)`);
