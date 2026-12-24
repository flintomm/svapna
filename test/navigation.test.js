import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('generated content pages share the directory and exactly one analytics loader',()=>{
 const routes=fs.readdirSync('dist',{recursive:true}).filter(p=>p.endsWith('.html'));
 let count=0;
 const targets=new Set();
 for(const route of routes){
  const html=fs.readFileSync(path.join('dist',route),'utf8');
  if(html.includes('http-equiv="refresh"'))continue;
  count++;
  const head=html.match(/<header\b[\s\S]*?<\/header>/)?.[0]||'';
  for(const key of ['class="sv-kids" href="https://kids.svapnaproject.org/"','aria-label="Primary"','aria-label="Site directory"','aria-label="Search the archive"'])assert.ok(head.includes(key),route+' '+key);
  for(const token of ['id="pianjs"','src="/track.js','src="https://api.pirsch.io/pa.js"'])assert.equal(html.split(token).length,2,route+' '+token);
  for(const [,href] of html.matchAll(/<a\b[^>]*?\shref="(\/[^"?#]*)/g))targets.add(href);
 }
 assert.ok(count>0);
 for(const href of targets){
  const local=path.join('dist',href);
  assert.ok(fs.existsSync(path.join(local,'index.html'))||fs.statSync(local,{throwIfNoEntry:false})?.isFile(),href);
 }
 console.log(count,'content pages checked,',routes.length-count,'redirects excluded,',targets.size,'internal destinations');
});
