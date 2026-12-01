const {readFileSync}=require('node:fs');
// The host project is ESM, while this browser UMD file also supports CommonJS.
const holder={exports:{}};
new Function('module','exports',readFileSync(require.resolve('../../s04-model.js'),'utf8'))(holder,holder.exports);
module.exports=holder.exports;
