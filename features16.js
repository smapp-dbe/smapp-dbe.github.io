/* SM App: Excursions. A HOD writes the request, the principal pre-approves it, the district approves it.
   Schools use "Excursions". District officials and the national administrator use "Excursion Approvals". */

T.Excursions='title,destination,date:date,endDate:date,departTime,returnTime,purpose,grades,transport,transportProvider,cost:number,fundingSource,supervisors,supervisorCount:number,riskAssessment,emergencyPlan,consentRequired:sel(Yes|No),districtNeeded:sel(Yes|No),notes,'+SCH_;
T.ExcursionLearners='excursionId,learnerId:ref(Learners),consent:sel(Yes|No),paid:sel(Yes|No),notes,'+SCH_;
xAddMenu('Daily',['Excursions']);
xAddMenu('Admin',['Excursion Approvals']);
var EXS={Draft:'',Submitted:'#fff4cc','Awaiting district':'#dbe9ff',Approved:'#d7f0dc',Completed:'#e4e4e4','Principal declined':'#f8d7da','District declined':'#f8d7da',Cancelled:'#e4e4e4'};
function exPill(s){return'<span class="pill" style="'+(EXS[s]?'background:'+EXS[s]+';color:#16233b':'')+'">'+esc(s)+'</span>'}
function exDay(v){return String(v||'').slice(0,10)}
function exLead(){return USER&&(USER.role==='principal'||USER.role==='deputy')}
function exMay(){return xCan('Excursions',true)}

/* ---------- the school's list ---------- */
async function exPage(){
 await xLoadAll(['Excursions','Classes']);
 $('#main').innerHTML='<h2>Excursions</h2><div class="note">A HOD writes the request and submits it. The principal pre-approves it, then the district approves it. Approved excursions appear on the Calendar.</div>'+
  '<div class="bar noprint">'+(exMay()?'<button class="p" onclick="exEdit()">New request</button>':'')+'<label>Show<select id="exf"><option value="">All</option><option>Draft</option><option>Submitted</option><option>Awaiting district</option><option>Approved</option><option>Completed</option><option>Principal declined</option><option>District declined</option><option>Cancelled</option></select></label></div><div id="exl"></div>';
 $('#exf').onchange=exDraw;exDraw()}
function exDraw(){
 var f=$('#exf').value,R=scoped('Excursions').filter(function(r){return!f||r.status===f}).sort(function(a,b){return String(exDay(b.date)).localeCompare(exDay(a.date))});
 $('#exl').innerHTML=R.length?R.map(function(r){return'<div class="sec" style="cursor:pointer" onclick="exOpen(\''+r.id+'\')"><b>'+esc(r.title)+'</b> '+exPill(r.status)+'<div class="note">'+esc(r.destination)+' | '+esc(exDay(r.date))+' | Grades '+esc(r.grades)+' | '+(Number(r.learnerCount)||0)+' learners</div><div class="note">Asked by '+esc(r.requestedByName)+'</div></div>'}).join(''):'<div class="card">No excursion requests yet.</div>'}

