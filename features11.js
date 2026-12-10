/* SM App Phase 1: sport and culture houses, siblings with fee discount,
   school filters (language, area), and a fee statement check. */

/* ---------- 1. fields and menus ---------- */
T.Houses='name,type:sel(Sport|Culture),colour,patron:ref(Staff),motto,schoolId:ref(Schools)';
if(T.Learners.indexOf('sportHouseId')<0)T.Learners+=',sportHouseId:ref(Houses),cultureHouseId:ref(Houses),familyId';
if(T.Parents.indexOf('idNo')<0)T.Parents+=',idNo';
if(T.Schools.indexOf('languageOfInstruction')<0)T.Schools+=',languageOfInstruction';
T.FeeExemptions=T.FeeExemptions.replace('Conditional exemption)','Conditional exemption|Sibling discount)');
xAddMenu('Learners',['Houses','House Allocation','Siblings']);
xAddMenu('Finance',['Statement Check']);

/* learner form: the two house lists only show houses of the right type */
var _form11=openForm;
openForm=function(t,id){
 _form11(t,id);
 if(t==='Learners'){
  [['sportHouseId','Sport'],['cultureHouseId','Culture']].forEach(function(p){
   var s=document.getElementById('f_'+p[0]);if(!s)return;
   var list=scoped('Houses').filter(function(h){return h.type===p[1]}).map(function(h){return[h.id,h.name]});
   s.innerHTML=opts(list,s.value,true)})}};
form=openForm;
var _grid11=grid;
grid=async function(t){
 if(t==='Houses'||t==='Learners')await xLoadAll(['Houses']);
 await _grid11(t);
 if(t==='Schools')schFilters()};

/* ---------- 2. siblings ---------- */
function famNorm(s){return String(s||'').replace(/\D/g,'').slice(-9)}
function famGroups(){
 var L=zLearners(),byId={},par={},keys={};
 L.forEach(function(l){byId[l.id]=l;par[l.id]=l.id});
 function find(a){while(par[a]!==a){par[a]=par[par[a]];a=par[a]}return a}
 function uni(a,b){a=find(a);b=find(b);if(a!==b)par[b]=a}
 function add(k,why,id){if(!k)return;var o=keys[k]=keys[k]||{ids:[],why:why};if(o.ids.indexOf(id)<0)o.ids.push(id)}
 L.forEach(function(l){
  if(l.familyId==='solo')return;
  if(l.familyId)add('f:'+l.familyId,'family code',l.id);
  var ad=String(l.address||'').trim().toLowerCase();
  if(ad&&l.surname)add('s:'+String(l.surname).trim().toLowerCase()+'|'+ad,'same surname and address',l.id)});
 (DB.Parents||[]).forEach(function(p){
  var l=byId[p.learnerId];if(!l||l.familyId==='solo')return;
  if(p.idNo)add('i:'+String(p.idNo).replace(/\s/g,''),'same guardian ID number',l.id);
  var ph=famNorm(p.phone);if(ph.length>=9)add('p:'+ph,'same guardian phone',l.id);
  if(p.email)add('e:'+String(p.email).toLowerCase().trim(),'same guardian email',l.id)});
 Object.keys(keys).forEach(function(k){var ids=keys[k].ids;for(var i=1;i<ids.length;i++)uni(ids[0],ids[i])});
 var groups={};
 L.forEach(function(l){if(l.familyId==='solo')return;var r=find(l.id);(groups[r]=groups[r]||[]).push(l)});
 var out=[];
 Object.keys(groups).forEach(function(r){
  var m=groups[r];if(m.length<2)return;
  var why={};
  Object.keys(keys).forEach(function(k){var o=keys[k];if(o.ids.length>1&&m.some(function(x){return o.ids.indexOf(x.id)>-1}))why[o.why]=1});
  m.sort(function(a,b){return String(a.dob||'9999').localeCompare(String(b.dob||'9999'))});
  var w=Object.keys(why),code=m.every(function(x){return x.familyId&&x.familyId!=='solo'&&x.familyId===m[0].familyId});
  out.push({members:m,why:w,confirmed:code,weak:!code&&w.length===1&&w[0]==='same surname and address'})});
 out.sort(function(a,b){return String(a.members[0].surname).localeCompare(String(b.members[0].surname))});
 return out}
