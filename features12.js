/* SM App: graph downloads (PNG and PDF), Download PDF on every list screen,
   graphs for almost every screen, learner and class statistics,
   dashboard graphs, statement check graphs and master list (directory) graphs. */

var XMON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function xAvg(a){return a.length?a.reduce(function(s,x){return s+x},0)/a.length:0}
function xR1(v){return Math.round((Number(v)||0)*10)/10}
function xSchoolLabel(){return SCHOOL?(lab('Schools',SCHOOL)||'School'):'All schools'}
function xGroup(rows,keyFn){var m={};rows.forEach(function(r){var k=keyFn(r);(m[k]=m[k]||[]).push(r)});return m}
function xSpaced(t){return String(t).replace(/([a-z])([A-Z])/g,'$1 $2')}

/* ---------- 1. download a graph as PNG, or all graphs as a PDF ---------- */
function xLegendItems(sp){
 if(sp.type==='donut')return sp.labels.map(function(l,i){return{name:l,color:XPAL[i%XPAL.length]}});
 if(sp.series.length>1)return sp.series.map(function(s,i){return{name:s.name,color:s.color||XPAL[i%XPAL.length]}});
 return[]}
function xChartPng(spec,title){
 return new Promise(function(res,rej){
  var box=document.createElement('div');box.innerHTML=xSvg(spec);var svg=box.querySelector('svg');
  if(!svg)return rej(new Error('Nothing to draw'));
  var cs=getComputedStyle(document.documentElement),tx=(cs.getPropertyValue('--tx')||'#16233b').trim(),bd=(cs.getPropertyValue('--bd')||'#d0d9ea').trim();
  var vb0=svg.getAttribute('viewBox').split(/\s+/).map(Number);svg.setAttribute('width',vb0[2]);svg.setAttribute('height',vb0[3]);svg.removeAttribute('style');var s=new XMLSerializer().serializeToString(svg).replace(/var\(--tx\)/g,tx).replace(/var\(--bd\)/g,bd).replace(/currentColor/g,tx);
  if(s.indexOf('xmlns=')<0)s=s.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
  var vb=svg.getAttribute('viewBox').split(/\s+/).map(Number),w=vb[2],h=vb[3],k=3,items=xLegendItems(spec),pad=14,top=34;
  var c=document.createElement('canvas'),g=c.getContext('2d');
  var lines=[],cur=[],cw=0;g.font='12px sans-serif';
  items.forEach(function(it){var iw=g.measureText(it.name).width+26;if(cw+iw>w-pad*2&&cur.length){lines.push(cur);cur=[];cw=0}cur.push(it);cw+=iw});if(cur.length)lines.push(cur);
  var totalH=top+h+lines.length*20+pad;
  c.width=(w+pad*2)*k;c.height=totalH*k;g.scale(k,k);g.fillStyle='#ffffff';g.fillRect(0,0,w+pad*2,totalH);
  g.fillStyle='#16233b';g.font='bold 15px sans-serif';g.fillText(String(title||'').slice(0,70),pad,22);
  var img=new Image();
  img.onload=function(){
   g.drawImage(img,pad,top,w,h);g.font='12px sans-serif';
   lines.forEach(function(ln,li){var x=pad;ln.forEach(function(it){g.fillStyle=it.color;g.fillRect(x,top+h+li*20+4,10,10);g.fillStyle='#16233b';g.fillText(it.name,x+14,top+h+li*20+13);x+=g.measureText(it.name).width+26})});
   res({url:c.toDataURL('image/png'),w:w+pad*2,h:totalH})};
  img.onerror=function(){rej(new Error('Could not draw the graph'))};
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)})}
function xSave(url,name){var a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove()}
function xFile(t){return String(t||'graph').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,50)||'graph'}
async function xGraphPng(){
 try{var c=XCM.charts[XCM.i];if(!c)return;var p=await xChartPng(c.spec,c.name);xSave(p.url,xFile(c.name)+'.png')}catch(e){toast(e.message)}}
async function xGraphPdf(){
 try{
  toast('Building the PDF...');await loadScript(LIB.jspdf);
  var doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'}),title=document.getElementById('cmt').textContent,W=190,first=true;
  for(var i=0;i<XCM.charts.length;i++){
   var c=XCM.charts[i];if(!c.spec.labels.length)continue;
   if(!first)doc.addPage();first=false;var y=16;
   xLogoPdf(doc,184,8,16);doc.setFont('helvetica','bold');doc.setFontSize(15);doc.text(String(title),10,y);y+=7;
   doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text(xSchoolLabel()+'   '+new Date().toISOString().slice(0,10),10,y);y+=6;
   var p=await xChartPng(c.spec,c.name),ih=W*p.h/p.w;if(ih>150)ih=150;
   doc.addImage(p.url,'PNG',10,y,ih*p.w/p.h>W?W:ih*p.w/p.h,ih);y+=ih+6;
   var sp=c.spec,u=sp.unit||'';doc.setFontSize(9);doc.setFont('helvetica','bold');
   doc.text(String(sp.cat||'Item'),10,y);sp.series.forEach(function(s,si){doc.text(String(s.name).slice(0,16),80+si*34,y)});y+=5;doc.setFont('helvetica','normal');
   sp.labels.forEach(function(l,li){if(y>282){doc.addPage();y=16}doc.text(String(l).slice(0,40),10,y);sp.series.forEach(function(s,si){doc.text(xFmt(s.values[li],u),80+si*34,y)});y+=4.6})}
  doc.save(xFile(title)+'.pdf')}catch(e){toast(e.message)}}
