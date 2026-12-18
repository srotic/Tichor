const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('MCAT CARS passage UI exposes selection highlighter controls',()=>{
 const html=read('mcat-cars.html');
 for(const id of ['cars-highlight-toolbar','highlight-add','highlight-remove','highlight-undo','highlight-clear','highlight-status','passage-body'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html, /id="highlight-mode"/);
 assert.match(html, /<option value="yellow">Highlight/);
 assert.match(html, /<option value="erase">Remove Highlight/);
 assert.doesNotMatch(html, /<button[^>]+data-hl-color="(?:mint|pink)"/);
 assert.match(html, /id="strike-tool"/);
 assert.ok(html.indexOf('mcat-cars-highlighter.js')<html.indexOf('mcat-cars-app.js'));
 assert.match(html,/cars-highlight-yellow/);
 assert.match(html,/cars-highlight-mint/);
 assert.match(html,/cars-highlight-pink/);
 const app=read('mcat-cars-app.js');
 assert.match(app,/CarsHighlighter\?\.init/);
 // Reviewed Exam 1 retains its original passage IDs; independently rewritten
 // passages use a release-scoped ID to prevent stale highlights from appearing.
 const call=app.match(/CarsHighlighter\?\.showPassage\(([^\r\n]+)\);/);
 assert.ok(call,'Rendering a passage must notify the highlighter');
 const key=new Function('entry','FORM_REVISIONS','return ('+call[1]+');');
 const release=new Map([[2,'release-a'],[5,'release-b']]);
 assert.equal(key({passageIndex:0},release),0);
 assert.equal(key({passageIndex:8},release),8);
 assert.equal(key({passageIndex:9},release),'release-a:9');
 assert.equal(key({passageIndex:10},release),'release-a:10');
 assert.notEqual(key({passageIndex:9},release),key({passageIndex:9},new Map([[2,'release-b']])));
 assert.ok(html.indexOf('mcat-cars-independent-release.js')<html.indexOf('mcat-cars-app.js'));
 assert.equal(key({passageIndex:36},release),'release-b:36');
 assert.match(app,/All '\+EXAMS.size\+' independent exams are available/);
});
test('CARS highlights merge, recolor and erase precise offsets',()=>{
 const source=read('mcat-cars-highlighter.js');
 assert.doesNotThrow(()=>new Function(source));
 const win={};
 new Function('window','document','localStorage',source)(win,{}, {getItem:()=>null});
 const {editSegments,normalize}=win.CarsHighlighter;
 assert.deepEqual(editSegments([],4,12,'yellow'),[{s:4,e:12,c:'yellow'}]);
 assert.deepEqual(editSegments([{s:4,e:12,c:'yellow'}],12,16,'yellow'),[{s:4,e:16,c:'yellow'}]);
 assert.deepEqual(editSegments([{s:4,e:16,c:'yellow'}],8,12,'pink'),[
  {s:4,e:8,c:'yellow'},{s:8,e:12,c:'pink'},{s:12,e:16,c:'yellow'}]);
 assert.deepEqual(editSegments([{s:4,e:8,c:'yellow'},{s:8,e:12,c:'pink'},{s:12,e:16,c:'yellow'}],7,13,null),[
  {s:4,e:7,c:'yellow'},{s:13,e:16,c:'yellow'}]);
 assert.deepEqual(normalize([{s:0,e:3,c:'mint'},{s:3,e:7,c:'mint'}]),[{s:0,e:7,c:'mint'}]);
});
test('Highlighter stores ranges by passage and guards text-selection scope',()=>{
 const source=read('mcat-cars-highlighter.js');
 assert.match(source,/tichor-cars-highlights-v1/);
 assert.match(source,/localStorage\.setItem/);
 assert.match(source,/root\.contains\(range\.startContainer\)/);
 assert.match(source,/root\.contains\(range\.endContainer\)/);
 assert.match(source,/getSelection/);
 assert.match(source,/dataset\.hlColor/);
 assert.match(source,/clearPassage/);
 assert.match(source,/undoLast/);
});

test('Independent CARS forms are validated and unavailable forms fail closed',()=>{
 const win={};
 new Function('window',read('mcat-cars-independent-release.js'))(win);
 const {TICHOR_CARS_RELEASE:release,tcValidateCarsRelease:validate}=win;
 assert.ok(validate(release),'Release must pass data validation');
 assert.equal(release.targetExamCount,10);
 assert.deepEqual(release.forms.map(f=>f.number),[1,2,3,4,5,6,7,8,9,10]);
 assert.equal(release.forms.flatMap(f=>f.passages).length,90);
 const all=release.forms.flatMap(f=>f.passages.flatMap(p=>p.q));
 assert.equal(all.length,530);
 assert.equal(new Set(all.map(q=>q[0])).size,all.length);
 for(const form of release.forms){
  assert.equal(form.passages.length,9);
  assert.equal(form.passages.flatMap(p=>p.q).length,53);
  for(const passage of form.passages)for(const question of passage.q){
   assert.equal(question[1].length,4);
   assert.equal(question[5].length,4);
   assert.ok(question[5].every(reason=>typeof reason==='string'&&reason.trim()));
  }
 }
 const malformed=structuredClone(release);
 malformed.forms[0].passages[0].q.pop();
 assert.equal(validate(malformed),false,'A short exam must fail validation');
 const missing=structuredClone(release);missing.forms.pop();
 assert.equal(validate(missing),false,'A missing form must fail a complete release');
 const duplicate=structuredClone(release);
 duplicate.forms[0].passages[0].q[1][0]=duplicate.forms[0].passages[0].q[0][0];
 assert.equal(validate(duplicate),false,'A duplicate stem must fail validation');
 const missingReason=structuredClone(release);
 missingReason.forms[0].passages[0].q[0][5].pop();
 assert.equal(validate(missingReason),false,'A missing option explanation must fail validation');
 const html=read('mcat-cars.html');
 assert.doesNotMatch(html,/<script[^>]+src="mcat-cars-(?:extra-builder|exam-\d+)/);
});
test('Full-length MCAT simulator sources CARS from the validated shared bank without repetition',()=>{
 const win={};
 new Function('window',read('mcat-cars-independent-release.js'))(win);
 const release=win.TICHOR_CARS_RELEASE;
 assert.ok(win.tcValidateCarsRelease(release));
 const html=read('mcat-exam.html');
 assert.match(html,/<script src="mcat-cars-independent-release\.js\?v=/);
 const match=html.match(/(function questionsFor\(section,formNumber\)\{[\s\S]*?)\nfunction save\(\)/);
 assert.ok(match,'Simulator must define explicit CARS form selection');
 const releasedForms=new Map(release.forms.map(form=>[form.number,form.passages]));
 const questionsFor=new Function('releasedForms','passageSets','shuffle',match[1]+'\nreturn questionsFor;')(releasedForms,[],items=>items);
 for(const form of release.forms){
  const questions=questionsFor({key:'cars',count:53},form.number);
  assert.equal(questions.length,53);
  assert.equal(new Set(questions.map(q=>q.passage)).size,9);
  assert.equal(new Set(questions.map(q=>q.prompt)).size,53);
  assert.ok(questions.every(q=>q.options.length===4&&q.options.includes(q.answer)&&q.why.includes('Incorrect:')));
 }
 assert.throws(()=>questionsFor({key:'cars',count:53},release.targetExamCount+1),/unavailable/i);
});


test('CARS practice setup exposes ten enabled independent exam choices and correct totals',()=>{
 const win={};new Function('window',read('mcat-cars-independent-release.js'))(win);
 const nodes=new Map();
 const get=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',disabled:true,options:[],add(o){this.options.push(o)},addEventListener(){}});return nodes.get(id)};
 const doc={getElementById:get,querySelectorAll:()=>[],addEventListener(){}};
 function Option(text,value){this.text=text;this.value=value;this.disabled=false}
 const history=[{release:'20261218-independent-v1',examNumber:3,accuracy:91},{release:'previous',examNumber:1,accuracy:100}];
 new Function('window','document','localStorage','Option',read('mcat-cars-app.js'))(win,doc,{getItem:()=>JSON.stringify(history)},Option);
 assert.equal(get('passage-count').textContent,90);
 assert.equal(get('question-count').textContent,530);
 assert.equal(get('exam-count').textContent,10);
 assert.equal(get('exam-select').options.length,10);
 assert.ok(get('exam-select').options.every(o=>!o.disabled&&!/rewrit/i.test(o.text)));
 assert.match(get('release-note').textContent,/All 10 independent exams are available/);
 assert.equal(get('begin').disabled,false);
 assert.equal(get('best').textContent,'91%','An unchanged earlier exam result should remain comparable');
});

test('Complete release rejects near-copy passages and contains the target skill mix and balanced answer positions',()=>{
 const win={};new Function('window',read('mcat-cars-independent-release.js'))(win);
 const release=win.TICHOR_CARS_RELEASE;
 const mix=qs=>qs.reduce((acc,q)=>(acc[q[3]]=(acc[q[3]]||0)+1,acc),{});
 for(const f of release.forms){
  const qs=f.passages.flatMap(p=>p.q),positions=[0,0,0,0];
  qs.forEach(q=>positions[q[2]]++);
  assert.deepEqual([...positions].sort((a,b)=>a-b),[13,13,13,14]);
  if(f.number>1)assert.deepEqual(mix(qs),{'Comprehension':16,'Within the Text':16,'Beyond the Text':21});
 }
 const shingles=s=>{const w=s.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu)||[];return new Set(w.slice(0,-4).map((_,i)=>w.slice(i,i+5).join(' ')))};
 const items=release.forms.flatMap(f=>f.passages.map(p=>({title:p.title,set:shingles(p.text)})));
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
  const a=items[i],b=items[j],overlap=[...a.set].filter(x=>b.set.has(x)).length;
  const score=overlap/(a.set.size+b.set.size-overlap);
  assert.ok(score<0.2,'Excessively similar passages: '+a.title+' / '+b.title);
 }
});