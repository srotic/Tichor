'use strict';
(function(root){
 const REVISION='20261218-cp-v1', EXPECTED=10;
 const disciplineNames={GC:'General chemistry',OC:'Organic chemistry',PHY:'Physics',BC:'Biochemistry',BIO:'Biology'};
 const skillNames={1:'Scientific concepts and principles',2:'Scientific reasoning and problem-solving',3:'Research design and execution',4:'Data-based and statistical reasoning'};
 const categoryNames={'4A':'Motion, forces and energy','4B':'Fluids and circulation','4C':'Electrical systems and electrochemistry','4D':'Sound, light and imaging','4E':'Atomic and nuclear structure','5A':'Water, solutions and acid–base chemistry','5B':'Molecular structure and interactions','5C':'Separation and purification','5D':'Biologically relevant molecular reactivity','5E':'Thermodynamics and kinetics'};
 const targets={GC:18,OC:9,PHY:14,BC:15,BIO:3}, skillTargets={1:21,2:26,3:6,4:6};
 const nonempty=s=>typeof s==='string'&&s.trim().length>0;
 const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const optionKey=s=>s.normalize('NFKC').replace(/[−–]/g,'-').replace(/\s+/g,' ').trim();
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 const unique=(xs)=>new Set(xs).size===xs.length;
 const cleanObject=x=>x&&typeof x==='object'&&!Array.isArray(x);
 function validateFigure(f){
  if(!cleanObject(f)||!nonempty(f.caption))return false;
  if(f.kind==='diagram'){
   if(!Array.isArray(f.nodes)||f.nodes.length<2||!Array.isArray(f.edges)||!f.edges.length)return false;
   if(!f.nodes.every(n=>cleanObject(n)&&nonempty(n.id)&&nonempty(n.label)&&finite(n.x)&&finite(n.y)&&n.x>=0&&n.x<=100&&n.y>=0&&n.y<=100))return false;
   const ids=f.nodes.map(n=>n.id);
   return unique(ids)&&f.edges.every(e=>cleanObject(e)&&ids.includes(e.from)&&ids.includes(e.to)&&e.from!==e.to&&(e.label===undefined||typeof e.label==='string'));
  }
  if(!['table','line','bar'].includes(f.kind)||!Array.isArray(f.headers)||f.headers.length<2||f.headers.length>10||!f.headers.every(nonempty)||!Array.isArray(f.rows)||!f.rows.length)return false;
  if(!f.rows.every(r=>Array.isArray(r)&&r.length===f.headers.length&&r.every(x=>finite(x)||nonempty(x))))return false;
  if(f.kind==='line'){
   return f.rows.length>=2&&f.rows.every(r=>r.every(finite))&&unique(f.rows.map(r=>r[0]));
  }
  if(f.kind==='bar')return f.rows.every(r=>nonempty(r[0])&&r.slice(1).every(finite))&&unique(f.rows.map(r=>r[0]));
  return true;
 }
 function validate(forms){
  const errors=[],stats=[],stems=new Set(),titles=new Set(),texts=new Set(),numbers=new Set();
  if(!Array.isArray(forms)||forms.length!==EXPECTED)return {ok:false,errors:['Expected ten independent forms.'],stats};
  const seen=(set,s)=>{const k=norm(s);if(!k||set.has(k))return false;set.add(k);return true};
  for(const form of forms){
   if(!cleanObject(form)||!Number.isInteger(form.number)||form.number<1||form.number>EXPECTED||numbers.has(form.number)||form.revision!==REVISION){errors.push('Invalid form number or revision');continue}
   numbers.add(form.number);const prefix='Form '+form.number+': ';
   if(!Array.isArray(form.passages)||form.passages.length!==10||!Array.isArray(form.discrete)||form.discrete.length!==15){errors.push(prefix+'expected 10 passages and 15 discretes');continue}
   const qs=[];let visuals=0,figureCount=0;
   for(const [pi,p] of form.passages.entries()){
    if(!cleanObject(p)||!nonempty(p.title)||!nonempty(p.text)||!seen(titles,p.title)||!seen(texts,p.text)){errors.push(prefix+'duplicate or invalid passage '+(pi+1));continue}
    const words=p.text.trim().split(/\s+/).length;
    if(words<180||words>380)errors.push(prefix+'passage '+(pi+1)+' has '+words+' words');
    if(!Array.isArray(p.figures)||p.figures.some(f=>!validateFigure(f)))errors.push(prefix+'invalid figure in passage '+(pi+1));
    else if(p.figures.length){visuals++;figureCount+=p.figures.length}
    if(!Array.isArray(p.q)||p.q.length<4||p.q.length>5)errors.push(prefix+'invalid question group '+(pi+1));
    else qs.push(...p.q);
   }
   if(qs.length!==44)errors.push(prefix+'expected 44 passage questions, got '+qs.length);
   if(visuals<8)errors.push(prefix+'fewer than eight passages with figures');
   qs.push(...form.discrete);
   const disciplines={GC:0,OC:0,PHY:0,BC:0,BIO:0},skills={1:0,2:0,3:0,4:0},categories=Object.fromEntries(Object.keys(categoryNames).map(c=>[c,0])),keys=[0,0,0,0];
   for(const [qi,q] of qs.entries()){
    if(!Array.isArray(q)||q.length!==8||!nonempty(q[0])||!seen(stems,q[0])||
     !Array.isArray(q[1])||q[1].length!==4||!q[1].every(nonempty)||!unique(q[1].map(optionKey))||
     !Number.isInteger(q[2])||q[2]<0||q[2]>3||!Object.hasOwn(disciplineNames,q[3])||!Object.hasOwn(categoryNames,q[4])||
     !Number.isInteger(q[5])||q[5]<1||q[5]>4||!nonempty(q[6])||!Array.isArray(q[7])||q[7].length!==4||!q[7].every(nonempty)){
     errors.push(prefix+'invalid or repeated question '+(qi+1)+(Array.isArray(q)?' — '+String(q[0]).slice(0,120):''));continue;
    }
    disciplines[q[3]]++;categories[q[4]]++;skills[q[5]]++;keys[q[2]]++;
   }
   const fc4=Object.keys(categories).filter(k=>k[0]==='4').reduce((n,k)=>n+categories[k],0);
   if(qs.length!==59||keys.some(k=>k<14||k>15))errors.push(prefix+'incorrect count or answer-key balance');
   if(Object.values(categories).some(n=>!n))errors.push(prefix+'missing content category');
   if(Math.abs(fc4-24)>3)errors.push(prefix+'foundational concept balance differs from target');
   if(Object.keys(targets).some(k=>Math.abs(disciplines[k]-targets[k])>2))errors.push(prefix+'discipline distribution differs from target');
   if(Object.keys(skillTargets).some(k=>Math.abs(skills[k]-skillTargets[k])>2))errors.push(prefix+'reasoning skill distribution differs from target');
   stats.push({form:form.number,questions:qs.length,passages:form.passages.length,visualPassages:visuals,figures:figureCount,disciplines,skills,categories,keys,fc4,fc5:qs.length-fc4});
  }
  return {ok:errors.length===0,errors,stats};
 }
 const forms=Array.isArray(root.TICHOR_CP_FORMS)?root.TICHOR_CP_FORMS.slice().sort((a,b)=>a.number-b.number):[];
 const validation=validate(forms);
 const lookup=new Map(validation.ok?forms.map(f=>[f.number,f]):[]);
 function convert(q,form,passage,pi,qi){
  return {id:'cp-'+REVISION+'-'+form+'-'+(pi===null?'d':pi)+'-'+qi,formNumber:form,passage:passage?passage.title+'\n\n'+passage.text:'',passageTitle:passage?.title||'',passageText:passage?.text||'',passageIndex:pi,figures:passage?.figures||[],prompt:q[0],options:q[1].slice(),answer:q[1][q[2]],correctIndex:q[2],discipline:q[3],category:q[4],skill:q[5],explanation:q[6],rationales:q[7].slice(),why:q[1].map((option,i)=>'ABCD'[i]+'. '+(i===q[2]?'Correct: ':'Incorrect: ')+option+' — '+q[7][i]).join(' | ')};
 }
 function questionsFor(number){
  const form=lookup.get(Number(number));
  if(!form)throw Error('Independent C/P exam form unavailable');
  const questions=[];let di=0;
  const split={2:4,4:4,7:4,9:3};
  form.passages.forEach((p,pi)=>{
   p.q.forEach((q,qi)=>questions.push(convert(q,form.number,p,pi,qi)));
   for(let n=0;n<(split[pi]||0);n++,di++)questions.push(convert(form.discrete[di],form.number,null,null,di));
  });
  if(questions.length!==59||new Set(questions.map(q=>q.id)).size!==59)throw Error('Invalid C/P form structure');
  return questions;
 }
 root.TichorCPRelease={revision:REVISION,expected:EXPECTED,forms,valid:validation.ok,validation,validate,questionsFor,disciplineNames,skillNames,categoryNames};
})(window);
