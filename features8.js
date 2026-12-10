/* SM App features: consistent grids, School Profile, and demo school first at login. */

/* ---------- 1. login always opens on a demo school (if one exists) ---------- */
var ZSCHOOLSET=false;
var _buildNav8=buildNav;
buildNav=function(){
 _buildNav8();
 if(typeof USER!=='undefined'&&USER&&USER.level==='school'){var s0=document.getElementById('sch');if(s0)s0.style.display='none';SCHOOL=USER.schoolId;return}
 try{
  var S=(DB.Schools||[]).filter(function(s){return s.active!=='No'}).slice().sort(function(a,b){return(String(a.id).indexOf('demo-')===0?0:1)-(String(b.id).indexOf('demo-')===0?0:1)});
  var sel=document.getElementById('sch');
  if(sel&&S.length){
   if(!ZSCHOOLSET){var sv=null;try{sv=localStorage.getItem('school')}catch(e){}
    SCHOOL=(sv==='')||S.some(function(s){return s.id===sv})?sv:S[0].id;ZSCHOOLSET=true}
   sel.innerHTML=opts([['','All schools']].concat(S.map(function(s){return[s.id,s.name]})),SCHOOL);sel.style.display='';
   if(!sel._keep){sel._keep=1;var prev=sel.onchange;sel.onchange=function(){if(prev)prev.call(this);try{localStorage.setItem('school',this.value)}catch(e){}}}}
 }catch(e){}};

/* ---------- 2. every list looks like an SA-SAMS grid: ruled rows even when empty ---------- */
(function(){
 var MINROWS=14,timer=null,obs=null;
 var st=document.createElement('style');
 st.textContent='tr.pad td{height:32px;color:var(--mu);font-style:italic;font-size:12px}@media print{tr.pad{display:none}}';
 document.head.appendChild(st);
 function cols(t){var n=0,hr=t.tHead&&t.tHead.rows.length?t.tHead.rows[t.tHead.rows.length-1]:null;if(hr)[].forEach.call(hr.cells,function(c){n+=c.colSpan||1});return n}
 window.xPadTables=function(){
  var main=document.getElementById('main');if(!main)return;
  if(obs)obs.disconnect();
  [].forEach.call(main.querySelectorAll('table'),function(t){
   var tb=t.tBodies&&t.tBodies[0];if(!tb)return;
   [].slice.call(tb.rows).forEach(function(r){if(r.classList.contains('pad'))tb.removeChild(r)});
   var n=cols(t);if(n<4)return;
   var real=tb.rows.length,need=Math.max(0,MINROWS-real);
   for(var i=0;i<need;i++){var tr=document.createElement('tr'),cells='';tr.className='pad';
    for(var c=0;c<n;c++)cells+='<td>'+(i===0&&real===0&&c===0?'No records yet':'&nbsp;')+'</td>';
    tr.innerHTML=cells;tb.appendChild(tr)}});
  if(obs)obs.observe(main,{childList:true,subtree:true})};
 var main=document.getElementById('main');
 if(main&&typeof MutationObserver==='function'){obs=new MutationObserver(function(){clearTimeout(timer);timer=setTimeout(window.xPadTables,120)});obs.observe(main,{childList:true,subtree:true})}})();

