// Gera assets/js/vendor/three.js só com as classes do three.js que o coruja3d.js usa.
// Rode de novo apenas se o coruja3d.js passar a usar uma classe nova (T.AlgumaCoisa):
//
//   npm install --no-save three@0.188.0 esbuild
//   node ferramentas/empacotar-three.mjs
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const codigo = readFileSync(new URL('../assets/js/coruja3d.js', import.meta.url), 'utf8');
const classes = [...new Set(codigo.match(/\bT\.[A-Z]\w*/g).map((nome) => nome.slice(2)))].sort();

await build({
  stdin: { contents: `export { ${classes.join(', ')} } from 'three';`, resolveDir: process.cwd() },
  bundle: true,
  minify: true,
  format: 'iife',
  globalName: 'THREE',
  target: 'es2020',
  legalComments: 'inline',
  outfile: 'assets/js/vendor/three.js',
});
console.log(`${classes.length} classes empacotadas.`);
