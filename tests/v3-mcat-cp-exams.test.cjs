'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
function release(){
 const window={};for(const file of ['mcat-cp-forms-01-05.js','mcat-cp-forms-06-10.js','mcat-cp-release.js'])new Function('window',read(file))(window);
 return window.TichorCPRelease;
}
test('All ten independent C/P forms satisfy the release blueprint',()=>{
 const R=release();assert.equal(R.valid,true,R.validation.errors.join('\n'));
 assert.deepEqual(R.forms.map(f=>f.number),[1,2,3,4,5,6,7,8,9,10]);
 const ids=new Set(),stems=new Set(),passageText=new Set();
 for(const form of R.forms){
  const qs=R.questionsFor(form.number);assert.equal(qs.length,59);
  assert.equal(qs.filter(q=>q.passageIndex===null).length,15);
  assert.equal(qs.filter(q=>q.passageIndex!==null).length,44);
  assert.equal(new Set(qs.filter(q=>q.passage).map(q=>q.passage)).size,10);
  for(const p of form.passages){assert.ok(!passageText.has(p.text));passageText.add(p.text)}
  for(const q of qs){assert.ok(!ids.has(q.id));ids.add(q.id);assert.ok(!stems.has(q.prompt));stems.add(q.prompt);assert.equal(q.options.length,4);assert.equal(q.options[q.correctIndex],q.answer);assert.ok(q.explanation);assert.equal(q.rationales.length,4);assert.ok(q.rationales.every(Boolean))}
  for(let i=0;i<10;i++){const group=qs.map((q,j)=>q.passageIndex===i?j:-1).filter(j=>j>=0);assert.ok(group.length===4||group.length===5);assert.equal(group.at(-1)-group[0]+1,group.length)}
 }
 assert.equal(ids.size,590);assert.equal(passageText.size,100);
});
test('No incomplete or invalid releases, copied passages, repeated stems or missing rationales are publishable',()=>{
 const R=release(),bad=()=>structuredClone(R.forms);
 let f=bad();f.pop();assert.equal(R.validate(f).ok,false);
 f=bad();f[0].passages[0].q.pop();assert.equal(R.validate(f).ok,false);
 f=bad();f[0].passages[0].q[0][7].pop();assert.equal(R.validate(f).ok,false);
 f=bad();f[1].discrete[0][0]=f[0].discrete[0][0];assert.equal(R.validate(f).ok,false);
 f=bad();f[1].passages[0].text=f[0].passages[0].text;assert.equal(R.validate(f).ok,false);
 f=bad();f[0].passages[0].figures[0].kind='not-a-figure';assert.equal(R.validate(f).ok,false);
 assert.throws(()=>R.questionsFor(11),/unavailable/);
 const window={TICHOR_CP_FORMS:[]};new Function('window',read('mcat-cp-release.js'))(window);assert.equal(window.TichorCPRelease.valid,false);assert.throws(()=>window.TichorCPRelease.questionsFor(1));
});
test('Research passages do not contain near-copy text',()=>{
 const f=release().forms.flatMap(f=>f.passages),sets=f.map(p=>{const w=p.text.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu)||[];return new Set(w.slice(0,-4).map((_,i)=>w.slice(i,i+5).join(' ')))});
 for(let i=0;i<f.length;i++)for(let j=i+1;j<f.length;j++){const a=sets[i],b=sets[j],overlap=[...a].filter(x=>b.has(x)).length;assert.ok(overlap/(a.size+b.size-overlap)<.20,f[i].title+' vs '+f[j].title)}
});
test('Full simulator reuses the exact independent C/P questions and rejects unavailable forms',()=>{
 const R=release(),html=read('mcat-exam.html'),match=html.match(/(function questionsFor\(section,formNumber\)\{[\s\S]*?)\nfunction save\(\)/);assert.ok(match);
 const questions=new Function('cpRelease','releasedForms','passageSets','shuffle',match[1]+'\nreturn questionsFor;')(R,new Map(),[],a=>a);
 for(let n=1;n<=10;n++)assert.deepEqual(questions({key:'cp',count:59},n),R.questionsFor(n));
 assert.throws(()=>questions({key:'cp',count:59},11),/unavailable/i);
 assert.match(html,/s\.key==='cp'\?cpNumber:formNumber/);assert.match(html,/TichorCPVisuals\.renderFigures/);
 assert.doesNotMatch(html,/passageSets=\[\{"section":"cp"/);
});
test('Exam setup includes independent modes, navigation and reference tools; old full generation is not exposed',()=>{
 const html=read('mcat-cp.html'),studio=read('mcat-studio.html');
 assert.match(studio,/href="mcat-cp\.html"/);assert.match(html,/id="cp-start"/);assert.match(html,/id="cp-periodic"/);assert.match(html,/id="cp-navigator"/);assert.match(html,/id="cp-feedback-mode"/);assert.doesNotMatch(html,/<option value="full">Full section ·/);
 const scripts=[...html.matchAll(/src="(mcat-cp-(?:forms-01-05|forms-06-10|release|visuals|exams)\.js)\?v=/g)].map(m=>m[1]);assert.deepEqual(scripts,['mcat-cp-forms-01-05.js','mcat-cp-forms-06-10.js','mcat-cp-release.js','mcat-cp-visuals.js','mcat-cp-exams.js']);
});
class Node{
 constructor(tag='div',id=''){this.tagName=tag;this.id=id;this.children=[];this.style={};this.dataset={};this.attributes={};this.value='';this.textContent='';this.hidden=false;this.disabled=false;this.classList={toggle(){},add(){}}}
 append(...children){this.children.push(...children)}
 replaceChildren(...children){this.children=children;if(this.tagName==='select')this.value=children[0]?.value??''}
 setAttribute(key,val){this.attributes[key]=String(val)}
 addEventListener(){} focus(){}
}
function harness(store=new Map(),clock=()=>Date.now()){
 const html=read('mcat-cp.html'),nodes=new Map();
 for(const m of html.matchAll(/<(\w+)[^>]*\bid="(cp-[^"]+)"[^>]*>/g))nodes.set(m[2],new Node(m[1],m[2]));
 const $=id=>nodes.get('cp-'+id);
 for(const [id,v] of [['scope','full'],['timing','timed'],['feedback-mode','exam']])$(id).value=v;
 const document={getElementById:id=>nodes.get(id),createElement:tag=>new Node(tag),createTextNode:t=>({textContent:t}),addEventListener(){}};
 const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 let ticks=[],periodic=0;const window={TichorCPRelease:release(),TichorCPVisuals:{renderFigures(parent,figures){parent.figures=figures},openPeriodicTable(){periodic++}}};
 class FakeDate extends Date{static now(){return clock()}}
 new Function('window','document','localStorage','confirm','setInterval','Date',read('mcat-cp-exams.js'))(window,document,storage,()=>true,fn=>ticks.push(fn),FakeDate);
 return {$,window,store,ticks,getPeriodic:()=>periodic,session:()=>JSON.parse(store.get('tichor-cp-exam-v1'))};
}
test('Timed section flow, elimination, flagging, saving, review, and results',()=>{
 let h=harness(),$=h.$;assert.equal($('start').disabled,false);assert.equal($('form').children.length,10);
 $('form').value='3';$('form').onchange();$('start').onclick();
 assert.equal(h.session().formNumber,3);assert.equal(h.session().answers.length,59);assert.equal(h.session().duration,5700);
 assert.equal($('workspace').hidden,false);assert.equal($('feedback').hidden,true);assert.ok($('figures').figures.length);
 $('periodic').onclick();assert.equal(h.getPeriodic(),1);
 $('strike').onclick();$('choices').children[0].onclick();assert.deepEqual(h.session().eliminated[0],[0]);assert.equal(h.session().answers[0],null);
 $('strike').onclick();$('choices').children[1].onclick();$('flag').onclick();assert.equal(h.session().answers[0],1);assert.deepEqual(h.session().flags,[0]);assert.equal($('feedback').hidden,true);
 $('next').onclick();assert.equal(h.session().position,1);$('back').onclick();assert.equal($('setup').hidden,false);
 h=harness(h.store);$=h.$;$('resume').onclick();assert.equal(h.session().position,1);$('submit').onclick();assert.equal(h.session().submitted,true);assert.equal($('results').hidden,false);assert.match($('score-title').textContent,/\/59/);
 $('review-all').onclick();assert.equal($('feedback').hidden,false);assert.equal($('choices').children.every(b=>b.disabled),true);$('back').onclick();assert.equal($('results').hidden,false);
});
test('Single-passage and discrete tutor modes, timeout auto-submission',()=>{
 let now=1700000000000,h=harness(new Map(),()=>now),$=h.$;
 $('scope').value='passage';$('scope').onchange();$('passage').value='1';$('feedback-mode').value='tutor';$('start').onclick();
 assert.ok([4,5].includes(h.session().answers.length));$('choices').children[0].onclick();assert.equal($('feedback').hidden,false);
 now=h.session().deadline+1;h.ticks[0]();assert.equal(h.session().submitted,true);assert.equal($('results').hidden,false);
 $('new').onclick();$('scope').value='discrete';$('scope').onchange();$('start').onclick();assert.equal(h.session().answers.length,15);assert.equal($('reading-title').textContent,'Independent question');assert.equal($('figures').figures.length,0);
});


test('All published figure types render with captions and accessible exact data; periodic table has 118 elements',()=>{
 class VisualNode extends Node {
  constructor(tag){super(tag);this.open=false;}
  querySelector(tag){for(const child of this.children){if(child.tagName===tag)return child;const sub=child.querySelector?.(tag);if(sub)return sub}return null}
  get rows(){return this.children.filter(x=>x.tagName==='tr')}
  get cells(){return this.children.filter(x=>x.tagName==='th'||x.tagName==='td')}
  showModal(){this.open=true}
  close(){this.open=false}
 }
 const document={body:new VisualNode('body'),createElement:t=>new VisualNode(t),createElementNS:(_,t)=>new VisualNode(t),createTextNode:t=>({textContent:t})},window={};
 new Function('window','document',read('mcat-cp-visuals.js'))(window,document);
 const V=window.TichorCPVisuals,forms=release().forms;
 const rendered=new Set();
 for(const f of forms)for(const p of f.passages){
  const parent=new VisualNode('div'); V.renderFigures(parent,p.figures);
  assert.equal(parent.children.length,p.figures.length);
  p.figures.forEach((fig,i)=>{
   const element=parent.children[i];rendered.add(fig.kind);assert.equal(element.children[0].textContent,fig.caption);
   if(fig.kind==='table')assert.ok(element.querySelector('table'));
   else if(fig.kind==='diagram'){assert.ok(element.querySelector('svg'));assert.ok(element.querySelector('ul'))}
   else{assert.ok(element.querySelector('svg'));assert.ok(element.querySelector('table'))}
  });
 }
 assert.ok(rendered.has('table')&&rendered.has('line')&&rendered.has('diagram'));
 V.openPeriodicTable();assert.equal(document.body.children.length,1);const dialog=document.body.children[0];
 assert.equal(dialog.open,true);let count=0;
 function walk(n){if(n.attributes?.['aria-label']?.includes('atomic number'))count++;n.children?.forEach(walk)}
 walk(dialog);assert.equal(count,118);V.openPeriodicTable();assert.equal(document.body.children.length,1);
});
