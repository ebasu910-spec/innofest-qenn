import fs from 'node:fs';
import path from 'node:path';

const TARGET_DIRS = [
  'src/i18n',
  'src/shared',
  'src/pages',
  'src/components',
];

const BANNED_PATTERNS: Array<{name: string; regex: RegExp}> = [
  {name: 'Double curly braces', regex: /\{\{|\}\}/},
  {name: 'Raw Markdown bold/italic markers', regex: /\*\*|__/},
  {name: 'Raw Markdown heading markers', regex: /(^|\s)##{1,5}(\s|$)/},
  {name: 'Raw HTML entities', regex: /&nbsp;|&mdash;|&laquo;|&raquo;/},
  {name: 'Raw <18 angle bracket in text', regex: /<=?\s*18\b/},
  {name: 'Placeholder Latin lorem', regex: /\blorem\b/i},
  {
    name: 'Bracketed template placeholder',
    regex: /\[[А-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІіA-Za-z_+][^\]\n]{1,40}\]/,
  },
];

// Exclude code-only files or valid non-text code contexts
const IGNORED_FILES = new Set(['src/shared/validation.ts', 'src/shared/types.ts']);

function walk(dir: string): string[] {
  const full = path.resolve(process.cwd(), dir);
  if (!fs.existsSync(full)) return [];
  const entries = fs.readdirSync(full, {withFileTypes: true});
  const out: string[] = [];
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      out.push(...walk(p));
    } else if (e.isFile() && /\.(ts|tsx)$/.test(e.name) && !IGNORED_FILES.has(p.replace(/\\/g, '/'))) {
      out.push(p.replace(/\\/g, '/'));
    }
  }
  return out;
}

function extractStringLiterals(content: string): Array<{line: number; text: string}> {
  const results: Array<{line: number; text: string}> = [];
  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const lineText = lines[i];
    if (lineText.trim().startsWith('import ') || lineText.trim().startsWith('//')) continue;
    // Match single-quoted or double-quoted strings, and JSX text nodes between > and <
    const stringMatches = lineText.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1|>([^<>{}]+)</g);
    for (const m of stringMatches) {
      const value = (m[2] ?? m[3] ?? '').trim();
      if (!value) continue;
      // Ignore tailwind class strings or DOM attribute selectors
      if (
        lineText.includes(`className="${value}"`) ||
        lineText.includes(`className={'${value}'}`) ||
        value.startsWith('input[data-')
      ) {
        continue;
      }
      results.push({line: i + 1, text: value});
    }
  }
  return results;
}

let issuesCount = 0;

for (const dir of TARGET_DIRS) {
  for (const file of walk(dir)) {
    const raw = fs.readFileSync(path.resolve(process.cwd(), file), 'utf8');
    const strings = extractStringLiterals(raw);
    for (const entry of strings) {
      for (const rule of BANNED_PATTERNS) {
        // Allow regexes inside code files if somehow matched as backtick, already excluded by quote match unless literal string
        if (rule.regex.test(entry.text)) {
          console.error(`[lint:text] ${file}:${entry.line} — ${rule.name}: "${entry.text.slice(0, 90)}"`);
          issuesCount += 1;
        }
      }
    }
  }
}

if (issuesCount > 0) {
  console.error(`\nFound ${issuesCount} text hygiene error(s).`);
  process.exit(1);
} else {
  console.log('lint:text passed: 0 messy text issues found across UI and seeds.');
}