function famOf(lid,groups){return(groups||famGroups()).filter(function(g){return g.members.some(function(m){return m.id===lid})})[0]||null}
function famSet(ids,val){
 return api('updateMany',{table:'Learners',updates:ids.map(function(id){return{id:id,familyId:val}})}).then(function(){
  ids.forEach(function(id){var l=DB.Learners.filter(function(x){return x.id===id})[0];if(l)l.familyId=val})})}

async function sibScreen(){
 await xLoadAll(['Learners','Parents','Classes','Invoices','FeeExemptions']);
 $('#main').innerHTML='<h2>Siblings</h2><div class="note">Learners are matched through the guardian ID number, phone or email. Confirm a family to lock it in. Use Not a sibling if the match is wrong.</div>'+
  '<div class="bar"><button class="p" onclick="sibConfirmAll()">Confirm all strong matches</button><button class="s" onclick="sibDiscount()">Sibling discount</button></div><div id="sibd"></div><div id="sibl"></div>';
 sibDraw()}
function sibDraw(){
 var G=famGroups();
 $('#sibl').innerHTML=G.length?G.map(function(g,i){
  var st=g.confirmed?'Confirmed':g.weak?'Possible':'Detected';
  return'<div class="sec"><b>'+esc(g.members[0].surname)+' family</b> <span class="pill '+(g.confirmed?'g':g.weak?'':'')+'">'+st+'</span><div class="note">'+esc(g.why.join(', '))+'</div>'+
   g.members.map(function(m){return'<div>'+esc(xName(m))+' - '+esc(lab('Classes',m.classId)||('Grade '+m.grade))+' <button class="s" onclick="sibNot(\''+m.id+'\')">Not a sibling</button></div>'}).join('')+
   (g.confirmed?'':'<div class="bar" style="margin-top:8px"><button class="p" onclick="sibConfirm('+i+')">Confirm family</button></div>')+'</div>'}).join(''):
  '<div class="card">No siblings found yet. Add guardian phone numbers or ID numbers on the Parents screen.</div>';
 window.SIBG=G}
async function sibConfirm(i){
 var g=window.SIBG[i];if(!g)return;
 try{await famSet(g.members.map(function(m){return m.id}),'F'+Date.now().toString(36)+i);toast('Family confirmed');sibDraw()}catch(e){toast(e.message)}}
async function sibConfirmAll(){
 var G=famGroups().filter(function(g){return!g.confirmed&&!g.weak}),n=0;
 try{for(var i=0;i<G.length;i++){await famSet(G[i].members.map(function(m){return m.id}),'F'+Date.now().toString(36)+i);n++}toast(n+' families confirmed');sibDraw()}catch(e){toast(e.message)}}
async function sibNot(id){
 try{await famSet([id],'solo');toast('Removed from the family');sibDraw()}catch(e){toast(e.message)}}
function sibPlan(p2,p3){
 var y=xYear(),rows=[];
 famGroups().filter(function(g){return!g.weak||g.confirmed}).forEach(function(g){
  g.members.forEach(function(l,idx){
   if(!idx)return;
   var pct=idx===1?p2:p3,billed=DB.Invoices.filter(function(i){return i.learnerId===l.id&&zD(i.date).slice(0,4)===y}).reduce(function(s,i){return s+(Number(i.amount)||0)},0),
    has=DB.FeeExemptions.some(function(e){return e.learnerId===l.id&&e.type==='Sibling discount'&&zD(e.date).slice(0,4)===y});
   rows.push({l:l,child:idx+1,pct:pct,billed:billed,amt:Math.round(billed*pct)/100,has:has})})});
 return rows}
function sibDiscount(){
 $('#sibd').innerHTML='<div class="sec"><h4>Sibling discount</h4><div class="note">The eldest child pays in full. Younger children get a percentage off the fees billed this year.</div>'+
  '<label>Second child %<input id="sp2" type="number" value="10"></label><label>Third child and more %<input id="sp3" type="number" value="10"></label>'+
  '<div class="bar"><button class="s" onclick="sibPreview()">Preview</button></div><div id="sibp"></div></div>'}
