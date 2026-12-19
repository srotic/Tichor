'use strict';
(function(root){
 const ns='http://www.w3.org/2000/svg';
 const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);if(cls)e.className=cls;return e};
 const svg=(tag,attrs,text)=>{const e=document.createElementNS(ns,tag);Object.entries(attrs||{}).forEach(([k,v])=>e.setAttribute(k,String(v)));if(text!==undefined)e.textContent=String(text);return e};
 const fmt=n=>{if(n===0)return '0';if(Math.abs(n)>=10000||Math.abs(n)<.001)return n.toExponential(1);return String(Number(n.toPrecision(4)))};
 const colors=['#14646b','#9a4429','#65569a','#315b95','#7d6b15','#75546d','#244b31','#5b5351','#975467'];
 const dashes=['','6 4','2 4','11 4','3 6','8 3 2 3'];
 function table(f){
  const wrap=make('div',undefined,'cp-table-scroll'),t=make('table',undefined,'cp-data-table'),head=make('thead'),hr=make('tr');
  for(const h of f.headers){const th=make('th',h);th.scope='col';hr.append(th)}head.append(hr);t.append(head);
  const body=make('tbody');for(const row of f.rows){const tr=make('tr');row.forEach((v,i)=>{const cell=make(i?'td':'th',v);if(!i)cell.scope='row';tr.append(cell)});body.append(tr)}t.append(body);wrap.append(t);return wrap;
 }
 function chart(f){
  const line=f.kind==='line',rows=line?[...f.rows].sort((a,b)=>a[0]-b[0]):f.rows,cols=f.headers.length-1;
  const W=690,H=365,L=88,R=665,T=20,B=280;
  const all=rows.flatMap(r=>r.slice(1));let min=Math.min(0,...all),max=Math.max(0,...all);
  if(min===max)max=min+1;const pad=(max-min)*.07;max+=pad;if(min<0)min-=pad;
  const y=v=>B-(v-min)/(max-min)*(B-T);
  const xs=rows.map(r=>r[0]),xMin=line?Math.min(...xs):0,xMax=line?Math.max(...xs):rows.length;
  const x=v=>L+(v-xMin)/(xMax-xMin||1)*(R-L);
  const g=svg('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':f.caption+'; exact measurements are available below'});
  const add=(tag,attrs,text)=>{const el=svg(tag,attrs,text);g.append(el);return el};
  add('rect',{width:W,height:H,fill:'#fff'});
  for(let i=0;i<=5;i++){const v=min+(max-min)*i/5,Y=y(v);add('line',{x1:L,y1:Y,x2:R,y2:Y,stroke:'#dce2e5'});add('text',{x:L-9,y:Y+4,'text-anchor':'end','font-size':12,fill:'#26343d'},fmt(v))}
  const zero=y(0);add('line',{x1:L,y1:T,x2:L,y2:B,stroke:'#31404b','stroke-width':1.5});add('line',{x1:L,y1:zero,x2:R,y2:zero,stroke:'#31404b','stroke-width':1.3});
  if(line){
   rows.forEach((row,i)=>{if(rows.length>8&&i%2&&i!==rows.length-1)return;const X=x(row[0]);add('line',{x1:X,y1:B,x2:X,y2:B+5,stroke:'#31404b'});add('text',{x:X,y:B+20,'font-size':11,'text-anchor':'middle',fill:'#26343d'},fmt(row[0]))});
   for(let j=1;j<=cols;j++){
    const color=colors[(j-1)%colors.length],points=rows.map(r=>x(r[0])+','+y(r[j])).join(' ');
    add('polyline',{points,stroke:color,'stroke-width':2.7,fill:'none','stroke-dasharray':dashes[(j-1)%dashes.length]});
    rows.forEach(r=>{const xx=x(r[0]),yy=y(r[j]);if(j%2===0)add('rect',{x:xx-3.6,y:yy-3.6,width:7.2,height:7.2,fill:color});else add('circle',{cx:xx,cy:yy,r:3.6,fill:color})});
   }
  }else{
   const group=(R-L)/rows.length,w=group*.72/cols;
   rows.forEach((row,i)=>{const cx=x(i+.5);row.slice(1).forEach((v,j)=>{const yy=y(v),x0=cx-group*.36+j*w;add('rect',{x:x0,y:Math.min(yy,zero),width:Math.max(1,w-2),height:Math.max(.4,Math.abs(zero-yy)),fill:colors[j%colors.length]})});add('text',{x:cx,y:B+20,'font-size':12,'text-anchor':'middle',fill:'#26343d'},String(i+1))});
  }
  add('text',{x:(L+R)/2,y:B+50,'font-size':13,'text-anchor':'middle',fill:'#26343d'},line?f.headers[0]:f.headers[0]+' (numbered in data table)');
  const ylabel=cols===1?f.headers[1]:'Measurement (units in legend)';
  add('text',{x:18,y:(T+B)/2,transform:'rotate(-90 18 '+((T+B)/2)+')','font-size':12,'text-anchor':'middle',fill:'#26343d'},ylabel.length>55?ylabel.slice(0,52)+'…':ylabel);
  const legend=make('div',undefined,'cp-chart-legend');
  f.headers.slice(1).forEach((h,j)=>{const item=make('span'),sample=make('i');sample.style.borderColor=colors[j%colors.length];if(line&&j%2)sample.style.borderTopStyle='dashed';item.append(sample,document.createTextNode(h));legend.append(item)});
  const container=make('div',undefined,'cp-chart');container.append(g,legend);return container;
 }
 function diagram(f){
  const W=690,H=380,g=svg('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':f.caption});
  const add=(tag,attrs,text)=>{const e=svg(tag,attrs,text);g.append(e);return e},coords=n=>[65+n.x*5.6,45+n.y*2.9];
  add('rect',{width:W,height:H,fill:'#fff'});
  const nodes=new Map(f.nodes.map(n=>[n.id,n]));
  f.edges.forEach(e=>{
   const [x1,y1]=coords(nodes.get(e.from)),[x2,y2]=coords(nodes.get(e.to));
   const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
   const a=[x1+ux*23,y1+uy*23],b=[x2-ux*23,y2-uy*23];
   add('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:'#425665','stroke-width':2.4});
   if(e.label)add('text',{x:(x1+x2)/2+uy*11,y:(y1+y2)/2-ux*11,'font-size':12,'text-anchor':'middle',fill:'#354654','paint-order':'stroke','stroke':'white','stroke-width':3},e.label);
  });
  f.nodes.forEach(n=>{const [x,y]=coords(n),words=String(n.label).split(/\s+/);let lines=[],current='';words.forEach(w=>{if(current&&current.length+w.length>19){lines.push(current);current=w}else current+=(current?' ':'')+w});if(current)lines.push(current);const width=Math.min(178,Math.max(52,Math.max(...lines.map(s=>s.length))*7+16)),height=Math.max(33,lines.length*16+12);add('rect',{x:x-width/2,y:y-height/2,width,height,rx:7,fill:'#eaf3f4',stroke:'#45616d'});lines.forEach((s,i)=>add('text',{x,y:y+(i-(lines.length-1)/2)*16+4,'font-size':12,'text-anchor':'middle',fill:'#182f3c'},s))});
  const details=make('details',undefined,'cp-exact-data'),sum=make('summary','Diagram relationships');details.append(sum);const ul=make('ul');f.edges.forEach(e=>ul.append(make('li',nodes.get(e.from).label+' — '+(e.label?e.label+' — ':'')+nodes.get(e.to).label)));details.append(ul);
  const wrap=make('div',undefined,'cp-chart');wrap.append(g,details);return wrap;
 }
 function renderFigures(parent,figures){
  parent.replaceChildren();
  for(const f of figures||[]){
   const block=make('figure',undefined,'cp-figure'),cap=make('figcaption',f.caption);
   block.append(cap);
   if(f.kind==='table')block.append(table(f));
   else if(f.kind==='diagram')block.append(diagram(f));
   else{block.append(chart(f));const exact=make('details',undefined,'cp-exact-data');exact.append(make('summary','Exact measurements'),table(f));if(f.kind==='bar'){exact.open=true;const th=exact.querySelector('tbody');Array.from(th.rows).forEach((tr,i)=>{tr.cells[0].textContent=(i+1)+'. '+tr.cells[0].textContent})}block.append(exact)}
   parent.append(block);
  }
 }
 // Atomic numbers follow the element sequence. Approximate conventional atomic masses,
 // rounded for educational arithmetic; a dash denotes no standard atomic weight.
 const atoms='H 1.008|He 4.003|Li 6.94|Be 9.012|B 10.81|C 12.01|N 14.01|O 16.00|F 19.00|Ne 20.18|Na 22.99|Mg 24.31|Al 26.98|Si 28.09|P 30.97|S 32.06|Cl 35.45|Ar 39.95|K 39.10|Ca 40.08|Sc 44.96|Ti 47.87|V 50.94|Cr 52.00|Mn 54.94|Fe 55.85|Co 58.93|Ni 58.69|Cu 63.55|Zn 65.38|Ga 69.72|Ge 72.63|As 74.92|Se 78.97|Br 79.90|Kr 83.80|Rb 85.47|Sr 87.62|Y 88.91|Zr 91.22|Nb 92.91|Mo 95.95|Tc —|Ru 101.07|Rh 102.91|Pd 106.42|Ag 107.87|Cd 112.41|In 114.82|Sn 118.71|Sb 121.76|Te 127.60|I 126.90|Xe 131.29|Cs 132.91|Ba 137.33|La 138.91|Ce 140.12|Pr 140.91|Nd 144.24|Pm —|Sm 150.36|Eu 151.96|Gd 157.25|Tb 158.93|Dy 162.50|Ho 164.93|Er 167.26|Tm 168.93|Yb 173.05|Lu 174.97|Hf 178.49|Ta 180.95|W 183.84|Re 186.21|Os 190.23|Ir 192.22|Pt 195.08|Au 196.97|Hg 200.59|Tl 204.38|Pb 207.2|Bi 208.98|Po —|At —|Rn —|Fr —|Ra —|Ac —|Th 232.04|Pa 231.04|U 238.03|Np —|Pu —|Am —|Cm —|Bk —|Cf —|Es —|Fm —|Md —|No —|Lr —|Rf —|Db —|Sg —|Bh —|Hs —|Mt —|Ds —|Rg —|Cn —|Nh —|Fl —|Mc —|Lv —|Ts —|Og —'.split('|').map((s,i)=>{const [symbol,mass]=s.split(' ');return {z:i+1,symbol,mass}});
 const atomMap=new Map(atoms.map(a=>[a.symbol,a]));
 const periods=[
  ['H',...Array(16).fill(''),'He'],
  ['Li','Be',...Array(10).fill(''),'B','C','N','O','F','Ne'],
  ['Na','Mg',...Array(10).fill(''),'Al','Si','P','S','Cl','Ar'],
  'K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr'.split(' '),
  'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe'.split(' '),
  'Cs Ba 57–71 Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn'.split(' '),
  'Fr Ra 89–103 Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' '),
  ['','','La','Ce','Pr','Nd','Pm','Sm','Eu','Gd','Tb','Dy','Ho','Er','Tm','Yb','Lu',''],
  ['','','Ac','Th','Pa','U','Np','Pu','Am','Cm','Bk','Cf','Es','Fm','Md','No','Lr','']
 ];
 let periodicDialog=null;
 function openPeriodicTable(){
  if(!periodicDialog){
   periodicDialog=make('dialog',undefined,'cp-periodic-dialog');periodicDialog.setAttribute('aria-labelledby','cp-periodic-title');
   const bar=make('div',undefined,'cp-periodic-toolbar'),h=make('h2','Periodic table');h.id='cp-periodic-title';const close=make('button','Close');close.type='button';close.onclick=()=>periodicDialog.close();bar.append(h,close);
   const scroll=make('div',undefined,'cp-periodic-scroll'),grid=make('div',undefined,'cp-periodic-grid');
   periods.forEach((row,ri)=>row.forEach((symbol,ci)=>{
    if(!symbol)return;const atom=atomMap.get(symbol),cell=make('div',undefined,'cp-element');cell.style.gridColumn=String(ci+1);cell.style.gridRow=String(ri+1);
    if(atom){cell.append(make('small',atom.z),make('strong',atom.symbol),make('small',atom.mass));cell.setAttribute('aria-label',atom.symbol+', atomic number '+atom.z+', atomic weight '+atom.mass)}else{cell.classList.add('cp-element-placeholder');cell.append(make('small',symbol));}
    grid.append(cell);
   }));
   scroll.append(grid);periodicDialog.append(bar,scroll,make('p','Atomic weights are rounded reference values (g/mol for molar mass); — indicates that no standard atomic weight is assigned. Isotope-specific masses are supplied in the question when needed.'));document.body.append(periodicDialog)
  }
  if(!periodicDialog.open)periodicDialog.showModal();
 }
 root.TichorCPVisuals={renderFigures,openPeriodicTable};
})(window);
