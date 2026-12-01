const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const base=path.resolve(__dirname,'../../intelligence-lab/competition/integrated');
const ctx={URL,structuredClone,AbortController,setTimeout,clearTimeout,console,document:{title:'Philips · Sprouts',currentScript:{src:'http://127.0.0.1:8785/intelligence-lab/competition/integrated/new/curation.js'}},window:null};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['ds/gs/icons.js','new/records.js','new/curation.js']){ctx.document.currentScript.src='http://127.0.0.1:8785/intelligence-lab/competition/integrated/'+f;vm.runInContext(fs.readFileSync(path.join(base,f),'utf8'),ctx,{filename:f});}
assert.equal(ctx.CompetitionVariants.original,undefined,'Option 1 must not be loaded');
assert.equal(ctx.SproutsDS,undefined,'Private icon registry must not replace host global');
const root=()=>({innerHTML:'',classList:{add(){}},dataset:{},addEventListener(){}});
let r=root(),a=ctx.CompetitionVariants.new,b=ctx.CompetitionVariants.new;a.mount(r);let state=a.snapshot();assert(r.innerHTML.includes('cwn-plays'));assert(r.innerHTML.includes('assets/connectors/outreach.png'));a.cleanup();
state.selected='apollo';state.section='buyers';state.query='Apollo';state.notes.apollo='Review launch audience';state.checks.apollo=[0,2];state.custom=[{id:'custom-test',name:'Acme test',mark:'Ac',domain:'example.test',custom:true}];delete state.rivals.outreach;
r=root();b.mount(r,state);let restored=b.snapshot();for(const key of ['selected','section','query','notes','checks','custom'])assert.deepEqual(restored[key],state[key],key+' retained');assert(!restored.rivals.outreach,'Deleted rival cannot resurrect');assert(r.innerHTML.includes('cwn-buyer'),'Correct variant anatomy');b.cleanup();
for(const name of ['new'])for(const section of ['strategy','buyers','compare','evidence']){const c=ctx.CompetitionVariants[name];r=root();c.mount(r,{...restored,section,query:''});assert(!r.innerHTML.includes('undefined'),'No undefined UI '+name+'/'+section);assert(r.innerHTML.includes('Apollo.io'));assert(!r.innerHTML.includes('Infosys'));c.cleanup();}
r=root();a.mount(r,{...restored,rivals:{},custom:[],selected:undefined});assert(r.innerHTML.includes('Add your first competitor'));a.cleanup();assert.equal(ctx.document.title,'Philips · Sprouts');
console.log('PASS: private registry, sole Competition view x4sections, selection/query/notes/checks/custom/removals, empty recovery, title cleanup.');