function sibPreview(){
 var R=sibPlan(Number($('#sp2').value)||0,Number($('#sp3').value)||0);window.SIBR=R;
 $('#sibp').innerHTML=R.length?'<div class="tw"><table><thead><tr><th>Learner</th><th>Child</th><th>Billed</th><th>%</th><th>Discount</th><th></th></tr></thead><tbody>'+
  R.map(function(r){return'<tr><td>'+esc(xName(r.l))+'</td><td>'+r.child+'</td><td>'+zR(r.billed)+'</td><td>'+r.pct+'</td><td>'+zR(r.amt)+'</td><td>'+(r.has?'Already applied':r.amt>0?'':'No fees billed')+'</td></tr>'}).join('')+'</tbody></table></div>'+
  '<div class="bar"><button class="p" onclick="sibApply()">Apply discounts</button></div>':'<div class="note">No sibling groups to discount.</div>'}
async function sibApply(){
 var R=(window.SIBR||[]).filter(function(r){return r.amt>0&&!r.has}),n=0,today=new Date().toISOString().slice(0,10);
 if(!R.length)return toast('Nothing to apply');
 try{
  for(var i=0;i<R.length;i++){var r=R[i];
   await api('save',{table:'FeeExemptions',record:{schoolId:r.l.schoolId,learnerId:r.l.id,date:today,type:'Sibling discount',applied:r.pct,amount:r.amt,comment:'Sibling discount '+r.pct+'% (child '+r.child+' in family)'}});n++}
  await load('FeeExemptions',true);toast(n+' discounts applied');sibPreview()}catch(e){toast(e.message+(n?' ('+n+' were applied)':''))}}

/* ---------- 3. house allocation ---------- */
var HS={type:'Sport',pend:{}};
function hsField(){return HS.type==='Sport'?'sportHouseId':'cultureHouseId'}
function hsHouses(){return xSort(scoped('Houses').filter(function(h){return h.type===HS.type}),'name')}
function hsCur(l){return HS.pend.hasOwnProperty(l.id)?HS.pend[l.id]:(l[hsField()]||'')}
async function hsScreen(){
 await xLoadAll(['Houses','Learners','Classes','Parents']);
 HS.pend={};
 $('#main').innerHTML='<h2>House Allocation</h2><div class="note">Place learners in sport or culture houses. Siblings are kept in the same house. Changes are saved with Save changes.</div>'+
  '<div class="bar"><label>House type<select id="ht"><option>Sport</option><option>Culture</option></select></label>'+
  '<label>Class<select id="hc">'+opts([['','All classes']].concat(xSort(scoped('Classes'),'name').map(function(c){return[c.id,c.name]})),'')+'</select></label>'+
  '<label><input type="checkbox" id="hu"> Unassigned only</label><input id="hq" placeholder="Search..."></div>'+
  '<div class="bar"><button class="p" onclick="hsAuto()">Auto-allocate unassigned</button><button class="s" onclick="hsFix()">Move siblings together</button><button class="p" onclick="hsSave()">Save changes</button></div>'+
  '<div id="hsum"></div><div id="hl"></div>';
 ['ht','hc','hu','hq'].forEach(function(k){var e=$('#'+k);e.onchange=e.oninput=function(){HS.type=$('#ht').value;hsDraw()}});
 hsDraw()}
