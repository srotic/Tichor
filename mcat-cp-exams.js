'use strict';
(function(){
 const R=window.TichorCPRelease,V=window.TichorCPVisuals,$=id=>document.getElementById('cp-'+id),L='tichor-cp-exam-v1',H='tichor-cp-exam-history-v1';
 if(!$('exam'))return;
 const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n};
 const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
 const put=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
 const show=(page)=>['setup','workspace','results'].forEach(p=>$(p).hidden=p!==page);
 if(!R?.valid||!V){$('status').textContent='The complete exam release could not be loaded. Please refresh; no partial exam will be offered.';return}
 const addOptions=(select,options)=>{select.replaceChildren(...options.map(([v,t])=>{const o=el('option',t);o.value=v;return o}))};
 addOptions($('form'),R.forms.map(f=>[f.number,'Exam '+f.number]));
 const selectedQuestions=(s)=>R.questionsFor(s.formNumber).filter(q=>s.scope==='full'||(s.scope==='discrete'?q.passageIndex===null:q.passageIndex===s.passageIndex));
 let state=get(L,null),items=[],highlight=false,strike=false,lastPass=undefined,reviewMissed=false,active='setup';
 function validSession(s){return s&&s.revision===R.revision&&Number.isInteger(s.formNumber)&&s.formNumber>=1&&s.formNumber<=10&&['full','passage','discrete'].includes(s.scope)&&Number.isInteger(s.passageIndex)&&s.passageIndex>=0&&s.passageIndex<10&&Array.isArray(s.answers)&&s.answers.length===selectedQuestions(s).length&&s.answers.every(a=>a===null||Number.isInteger(a)&&a>=0&&a<=3)&&Array.isArray(s.flags)&&Array.isArray(s.eliminated)&&s.eliminated.length===s.answers.length&&s.eliminated.every(a=>Array.isArray(a)&&a.every(i=>Number.isInteger(i)&&i>=0&&i<4))&&s.highlights&&Number.isInteger(s.position)&&s.position>=0&&s.position<s.answers.length&&Number.isFinite(s.started)&&(!s.timed||Number.isFinite(s.deadline))}
 if(!validSession(state))state=null;
 if(state)items=selectedQuestions(state);
 const save=()=>{if(!put(L,state))$('status').textContent='Local storage unavailable; progress will not survive a reload.'};
 const answered=()=>state.answers.filter(a=>a!==null).length;
 const missed=i=>state.answers[i]!==items[i].correctIndex;
 const fmt=seconds=>{seconds=Math.max(0,Math.ceil(seconds));return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')};
 function scopeUpdate(){
  const f=R.forms.find(f=>f.number===Number($('form').value));addOptions($('passage'),f.passages.map((p,i)=>[i,'Passage '+(i+1)+' — '+p.title]));
  $('passage-label').hidden=$('scope').value!=='passage';
 }
 $('form').onchange=scopeUpdate;$('scope').onchange=scopeUpdate;scopeUpdate();
 function history(){
  const list=get(H,[]);$('history').replaceChildren();
  if(!Array.isArray(list)||!list.length){$('history').append(el('span','No completed attempts yet.'));return}
  list.slice(0,6).forEach(h=>$('history').append(el('span','Exam '+h.formNumber+' · '+h.scope+' · '+h.score+'/'+h.total+' · '+new Date(h.at).toLocaleDateString())));
 }
 function setup(){
  active='setup';show('setup');$('start').disabled=false;history();
  $('resume').hidden=!state;$('resume').textContent=state?.submitted?'View latest result':'Resume Exam '+state?.formNumber;
  $('status').textContent=state&&!state.submitted?'Saved attempt: '+answered()+'/'+items.length+' answered. The timer continues while away.':'Choose an exam and practice mode.';
 }
 function newAttempt(){
  if(state&&!state.submitted&&!confirm('Replace your unfinished practice attempt?'))return;
  const formNumber=Number($('form').value),scope=$('scope').value,passageIndex=Number($('passage').value),timed=$('timing').value==='timed',tutor=$('feedback-mode').value==='tutor';
  state={revision:R.revision,formNumber,scope,passageIndex,timed,tutor,started:Date.now(),position:0,submitted:false,flags:[],highlights:{}};
  items=selectedQuestions(state);state.answers=items.map(()=>null);state.eliminated=items.map(()=>[]);
  state.duration=scope==='full'?95*60:Math.ceil(items.length*95/59)*60;state.deadline=state.started+state.duration*1000;
  save();openWorkspace();
 }
 function openWorkspace(){active='workspace';lastPass=undefined;highlight=false;strike=false;show('workspace');render();tick()}
 function record(){
  const score=items.filter((q,i)=>!missed(i)).length,stats={};
  items.forEach((q,i)=>{const key=R.disciplineNames[q.discipline];const s=stats[key]??(stats[key]=[0,0]);s[1]++;if(!missed(i))s[0]++});
  const legacy=get('tichor-cp-history',[]);put('tichor-cp-history',[...(Array.isArray(legacy)?legacy:[]),{at:state.finished,score,total:items.length,stats}].slice(-100));
  const arr=get(H,[]);put(H,[{at:state.finished,formNumber:state.formNumber,scope:state.scope,score,total:items.length},...(Array.isArray(arr)?arr:[])].slice(0,30));
 }
 function finish(expired){
  if(!state||state.submitted)return;state.submitted=true;state.finished=expired?state.deadline:Date.now();save();record();
  if(active==='workspace')results();else setup();
 }
 function tick(){
  if(!state)return;
  if(!state.submitted&&state.timed&&Date.now()>=state.deadline){finish(true);return}
  if(active!=='workspace')return;
  const remaining=(state.deadline-Date.now())/1000;
  $('clock').textContent=state.submitted?'Review':state.timed?fmt(remaining):'Untimed';
  $('clock').dataset.warning=String(!state.submitted&&state.timed&&remaining<300);
 }
 function drawText(q){
  const node=$('reading-text');node.replaceChildren();const text=q.passageText||'This is an independent question. No passage is required.';
  if(q.passageIndex===null){node.textContent=text;return}
  let pos=0;const ranges=state.highlights[q.passageIndex]||[];
  for(const [a,b] of ranges){if(a<pos||b>text.length||b<=a)continue;node.append(document.createTextNode(text.slice(pos,a)),el('mark',text.slice(a,b)));pos=b}
  node.append(document.createTextNode(text.slice(pos)));
 }
 function capture(){
  if(!highlight||!state||state.submitted||active!=='workspace')return;
  const q=items[state.position],node=$('reading-text'),sel=window.getSelection();
  if(q.passageIndex===null||!sel||!sel.rangeCount||sel.isCollapsed)return;
  const range=sel.getRangeAt(0);
  if(!node.contains(range.startContainer)||!node.contains(range.endContainer))return;
  const pre=document.createRange();pre.selectNodeContents(node);pre.setEnd(range.startContainer,range.startOffset);
  const a=pre.toString().length,b=a+range.toString().length;if(b<=a||b>q.passageText.length)return;
  const ranges=[...(state.highlights[q.passageIndex]||[]),[a,b]].sort((x,y)=>x[0]-y[0]);const merged=[];
  ranges.forEach(r=>{const last=merged.at(-1);if(last&&r[0]<=last[1])last[1]=Math.max(last[1],r[1]);else merged.push(r.slice())});
  state.highlights[q.passageIndex]=merged;sel.removeAllRanges();drawText(q);save();
 }
 $('reading-text').addEventListener('pointerup',capture);$('reading-text').addEventListener('keyup',capture);
 $('highlight').onclick=()=>{highlight=!highlight;$('highlight').setAttribute('aria-pressed',String(highlight))};
 $('clear-highlight').onclick=()=>{const q=items[state.position];if(q.passageIndex!==null){delete state.highlights[q.passageIndex];drawText(q);save()}};
 $('strike').onclick=()=>{strike=!strike;$('strike').setAttribute('aria-pressed',String(strike))};
 $('periodic').onclick=()=>V.openPeriodicTable();
 $('flag').onclick=()=>{const i=state.position;state.flags=state.flags.includes(i)?state.flags.filter(x=>x!==i):[...state.flags,i];save();render()};
 function render(){
  const i=state.position,q=items[i],review=state.submitted,revealed=review||(state.tutor&&state.answers[i]!==null);
  $('title').textContent='Exam '+state.formNumber+' · '+(review?'Review':state.scope==='full'?'Full section':state.scope==='discrete'?'Independent questions':'Passage practice');
  $('question-status').textContent='Question '+(i+1)+' of '+items.length;
  $('progress-bar').style.width=(answered()/items.length*100)+'%';
  if(lastPass!==q.passageIndex){$('reading-title').textContent=q.passageTitle?'Passage '+(q.passageIndex+1)+' — '+q.passageTitle:'Independent question';drawText(q);V.renderFigures($('figures'),q.figures);$('reading').scrollTop=0;lastPass=q.passageIndex}
  $('question-context').textContent=q.passageIndex===null?'Discrete question':'Based on the passage';
  $('prompt').textContent=q.prompt;$('choices').replaceChildren();
  q.options.forEach((opt,k)=>{
   const button=el('button',undefined,'cp-choice');button.type='button';button.append(el('span','ABCD'[k]+'.','cp-choice-letter'),el('span',opt));button.classList.toggle('selected',state.answers[i]===k);button.classList.toggle('eliminated',state.eliminated[i].includes(k));
   button.setAttribute('aria-pressed',String(state.answers[i]===k));button.disabled=revealed;
   if(revealed){button.classList.toggle('correct',k===q.correctIndex);button.classList.toggle('wrong',state.answers[i]===k&&k!==q.correctIndex)}
   button.onclick=()=>{if(strike){const a=state.eliminated[i];state.eliminated[i]=a.includes(k)?a.filter(x=>x!==k):[...a,k];if(state.eliminated[i].includes(k)&&state.answers[i]===k)state.answers[i]=null}else{state.answers[i]=k;state.eliminated[i]=state.eliminated[i].filter(x=>x!==k)}save();render()};$('choices').append(button)
  });
  $('feedback').hidden=!revealed;$('feedback').replaceChildren();
  if(revealed){
   $('feedback').append(el('h4',(state.answers[i]===null?'Skipped':missed(i)?'Incorrect':'Correct')+' · Answer '+ 'ABCD'[q.correctIndex]),el('p',q.explanation),el('p',R.disciplineNames[q.discipline]+' · '+q.category+' · Skill '+q.skill));
   const ul=el('ul');q.rationales.forEach((r,k)=>ul.append(el('li','ABCD'[k]+'. '+(k===q.correctIndex?'Correct — ':'Incorrect — ')+r)));$('feedback').append(ul);
  }
  $('highlight').disabled=review||q.passageIndex===null;$('clear-highlight').disabled=review||q.passageIndex===null;$('strike').disabled=review;$('flag').disabled=review;
  $('highlight').setAttribute('aria-pressed',String(highlight&&!review));$('strike').setAttribute('aria-pressed',String(strike&&!review));$('flag').setAttribute('aria-pressed',String(state.flags.includes(i)));$('flag').textContent=state.flags.includes(i)?'Unflag question':'Flag question';
  $('nav-summary').textContent='Question navigator · '+answered()+'/'+items.length+' answered · '+state.flags.length+' flagged';$('nav').replaceChildren();
  items.forEach((_,k)=>{if(review&&reviewMissed&&!missed(k))return;const b=el('button',String(k+1));b.classList.toggle('answered',state.answers[k]!==null);b.classList.toggle('current',k===i);b.classList.toggle('flagged',state.flags.includes(k));b.classList.toggle('missed',review&&missed(k));b.setAttribute('aria-label','Question '+(k+1)+(state.flags.includes(k)?', flagged':'')+(state.answers[k]!==null?', answered':', unanswered'));if(k===i)b.setAttribute('aria-current','step');b.onclick=()=>jump(k);$('nav').append(b)});
  $('prev').disabled=neighbor(-1)===-1;$('next').disabled=neighbor(1)===-1;$('submit').hidden=review;$('back').textContent=review?'Return to results':'Save & return';tick();
 }
 function neighbor(dir){for(let j=state.position+dir;j>=0&&j<items.length;j+=dir)if(!state.submitted||!reviewMissed||missed(j))return j;return -1}
 function jump(j){if(j<0||j>=items.length)return;state.position=j;save();render();$('q-pane').scrollTop=0;$('prompt').focus({preventScroll:true})}
 $('prev').onclick=()=>jump(neighbor(-1));$('next').onclick=()=>jump(neighbor(1));
 $('submit').onclick=()=>{const n=items.length-answered();if(confirm(n?'Submit with '+n+' unanswered questions?':'Submit this section?'))finish(false)};
 $('back').onclick=()=>{if(state.submitted)results();else{save();setup()}};
 function results(){
  active='results';show('results');const score=items.filter((_,i)=>!missed(i)).length;
  $('score-title').textContent='Exam '+state.formNumber+' · '+score+'/'+items.length+' ('+Math.round(score/items.length*100)+'%)';
  $('score-detail').textContent='Raw practice score · '+answered()+' answered · Time used '+fmt((state.finished-state.started)/1000)+'. This is not a scaled MCAT score.';
  $('breakdown').replaceChildren();
  [['Discipline','discipline',R.disciplineNames],['Foundational content','category',R.categoryNames],['Reasoning skill','skill',R.skillNames]].forEach(([title,key,names])=>{
   const block=el('div',undefined,'cp-outcomes');block.append(el('h3',title));
   Object.entries(names).forEach(([k,name])=>{const ids=items.map((q,i)=>String(q[key])===k?i:-1).filter(i=>i!==-1);if(!ids.length)return;const n=ids.filter(i=>!missed(i)).length;const row=el('div',undefined,'cp-outcome'),meter=el('div',undefined,'cp-meter'),bar=el('i');bar.style.width=(n/ids.length*100)+'%';meter.append(bar);row.append(el('span',name),el('strong',n+'/'+ids.length),meter);block.append(row)});$('breakdown').append(block)
  });
  $('review-missed').disabled=score===items.length;
 }
 $('review-all').onclick=()=>{reviewMissed=false;state.position=0;openWorkspace()};
 $('review-missed').onclick=()=>{reviewMissed=true;state.position=items.findIndex((_,i)=>missed(i));if(state.position>=0)openWorkspace()};
 $('new').onclick=setup;$('start').onclick=newAttempt;$('resume').onclick=()=>{reviewMissed=false;if(state?.submitted)results();else if(state)openWorkspace()};
 setup();tick();setInterval(tick,1000);document.addEventListener('visibilitychange',tick);
})();