(function(){
 var lph=document.querySelector('#cm .lph');if(!lph)return;
 var pr=[].filter.call(lph.querySelectorAll('button'),function(b){return b.textContent==='Print'})[0];
 var h='<button onclick="xGraphPng()">Download PNG</button><button onclick="xGraphPdf()">Download PDF</button>';
 if(pr)pr.insertAdjacentHTML('beforebegin',h);else lph.insertAdjacentHTML('beforeend',h)})();

/* ---------- 2. Print and Download PDF on every list screen ---------- */
function xCell(td){
 var cl=td.cloneNode(true),os=td.querySelectorAll('select'),cs=cl.querySelectorAll('select');
 for(var i=0;i<cs.length;i++){var o=os[i].options[os[i].selectedIndex];cs[i].replaceWith(document.createTextNode(o?o.text:''))}
 [].forEach.call(cl.querySelectorAll('input'),function(x){x.replaceWith(document.createTextNode(x.type==='checkbox'?(x.checked?'Yes':''):x.value))});
 return(cl.textContent||'').replace(/\s+/g,' ').trim()}
function xPageSections(){
 var main=document.getElementById('main'),out=[];
 [].forEach.call(main.querySelectorAll('table'),function(t){
  var head=[].map.call(t.querySelectorAll('thead th'),function(th){return th.textContent.replace(/\s+/g,' ').trim()});
  var rows=[].filter.call(t.querySelectorAll('tbody tr'),function(r){return r.style.display!=='none'}).slice(0,5000).map(function(r){return[].map.call(r.children,xCell)});
  if(!head.length||!rows.length)return;
  var btnCols=head.map(function(h,i){return rows.every(function(r){return r[i]===''||/^(open profile|open|view|edit|delete|profile|remove|activate|details|more info)$/i.test(r[i])})});
  var keep=head.map(function(h,i){return!btnCols[i]});
  var sec=t.closest('.sec'),hd=(sec&&sec.querySelector('h4,h3'))||(function(){var p=t.closest('.tw')||t;var n=p.previousElementSibling;while(n&&!/^H[2-4]$/.test(n.tagName))n=n.previousElementSibling;return n})();
  out.push({heading:hd?hd.textContent.trim():'',head:head.filter(function(h,i){return keep[i]}),rows:rows.map(function(r){return r.filter(function(c,i){return keep[i]})})})});
 return out}
async function xPdfDownload(title,sections){
 await loadScript(LIB.jspdf);
 var wide=sections.some(function(s){return s.head.length>6}),doc=new window.jspdf.jsPDF({unit:'mm',format:'a4',orientation:wide?'l':'p'});
 var pw=doc.internal.pageSize.getWidth(),ph=doc.internal.pageSize.getHeight(),m=10,y=m+4;
 xLogoPdf(doc,pw-m-16,6,16);doc.setFont('helvetica','bold');doc.setFontSize(14);doc.text(String(title),m,y);y+=6;
 doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text(xSchoolLabel()+'   Printed '+new Date().toISOString().slice(0,10),m,y);y+=7;
 sections.forEach(function(s,si){
  if(s.heading&&s.heading!==title){if(y>ph-30){doc.addPage();y=m+4}doc.setFont('helvetica','bold');doc.setFontSize(11);doc.text(s.heading,m,y);y+=6}
  var n=s.head.length,usable=pw-2*m,wt=s.head.map(function(h,i){var mx=h.length;s.rows.slice(0,60).forEach(function(r){mx=Math.max(mx,Math.min(String(r[i]).length,28))});return Math.max(mx,5)}),tw=wt.reduce(function(a,b){return a+b},0),cw=wt.map(function(x){return usable*x/tw});
  doc.setFontSize(8);
  var drawHead=function(){doc.setFillColor(31,95,191);doc.rect(m,y-4,usable,6,'F');doc.setTextColor(255);doc.setFont('helvetica','bold');var x=m;s.head.forEach(function(h,i){doc.text(doc.splitTextToSize(h,cw[i]-2)[0]||'',x+1,y);x+=cw[i]});doc.setTextColor(0);doc.setFont('helvetica','normal');y+=6};
  drawHead();
  s.rows.forEach(function(r,ri){
   var lines=r.map(function(c,i){return doc.splitTextToSize(String(c),cw[i]-2)}),h=Math.max.apply(null,lines.map(function(l){return l.length}))*3.6+1.6;
   if(y+h>ph-m-4){doc.addPage();y=m+4;drawHead()}
   if(ri%2){doc.setFillColor(238,243,252);doc.rect(m,y-3.6,usable,h,'F')}
   var x=m;lines.forEach(function(l,i){doc.text(l,x+1,y);x+=cw[i]});y+=h});
  y+=6});
 var pages=doc.internal.getNumberOfPages();
 for(var p=1;p<=pages;p++){doc.setPage(p);doc.setFontSize(8);doc.text('Page '+p+' of '+pages,pw-m-18,ph-5)}
 doc.save(xFile(title)+'.pdf')}
