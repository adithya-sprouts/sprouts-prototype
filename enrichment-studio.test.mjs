import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('./enrichment-studio.js',import.meta.url),'utf8');
const column=readFileSync(new URL('./column-studio.js',import.meta.url),'utf8');
test('custom cell summary limits text to eight words without modifying the full value',()=>{const fn=column.slice(column.indexOf('function shortValue('),column.indexOf('let valueTip'));const short=vm.runInNewContext('('+fn.trim()+')');assert.equal(short('one two three four five six seven eight nine ten'),'one two three four five six seven eight…');assert.equal(short('Yes'),'Yes');assert.ok(column.includes('role\',\'tooltip'));assert.ok(column.includes('onfocus="ColumnStudio.showValue'));assert.ok(column.includes('E(value)'))});
test('signal polish uses colored categories, leading credit coins and a growing count',()=>{assert.ok(source.includes('${categoryIcon(c)}'));assert.ok(source.includes("researchIcon('credits')"));assert.ok(!source.includes("I('dollar')"));assert.ok(source.includes('Math.max(1,input.value.length)'));assert.ok(source.includes('Response preview'));assert.ok(column.includes('EnrichmentStudio.demoValue(config,index,a)'));});
function boot(){
 const context={window:{addEventListener(){}},document:{addEventListener(){}},ColumnStudio:{columns:[]},esc:String,ic:()=>''};vm.createContext(context);
 vm.runInContext(source.replace('window.EnrichmentStudio={','window.testState={set(d,r,c=[]){draft=d;rows=r;ctx={module:"prospects",entity:"accounts"};ColumnStudio.columns=c;},validate,normalizeModel};window.EnrichmentStudio={'),context);
 return {api:context.window.EnrichmentStudio,state:context.window.testState};
}
test('preview joins question and output under company identity and recognizes new-market prompts',()=>{const {api}=boot();assert.match(api.demoValue({prompt:'Has the account recently entered new industry segments or markets?',format:'Paragraph'},0),/hospital partnerships/);const preview=source.slice(source.indexOf('function preview()'),source.indexOf('function sample('));assert.ok(preview.indexOf('recordIdentity(r)')<preview.indexOf('es-preview-question'));assert.ok(!preview.includes('es-research-question'));});
const rows=[{id:1,selected:true},{id:2,selected:false},{id:3,selected:true}];
const draft={name:'Expansion',prompt:'Find expansion announcements',model:'Sprouts Research',window:'Past 6 months',scope:'Current results',format:'Paragraph',customFormat:'',limit:2};
test('current, selected and first-record scopes stay bounded',()=>{const {api}=boot();assert.equal(api.targets(draft,rows).length,3);assert.deepEqual([...api.targets({...draft,scope:'Selected records'},rows)].map(r=>r.id),[1,3]);assert.equal(api.targets({...draft,scope:'First records'},rows).length,2);});
test('credit estimate uses chosen model and actual scoped rows',()=>{const {api}=boot();assert.equal(api.credits(draft,rows),9);assert.equal(api.credits({...draft,model:'GPT-5 Mini',scope:'First records',limit:99},rows),3);});
test('required question, name and custom format are validated',()=>{const {state}=boot();for(const d of [{...draft,name:''},{...draft,prompt:''},{...draft,format:'Custom format'}]){state.set(d,rows);assert.ok(state.validate());}state.set(draft,rows);assert.equal(state.validate(),'');});
test('empty selection and fractional/negative limits cannot create',()=>{const {state}=boot();for(const d of [{...draft,scope:'Selected records'},{...draft,scope:'First records',limit:-1},{...draft,scope:'First records',limit:1.5}]){state.set(d,rows.map(r=>({...r,selected:false})));assert.ok(state.validate());}});
test('duplicate names isolate module and entity, ignoring the edited record',()=>{const {state}=boot();const existing={...draft,module:'prospects',entity:'accounts',key:'custom1'};state.set(draft,rows,[existing]);assert.match(state.validate(),/already exists/);state.set({...draft,key:'custom1',type:'Long text'},rows,[existing]);assert.equal(state.validate(),'');state.set(draft,rows,[{...existing,entity:'contacts'}]);assert.equal(state.validate(),'');});
test('editing cannot silently change populated data type',()=>{const {state}=boot();state.set({...draft,key:'custom1',type:'Number'},rows);assert.match(state.validate(),/data type/);});
test('signal output has concrete content and preserves typed formats',()=>{const {api}=boot();assert.equal(api.demoValue({...draft,format:'Number'},0),42);assert.equal(api.demoValue({...draft,format:'Yes/No'},0),'Yes');assert.equal(api.demoValue(draft,2),'');assert.match(api.demoValue(draft,0),/Philips.*hospital partnerships/);assert.match(api.demoValue({...draft,format:'Bullet points'},0),/^• /);assert.match(api.demoValue({...draft,format:'Custom format',customFormat:'Summary'},0),/^Summary\n/);assert.match(api.demoValue({...draft,prompt:'Competitive challenges',format:'Paragraph'},0),/Siemens Healthineers/);});
test('saved signal prefix cleanup preserves values and leaves manual columns alone',()=>{
 const columns=[{mode:'ai',sampleData:true,studio:'CC-01',values:{1:'Example: A concise finding.',2:42,3:'Actual edited finding'}},{mode:'manual',values:{1:'Example: keep manual text'}}];
 const context={columns,persist(){}};
 vm.runInNewContext(column.slice(column.indexOf('  let cleanedSignalLabels'),column.indexOf('  const E=value')),context);
 assert.equal(columns[0].values[1],'A concise finding.');
 assert.equal(columns[0].values[2],42);
 assert.equal(columns[0].values[3],'Actual edited finding');
 assert.equal(columns[1].values[1],'Example: keep manual text');
});
test('template catalogue has unique names, prompts and semantic icons',()=>{const {api}=boot();assert.equal(new Set(api.templates.map(t=>t[0])).size,api.templates.length);for(const t of api.templates){assert.ok(t[3].length>30);assert.ok(!['layers','collection'].includes(t[2]));}});
test('Prospects handoff is scoped and preview uses non-reorderable result cards',()=>{assert.match(column,/draft.module==='prospects'&&window.EnrichmentStudio/);assert.match(source,/class="es-preview-results"/);assert.match(column,/config.studio==='CC-01'/);});
test('no research network calls or fabricated progress is introduced',()=>{assert.doesNotMatch(source,/\bfetch\(|XMLHttpRequest|setInterval\(/);assert.match(source,/Column output preview/);assert.match(source,/if\(menu\)closeMenu\(true\);else if\(view==='library'\|\|view==='preview'\)/);});
test('ABM entry uses Create and Active, not the rejected studio navigation',()=>{assert.match(source,/>Create<\/button>/);assert.match(source,/>Active <span class="n">/);assert.match(source,/Continue to settings/);assert.doesNotMatch(source,/Turn a question into context|See the result first|Choose where to apply it/);});
test('control styles reuse Global Search primitives without local weight or geometry forks',()=>{
 const css=readFileSync(new URL('./enrichment-studio.css',import.meta.url),'utf8');
 assert.doesNotMatch(css,/\.es-nav \.seg|\.es-menu \.pop-item\{|\.es-switch\{|\.es-overlay \.btn:not/);
 assert.match(source,/class="btn ghost sm es-attribute"/);
 assert.match(source,/class="sw \$\{draft.future/);
 assert.match(source,/class="es-active-meta"/);
 assert.match(source,/class="search-history-search"/);
});
test('multi-select uses the shared cbox on-state, never a truthy false attribute',()=>{
 assert.doesNotMatch(source,/data-checked="/);
 assert.match(source,/role="menuitemcheckbox" aria-checked=/);
 assert.match(source,/class="cbox \$\{draft.locations.includes/);
 assert.match(source,/check.classList.toggle\('on',on\)/);
});
test('checkbox glyphs inherit the shared checkbox size and foreground, not menu icon styling',()=>{
 const calls=[];
 const context={window:{addEventListener(){}},document:{addEventListener(){}},ColumnStudio:{columns:[]},esc:String,ic:(name,cls)=>{calls.push({name,cls});return '<svg></svg>';}};
 vm.createContext(context);
 vm.runInContext(source.replace('window.EnrichmentStudio={','window.checkboxTest=checkboxMark;window.EnrichmentStudio={'),context);
 assert.equal(context.window.checkboxTest(),'<svg></svg>');
 assert.deepEqual(calls,[{name:'check',cls:''}]);
 assert.match(source,/draft.locations.includes\(c\)\?checkboxMark\(\):''/,'initial menu selection');
 assert.match(source,/check.innerHTML=on\?checkboxMark\(\):''/,'in-place multi-select update');
 assert.match(source,/selectedSignals.has\(c.key\)\?checkboxMark\(\):''/,'Active selection uses the same checkbox');
});
test('scope language distinguishes table results from selected rows',()=>{
 assert.match(source,/draft.selectedOnly\?' selected':' in view'/);
 assert.doesNotMatch(source,/Account\(s\) Selected/);
});
test('keyboard support covers tabs, rename and explicit menu dismissal',()=>{
 assert.match(source,/\['ArrowLeft','ArrowRight','Home','End'\]/);
 assert.match(source,/e.target.id==='es-rename'&&e.key==='Enter'/);
 assert.match(source,/if\(!menu\)host\?\.querySelector/);
});
test('library retains all source categories and default Market Dynamics templates',()=>{const {api}=boot();assert.equal(new Set(api.templates.map(t=>t[1])).size,20);assert.equal(api.templates.filter(t=>t[1]==='Market Dynamics').length,14);assert.equal(api.templates[2][0],'Global market presence expansion');});
test('all twenty library categories use compact, contextual Agent-colored icons',()=>{
 const context={window:{addEventListener(){}},document:{addEventListener(){}},ColumnStudio:{columns:[]},esc:String,ic:name=>`<svg data-glyph="${name}"></svg>`};
 vm.createContext(context);
 vm.runInContext(source.replace('window.EnrichmentStudio={','window.categoryTest={categoryAppearance,categoryIcon};window.EnrichmentStudio={'),context);
 const {categoryAppearance,categoryIcon}=context.window.categoryTest;
 assert.deepEqual(Object.keys(categoryAppearance),[...new Set(context.window.EnrichmentStudio.templates.map(t=>t[1]))]);
 for(const category of Object.keys(categoryAppearance)){
   const [glyph,tone]=categoryAppearance[category],markup=categoryIcon(category);
   assert.ok(['blue','cyan','violet','pink','amber','orange'].includes(tone));
   assert.ok(!['text','layers','collection'].includes(glyph));
   assert.match(markup,/class="ag-colored-glyph enrichment-icon es-category-icon"/);
   assert.match(markup,/aria-hidden="true"/);
 }
 assert.equal(categoryAppearance.News[0],'bell');
 assert.equal(categoryAppearance['Security Risks'][0],'lock');
 assert.match(source,/\$\{categoryIcon\(c\)\}<span class="es-category-label">\$\{E\(c\)\}<\/span>/);
 const css=readFileSync(new URL('./enrichment-studio.css',import.meta.url),'utf8');
 assert.match(css,/\.es-category-icon\.ag-colored-glyph\{width:24px;height:24px/);
 assert.match(css,/\.es-categories \.es-category-icon>\.ic\{width:14px;height:14px;color:inherit\}/);
});
test('location menu keeps a stable gap between adjacent selection backgrounds',()=>{
 const css=readFileSync(new URL('./enrichment-studio.css',import.meta.url),'utf8');
 assert.match(css,/\.es-country-list\{display:grid;gap:4px;align-content:start;max-height:240px;overflow:auto\}/);
});
test('library category labels stay on one line with full labels available on hover',()=>{
 const css=readFileSync(new URL('./enrichment-studio.css',import.meta.url),'utf8');
 assert.match(css,/grid-template-columns:240px minmax\(0,1fr\)/);
 assert.match(css,/\.es-category-label\{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap\}/);
 assert.match(source,/data-category="\$\{E\(c\)\}" title="\$\{E\(c\)\}"/);
});
test('first-record enrichment respects selected rows before limiting',()=>{const {api}=boot();assert.deepEqual([...api.targets({...draft,scope:'First records',selectedOnly:true,limit:1},rows)].map(r=>r.id),[1]);});
test('scope count above available rows is rejected rather than silently clamped',()=>{const {state}=boot();state.set({...draft,scope:'First records',limit:4},rows);assert.match(state.validate(),/exceeds/);});
test('review blocks invalid creation and exposes input validity',()=>{
 assert.match(source,/const issue=view==='review'\?validate\(\):''/);
 assert.match(source,/if\(save\)save.disabled=!!issue/);
 assert.match(source,/setAttribute\('aria-invalid'/);
 assert.match(source,/Create column/);
});

test('preview and settings retain product identity without prototype disclaimers',()=>{
 const {api,dialog}=renderHarness();api.start({...draft,locations:[],web:true});
 api.action('preview');
 assert.match(dialog.innerHTML,/assets\/companies\/philips.png/);
 assert.match(dialog.innerHTML,/Research question/);
 assert.match(dialog.innerHTML,/Column output preview/);
 assert.doesNotMatch(dialog.innerHTML,/Illustrative|Demo values|no credits charged|Example:/);
 api.action('review');
 assert.match(dialog.innerHTML,/>Signal settings<\/h2>/);
 assert.match(dialog.innerHTML,/Research preferences/);
 assert.match(dialog.innerHTML,/Accounts to enrich/);
 assert.doesNotMatch(dialog.innerHTML,/role="tablist"|Stay ahead|Demo values|es-question"/);
 assert.match(source,/EnrichmentIcons\?\.render\('signals'\)/);
});
test('question and model menu use distinct aligned content lanes',()=>{
 const css=readFileSync(new URL('./enrichment-studio.css',import.meta.url),'utf8');
 assert.match(source,/class="es-model-cost"/);
 assert.match(source,/class="es-model-check"/);
 assert.match(source,/aria-label="\$\{E\(name\)\}, \$\{creditLabel\(cost\)\}"/);
 assert.match(css,/grid-template-columns:18px minmax\(0,1fr\) 32px 16px/);
 assert.match(css,/\.es-model-check>\.ic\{width:12px;height:12px;color:inherit\}/);
 assert.match(source,/class="es-question-heading"/);
});
test('settings question is always visible and never collapsible',()=>{
 const {api,dialog}=renderHarness();api.start({...draft,locations:[],web:true});api.action('review');
 assert.match(dialog.innerHTML,/<section class="es-question-details" aria-label="Research question">/);
 assert.match(dialog.innerHTML,/<p>Find expansion announcements<\/p>/);
 assert.doesNotMatch(dialog.innerHTML,/<details|<summary/);
 assert.match(dialog.innerHTML,/data-action="back"[^>]*>.* Edit<\/button>/);
});
test('provider identity is reused in composer, settings and model menu',()=>{
 assert.match(source,/function providerLogo/);
 assert.match(source,/integrations\/openai-white\.svg/);
 assert.match(source,/providerLogo\(name\)/);
 assert.match(source,/key==='model'\?providerLogo\(draft.model\)/);
 assert.match(source,/providerLogo\(draft.model\)\} \$\{E\(draft.model\)/);
});
test('Active has a generated empty state and no redundant footer copy',()=>{
 assert.match(source,/assets\/empty-states\/signals-ready\.png/);
 assert.doesNotMatch(source,/Manage your signal columns/);
 const css=readFileSync(new URL('./enrichment-studio.css',import.meta.url),'utf8');
 assert.match(css,/\.es-dialog\[data-view="manage"\]>\.es-content\{padding:0;overflow:hidden\}/);
});
test('active cards separate identity, metadata and distinct actions without repeated edit glyphs',()=>{
 assert.doesNotMatch(source,/Account'} Field|es-field-tag/);
 assert.match(source,/class="es-active-meta"/);
 assert.match(source,/>Rename<\/button>/);
 assert.match(source,/Edit signal<\/button>/);
 const css=readFileSync(new URL('./enrichment-studio.css',import.meta.url),'utf8');
 assert.match(css,/\.es-active-card h3\{[^}]*font-weight:700/);
 assert.match(css,/\.es-active-meta\{[^}]*font-weight:600/);
});
test('Signals uses Global Search semibold body weights without thin overrides',()=>{
 const css=readFileSync(new URL('./enrichment-studio.css',import.meta.url),'utf8');
 assert.doesNotMatch(css,/font-weight:[1-5]00/);
 assert.match(css,/\.es-overlay\{[^}]*font-weight:600/);
 assert.match(css,/\.es-head h2\{[^}]*font-weight:800/);
});
function renderHarness(){
 const dialog={dataset:{},innerHTML:''},empty={hidden:false},focuses=[];
 const host={querySelector(selector){
   if(selector==='.es-dialog')return dialog;
   if(selector==='#es-library-search')return {value:'',addEventListener(){},focus(){focuses.push(selector);}};
   if(selector==='[data-category][aria-pressed="true"]')return {dataset:{category:'Market Dynamics'}};
   if(selector==='#es-library-empty')return empty;
   if(selector==='[role="tablist"]')return dialog.dataset.view==='library'||dialog.dataset.view==='preview'?null:{};
   return {focus(){focuses.push(selector);},addEventListener(){},setAttribute(){},scrollIntoView(){}};
 },querySelectorAll(){return [];}};
 const context={window:{addEventListener(){}},document:{addEventListener(){}},ColumnStudio:{columns:[]},esc:String,ic:()=>'',requestAnimationFrame:fn=>fn(),testHost:host};
 vm.createContext(context);
 vm.runInContext(source.replace('window.EnrichmentStudio={',`window.renderTest={start(d){host=testHost;draft=d;rows=[{id:1,name:'Philips'}];ctx={module:'prospects',entity:'accounts'};view='configure';render();},action,keyboard,view:()=>view,draft:()=>draft};window.EnrichmentStudio={`),context);
 return {api:context.window.renderTest,dialog,focuses};
}

test('Signals uses one compact 600px shell, not a full-height drawer',()=>{
 const css=readFileSync(new URL('./enrichment-studio.css',import.meta.url),'utf8');
 assert.match(css,/\.es-overlay\{[^}]*align-items:center;justify-content:center/);
 assert.match(css,/\.es-dialog\{[^}]*width:min\(600px,100%\);max-height:calc\(100dvh - 48px\)/);
 assert.doesNotMatch(css,/\.es-dialog\{[^}]*(?:bottom:|right:|height:100)/);
 assert.match(css,/\.es-composer textarea\{[^}]*height:104px/);
 assert.doesNotMatch(source+css,/es-nested|es-library-modal|dismissNested/);
 assert.equal((source.match(/role="dialog"/g)||[]).length,1);
 assert.match(source,/querySelectorAll\('button\[data-view\]'\)/);
 assert.doesNotMatch(source,/querySelectorAll\('\[data-view\]'\)/,'the shell data-view must not become a bubbling navigation handler');
});

test('Create, Active and settings share a viewport-capped frame with a scrolling body',()=>{
 const css=readFileSync(new URL('./enrichment-studio.css',import.meta.url),'utf8');
 const mainViews='\\.es-dialog:is\\(\\[data-view="configure"\\],\\[data-view="manage"\\],\\[data-view="review"\\]\\)';
 assert.match(css,new RegExp(mainViews+'\\{height:560px\\}'));
 assert.match(css,new RegExp(mainViews+'>\\.es-content\\{flex:1 1 auto\\}'));
 assert.match(css,new RegExp('@media\\(max-width:480px\\)\\{'+mainViews+'\\{height:640px\\}'));
 assert.match(css,/\.es-dialog\{[^}]*max-height:calc\(100dvh - 48px\)/);
 assert.match(css,/@media\(max-width:640px\)\{[^}]*\}\.es-dialog\{max-height:calc\(100dvh - 24px\)\}/);
 assert.match(css,/\.es-content\{[^}]*min-height:0;overflow:auto/);
 assert.match(css,/\.es-active\{[^}]*flex:1 1 0;min-height:0/);
 assert.match(css,/\.es-foot\{[^}]*flex:none/);
});

test('Library replaces the content, retains the draft and returns focus to Library',()=>{
 const {api,dialog,focuses}=renderHarness();api.start({...draft,locations:['India'],web:true});
 api.action('library');assert.equal(dialog.dataset.view,'library');assert.match(dialog.innerHTML,/>Template library<\/h2>/);assert.match(dialog.innerHTML,/Search templates/);
 assert.doesNotMatch(dialog.innerHTML,/es-prompt|role="tablist"|role="dialog"/);
 api.action('backToQuery');assert.equal(api.view(),'configure');assert.equal(api.draft().prompt,draft.prompt);assert.deepEqual([...api.draft().locations],['India']);assert.equal(focuses.at(-1),'[data-action="library"]');
});

test('Preview uses the same shell and can advance to review without losing the query',()=>{
 const {api,dialog}=renderHarness();api.start({...draft,locations:[],web:true});
 api.action('preview');assert.equal(dialog.dataset.view,'preview');assert.match(dialog.innerHTML,/>Research preview<\/h2>/);assert.match(dialog.innerHTML,/class="es-preview-results"/);assert.doesNotMatch(dialog.innerHTML,/es-prompt|role="dialog"/);
 api.action('review');assert.equal(api.view(),'review');assert.match(dialog.innerHTML,/Create column/);assert.equal(api.draft().prompt,draft.prompt);
});

test('Escape from a subview restores its initiating control without dismissing Signals',()=>{
 const {api,focuses}=renderHarness();api.start({...draft,locations:[],web:true});
 for(const subview of ['library','preview']){api.action(subview);let handled=false;api.keyboard({key:'Escape',target:{},preventDefault(){handled=true;},stopImmediatePropagation(){}});assert.ok(handled);assert.equal(api.view(),'configure');assert.equal(focuses.at(-1),`[data-action="${subview}"]`);}
});

test('auto-refresh toggles off and on and retains the schedule through preview',()=>{const {api,dialog}=renderHarness();api.start({...draft,locations:[],web:true,refresh:'Off'});api.action('review');assert.match(dialog.innerHTML,/aria-label="Auto-refresh" aria-checked="false"/);api.action('toggleRefresh');assert.equal(api.draft().refresh,'Every 30 days');assert.match(dialog.innerHTML,/Additional cost per run/);api.action('preview');assert.equal(api.view(),'preview');api.action('review');assert.equal(api.draft().refresh,'Every 30 days');api.action('toggleRefresh');assert.equal(api.draft().refresh,'Off');for(const days of [7,15,30,60,90])assert.ok(source.includes('Every '+days+' days'));});

test('saved research settings cannot restore removed or unavailable model selections',()=>{
 const {api,state}=boot();
 assert.ok(api.models.every(([name])=>!/haiku/i.test(name)));
 for(const legacy of ['Claude 4.5 Haiku','claude-haiku-4-5',undefined])assert.equal(state.normalizeModel(legacy),'Sprouts Research');
 assert.equal(state.normalizeModel('Claude 4.5 Sonnet'),'Claude 4.5 Sonnet');
});