/* ---------- write or change a request ---------- */
function exEdit(id){
 var r=id?DB.Excursions.filter(function(x){return x.id===id})[0]:{districtNeeded:'Yes',consentRequired:'Yes'};
 var g=function(k,l,t,ph){return'<label>'+l+'<input id="x_'+k+'" type="'+(t||'text')+'" value="'+esc(t==='date'?exDay(r[k]):r[k]||'')+'" placeholder="'+(ph||'')+'"></label>'},
  a=function(k,l){return'<label>'+l+'<textarea id="x_'+k+'" rows="3" style="width:100%">'+esc(r[k]||'')+'</textarea></label>'};
 $('#mbox').innerHTML='<h3>'+(id?'Edit':'New')+' excursion request</h3>'+g('title','What is the excursion?')+g('destination','Where to')+g('date','Date','date')+g('endDate','Last day (if more than one)','date')+g('departTime','Leaves school at','time')+g('returnTime','Back at school by','time')+
  a('purpose','Why: how it links to the curriculum')+g('grades','Grades or classes going','text','e.g. Grade 4A and 4B')+
  '<label>Transport<select id="x_transport">'+opts(['School bus','Hired bus or taxi','Private cars','Walking','Train','Other'].map(function(x){return[x,x]}),r.transport||'',true)+'</select></label>'+g('transportProvider','Transport company (if any)')+g('cost','Cost per learner (R)','number')+g('fundingSource','Who pays','text','e.g. parents, school fund')+
  a('supervisors','Teachers and adults going (names)')+g('supervisorCount','How many adults','number')+a('riskAssessment','Risks and how they are managed')+a('emergencyPlan','What happens in an emergency')+
  '<label>Parent consent forms needed<select id="x_consentRequired">'+opts([['Yes','Yes'],['No','No']],r.consentRequired||'Yes')+'</select></label>'+
  (USER.role==='principal'?'<label>District approval needed<select id="x_districtNeeded">'+opts([['Yes','Yes'],['No','No (local trip)']],r.districtNeeded||'Yes')+'</select></label>':'')+
  a('notes','Other notes')+'<div class="bar"><button class="p" onclick="exSave(\''+(id||'')+'\')">Save</button><button class="s" onclick="closeM()">Cancel</button></div>';
 $('#modal').style.display='flex'}
async function exSave(id){
 var rec={};['title','destination','date','endDate','departTime','returnTime','purpose','grades','transport','transportProvider','cost','fundingSource','supervisors','supervisorCount','riskAssessment','emergencyPlan','consentRequired','districtNeeded','notes'].forEach(function(k){var e=$('#x_'+k);if(e)rec[k]=e.value});
 if(id)rec.id=id;
 if(!rec.title||!rec.destination||!rec.date)return toast('Add a title, a place and a date');
 try{await api('save',{table:'Excursions',record:rec});await load('Excursions',true);closeM();
  var r=DB.Excursions.filter(function(x){return x.title===rec.title&&x.destination===rec.destination}).pop();toast('Saved');exOpen(id||r.id)}catch(e){toast(e.message)}}