async function xPdfPage(){
 try{var main=document.getElementById('main'),h=main.querySelector('h2'),title=h?h.textContent.trim():'Report',S=xPageSections();
  if(!S.length)return toast('No table to download on this screen');toast('Building the PDF...');await xPdfDownload(title,S)}catch(e){toast(e.message)}}
var _tt=null;
function xTools(){
 var main=document.getElementById('main');if(!main||main.querySelector('.xtools'))return;
 var rows=main.querySelectorAll('table tbody tr').length;if(rows<2)return;
 var txt=[].map.call(main.querySelectorAll('button'),function(b){return b.textContent.trim().toLowerCase()});
 var h=(txt.indexOf('print')<0?'<button class="s noprint xtools" onclick="window.print()">Print</button>':'')+'<button class="s noprint xtools" onclick="xPdfPage()">Download PDF</button>';
 var bar=main.querySelector('.bar');
 if(bar)bar.insertAdjacentHTML('beforeend',h);else{var t=main.querySelector('h2');if(t)t.insertAdjacentHTML('afterend','<div class="bar">'+h+'</div>')}}
if(document.getElementById('main'))new MutationObserver(function(){clearTimeout(_tt);_tt=setTimeout(xTools,200)}).observe(document.getElementById('main'),{childList:true,subtree:true});

/* ---------- 3. graphs for (almost) every table screen ---------- */
function xFieldDefs(t){
 var s=String(T[t]||''),out=[],d=0,cur='';
 for(var i=0;i<=s.length;i++){var ch=s[i];if(ch==='(')d++;if(ch===')')d--;if((ch===','&&!d)||i===s.length){if(cur.trim()){var p=cur.split(':');out.push({k:p[0].trim(),ty:(p.slice(1).join(':')||'text').trim()})}cur=''}else cur+=ch}
 return out}
