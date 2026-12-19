import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync('dist/'+p,'utf8'));
const {records,people,prompts,edges}=read('data/map.json');
const baseline=read('data/atlas.json');
test('atlas preserves the public corpus and routes',()=>{
 assert.deepEqual(records.map(c=>c.id),baseline.passages.map(c=>c.id));
 assert.equal(new Set(records.map(c=>c.id)).size,records.length);
 for(const s in people)assert.ok(fs.existsSync('dist/thinkers/'+s+'/index.html'),s);
 for(const c of records){
  assert.ok(people[c.slug]&&Math.abs(c.lat)<=90&&Math.abs(c.lng)<=180&&c.year!==0,c.id);
  for(const [key,score] of Object.entries(c.scores)){
   const q=prompts.find(q=>q.id===key);
   assert.ok(q&&(score==='unscored'||q.steps.some(s=>s.id===score)),c.id);
  }
 }
});
test('relationships resolve to distinct people with summaries and limits',()=>{
 assert.equal(new Set(edges.map(l=>l.id)).size,edges.length);
 for(const l of edges)assert.ok(l.a!==l.b&&people[l.a]&&people[l.b]&&l.summary&&l.caveat,l.id);
});
test('cropland joins and observation order',()=>{
 const {points,data}=read('atlas/crop.json');
 assert.equal(points['116.99,35.6'],'CHN');
 for(const code of Object.values(points)){
  const d=data[code];assert.ok(d.area>0&&d.values.length);
  assert.ok(d.values.every(([y,v],i)=>Number.isFinite(v)&&v>=0&&(!i||y>d.values[i-1][0])));
 }
});
