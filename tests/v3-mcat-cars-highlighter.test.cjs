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
 const key=new Function('entry','RELEASE','return ('+call[1]+');');
 const release={revision:'release-a'};
 assert.equal(key({passageIndex:0},release),0);
 assert.equal(key({passageIndex:8},release),8);
 assert.equal(key({passageIndex:9},release),'release-a:9');
 assert.equal(key({passageIndex:10},release),'release-a:10');
 assert.notEqual(key({passageIndex:9},release),key({passageIndex:9},{revision:'release-b'}));
 assert.ok(html.indexOf('mcat-cars-independent-release.js')<html.indexOf('mcat-cars-app.js'));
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
 assert.ok(release.forms.length>0&&release.forms.length<=release.targetExamCount);
 const all=release.forms.flatMap(f=>f.passages.flatMap(p=>p.q));
 assert.equal(all.length,release.forms.length*53);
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