async function xAutoGraph(t){
 var fs=xFieldDefs(t),refOK={Classes:1,Subjects:1,Staff:1,Houses:1,Assets:1,Schools:1,FeedingMenu:1,Technicians:1,Budgets:1,BudgetLines:1,FeeStructures:1};
 var refs=fs.filter(function(f){var m=/^ref\((\w+)\)$/.exec(f.ty);return m&&refOK[m[1]]&&f.k!=='schoolId'}).slice(0,2),sels=fs.filter(function(f){return/^sel\(/.test(f.ty)}).slice(0,3),
  dates=fs.filter(function(f){return f.ty==='date'}),nums=fs.filter(function(f){return f.ty==='number'&&/amount|cost|hours|points|quantity|qty|price|total|balance|km|stock|days|minutes/i.test(f.k)});
 await xLoadAll([t].concat(refs.map(function(f){return/\((\w+)\)/.exec(f.ty)[1]})));
 var R=scoped(t),charts=[];if(!R.length)return{title:xSpaced(t),charts:[]};
 var count=function(keyFn,top){var m={};R.forEach(function(r){var k=keyFn(r);if(k===''||k==null)k='Not recorded';m[k]=(m[k]||0)+1});var ks=Object.keys(m).sort(function(a,b){return m[b]-m[a]}).slice(0,top||12);return{labels:ks,values:ks.map(function(k){return m[k]})}};
 sels.forEach(function(f){var c=count(function(r){return r[f.k]});if(c.labels.length>1||c.values[0])charts.push({name:'Records by '+xSpaced(f.k),spec:{type:c.labels.length<=6?'donut':'bar',cat:xSpaced(f.k),labels:c.labels,series:[{name:'Records',values:c.values}]}})});
 refs.forEach(function(f){var tb=/\((\w+)\)/.exec(f.ty)[1],c=count(function(r){return r[f.k]?lab(tb,r[f.k]):''},10);if(c.labels.length>1)charts.push({name:'Records by '+xSpaced(f.k.replace(/Id$/,'')),spec:{type:'bar',cat:xSpaced(f.k.replace(/Id$/,'')),labels:c.labels,series:[{name:'Records',values:c.values}]}})});
 if(dates.length){var dk=dates[0].k,mm={};R.forEach(function(r){var d=String(zD(r[dk])).slice(0,7);if(d.length===7)mm[d]=(mm[d]||0)+1});var mk=Object.keys(mm).sort().slice(-12);
  if(mk.length>1){charts.push({name:'Records per month',spec:{type:'bar',cat:'Month',labels:mk.map(function(x){return XMON[Number(x.slice(5))-1]+' '+x.slice(2,4)}),series:[{name:'Records',values:mk.map(function(x){return mm[x]})}]}});
   nums.slice(0,1).forEach(function(nf){var sm={};R.forEach(function(r){var d=String(zD(r[dk])).slice(0,7);if(d.length===7)sm[d]=(sm[d]||0)+(Number(r[nf.k])||0)});var cur=/amount|cost|price|balance|total/i.test(nf.k);charts.push({name:xSpaced(nf.k)+' per month',spec:{type:'line',cat:'Month',unit:cur?'R':'',labels:mk.map(function(x){return XMON[Number(x.slice(5))-1]+' '+x.slice(2,4)}),series:[{name:xSpaced(nf.k),values:mk.map(function(x){return Math.round(sm[x]||0)})}]}})})}}
 var grp=sels[0]||refs[0];
 if(grp)nums.slice(0,2).forEach(function(nf){var sm={},isRef=/^ref/.test(grp.ty),tb=isRef?/\((\w+)\)/.exec(grp.ty)[1]:'';R.forEach(function(r){var k=isRef?(r[grp.k]?lab(tb,r[grp.k]):'Not recorded'):(r[grp.k]||'Not recorded');sm[k]=(sm[k]||0)+(Number(r[nf.k])||0)});var ks=Object.keys(sm).sort(function(a,b){return sm[b]-sm[a]}).slice(0,10),cur=/amount|cost|price|balance|total/i.test(nf.k);
  if(ks.length>1)charts.push({name:xSpaced(nf.k)+' by '+xSpaced(grp.k.replace(/Id$/,'')),spec:{type:'bar',cat:xSpaced(grp.k.replace(/Id$/,'')),unit:cur?'R':'',labels:ks,series:[{name:xSpaced(nf.k),values:ks.map(function(k){return Math.round(sm[k])})}]}})});
 return{title:xSpaced(t),charts:charts}}
(function(){
 var skip={Users:1,LearnerSensitive:1,LearnerInfo:1,Houses:1,AuditLog:1};
 Object.keys(T).forEach(function(t){
  if(skip[t]||XGRAPH[t])return;
  var fs=xFieldDefs(t);if(!fs.some(function(f){return/^sel\(|^ref\((Classes|Subjects|Staff|Assets|FeedingMenu|Technicians|Budgets|BudgetLines|FeeStructures)\)$|^date$/.test(f.ty)}))return;
  XGRAPH[t]=function(){return xAutoGraph(t)}})})();

/* ---------- 4. learner profile graphs ---------- */
async function lpGraphs(){
 try{
  toast('Preparing graphs...');
  await xLoadAll(['Reports','Subjects','Attendance','Merits','Incidents','Learners']);
  var l=YP.P.l,y=xYear(),peers={};DB.Learners.forEach(function(x){if(x.classId===l.classId)peers[x.id]=1});
  var R=DB.Reports.filter(function(r){return String(r.year)===y&&r.termMark!==''&&!isNaN(Number(r.termMark))}),mine=R.filter(function(r){return r.learnerId===l.id}),cls=R.filter(function(r){return peers[r.learnerId]}),charts=[];
  var terms=Object.keys(xGroup(mine,function(r){return r.term})).sort(),last=terms[terms.length-1];
  if(last){
   var cur=mine.filter(function(r){return String(r.term)===last}),sn=function(r){return lab('Subjects',r.subjectId)||r.subjectId};
   charts.push({name:'Marks by subject, term '+last,note:'Learner mark against the class average for the same subject and term.',spec:{type:'bar',cat:'Subject',unit:'%',max:100,labels:cur.map(sn),series:[
    {name:xName(l),values:cur.map(function(r){return xR1(r.termMark)})},
    {name:'Class average',values:cur.map(function(r){return xR1(xAvg(cls.filter(function(c){return String(c.term)===last&&c.subjectId===r.subjectId}).map(function(c){return Number(c.termMark)})))})}]}});
   charts.push({name:'Achievement level by subject',spec:{type:'bar',cat:'Subject',max:7,labels:cur.map(sn),series:[{name:'Level (1 to 7)',values:cur.map(function(r){return Number(r.level)||0})}]}})}
  if(terms.length){
   charts.push({name:'Average per term compared with the class',spec:{type:'line',cat:'Term',unit:'%',max:100,labels:terms.map(function(t){return'Term '+t}),series:[
    {name:xName(l),values:terms.map(function(t){return xR1(xAvg(mine.filter(function(r){return String(r.term)===t}).map(function(r){return Number(r.termMark)})))})},
    {name:'Class average',values:terms.map(function(t){return xR1(xAvg(cls.filter(function(r){return String(r.term)===t}).map(function(r){return Number(r.termMark)})))})}]}})}
  var A=DB.Attendance.filter(function(a){return a.learnerId===l.id&&String(zD(a.date)).slice(0,4)===y});
  if(A.length){var sts=Object.keys(xGroup(A,function(a){return a.status||'Present'})).sort(),ms=Object.keys(xGroup(A,function(a){return String(zD(a.date)).slice(5,7)})).sort();
   charts.push({name:'Attendance by month',spec:{type:'stack',cat:'Month',labels:ms.map(function(m){return XMON[Number(m)-1]}),series:sts.map(function(s){return{name:s,values:ms.map(function(m){return A.filter(function(a){return(a.status||'Present')===s&&String(zD(a.date)).slice(5,7)===m}).length})}})}})}
  var M=DB.Merits.filter(function(m){return m.learnerId===l.id&&String(zD(m.date)).slice(0,4)===y}),I=DB.Incidents.filter(function(i){return i.learnerId===l.id&&String(zD(i.date)).slice(0,4)===y});
  if(M.length||I.length){var mo=['01','02','03','04','05','06','07','08','09','10','11','12'].filter(function(m){return M.concat(I).some(function(x){return String(zD(x.date)).slice(5,7)===m})});
   charts.push({name:'Behaviour: merit points and incidents',spec:{type:'bar',cat:'Month',labels:mo.map(function(m){return XMON[Number(m)-1]}),series:[
    {name:'Merit points',values:mo.map(function(m){return M.filter(function(x){return String(zD(x.date)).slice(5,7)===m}).reduce(function(s,x){return s+(Number(x.points)||0)},0)})},
    {name:'Incidents',values:mo.map(function(m){return I.filter(function(x){return String(zD(x.date)).slice(5,7)===m}).length})}]}})}
  if(!charts.length)return toast('No marks or attendance recorded for this learner yet');
  xGraphModal('Learner graphs: '+xName(l),charts)}catch(e){toast(e.message)}}
var _ypd12=yProfDraw;
yProfDraw=function(){
 _ypd12();
 try{var e=document.getElementById('pfe');if(e&&!document.getElementById('pfg')){e.insertAdjacentHTML('beforebegin','<button id="pfg" onclick="lpGraphs()">Graphs</button>')}}catch(x){}};

/* ---------- 5. class, grade and school statistics ---------- */
var CS={year:'',term:'',scope:''};
function csScope(l){var sc=CS.scope;if(!sc)return true;if(sc.indexOf('g:')===0)return String(l.grade)===sc.slice(2);if(sc.indexOf('c:')===0)return l.classId===sc.slice(2);return true}
function csData(){
 var lm={};scoped('Learners').forEach(function(l){lm[l.id]=l});
 var ok=function(r,allTerms){var l=lm[r.learnerId];return l&&csScope(l)&&String(r.year)===String(CS.year)&&(allTerms||!CS.term||String(r.term)===String(CS.term))&&r.termMark!==''&&r.termMark!==null&&!isNaN(Number(r.termMark))};
 return{lm:lm,R:DB.Reports.filter(function(r){return ok(r)}),Rall:DB.Reports.filter(function(r){return ok(r,true)})}}
function csStats(){
 var d=csData(),R=d.R,lm=d.lm,per=xGroup(R,function(r){return r.learnerId}),la=Object.keys(per).map(function(id){return{l:lm[id],avg:xAvg(per[id].map(function(r){return Number(r.termMark)}))}});
 var bySub=xGroup(R,function(r){return r.subjectId}),subs=Object.keys(bySub).map(function(id){var v=bySub[id].map(function(r){return Number(r.termMark)});return{name:lab('Subjects',id)||id,avg:xAvg(v),pass:100*v.filter(function(x){return x>=50}).length/v.length,n:v.length,m:xAvg(bySub[id].filter(function(r){return lm[r.learnerId].gender!=='Female'}).map(function(r){return Number(r.termMark)})),f:xAvg(bySub[id].filter(function(r){return lm[r.learnerId].gender==='Female'}).map(function(r){return Number(r.termMark)}))}}).sort(function(a,b){return a.name.localeCompare(b.name)});
 var byCls=xGroup(la,function(x){return x.l.classId}),cls=Object.keys(byCls).map(function(id){return{name:lab('Classes',id)||id,n:byCls[id].length,avg:xAvg(byCls[id].map(function(x){return x.avg})),pass:100*byCls[id].filter(function(x){return x.avg>=50}).length/byCls[id].length}}).sort(function(a,b){return a.name.localeCompare(b.name)});
 var lv=[1,2,3,4,5,6,7].map(function(k){return R.filter(function(r){return Number(r.level)===k}).length}),bySch=xGroup(la,function(x){return x.l.schoolId}),
  sch=Object.keys(bySch).map(function(id){return{name:lab('Schools',id)||id,n:bySch[id].length,avg:xAvg(bySch[id].map(function(x){return x.avg}))}}).sort(function(a,b){return b.avg-a.avg});
 var terms=['1','2','3','4'].map(function(t){var v=d.Rall.filter(function(r){return String(r.term)===t}).map(function(r){return Number(r.termMark)});return{t:t,avg:v.length?xAvg(v):null}}).filter(function(x){return x.avg!==null});
 return{learners:la.length,avg:xAvg(la.map(function(x){return x.avg})),pass:la.length?100*la.filter(function(x){return x.avg>=50}).length/la.length:0,subs:subs,cls:cls,lv:lv,sch:sch,terms:terms,la:la}}
async function csPage(){
 await xLoadAll(['Reports','Learners','Classes','Subjects','Schools']);
 var yrs=Object.keys(xGroup(DB.Reports,function(r){return r.year})).sort();if(!yrs.length)yrs=[xYear()];
 if(!CS.year||yrs.indexOf(String(CS.year))<0)CS.year=yrs.indexOf(xYear())>-1?xYear():yrs[yrs.length-1];
 var L=scoped('Learners'),grades=Object.keys(xGroup(L,function(l){return l.grade})).sort(function(a,b){return a-b}),
  sc=[['','Whole school']].concat(grades.map(function(g){return['g:'+g,'Grade '+g+' (all classes)']}),xSort(scoped('Classes'),'name').map(function(c){return['c:'+c.id,'Class '+c.name]}));
 $('#main').innerHTML='<h2>Class Statistics</h2><div class="note">Marks analysis from the term reports. Pick a year, term and class, a whole grade or the whole school.</div>'+
  '<div class="bar"><label>Year<select id="csy">'+opts(yrs.map(function(y){return[y,y]}),CS.year)+'</select></label><label>Term<select id="cst">'+opts([['','All terms'],['1','Term 1'],['2','Term 2'],['3','Term 3'],['4','Term 4']],CS.term)+'</select></label><label>Scope<select id="css">'+opts(sc,CS.scope)+'</select></label></div><div id="csb"></div>';
 ['csy','cst','css'].forEach(function(i){$('#'+i).onchange=function(){CS.year=$('#csy').value;CS.term=$('#cst').value;CS.scope=$('#css').value;csDraw()}});
 csDraw()}
function csDraw(){
 var S=csStats(),f=function(v){return xR1(v)+'%'};
 if(!S.learners){$('#csb').innerHTML='<div class="card">No term marks found for this selection. Capture marks and save to Reports first.</div>';return}
 $('#csb').innerHTML='<div class="sec"><b>'+S.learners+' learners</b><br>Average: <b>'+f(S.avg)+'</b><br>Pass rate (average of 50% or more): <b>'+f(S.pass)+'</b></div>'+
  '<div class="sec"><h4>Subjects</h4><div class="tw"><table><thead><tr><th>Subject</th><th>Average</th><th>Pass rate</th><th>Boys</th><th>Girls</th></tr></thead><tbody>'+S.subs.map(function(s){return'<tr><td>'+esc(s.name)+'</td><td><b>'+f(s.avg)+'</b></td><td>'+f(s.pass)+'</td><td>'+(isNaN(s.m)||!s.m?'-':f(s.m))+'</td><td>'+(isNaN(s.f)||!s.f?'-':f(s.f))+'</td></tr>'}).join('')+'</tbody></table></div></div>'+
  '<div class="sec"><h4>Classes</h4><div class="tw"><table><thead><tr><th>Class</th><th>Learners</th><th>Average</th><th>Pass rate</th></tr></thead><tbody>'+S.cls.map(function(c){return'<tr><td>'+esc(c.name)+'</td><td>'+c.n+'</td><td><b>'+f(c.avg)+'</b></td><td>'+f(c.pass)+'</td></tr>'}).join('')+'</tbody></table></div></div>'+
  (S.sch.length>1?'<div class="sec"><h4>Schools</h4><div class="tw"><table><thead><tr><th>School</th><th>Learners</th><th>Average</th></tr></thead><tbody>'+S.sch.map(function(c){return'<tr><td>'+esc(c.name)+'</td><td>'+c.n+'</td><td><b>'+f(c.avg)+'</b></td></tr>'}).join('')+'</tbody></table></div></div>':'')+
  '<div class="sec"><h4>Achievement levels</h4><div class="tw"><table><thead><tr><th>Level</th><th>Subject results</th></tr></thead><tbody>'+S.lv.map(function(n,i){return'<tr><td>Level '+(i+1)+'</td><td>'+n+'</td></tr>'}).join('')+'</tbody></table></div></div>'}
XGRAPH['Class Statistics']=async function(){
 await xLoadAll(['Reports','Learners','Classes','Subjects','Schools']);
 var S=csStats(),sc=document.getElementById('css'),ttl='Class statistics: '+(sc&&sc.options[sc.selectedIndex]?sc.options[sc.selectedIndex].text:'Whole school')+', '+CS.year+(CS.term?' term '+CS.term:''),ch=[];
 if(!S.learners)return{title:ttl,charts:[]};
 var sn=S.subs.map(function(s){return s.name});
 ch.push({name:'Average and pass rate by subject',spec:{type:'bar',cat:'Subject',unit:'%',max:100,labels:sn,series:[{name:'Average',values:S.subs.map(function(s){return xR1(s.avg)})},{name:'Pass rate',values:S.subs.map(function(s){return xR1(s.pass)})}]}});
 ch.push({name:'Boys and girls by subject',spec:{type:'bar',cat:'Subject',unit:'%',max:100,labels:sn,series:[{name:'Boys',values:S.subs.map(function(s){return xR1(s.m||0)})},{name:'Girls',values:S.subs.map(function(s){return xR1(s.f||0)})}]}});
 ch.push({name:'Achievement levels (all subject results)',spec:{type:'bar',cat:'Level',labels:['Level 1','Level 2','Level 3','Level 4','Level 5','Level 6','Level 7'],series:[{name:'Results',values:S.lv}]}});
 if(S.cls.length>1)ch.push({name:'Classes compared',spec:{type:'bar',cat:'Class',unit:'%',max:100,labels:S.cls.map(function(c){return c.name}),series:[{name:'Average',values:S.cls.map(function(c){return xR1(c.avg)})},{name:'Pass rate',values:S.cls.map(function(c){return xR1(c.pass)})}]}});
 if(S.terms.length>1)ch.push({name:'Average by term',spec:{type:'line',cat:'Term',unit:'%',max:100,labels:S.terms.map(function(t){return'Term '+t.t}),series:[{name:'Average',values:S.terms.map(function(t){return xR1(t.avg)})}]}});
 if(S.sch.length>1)ch.push({name:'Schools compared',spec:{type:'bar',cat:'School',unit:'%',max:100,labels:S.sch.map(function(c){return c.name}),series:[{name:'Average',values:S.sch.map(function(c){return xR1(c.avg)})}]}});
 var dist=[['Below 30%',0,30],['30 to 49%',30,50],['50 to 69%',50,70],['70 to 100%',70,101]];
 ch.push({name:'Learners by average mark',spec:{type:'donut',cat:'Range',labels:dist.map(function(b){return b[0]}),series:[{name:'Learners',values:dist.map(function(b){return S.la.filter(function(x){return x.avg>=b[1]&&x.avg<b[2]}).length})}]}});
 return{title:ttl,charts:ch}};
xAddMenu('Assessment',['Class Statistics']);
xReg('Class Statistics',csPage,function(){return xCan('Reports',false)});

/* ---------- 6. statement check graphs ---------- */
XGRAPH['Statement Check']=async function(){
 await xLoadAll(['Learners','Invoices','Payments','FeeExemptions']);
 var L=zLearners(),at=new Date().toISOString().slice(0,10),sum=function(list,id){return list.filter(function(x){return x.learnerId===id}).reduce(function(s,x){return s+(Number(x.amount)||0)},0)},ch=[],b=0,p=0,e=0,gr={},bk=[0,0,0,0,0];
 L.forEach(function(l){var i=sum(DB.Invoices,l.id),pa=sum(DB.Payments,l.id),ex=sum(DB.FeeExemptions,l.id);b+=i;p+=pa;e+=ex;var o=i-pa-ex;if(o>0)gr['Grade '+l.grade]=(gr['Grade '+l.grade]||0)+o;zBuckets(l.id,at).forEach(function(v,k){if(v>0)bk[k]=(bk[k]||0)+v})});
 ch.push({name:'Billed, received and outstanding',spec:{type:'bar',cat:'Item',unit:'R',labels:['Billed','Received','Exemptions','Outstanding'],series:[{name:'Rand',values:[Math.round(b),Math.round(p),Math.round(e),Math.round(b-p-e)]}]}});
 var gk=Object.keys(gr).sort();if(gk.length)ch.push({name:'Outstanding fees by grade',spec:{type:'bar',cat:'Grade',unit:'R',labels:gk,series:[{name:'Outstanding',values:gk.map(function(k){return Math.round(gr[k])})}]}});
 var BL=['Current','30 days','60 days','90 days','120+ days'].slice(0,bk.length);
 ch.push({name:'Age analysis (money owed by age)',spec:{type:'bar',cat:'Age',unit:'R',labels:BL,series:[{name:'Owed',values:bk.map(function(v){return Math.round(v)})}]}});
 var y=xYear(),P=DB.Payments.filter(function(x){return String(zD(x.date)).slice(0,4)===y}),pm=xGroup(P,function(x){return String(zD(x.date)).slice(5,7)}),mk=Object.keys(pm).sort();
 if(mk.length>1)ch.push({name:'Payments received per month',spec:{type:'line',cat:'Month',unit:'R',labels:mk.map(function(m){return XMON[Number(m)-1]}),series:[{name:'Received',values:mk.map(function(m){return Math.round(pm[m].reduce(function(s,x){return s+(Number(x.amount)||0)},0))})}]}});
 var me=xGroup(P,function(x){return x.method||'Not recorded'}),mek=Object.keys(me);
 if(mek.length)ch.push({name:'Payments by method',spec:{type:'donut',cat:'Method',unit:'R',labels:mek,series:[{name:'Received',values:mek.map(function(k){return Math.round(me[k].reduce(function(s,x){return s+(Number(x.amount)||0)},0))})}]}});
 return{title:'Statement check',charts:ch}};

/* ---------- 7. dashboard graphs (across the board) ---------- */
XGRAPH['Dashboard']=async function(){
 await xLoadAll(['Learners','Attendance','Reports','Invoices','Payments','FeeExemptions','Incidents']);
 var L=zLearners(),ch=[],gr=xGroup(L,function(l){return l.grade}),gk=Object.keys(gr).sort(function(a,b){return a-b});
 if(gk.length)ch.push({name:'Learners per grade',spec:{type:'bar',cat:'Grade',labels:gk.map(function(g){return'Grade '+g}),series:[{name:'Boys',values:gk.map(function(g){return gr[g].filter(function(l){return l.gender!=='Female'}).length})},{name:'Girls',values:gk.map(function(g){return gr[g].filter(function(l){return l.gender==='Female'}).length})}]}});
 var ids={};L.forEach(function(l){ids[l.id]=1});var A=DB.Attendance.filter(function(a){return ids[a.learnerId]}),ad=xGroup(A,function(a){return String(zD(a.date))}),dk=Object.keys(ad).sort().slice(-10);
 if(dk.length>1)ch.push({name:'Attendance, last school days',spec:{type:'line',cat:'Date',unit:'%',max:100,labels:dk.map(function(d){return d.slice(5)}),series:[{name:'Present',values:dk.map(function(d){return xR1(100*ad[d].filter(function(a){return a.status!=='Absent'}).length/ad[d].length)})}]}});
 var y=xYear(),R=DB.Reports.filter(function(r){return ids[r.learnerId]&&String(r.year)===y&&r.termMark!==''&&!isNaN(Number(r.termMark))});
 if(R.length){var lm={};L.forEach(function(l){lm[l.id]=l});var tg=xGroup(R,function(r){return'Grade '+lm[r.learnerId].grade}),tk=Object.keys(tg).sort();ch.push({name:'Average mark by grade (all terms, '+y+')',spec:{type:'bar',cat:'Grade',unit:'%',max:100,labels:tk,series:[{name:'Average',values:tk.map(function(k){return xR1(xAvg(tg[k].map(function(r){return Number(r.termMark)})))})}]}})}
 var sum=function(list){return list.filter(function(x){return ids[x.learnerId]}).reduce(function(s,x){return s+(Number(x.amount)||0)},0)},b=sum(DB.Invoices),p=sum(DB.Payments),e=sum(DB.FeeExemptions);
 if(b)ch.push({name:'Fees: billed, received, outstanding',spec:{type:'bar',cat:'Item',unit:'R',labels:['Billed','Received','Outstanding'],series:[{name:'Rand',values:[Math.round(b),Math.round(p),Math.round(b-p-e)]}]}});
 var I=DB.Incidents.filter(function(i){return ids[i.learnerId]}),it=xGroup(I,function(i){return i.type||'Other'}),ik=Object.keys(it);
 if(ik.length)ch.push({name:'Incidents by type',spec:{type:'donut',cat:'Type',labels:ik,series:[{name:'Incidents',values:ik.map(function(k){return it[k].length})}]}});
 return{title:'School overview: '+xSchoolLabel(),charts:ch}};
var _dash12=dash;
dash=async function(){
 await _dash12();
 try{var h=document.querySelector('#main h2');if(h&&!document.querySelector('#main .xgb'))h.insertAdjacentHTML('afterend','<div class="bar"><button class="s noprint xgb" onclick="xGraphOpen(\'Dashboard\')">Graphs</button></div>')}catch(e){}};

/* ---------- 8. master list (School Directory) graphs ---------- */
function dsChart(name,map,o){
 o=o||{};var ks=Object.keys(map).sort(function(a,b){return(map[b][o.by||'schools']||0)-(map[a][o.by||'schools']||0)}).slice(0,o.top||12);
 if(o.order)ks=o.order.filter(function(k){return map[k]});
 return{name:name,spec:{type:o.type||'bar',cat:o.cat||'Group',unit:o.unit||'',labels:ks,series:(o.series||[{name:'Schools',f:'schools'}]).map(function(s){return{name:s.name,values:ks.map(function(k){return s.fn?s.fn(map[k]):map[k][s.f]})}})}}}
XGRAPH['School Directory']=async function(){
 var f={},g=function(i){var e=document.getElementById(i);return e?e.value:''};f.province=g('zp1');f.sector=g('zp2');f.phase=g('zp3');
 toast('Counting schools...');var d=await api('dirStats',{filters:f});
 if(!d.total)return{title:'School directory',charts:[]};
 var sc=(f.province||'South Africa')+(f.sector?', '+f.sector:'')+(f.phase?', '+f.phase:''),ch=[],ratio=function(o){return o.educators?xR1(o.learners/o.educators):0};
 if(!f.province){ch.push(dsChart('Schools per province',d.byProvince,{cat:'Province',top:9}));
  ch.push(dsChart('Learners and educators per province',d.byProvince,{cat:'Province',top:9,by:'learners',series:[{name:'Learners',f:'learners'}]}));
  ch.push(dsChart('Learners per educator by province',d.byProvince,{cat:'Province',top:9,series:[{name:'Learners per educator',fn:ratio}]}))}
 else ch.push(dsChart('Largest districts by number of schools',d.byDistrict,{cat:'District',top:12}));
 ch.push(dsChart('Schools by phase',d.byPhase,{type:'donut',cat:'Phase'}));
 ch.push(dsChart('Schools by sector',d.bySector,{type:'donut',cat:'Sector'}));
 ch.push(dsChart('Schools by quintile',d.byQuintile,{cat:'Quintile',order:['Quintile 1','Quintile 2','Quintile 3','Quintile 4','Quintile 5','Not recorded']}));
 ch.push(dsChart('No-fee and fee-paying schools',d.byFee,{type:'donut',cat:'Fee status'}));
 ch.push(dsChart('Urban and rural schools',d.byArea,{type:'donut',cat:'Area'}));
 ch.push(dsChart('Schools by size (number of learners)',d.bySize,{cat:'Size',order:['Under 200','200 to 499','500 to 999','1000 and more','Not recorded']}));
 ch.push(dsChart('Schools by type',d.byType,{cat:'Type',top:10}));
 return{title:'School directory: '+sc+' ('+d.total.toLocaleString()+' schools, '+d.learners.toLocaleString()+' learners)',charts:ch}};
loadScript('features13.js').catch(function(){toast('Could not load features13.js')});