/* ---------- 3. School Profile ---------- */
xAddMenu('Overview',['School Profile']);
var SP={sel:''};
function schGo(id){SP.sel=id;go('School Profile')}
var _grid8=grid;
grid=async function(t){
 await _grid8(t);
 if(t==='Schools'){var tb=document.getElementById('tb');if(!tb)return;
  var add=function(){[].forEach.call(tb.querySelectorAll('tr'),function(tr){if(tr.querySelector('.sbtn'))return;var b=tr.querySelector('button[onclick^="openForm("]');if(!b)return;var m=/openForm\('Schools','([^']+)'\)/.exec(b.getAttribute('onclick'));if(m)b.insertAdjacentHTML('beforebegin','<button class="s sbtn" onclick="schGo(\''+m[1]+'\')">Profile</button> ')})};
  add();new MutationObserver(add).observe(tb,{childList:true})}};
async function schProfPage(){
 await load('Schools',true);
 var id=SP.sel&&DB.Schools.some(function(s){return s.id===SP.sel})?SP.sel:(SCHOOL||(DB.Schools[0]&&DB.Schools[0].id)||'');
 if(!id){$('#main').innerHTML='<h2>School Profile</h2><div class="card">No schools yet. Use School Directory to activate one.</div>';return}
 $('#main').innerHTML='<h2>School Profile</h2><div class="bar noprint"><label>School<select id="sp1">'+opts(DB.Schools.map(function(s){return[s.id,s.name]}),id)+'</select></label><button class="s" onclick="window.print()">Print</button>'+(xCan('Schools',true)?'<button class="s" onclick="openForm(\'Schools\',$(\'#sp1\').value)">Edit details</button>':'')+'</div><div id="spx">Loading...</div>';
 $('#sp1').onchange=function(){SP.sel=this.value;schProfDraw()};await schProfDraw()}
async function schProfDraw(){
 var id=$('#sp1').value,s=DB.Schools.filter(function(x){return x.id===id})[0];if(!s)return;
 var L=[],St=[],C=[];
 try{L=await api('list',{table:'Learners',schoolId:id});St=await api('list',{table:'Staff',schoolId:id});C=await api('list',{table:'Classes',schoolId:id})}catch(e){}
 var act=L.filter(function(l){return l.status!=='Left'}).length,sta=St.filter(function(x){return x.status!=='Inactive'}).length,yr=Math.max.apply(null,C.map(function(c){return Number(c.year)||0}).concat([0]));
 var row=function(l,v){return v===''||v==null?'':'<div style="margin:4px 0"><span class="note">'+l+'</span><br>'+esc(v)+'</div>'};
 var pill=function(t,c){return t?'<span class="pill '+(c||'')+'">'+esc(t)+'</span>':''};
 var gr={};C.filter(function(c){return(Number(c.year)||yr)>=yr}).forEach(function(c){gr[c.grade]=1});
 $('#spx').innerHTML='<div class="sec"><b style="font-size:17px">'+esc(s.name)+'</b><br>'+pill(s.sector)+pill(String(s.phase||'').replace(' SCHOOL',''))+pill(s.schoolType)+pill(s.quintile?'Quintile '+s.quintile:'')+(String(s.noFee).toUpperCase()==='YES'?pill('No-fee school','g'):'')+pill(s.urbanRural)+pill(s.status==='OPEN'||!s.status?'Open':s.status,'g')+'</div>'+
  '<div class="stats"><div class="stat"><b>'+act+'</b>Learners in SM App</div><div class="stat"><b>'+sta+'</b>Staff in SM App</div><div class="stat"><b>'+C.filter(function(c){return(Number(c.year)||yr)>=yr}).length+'</b>Classes</div><div class="stat"><b>'+Object.keys(gr).length+'</b>Grades</div></div>'+
  '<div class="sec"><h4>Identity</h4>'+row('EMIS number',s.emisNo)+row('Province',s.province)+row('District',s.district+(s.circuit?', circuit '+s.circuit:''))+row('Municipality',s.municipality)+row('Specialisation',s.specialisation)+row('Principal',s.principal)+'</div>'+
  '<div class="sec"><h4>Contact</h4>'+row('Telephone',s.phone)+row('Email',s.email)+row('Street address',s.address)+row('Postal address',s.postalAddress)+(s.lat&&s.lng?'<div style="margin:6px 0"><a href="https://www.google.com/maps?q='+encodeURIComponent(s.lat+','+s.lng)+'" target="_blank" rel="noopener" style="color:var(--ac)">Open on the map</a></div>':'')+'</div>'+
  '<div class="sec"><h4>Numbers</h4>'+row('Learners and educators on the department list',(s.learners||'-')+' learners, '+(s.educators||'-')+' educators'+(s.dataYear?' ('+s.dataYear+')':''))+row('Learners and staff captured in SM App',act+' learners, '+sta+' staff')+'<div class="note">'+(s.learners&&act&&Math.abs(Number(s.learners)-act)>0.1*Number(s.learners)?'The two numbers differ by more than 10%. Check that all learners have been captured or imported.':'')+'</div></div>'+
  '<div class="sec"><h4>Record</h4>'+row('Source',s.source||'Entered by hand')+row('School year',s.year)+row('Terms',s.terms)+'</div>'}
xReg('School Profile',schProfPage,function(){return true});
if(typeof buildNav==='function'&&document.getElementById('app')&&document.getElementById('app').style.display==='block'){ZSCHOOLSET=true;buildNav()}
loadScript('features9.js').catch(function(){toast('Could not load features9.js')});
