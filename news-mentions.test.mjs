import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
const start=html.indexOf('function paperAINewsLogo(');
const source=html.slice(start,html.indexOf('/* Relationship network',start));
function fixture(duration=90,category='All',asOf='2026-09-17T12:00:00Z'){
  const FixedDate=class extends Date{static now(){return new Date(asOf).getTime()}};
  const context={window:{},PAPER_AI:{newsDuration:duration,newsCategory:category},ic:()=>'',paiBadge:()=>'',closePop:()=>{},renderPaperAIPage:()=>{},Date:FixedDate};
  runInNewContext(source,context);
  context.PAPER_AI.newsDuration=duration;
  return {...context,markup:context.paperAICompanyNews()};
}
test('default news view contains 16 articles and 16 social posts',()=>{
  const {markup}=fixture();
  assert.equal((markup.match(/class="pai-news-article"/g)||[]).length,16);
  assert.equal((markup.match(/class="pai-news-social-row"/g)||[]).length,16);
  assert.match(markup,/16 articles · 16 social posts/);
  assert.doesNotMatch(markup,/Sample coverage/);
  assert.doesNotMatch(markup,/Sample posts/);
  assert.doesNotMatch(markup,/article opened|post opened/);
});
test('category filters each retain four articles and do not filter social posts',()=>{
  for(const category of ['Financial','Partnership','Expansion','Leadership']){
    const {markup}=fixture(90,category);
    assert.equal((markup.match(/class="pai-news-article"/g)||[]).length,4);
    assert.equal((markup.match(/class="pai-news-social-row"/g)||[]).length,16);
  }
});
test('date filtering retains historical posts and resets both pagers',()=>{
  assert.equal((fixture(0).markup.match(/class="pai-news-social-row"/g)||[]).length,19);
  const context=fixture();
  context.PAPER_AI.newsPage=4; context.PAPER_AI.newsSocialPage=4;
  context.paperAISetNewsDuration(30);
  assert.equal(context.PAPER_AI.newsPage,1);
  assert.equal(context.PAPER_AI.newsSocialPage,1);
  assert.ok((context.paperAICompanyNews().match(/class="pai-news-social-row"/g)||[]).length<16);
});
test('the 90-day window applies to both coverage and social posts as time advances',()=>{
  const {markup}=fixture(90,'All','2026-10-13T12:00:00Z');
  assert.equal((markup.match(/class="pai-news-article"/g)||[]).length,13);
  assert.equal((markup.match(/class="pai-news-social-row"/g)||[]).length,12);
});
test('every rendered logo is a packaged real-brand asset',()=>{
  const {markup,paperAISocialLogo}=fixture(0);
  for(const [,path] of markup.matchAll(/<img src="([^"]+)"/g)){
    assert.ok(existsSync(new URL(path,import.meta.url)),path);
    assert.match(path,/assets\/source-logos\//);
  }
  assert.equal(paperAISocialLogo('X'),'assets/source-logos/x-black.svg');
});
test('news and social pagination use separate state and shared four-row control',()=>{
  const wrapper=html.slice(html.indexOf('const paiCompanyNewsBeforeGaps='),html.indexOf('const paiCompanyPatentsBeforeGaps='));
  assert.match(wrapper,/paiPageWindow\(items,PAPER_AI.newsPage\|\|1,4\)/);
  assert.match(wrapper,/paiPageWindow\(posts,PAPER_AI.newsSocialPage\|\|1,4\)/);
  assert.match(wrapper,/onPage:'paperAISetNewsSocialPage'/);
});