function hsDraw(){
 var H=hsHouses(),L=zLearners(),cl=$('#hc').value,un=$('#hu').checked,q=$('#hq').value.toLowerCase(),f=hsField(),G=famGroups(),cnt={},un0=0;
 if(!H.length){$('#hsum').innerHTML='<div class="card">No '+HS.type.toLowerCase()+' houses yet. <button class="p" onclick="go(\'Houses\')">Add houses</button></div>';$('#hl').innerHTML='';return}
 H.forEach(function(h){cnt[h.id]={m:0,f:0}});
 L.forEach(function(l){var c=hsCur(l);if(c&&cnt[c])cnt[c][l.gender==='Female'?'f':'m']++;else un0++});
 $('#hsum').innerHTML='<div class="tw"><table><thead><tr><th>House</th><th>Learners</th><th>Boys</th><th>Girls</th></tr></thead><tbody>'+
  H.map(function(h){var c=cnt[h.id];return'<tr><td><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:'+esc(h.colour||'#999')+';margin-right:6px"></span>'+esc(h.name)+'</td><td><b>'+(c.m+c.f)+'</b></td><td>'+c.m+'</td><td>'+c.f+'</td></tr>'}).join('')+
  '<tr><td>Not placed</td><td><b>'+un0+'</b></td><td></td><td></td></tr></tbody></table></div><div class="note">'+Object.keys(HS.pend).length+' unsaved changes</div>';
 var R=L.filter(function(l){return(!cl||l.classId===cl)&&(!un||!hsCur(l))&&(!q||(xName(l)+' '+l.learnerNo).toLowerCase().indexOf(q)>-1)});
 $('#hl').innerHTML='<div class="tw"><table><thead><tr><th>Learner</th><th>Class</th><th>Siblings</th><th>House</th></tr></thead><tbody>'+
  xSort(R,'surname').slice(0,120).map(function(l){
   var g=famOf(l.id,G),oth=g?g.members.filter(function(m){return m.id!==l.id}):[],diff=oth.some(function(m){return hsCur(m)&&hsCur(l)&&hsCur(m)!==hsCur(l)});
   return'<tr><td>'+esc(xName(l))+'</td><td>'+esc(lab('Classes',l.classId))+'</td><td>'+(oth.length?oth.length+(diff?' (different house)':''):'-')+'</td><td><select onchange="hsSet(\''+l.id+'\',this.value)">'+opts(H.map(function(h){return[h.id,h.name]}),hsCur(l),true)+'</select></td></tr>'}).join('')+
  '</tbody></table></div>'+(R.length>120?'<div class="note">Showing the first 120. Use the class filter or search.</div>':'')}
function hsSet(id,v){HS.pend[id]=v;hsDraw()}
function hsAuto(){
 var H=hsHouses();if(!H.length)return toast('Add houses first');
 var L=zLearners(),cnt={},gen={},n=0;
 H.forEach(function(h){cnt[h.id]=0;gen[h.id]={Male:0,Female:0}});
 L.forEach(function(l){var c=hsCur(l);if(c&&cnt[c]!==undefined){cnt[c]++;gen[c][l.gender]=(gen[c][l.gender]||0)+1}});
 function pick(g){var best=null,bs=1e12;H.forEach(function(h){var s=cnt[h.id]*1000+(gen[h.id][g]||0);if(s<bs){bs=s;best=h}});return best}
 function place(m,h){HS.pend[m.id]=h.id;cnt[h.id]++;gen[h.id][m.gender]=(gen[h.id][m.gender]||0)+1;n++}
 var fam=famGroups().filter(function(g){return!g.weak||g.confirmed});
 fam.slice().sort(function(a,b){return b.members.length-a.members.length}).forEach(function(g){
  var un=g.members.filter(function(m){return!hsCur(m)});if(!un.length)return;
  var ex=g.members.map(hsCur).filter(Boolean)[0],h=ex?H.filter(function(x){return x.id===ex})[0]:null;
  h=h||pick(un[0].gender);un.forEach(function(m){place(m,h)})});
 L.filter(function(l){return!hsCur(l)}).forEach(function(l){place(l,pick(l.gender))});
 toast(n+' learners placed. Check, then Save changes.');hsDraw()}
function hsFix(){
 var H=hsHouses(),ok={},n=0;H.forEach(function(h){ok[h.id]=1});
 famGroups().filter(function(g){return!g.weak||g.confirmed}).forEach(function(g){
  var t=g.members.map(hsCur).filter(function(c){return c&&ok[c]})[0];if(!t)return;
  g.members.forEach(function(m){if(hsCur(m)!==t){HS.pend[m.id]=t;n++}})});
 toast(n?n+' siblings moved. Save changes to keep them.':'Siblings are already together');hsDraw()}
async function hsSave(){
 var f=hsField(),ups=[];
 Object.keys(HS.pend).forEach(function(id){var l=DB.Learners.filter(function(x){return x.id===id})[0],o={id:id};o[f]=HS.pend[id];if(l&&(l[f]||'')!==HS.pend[id])ups.push(o)});
 if(!ups.length)return toast('No changes to save');
 try{
  for(var i=0;i<ups.length;i+=400)await api('updateMany',{table:'Learners',updates:ups.slice(i,i+400)});
  ups.forEach(function(u){var l=DB.Learners.filter(function(x){return x.id===u.id})[0];if(l)l[f]=u[f]});
  HS.pend={};toast(ups.length+' learners saved');hsDraw()}catch(e){toast(e.message)}}

