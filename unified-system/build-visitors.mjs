import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const here=fileURLToPath(new URL('.',import.meta.url));
await build({entryPoints:[here+'website-visitors.jsx'],outfile:here+'website-visitors.js',bundle:true,minify:true,sourcemap:true,format:'iife',target:['es2020'],define:{'process.env.NODE_ENV':'"production"'}});
console.log('Built Website Visitors in the working copy.');
