// npm install && npm run build
// Bundles src/ into one self-contained index.html, the file GitHub Pages serves.
import { build } from 'esbuild';
import fs from 'node:fs';

const font = fs.readFileSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2').toString('base64');
const face = `@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:block}`;
const licences = ['three', '@fontsource-variable/archivo']
  .map(m => `${m}\n\n${fs.readFileSync(`node_modules/${m}/LICENSE`, 'utf8').trim()}`).join('\n\n').replaceAll('-->', '');

const r = await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'esm', write: false, legalComments: 'inline' });
const code = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
fs.writeFileSync('index.html', fs.readFileSync('src/index.html', 'utf8')
  .replace('/*FONT*/', () => face)
  .replace('/*APP*/', () => code)
  .replace('</html>', () => `</html>\n<!-- Open-source parts bundled in this page:\n\n${licences}\n-->\n`));
console.log('index.html', (fs.statSync('index.html').size / 1024 | 0) + ' KB');