/* graphs for houses and siblings (opened from the Graphs button) */
XGRAPH['House Allocation']=XGRAPH['Houses']=async function(){
 await xLoadAll(['Houses','Learners']);
 var L=zLearners(),out=[];
 ['Sport','Culture'].forEach(function(ty){
  var H=scoped('Houses').filter(function(h){return h.type===ty}),f=ty==='Sport'?'sportHouseId':'cultureHouseId';if(!H.length)return;
  out.push({name:ty+' houses: learners per house',spec:{type:'bar',cat:'House',labels:H.map(function(h){return h.name}),series:[
   {name:'Boys',values:H.map(function(h){return L.filter(function(l){return l[f]===h.id&&l.gender!=='Female'}).length})},
   {name:'Girls',values:H.map(function(h){return L.filter(function(l){return l[f]===h.id&&l.gender==='Female'}).length})}]}})});
 return{title:'Houses',charts:out}};
XGRAPH['Siblings']=async function(){
 await xLoadAll(['Learners','Parents']);
 var G=famGroups(),sz={};G.forEach(function(g){var k=g.members.length>=4?'4 or more':String(g.members.length);sz[k]=(sz[k]||0)+1});
 var ks=Object.keys(sz).sort();
 return{title:'Siblings',charts:[{name:'Families by number of children at the school',spec:{type:'bar',cat:'Family size',labels:ks.map(function(k){return k+' children'}),series:[{name:'Families',values:ks.map(function(k){return sz[k]})}]}}]}};

/* ---------- 4. learner profile: house and siblings ---------- */
var _ylp11=yLoadProfile;
yLoadProfile=async function(){await _ylp11();await xLoadAll(['Houses','Parents'])};
var _ypd11=yProfDraw;
yProfDraw=function(){
 _ypd11();
 try{
  var P=YP.P,l=P.l,box=document.getElementById('pfb');if(!box)return;
  var hn=function(id){var h=(DB.Houses||[]).filter(function(x){return x.id===id})[0];return h?h.name:'Not set'};
  var g=famOf(l.id),sib=g?g.members.filter(function(m){return m.id!==l.id}).map(function(m){return esc(xName(m))+' (Grade '+esc(m.grade)+')'}).join(', '):'None found';
  var card='<div class="sec"><h4>House and family</h4>Sport house: <b>'+esc(hn(l.sportHouseId))+'</b><br>Culture house: <b>'+esc(hn(l.cultureHouseId))+'</b><br>Siblings at this school: '+sib+'</div>';
  var tgt=[].filter.call(box.querySelectorAll('.sec'),function(x){var h=x.querySelector('h4');return h&&h.textContent==='Plans'})[0];
  if(tgt)tgt.insertAdjacentHTML('beforebegin',card);else box.insertAdjacentHTML('beforeend',card)}catch(e){}};

