// Builds the game, the optional practice and calendar modules and a file
// in dist/lang/ for each language in src/lang/: esbuild puts the modules
// together, then terser makes the result as small as it can.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build, transform } from 'esbuild';
import { minify } from 'terser';
import { PRIVATE } from './private-names.js';

// Minifiers leave the text in template strings alone, so minify the CSS and
// remove unnecessary HTML whitespace and quotes. One line break stays between tags:
// browsers show it as a space between buttons.
const squeezeMarkup = {
  name: 'squeeze-markup',
  setup({ onLoad }) {
    onLoad({ filter: /src[\\/]ui[\\/]view\.js$/ }, async ({ path }) => {
      const source = readFileSync(path, 'utf8');
      const css = source.match(/const CSS = `([^`]*)`/);
      const { code } = await transform(css[1], { loader: 'css', minify: true });
      return { contents: source.replace(css[0], () => `const CSS = \`${code.trim()}\``)
        .replace(/const HTML = `[^`]*`/, (html) => html.replace(/\r?\n\s*/g, '\n').replace(/="([\w-]+)"/g, '=$1')) };
    });
  },
};

// Practice and calendar share game state and UI objects with the main bundle.
const nameCache = {};
async function bundle(from, to, mangle, format = 'iife') {
  const { outputFiles } = await build({
    entryPoints: [from],
    bundle: true,
    format,
    external: ['./practice.js', './calendar.js'],
    target: 'es2020',
    minifySyntax: true,
    write: false,
    plugins: [squeezeMarkup],
  });
  const { code } = await minify(outputFiles[0].text, {
    ecma: 2020,
    // Two passes: the second one finds what the first one opened up.
    // pure_getters: reading a property never does anything else in this code.
    // Object methods are called directly, never used as constructors.
    compress: { passes: 2, pure_getters: true, unsafe_methods: true },
    mangle,
    nameCache,
    format: { ascii_only: true }, // Hindi reads right on a page that isn't in UTF-8 too
  });
  writeFileSync(to, code);
}

mkdirSync('dist/lang', { recursive: true });
const mangle = {
  // Some private names (level, speed) also occur in browser APIs.
  // Only shorten the explicitly audited names in PRIVATE.
  properties: { builtins: true, regex: new RegExp(`^(${PRIVATE.join('|')})$`), keep_quoted: 'strict' },
};
await bundle('src/index.js', 'dist/cross-to-the-mess.js', mangle);
await bundle('src/practice.js', 'dist/practice.js', mangle, 'esm');
await bundle('src/calendar.js', 'dist/calendar.js', mangle, 'esm');
// The names in a language file are message names, so they all stay as they are.
for (const file of readdirSync('src/lang')) await bundle(`src/lang/${file}`, `dist/lang/${file}`, true);
