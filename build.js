// Compiles public-src/app.jsx (JSX + modern JS) into public/app.js (plain JS the
// browser can run directly, no build step needed at runtime) and regenerates the
// Tailwind stylesheet. Run `npm run build` after editing public-src/app.jsx.
const babel = require('@babel/core');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const src = fs.readFileSync(path.join(__dirname, 'public-src/app.jsx'), 'utf8');
const out = babel.transformSync(src, {
  presets: [['@babel/preset-react', { runtime: 'classic' }]],
  filename: 'app.jsx',
});
fs.writeFileSync(path.join(__dirname, 'public/app.js'), out.code);
console.log('✓ compiled public-src/app.jsx -> public/app.js');

execSync('npx tailwindcss -c tailwind.config.js -i tw-input.css -o public/styles.css --minify', {
  cwd: __dirname,
  stdio: 'inherit',
});
console.log('✓ rebuilt public/styles.css');

// react/react-dom restrict their package "exports" map, so require.resolve() can't
// reach the UMD subpath directly — read it straight off disk instead.
fs.mkdirSync(path.join(__dirname, 'public/vendor'), { recursive: true });
fs.copyFileSync(
  path.join(path.dirname(require.resolve('react/package.json')), 'umd/react.production.min.js'),
  path.join(__dirname, 'public/vendor/react.production.min.js')
);
fs.copyFileSync(
  path.join(path.dirname(require.resolve('react-dom/package.json')), 'umd/react-dom.production.min.js'),
  path.join(__dirname, 'public/vendor/react-dom.production.min.js')
);
console.log('✓ refreshed public/vendor/react*.js');

// sql.js (real SQLite compiled to WebAssembly) powers genuinely real SQL
// execution for the SQL coding question, entirely client-side — no server,
// no API key, no rate limit, no cost, ever. Only loaded lazily when a
// student actually runs a SQL question (see public-src/app.jsx).
const sqlJsDist = path.dirname(require.resolve('sql.js/dist/sql-wasm.js'));
fs.copyFileSync(path.join(sqlJsDist, 'sql-wasm.js'), path.join(__dirname, 'public/vendor/sql-wasm.js'));
fs.copyFileSync(path.join(sqlJsDist, 'sql-wasm.wasm'), path.join(__dirname, 'public/vendor/sql-wasm.wasm'));
console.log('✓ refreshed public/vendor/sql-wasm.*');

// TensorFlow.js + BlazeFace power the real in-browser face-presence check
// during the proctored placement assessment. Only the JS runtime ships
// here — the actual model graph/weights are fetched live from TF-Hub the
// first time a student takes the assessment (needs real internet access on
// their machine, same as Groq/Adzuna/OnlineCompiler.io elsewhere in this
// app). Lazy-loaded only when the assessment stage starts, never on normal
// page loads, since tf.min.js alone is ~1.5MB.
fs.copyFileSync(
  path.join(path.dirname(require.resolve('@tensorflow/tfjs/package.json')), 'dist/tf.min.js'),
  path.join(__dirname, 'public/vendor/tf.min.js')
);
fs.copyFileSync(
  path.join(path.dirname(require.resolve('@tensorflow-models/blazeface/package.json')), 'dist/blazeface.min.umd.js'),
  path.join(__dirname, 'public/vendor/blazeface.min.umd.js')
);
console.log('✓ refreshed public/vendor/tf.min.js + blazeface.min.umd.js');

// CodeMirror 5 (real syntax-highlighted editor, MIT-licensed) powers the
// Coding Practice code editor — plain <script> tags, no bundler, matching
// every other vendored library here. Core + the 3 language modes that cover
// all 6 coding-practice languages (clike.js alone covers Java/C/C++/C#) +
// the bracket-matching addon + one dark theme.
const cmDir = path.dirname(require.resolve('codemirror/package.json'));
const cmFiles = [
  ['lib/codemirror.js', 'codemirror.js'],
  ['lib/codemirror.css', 'codemirror.css'],
  ['mode/python/python.js', 'cm-mode-python.js'],
  ['mode/clike/clike.js', 'cm-mode-clike.js'],
  ['mode/sql/sql.js', 'cm-mode-sql.js'],
  ['addon/edit/matchbrackets.js', 'cm-addon-matchbrackets.js'],
  ['theme/dracula.css', 'cm-theme-dracula.css'],
];
for (const [src, dest] of cmFiles) {
  fs.copyFileSync(path.join(cmDir, src), path.join(__dirname, 'public/vendor', dest));
}
console.log('✓ refreshed public/vendor/codemirror + modes + theme');