/* ---------- one request ---------- */
async function exOpen(id){
 try{
  await xLoadAll(['Excursions','ExcursionLearners','Learners','Classes']);
  var d=await api('excursionGet',{id:id}),r=d.excursion,L=DB.ExcursionLearners.filter(function(x){return x.excursionId===id}),mine=r.requestedBy===USER.id,ed=['Draft','Principal declined','District declined'].indexOf(r.status)>-1,own=ed&&(mine||exLead());
  var lr=L.map(function(x){var l=DB.Learners.filter(function(y){return y.id===x.learnerId})[0];return{x:x,l:l}}).filter(function(z){return z.l});
  var h='<div class="sec"><b style="font-size:16px">'+esc(r.title)+'</b> '+exPill(r.status)+'<div>'+esc(r.destination)+'</div><div class="note">'+esc(exDay(r.date))+(r.endDate?' to '+esc(exDay(r.endDate)):'')+' | '+esc(r.departTime||'')+' to '+esc(r.returnTime||'')+' | Grades '+esc(r.grades)+'</div><div class="note">Asked by '+esc(r.requestedByName)+'</div></div>'+
   '<div class="sec"><h4>Details</h4>Why: '+esc(r.purpose)+'<br>Transport: '+esc(r.transport||'-')+' '+esc(r.transportProvider||'')+'<br>Cost per learner: '+zR(Number(r.cost)||0)+' | Total: '+zR(Number(r.totalCost)||0)+'<br>Paid by: '+esc(r.fundingSource||'-')+'<br>Adults going ('+esc(r.supervisorCount||'')+'): '+esc(r.supervisors)+'<br>Risks: '+esc(r.riskAssessment)+'<br>Emergency plan: '+esc(r.emergencyPlan||'-')+'<br>Consent forms needed: '+esc(r.consentRequired)+' | District approval: '+esc(r.districtNeeded)+(r.notes?'<br>Notes: '+esc(r.notes):'')+'</div>'+
   '<div class="sec"><h4>Learners ('+lr.length+', consent received '+lr.filter(function(z){return z.x.consent==='Yes'}).length+')</h4>'+
   (own?'<div class="bar"><label>Add a class<select id="exc">'+opts(xSort(scoped('Classes'),'name').map(function(c){return[c.id,c.name]}),'',true)+'</select></label><button class="s" onclick="exAddClass(\''+id+'\')">Add whole class</button></div>':'')+
   (lr.length?'<div class="tw"><table><thead><tr><th>Learner</th><th>Class</th><th>Consent</th>'+(own?'<th></th>':'')+'</tr></thead><tbody>'+xSort(lr.map(function(z){return z.l}),'surname').map(function(l){var z=lr.filter(function(q){return q.l.id===l.id})[0];return'<tr><td>'+esc(xName(l))+'</td><td>'+esc(lab('Classes',l.classId))+'</td><td>'+(own||exLead()||USER.role==='clerk'?'<select onchange="exConsent(\''+z.x.id+'\',this.value)">'+opts([['Yes','Yes'],['No','No']],z.x.consent||'No')+'</select>':esc(z.x.consent||'No'))+'</td>'+(own?'<td><button class="s" onclick="exDrop(\''+z.x.id+'\',\''+id+'\')">Remove</button></td>':'')+'</tr>'}).join('')+'</tbody></table></div>':'<div class="note">No learners added yet.</div>')+'</div>'+
   '<div class="sec"><h4>Approval history</h4>'+(d.steps.length?d.steps.map(function(s){return'<div>'+esc(String(s.time).slice(0,16))+': <b>'+esc(s.action)+'</b> by '+esc(s.by)+' ('+esc(s.byRole)+')'+(s.note?'<div class="note">'+esc(s.note)+'</div>':'')+'</div>'}).join(''):'<div class="note">Nothing yet.</div>')+'</div>';
  var b='';
  if(own)b+='<button class="s" onclick="exEdit(\''+id+'\')">Edit</button><button class="p" onclick="exAct(\''+id+'\',\'submit\')">Submit for approval</button>';
  if(USER.role==='principal'&&r.status==='Submitted')b+='<button class="p" onclick="exAct(\''+id+'\',\'principal_approve\',1)">Approve (pre-approval)</button><button class="s" onclick="exAct(\''+id+'\',\'principal_decline\',2)">Decline</button>';
  if(r.status==='Approved'&&(mine||exLead()))b+='<button class="s" onclick="exAct(\''+id+'\',\'complete\')">Mark as done</button>';
  if(['Completed','Cancelled'].indexOf(r.status)<0&&(mine||USER.role==='principal'))b+='<button class="s" onclick="exAct(\''+id+'\',\'cancel\',1)">Cancel request</button>';
  b+='<button class="s" onclick="exLetter(\''+id+'\')">Consent letter (PDF)</button>';
  window.EXD={r:r,lr:lr};
  $('#main').innerHTML='<h2>Excursion</h2><div class="bar noprint"><button class="s" onclick="go(\'Excursions\')">Back to the list</button></div>'+h+'<div class="bar noprint">'+b+'</div>'
 }catch(e){toast(e.message)}}
async function exAct(id,op,ask){
 var note='';
 if(ask){note=prompt(ask===2?'Why are you declining? (required)':'Add a note (optional)')||'';if(ask===2&&!note.trim())return toast('Give a reason')}
 try{var d=await api('excursionAct',{id:id,op:op,note:note});await load('Excursions',true);toast('Done: '+d.status);exOpen(id)}catch(e){toast(e.message)}}
async function exAddClass(id){
 var c=$('#exc').value;if(!c)return toast('Pick a class');
 var have={};DB.ExcursionLearners.forEach(function(x){if(x.excursionId===id)have[x.learnerId]=1});
 var recs=scoped('Learners').filter(function(l){return l.classId===c&&l.status!=='Left'&&!have[l.id]}).map(function(l){return{excursionId:id,learnerId:l.id,consent:'No',paid:'No',schoolId:SCHOOL}});
 if(!recs.length)return toast('That class is already on the list');
 try{await api('bulk',{table:'ExcursionLearners',records:recs});await load('ExcursionLearners',true);toast(recs.length+' learners added');exOpen(id)}catch(e){toast(e.message)}}