/* ---------- 5. schools list filters ---------- */
function schFilters(){
 var bar=document.querySelector('#main .bar'),tb=document.getElementById('tb');
 if(!bar||!tb||document.getElementById('sfp'))return;
 var S=DB.Schools||[];
 function vals(k){var m={};S.forEach(function(s){if(s[k])m[s[k]]=1});return Object.keys(m).sort()}
 var defs=[['province','Province'],['district','District'],['circuit','Circuit'],['phase','Phase'],['sector','Sector'],['languageOfInstruction','Language of instruction'],['urbanRural','Area']].filter(function(d){return vals(d[0]).length});
 bar.insertAdjacentHTML('afterend','<div class="bar" id="sfp">'+defs.map(function(d){return'<label>'+d[1]+'<select class="sfs" data-k="'+d[0]+'">'+opts([['','All']].concat(vals(d[0]).map(function(v){return[v,v]})),'')+'</select></label>'}).join('')+'</div>');
 var apply=function(){
  var f={};[].forEach.call(document.querySelectorAll('.sfs'),function(s){if(s.value)f[s.getAttribute('data-k')]=s.value});
  [].forEach.call(tb.querySelectorAll('tr'),function(tr){
   var b=tr.querySelector('button[onclick^="openForm("]'),m=b&&/openForm\('[^']+','([^']+)'\)/.exec(b.getAttribute('onclick')),s=m&&S.filter(function(x){return x.id===m[1]})[0];
   tr.style.display=!s||Object.keys(f).every(function(k){return String(s[k])===f[k]})?'':'none'})};
 [].forEach.call(document.querySelectorAll('.sfs'),function(s){s.onchange=apply});
 new MutationObserver(apply).observe(tb,{childList:true})}

/* ---------- 6. fee statement check ---------- */
function stcSum(list,id){return list.filter(function(x){return x.learnerId===id}).reduce(function(s,x){return s+(Number(x.amount)||0)},0)}
async function stcScreen(){
 await xLoadAll(['Learners','Invoices','Payments','FeeExemptions','Parents','Classes']);
 var L=zLearners(),at=new Date().toISOString().slice(0,10),bad=[],tot={b:0,p:0,e:0};
 L.forEach(function(l){
  var led=zLedger(l.id),lb=led.length?led[led.length-1].bal:0,inv=stcSum(DB.Invoices,l.id),pay=stcSum(DB.Payments,l.id),ex=stcSum(DB.FeeExemptions,l.id),ind=inv-pay-ex,
   ag=zBuckets(l.id,at).reduce(function(s,x){return s+x},0);
  tot.b+=inv;tot.p+=pay;tot.e+=ex;
  if(Math.abs(lb-ind)>0.005||Math.abs(lb-ag)>0.005)bad.push({l:l,lb:lb,ind:ind,ag:ag})});
 var ids={};DB.Learners.forEach(function(l){ids[l.id]=1});
 var orphans=['Invoices','Payments','FeeExemptions'].reduce(function(n,t){return n+DB[t].filter(function(x){return!ids[x.learnerId]}).length},0),seen={},dups=[];
 DB.Payments.forEach(function(p){var k=[p.learnerId,zD(p.date),p.amount,p.reference||''].join('|');if(seen[k]){dups.push(p)}else seen[k]=1});
 var ok=!bad.length&&!orphans&&!dups.length;
 $('#main').innerHTML='<h2>Statement Check</h2><div class="note">Single statements, bulk statements and the age analysis all read the same learner ledger. This screen proves the balances agree and finds records that could cause wrong balances.</div>'+
  '<div class="sec"><b>'+(ok?'All balances agree':'Check these items')+'</b><br>Billed: '+zR(tot.b)+'<br>Received: '+zR(tot.p)+'<br>Exemptions and discounts: '+zR(tot.e)+'<br>Outstanding: <b>'+zR(tot.b-tot.p-tot.e)+'</b><br>Learners checked: '+L.length+'</div>'+
  (bad.length?'<div class="sec"><h4>Balances that differ ('+bad.length+')</h4><div class="note">Usually caused by entries dated in the future, or a payment on the wrong learner.</div><div class="tw"><table><thead><tr><th>Learner</th><th>Statement</th><th>Fees less payments</th><th>Age analysis</th></tr></thead><tbody>'+
   bad.slice(0,50).map(function(r){return'<tr><td>'+esc(xName(r.l))+'</td><td>'+zR(r.lb)+'</td><td>'+zR(r.ind)+'</td><td>'+zR(r.ag)+'</td></tr>'}).join('')+'</tbody></table></div></div>':'')+
  (orphans?'<div class="sec"><h4>Records with no learner</h4>'+orphans+' invoices, payments or exemptions point to a learner that no longer exists.</div>':'')+
  (dups.length?'<div class="sec"><h4>Possible duplicate payments ('+dups.length+')</h4><div class="tw"><table><thead><tr><th>Learner</th><th>Date</th><th>Amount</th></tr></thead><tbody>'+
   dups.slice(0,20).map(function(p){var l=DB.Learners.filter(function(x){return x.id===p.learnerId})[0];return'<tr><td>'+esc(l?xName(l):p.learnerId)+'</td><td>'+esc(zD(p.date))+'</td><td>'+zR(p.amount)+'</td></tr>'}).join('')+'</tbody></table></div></div>':'')}

xReg('House Allocation',hsScreen,function(){return xCan('Learners',true)});
xReg('Siblings',sibScreen,function(){return xCan('Learners',false)});
xReg('Statement Check',stcScreen,function(){return xCan('Invoices',false)});
if(typeof buildNav==='function'&&document.getElementById('app')&&document.getElementById('app').style.display==='block')buildNav();
loadScript('features12.js').catch(function(){toast('Could not load features12.js')});
