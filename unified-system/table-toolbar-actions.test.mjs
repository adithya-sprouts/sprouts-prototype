import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../discover-prototype-v2.html',import.meta.url),'utf8');

for(const [name,next] of [['renderToolbar','openSearchMenu'],['renderPToolbar','setPView']]){
  test(`${name} keeps search, filters and columns without trailing overflow`,()=>{
    const body=html.slice(html.indexOf(`function ${name}()`),html.indexOf(`function ${next}(`));
    assert.ok(body.length>0);
    assert.doesNotMatch(body,/More table actions|openViewMenu|openProspectsHeaderActions/);
    assert.match(body,/psearch/);
    assert.match(body,/Columns/);
    assert.match(body,/Filters/);
  });
}

test('Global Search retains its separate saved-view menu',()=>{
  assert.match(html,/title="More" onclick="openViewMenu\(event\)"/);
});