async function exConsent(rid,v){try{await api('save',{table:'ExcursionLearners',record:{id:rid,consent:v}});var x=DB.ExcursionLearners.filter(function(y){return y.id===rid})[0];if(x)x.consent=v}catch(e){toast(e.message)}}
async function exDrop(rid,id){try{await api('remove',{table:'ExcursionLearners',id:rid});await load('ExcursionLearners',true);exOpen(id)}catch(e){toast(e.message)}}
async function exLetter(id){
 try{
  var r=window.EXD.r,lr=window.EXD.lr;await loadScript(LIB.jspdf);
  var doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'}),y=18,sc=lab('Schools',SCHOOL)||'School';
  doc.setFont('helvetica','bold');doc.setFontSize(15);doc.text(sc,10,y);y+=8;doc.setFontSize(12);doc.text('Excursion consent letter',10,y);y+=9;doc.setFont('helvetica','normal');doc.setFontSize(10);
  var lines=['Dear parent or guardian','','Your child\'s class will go on the following excursion.','','Excursion: '+r.title,'Where: '+r.destination,'Date: '+exDay(r.date)+(r.endDate?' to '+exDay(r.endDate):''),'Leaves school: '+(r.departTime||'-')+'   Back at school: '+(r.returnTime||'-'),'Grades: '+r.grades,'Transport: '+(r.transport||'-'),'Cost per learner: '+zR(Number(r.cost)||0),'Adults going: '+r.supervisors,'','Reason: '+r.purpose,'','Emergency plan: '+(r.emergencyPlan||'The school will phone you. In an emergency we will call the emergency services.'),'','Please sign and return this slip.'];
  lines.forEach(function(t){doc.splitTextToSize(t,190).forEach(function(l){doc.text(l,10,y);y+=5})});
  y+=6;['I give permission for my child to go on the excursion.','Learner name: ______________________________   Class: ________','Medical conditions or allergies we should know about: ______________________','Emergency phone number: ______________________','Parent or guardian signature: ______________________   Date: ____________'].forEach(function(t){doc.text(t,10,y);y+=9});
  if(lr.length){doc.addPage();y=18;doc.setFont('helvetica','bold');doc.text('Learners going: '+r.title,10,y);y+=7;doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text('Name',10,y);doc.text('Class',100,y);doc.text('Consent',140,y);y+=5;
   xSort(lr.map(function(z){return z.l}),'surname').forEach(function(l){var z=lr.filter(function(q){return q.l.id===l.id})[0];if(y>280){doc.addPage();y=18}doc.text(xName(l),10,y);doc.text(String(lab('Classes',l.classId)||''),100,y);doc.text(String(z.x.consent||'No'),140,y);y+=4.6})}
  doc.save(xFile('consent_'+r.title)+'.pdf')}catch(e){toast(e.message)}}
xReg('Excursions',exPage,function(){return xCan('Excursions',false)});

/* ---------- district and national: requests waiting for approval ---------- */
var EQ={status:'Awaiting district'};
async function eqPage(){
 $('#main').innerHTML='<h2>Excursion Approvals</h2><div class="note">Excursions the principals have pre-approved. Open one to read it and approve or decline.</div><div class="bar"><label>Show<select id="eqs">'+opts([['Awaiting district','Waiting for me'],['Approved','Approved'],['District declined','Declined'],['','All']],EQ.status)+'</select></label></div><div id="eql">Loading...</div>';
 $('#eqs').onchange=function(){EQ.status=this.value;eqDraw()};eqDraw()}
