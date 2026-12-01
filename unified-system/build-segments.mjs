import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const here=fileURLToPath(new URL('.',import.meta.url));
await build({entryPoints:[here+'segments.jsx'],outfile:here+'segments.js',bundle:true,minify:true,sourcemap:true,format:'iife',target:['es2020'],define:{'process.env.NODE_ENV':'"production"'}});
console.log('Built Segments in the duplicate only.');