async function eqDraw(){
 try{
  var R=await api('excursionQueue',{status:EQ.status});EQ.rows=R;
  $('#eql').innerHTML=R.length?R.map(function(r,i){return'<div class="sec" style="cursor:pointer" onclick="eqOpen('+i+')"><b>'+esc(r.title)+'</b> '+exPill(r.status)+'<div>'+esc(r.schoolName)+'</div><div class="note">'+esc(r.destination)+' | '+esc(exDay(r.date))+' | '+(Number(r.learners)||0)+' learners | '+zR(Number(r.cost)||0)+'</div><div class="note">Pre-approved by '+esc(r.principalName)+'</div></div>'}).join(''):'<div class="card">Nothing here.</div>'
 }catch(e){$('#eql').innerHTML='<div class="card">'+esc(e.message)+'</div>'}}
async function eqOpen(i){
 var q=EQ.rows[i];
 try{
  var d=await api('excursionGet',{id:q.excursionId}),r=d.excursion;
  $('#mbox').innerHTML='<h3>'+esc(r.title)+'</h3><div>'+esc(q.schoolName)+', '+esc(q.district)+'</div>'+exPill(r.status)+
   '<div class="sec">Where: '+esc(r.destination)+'<br>When: '+esc(exDay(r.date))+(r.endDate?' to '+esc(exDay(r.endDate)):'')+', '+esc(r.departTime||'')+' to '+esc(r.returnTime||'')+'<br>Grades: '+esc(r.grades)+' | Learners: '+d.learners+' (consent received: '+d.consent+')<br>Adults ('+esc(r.supervisorCount||'')+'): '+esc(r.supervisors)+'<br>Transport: '+esc(r.transport||'-')+' '+esc(r.transportProvider||'')+'<br>Cost per learner: '+zR(Number(r.cost)||0)+'<br>Why: '+esc(r.purpose)+'<br>Risks: '+esc(r.riskAssessment)+'<br>Emergency plan: '+esc(r.emergencyPlan||'-')+'<br>Asked by: '+esc(r.requestedByName)+'</div>'+
   '<div class="sec"><b>History</b>'+d.steps.map(function(s){return'<div class="note">'+esc(String(s.time).slice(0,16))+': '+esc(s.action)+' by '+esc(s.by)+(s.note?' - '+esc(s.note):'')+'</div>'}).join('')+'</div>'+
   (r.status==='Awaiting district'&&['district','region','province','national'].indexOf(USER.level)>-1?'<label>Note<input id="eqn" placeholder="Required if you decline"></label><div class="bar"><button class="p" onclick="eqDo(\''+r.id+'\',\'district_approve\')">Approve</button><button class="s" onclick="eqDo(\''+r.id+'\',\'district_decline\')">Decline</button><button class="s" onclick="closeM()">Close</button></div>':'<div class="bar"><button class="s" onclick="closeM()">Close</button></div>');
  $('#modal').style.display='flex'}catch(e){toast(e.message)}}
async function eqDo(id,op){
 try{await api('excursionAct',{id:id,op:op,note:$('#eqn').value});closeM();toast(op==='district_approve'?'Approved':'Declined');eqDraw()}catch(e){toast(e.message)}}
xReg('Excursion Approvals',eqPage,function(){return!!USER&&['district','region','province','national','circuit'].indexOf(USER.level)>-1});
XGRAPH['Excursions']=async function(){
 await xLoadAll(['Excursions']);var R=scoped('Excursions'),m={},c={};
 R.forEach(function(r){m[r.status]=(m[r.status]||0)+1;var k=exDay(r.date).slice(0,7);if(k.length===7)c[k]=(c[k]||0)+1});var ks=Object.keys(m),mk=Object.keys(c).sort();
 return{title:'Excursions',charts:[{name:'Requests by status',spec:{type:'donut',cat:'Status',labels:ks,series:[{name:'Requests',values:ks.map(function(k){return m[k]})}]}},{name:'Excursions per month',spec:{type:'bar',cat:'Month',labels:mk.map(function(x){return XMON[Number(x.slice(5))-1]+' '+x.slice(2,4)}),series:[{name:'Excursions',values:mk.map(function(k){return c[k]})}]}}]}};
loadScript('features17.js').catch(function(){toast('Could not load features17.js')});
