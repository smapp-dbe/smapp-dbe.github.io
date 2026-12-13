/* SM App: Excursions, built around the departmental application form.
   Organiser writes the request (sections A to G), the principal pre-approves and records the SGB chairperson's sign-off,
   then the circuit, district and province approve according to how far the trip goes.
   PDFs: the filled-in application form, a parental consent form for every learner, and the learner list. */

T.Excursions='title,destination,date:date,endDate:date,departTime,returnTime,purpose,relevance,grades,scope,overnight,supervisors,riskAssessment,route,transport,'+SCH_;
T.ExcursionLearners='excursionId,learnerId:ref(Learners),consent:sel(Yes|No),paid:sel(Yes|No),notes,'+SCH_;
T.ExcursionDrivers='excursionId,name,licenceNo,licenceCode,licenceExpiry:date,prdpExpiry:date,insuranceCompany,policyNo,'+SCH_;
T.SgbMembers='office:sel(Chairperson|Deputy chairperson|Secretary|Treasurer|Member),name,phone,category:sel(Parent|Educator|Non-teaching staff|Learner|Principal|Co-opted),termEnd:date,'+SCH_;
xAddMenu('Daily',['Excursions']);
xAddMenu('Admin',['Excursion Approvals','SgbMembers']);

var EXS={Draft:'',Submitted:'#fff4cc','Awaiting circuit':'#dbe9ff','Awaiting district':'#dbe9ff','Awaiting province':'#dbe9ff',Approved:'#d7f0dc',Completed:'#e4e4e4','Principal declined':'#f8d7da','Circuit declined':'#f8d7da','District declined':'#f8d7da','Province declined':'#f8d7da',Cancelled:'#e4e4e4'};
var EXSCOPE=['Out of town in the province','Local trip','Out of province','School only'];
var EXSCOPEINFO={'School only':'Principal approves alone (for example a walk on the school grounds)','Local trip':'Principal, then the circuit manager','Out of town in the province':'Principal, circuit manager, then the district','Out of province':'Principal, circuit manager, district, then the province'};
var EXDOCS=[['purpose','The purpose of the trip is set out'],['pdp','Copies of professional driving permits'],['licences','Copies of valid drivers\' licences'],['roadworthy','Roadworthiness certificate of the vehicle'],['insurer','Insurance company'],['policy','Insurance policy number'],['quotation','Quotation for transport and accommodation'],['accommodation','Confirmation of accommodation (overnight trips)'],['funds','Evidence of how funds will be raised'],['payment','Proof of payment for transport and accommodation'],['itinerary','Itinerary'],['list','List of learners, educators and parents going (stamped and signed by the principal)'],['indemnity','Indemnity forms signed by parents']];
var EXVEH=['School bus','Hired bus or taxi','Private cars','Other'];
function exPill(s){return'<span class="pill" style="'+(EXS[s]?'background:'+EXS[s]+';color:#16233b':'')+'">'+esc(s)+'</span>'}
function exDay(v){return String(v||'').slice(0,10)}
function exLead(){return USER&&(USER.role==='principal'||USER.role==='deputy')}
function exMay(){return xCan('Excursions',true)}
function exMsg(t){$('#mbox').innerHTML='<h3>Please check</h3><div style="white-space:pre-wrap">'+esc(t).replace(/; /g,'\n- ').replace('add: ','add:\n- ')+'</div><div class="bar"><button class="p" onclick="closeM()">OK</button></div>';$('#modal').style.display='flex'}
function exNeeds(r){var veh=EXVEH.indexOf(r.transport)>-1,ov=r.overnight==='Yes',n={purpose:1,funds:1,itinerary:1,list:1,indemnity:1};if(veh){n.pdp=n.licences=n.roadworthy=n.insurer=n.policy=1}if(veh||ov)n.quotation=1;if(ov)n.accommodation=1;return n}
function exChainText(c){return c.length?c.map(function(x){return x.charAt(0).toUpperCase()+x.slice(1)}).join(' > '):'Principal only'}

/* ---------- the school's list ---------- */
async function exPage(){
 await xLoadAll(['Excursions','Classes']);
 $('#main').innerHTML='<h2>Excursions</h2><div class="note">Write the request following the departmental application form. The principal pre-approves it, then the circuit, district or province approve it, depending on how far the trip goes. Approved excursions appear on the Calendar. Apply at least 3 months before the trip.</div>'+
  '<div class="bar noprint">'+(exMay()?'<button class="p" onclick="exEdit()">New request</button>':'')+'<button class="s" onclick="exBlankConsent()">Blank consent form (PDF)</button><label>Show<select id="exf"><option value="">All</option><option>Draft</option><option>Submitted</option><option>Awaiting circuit</option><option>Awaiting district</option><option>Awaiting province</option><option>Approved</option><option>Completed</option><option>Principal declined</option><option>Circuit declined</option><option>District declined</option><option>Province declined</option><option>Cancelled</option></select></label></div><div id="exl"></div>';
 $('#exf').onchange=exDraw;exDraw()}
function exDraw(){
 var f=$('#exf').value,R=scoped('Excursions').filter(function(r){return!f||r.status===f}).sort(function(a,b){return exDay(b.date).localeCompare(exDay(a.date))});
 $('#exl').innerHTML=R.length?R.map(function(r){return'<div class="sec" style="cursor:pointer" onclick="exOpen(\''+r.id+'\')"><b>'+esc(r.title)+'</b> '+exPill(r.status)+'<div class="note">'+esc(r.destination)+' | '+esc(exDay(r.date))+' | Grades '+esc(r.grades)+' | '+(Number(r.learnerCount)||0)+' learners</div><div class="note">Asked by '+esc(r.requestedByName)+(r.scope?' | '+esc(r.scope):'')+'</div></div>'}).join(''):'<div class="card">No excursion requests yet.</div>'}

/* ---------- write or change a request (sections A to G of the form) ---------- */
function exEdit(id){
 var r=id?DB.Excursions.filter(function(x){return x.id===id})[0]:{scope:'Out of town in the province',overnight:'No',consentRequired:'Yes'},sch=scoped('Schools')[0]||{};
 var g=function(k,l,t,ph){return'<label>'+l+'<input id="x_'+k+'" type="'+(t||'text')+'" value="'+esc(t==='date'?exDay(r[k]):r[k]||'')+'" placeholder="'+(ph||'')+'"></label>'},
  a=function(k,l,rows){return'<label>'+l+'<textarea id="x_'+k+'" rows="'+(rows||3)+'" style="width:100%">'+esc(r[k]||'')+'</textarea></label>'},
  s=function(k,l,list,blank){return'<label>'+l+'<select id="x_'+k+'">'+opts(list.map(function(x){return Array.isArray(x)?x:[x,x]}),r[k]||'',blank)+'</select></label>'};
 $('#mbox').innerHTML='<h3>'+(id?'Edit':'New')+' excursion request</h3>'+
  '<h4>A. The trip</h4>'+g('title','What is the excursion called?')+g('destination','Places to be visited')+g('date','First day','date')+g('endDate','Last day','date')+g('departTime','Leaves school at','time')+g('returnTime','Back at school by','time')+
  s('scope','How far does it go?',EXSCOPE.filter(function(x){return x!=='School only'||USER.role==='principal'}).map(function(x){return[x,x+' - '+EXSCOPEINFO[x]]}))+
  s('overnight','Overnight stay?',['No','Yes'])+g('nights','Number of nights','number')+g('organiserPhone','Organiser\'s phone number','tel')+g('principalPhone','Principal\'s phone number','tel',sch.phone||'')+g('alternativeContact','Alternative emergency contact (name and number)')+
  a('lateReason','Applying less than 3 months before the trip? Why',2)+a('exceptionReason','Trip in the fourth term? Why (not allowed except for special schools)',2)+
  '<h4>C. Purpose</h4>'+a('purpose','Objective of the trip')+a('relevance','How it fits the school curriculum')+g('grades','Grades or classes going','text','e.g. Grade 4A and 4B')+a('activities','What the learners will do',2)+
  g('accommodationType','If overnight: type of accommodation')+g('accommodationName','Name of the accommodation')+a('catering','If overnight: catering arrangements',2)+
  '<h4>D. People going (learners are counted from the list)</h4>'+g('educatorsMale','Male educators','number')+g('educatorsFemale','Female educators','number')+g('parentsMale','Male parents','number')+g('parentsFemale','Female parents','number')+a('supervisors','Names of the educators and adults going')+g('supervisorCount','Total adults','number')+
  '<h4>E. Money</h4>'+g('costAccommodation','Accommodation (R)','number')+g('costTransport','Transport (R)','number')+g('costMeals','Meals (R)','number')+g('fundingSource','How the funds will be raised')+a('supportStrategy','Support for learners whose parents cannot pay')+
  '<h4>F. Transport</h4>'+s('transport','Transport',['School bus','Hired bus or taxi','Private cars','Walking','Train','Other'],true)+g('transportCompany','Company or person providing transport')+g('transportAddress','Their physical address')+g('roadworthyIssued','Roadworthy certificate issued','date')+g('roadworthyExpiry','Roadworthy certificate expires','date')+a('route','Route to be travelled',2)+
  '<h4>Safety</h4>'+a('riskAssessment','Risks and how they are managed')+a('emergencyPlan','What happens in an emergency',2)+s('consentRequired','Parent consent forms needed',['Yes','No'])+a('notes','Other notes',2)+
  '<div class="note">Drivers, documents and learners are added after you save.</div><div class="bar"><button class="p" onclick="exSave(\''+(id||'')+'\')">Save</button><button class="s" onclick="closeM()">Cancel</button></div>';
 $('#modal').style.display='flex'}
async function exSave(id){
 var rec={};['title','destination','date','endDate','departTime','returnTime','scope','overnight','nights','organiserPhone','principalPhone','alternativeContact','lateReason','exceptionReason','purpose','relevance','grades','activities','accommodationType','accommodationName','catering','educatorsMale','educatorsFemale','parentsMale','parentsFemale','supervisors','supervisorCount','costAccommodation','costTransport','costMeals','fundingSource','supportStrategy','transport','transportCompany','transportAddress','roadworthyIssued','roadworthyExpiry','route','riskAssessment','emergencyPlan','consentRequired','notes'].forEach(function(k){var e=$('#x_'+k);if(e)rec[k]=e.value});
 if(id)rec.id=id;
 if(!rec.title||!rec.destination||!rec.date)return toast('Add a title, the places and the date');
 try{await api('save',{table:'Excursions',record:rec});await load('Excursions',true);closeM();
  var r=id?{id:id}:DB.Excursions.filter(function(x){return x.title===rec.title&&x.destination===rec.destination}).pop();toast('Saved');exOpen(r.id)}catch(e){exMsg(e.message)}}

/* ---------- one request ---------- */
async function exOpen(id){
 try{
  await xLoadAll(['Excursions','ExcursionLearners','ExcursionDrivers','Learners','Classes','SgbMembers']);
  var d=await api('excursionGet',{id:id}),r=d.excursion,L=DB.ExcursionLearners.filter(function(x){return x.excursionId===id}),mine=r.requestedBy===USER.id,ed=['Draft','Principal declined','Circuit declined','District declined','Province declined'].indexOf(r.status)>-1,own=ed&&(mine||exLead());
  var lr=L.map(function(x){var l=DB.Learners.filter(function(y){return y.id===x.learnerId})[0];return{x:x,l:l}}).filter(function(z){return z.l});
  var need=exNeeds(r),docs={};try{docs=JSON.parse(r.docs||'{}')}catch(e){}
  var D=DB.ExcursionDrivers.filter(function(x){return x.excursionId===id}),end=exDay(r.endDate)||exDay(r.date),bad=function(v){return!exDay(v)||exDay(v)<end};
  var tc=(Number(r.costAccommodation)||0)+(Number(r.costTransport)||0)+(Number(r.costMeals)||0);
  var h='<div class="sec"><b style="font-size:16px">'+esc(r.title)+'</b> '+exPill(r.status)+'<div>'+esc(r.destination)+'</div><div class="note">'+esc(exDay(r.date))+(r.endDate&&exDay(r.endDate)!==exDay(r.date)?' to '+esc(exDay(r.endDate)):'')+' | '+esc(r.departTime||'')+' to '+esc(r.returnTime||'')+' | Grades '+esc(r.grades)+'</div><div class="note">Asked by '+esc(r.requestedByName)+' | Approval route: '+esc(exChainText(d.chain))+'</div></div>'+
   '<div class="sec"><h4>Purpose</h4>Objective: '+esc(r.purpose||'-')+'<br>Curriculum: '+esc(r.relevance||'-')+'<br>Activities: '+esc(r.activities||'-')+'<br>Overnight: '+esc(r.overnight||'No')+(r.overnight==='Yes'?' ('+esc(r.nights||'?')+' nights, '+esc(r.accommodationType||'')+' '+esc(r.accommodationName||'')+'). Catering: '+esc(r.catering||'-'):'')+(r.lateReason?'<br>Late application: '+esc(r.lateReason):'')+(r.exceptionReason?'<br>Fourth term: '+esc(r.exceptionReason):'')+'</div>'+
   '<div class="sec"><h4>People and money</h4>Learners: '+d.boys+' boys, '+d.girls+' girls | Educators: '+(Number(r.educatorsMale)||0)+' male, '+(Number(r.educatorsFemale)||0)+' female | Parents: '+(Number(r.parentsMale)||0)+' male, '+(Number(r.parentsFemale)||0)+' female<br>Adults: '+esc(r.supervisors||'-')+'<br>Accommodation '+zR(Number(r.costAccommodation)||0)+' | Transport '+zR(Number(r.costTransport)||0)+' | Meals '+zR(Number(r.costMeals)||0)+' | <b>Total '+zR(tc||Number(r.totalCost)||0)+'</b>'+(d.perLearner?' ('+zR(d.perLearner)+' per learner)':'')+'<br>Funds: '+esc(r.fundingSource||'-')+'<br>Support for those who cannot pay: '+esc(r.supportStrategy||'-')+'</div>'+
   '<div class="sec"><h4>Transport</h4>'+esc(r.transport||'-')+' | '+esc(r.transportCompany||'')+', '+esc(r.transportAddress||'')+'<br>Roadworthy: issued '+esc(exDay(r.roadworthyIssued)||'-')+', expires '+esc(exDay(r.roadworthyExpiry)||'-')+(EXVEH.indexOf(r.transport)>-1&&r.roadworthyExpiry&&bad(r.roadworthyExpiry)?' <b style="color:#c0392b">(expires before the trip ends)</b>':'')+'<br>Route: '+esc(r.route||'-')+
   (D.length?'<div class="tw" style="margin-top:8px"><table><thead><tr><th>Driver</th><th>Licence</th><th>Expires</th><th>PrDP expires</th><th>Insurance</th>'+(own?'<th></th>':'')+'</tr></thead><tbody>'+D.map(function(x){return'<tr><td>'+esc(x.name)+'</td><td>'+esc(x.licenceNo)+' '+esc(x.licenceCode||'')+'</td><td'+(bad(x.licenceExpiry)?' style="color:#c0392b"':'')+'>'+esc(exDay(x.licenceExpiry))+'</td><td'+(bad(x.prdpExpiry)?' style="color:#c0392b"':'')+'>'+esc(exDay(x.prdpExpiry))+'</td><td>'+esc(x.insuranceCompany)+' '+esc(x.policyNo)+'</td>'+(own?'<td><button class="s" onclick="exDrvDrop(\''+x.id+'\',\''+id+'\')">Remove</button></td>':'')+'</tr>'}).join('')+'</tbody></table></div>':'<div class="note">No drivers added yet.</div>')+(own?'<div class="bar noprint"><button class="s" onclick="exDrvForm(\''+id+'\')">Add a driver</button></div>':'')+'</div>'+
   '<div class="sec"><h4>Documents to attach</h4><div class="note">Tick each document when it is attached to the paper application. Items marked * are needed for this trip.</div>'+EXDOCS.map(function(dd){return'<div><label style="display:flex;gap:8px;align-items:flex-start;margin:4px 0"><input type="checkbox" style="width:auto" '+(docs[dd[0]]?'checked ':'')+(own?'':'disabled ')+'onchange="exDoc(\''+id+'\',\''+dd[0]+'\',this.checked)"> <span>'+(need[dd[0]]?'* ':'')+esc(dd[1])+'</span></label></div>'}).join('')+'</div>'+
   '<div class="sec"><h4>Learners ('+lr.length+', consent received '+lr.filter(function(z){return z.x.consent==='Yes'}).length+')</h4>'+
   (own?'<div class="bar noprint"><label>Add a class<select id="exc">'+opts(xSort(scoped('Classes'),'name').map(function(c){return[c.id,c.name]}),'',true)+'</select></label><button class="s" onclick="exAddClass(\''+id+'\')">Add whole class</button></div>':'')+
   (lr.length?'<div class="tw"><table><thead><tr><th>Learner</th><th>Class</th><th>Consent</th>'+(own?'<th></th>':'')+'</tr></thead><tbody>'+xSort(lr.map(function(z){return z.l}),'surname').map(function(l){var z=lr.filter(function(q){return q.l.id===l.id})[0];return'<tr><td>'+esc(xName(l))+'</td><td>'+esc(lab('Classes',l.classId))+'</td><td>'+(own||exLead()||USER.role==='clerk'?'<select onchange="exConsent(\''+z.x.id+'\',this.value)">'+opts([['Yes','Yes'],['No','No']],z.x.consent||'No')+'</select>':esc(z.x.consent||'No'))+'</td>'+(own?'<td><button class="s" onclick="exDrop(\''+z.x.id+'\',\''+id+'\')">Remove</button></td>':'')+'</tr>'}).join('')+'</tbody></table></div>':'<div class="note">No learners added yet.</div>')+'</div>'+
   '<div class="sec"><h4>Approval history</h4>'+(r.sgbBy?'<div>SGB chairperson: <b>'+esc(r.sgbBy)+'</b>, signed '+esc(exDay(r.sgbDate))+'</div>':'')+(d.steps.length?d.steps.map(function(s){return'<div>'+esc(String(s.time).slice(0,16))+': <b>'+esc(s.action)+'</b> by '+esc(s.by)+' ('+esc(s.byRole)+')'+(s.note?'<div class="note">'+esc(s.note)+'</div>':'')+'</div>'}).join(''):'<div class="note">Nothing yet.</div>')+'</div>';
  var b='';
  if(own)b+='<button class="s" onclick="exEdit(\''+id+'\')">Edit</button><button class="p" onclick="exAct(\''+id+'\',\'submit\')">Submit for approval</button>';
  if(USER.role==='principal'&&r.status==='Submitted')b+='<button class="p" onclick="exPrincipal(\''+id+'\')">Approve (pre-approval)</button><button class="s" onclick="exAct(\''+id+'\',\'principal_decline\',2)">Decline</button>';
  if(r.status==='Approved'&&(mine||exLead()))b+='<button class="s" onclick="exAct(\''+id+'\',\'complete\')">Mark as done</button>';
  if(['Completed','Cancelled'].indexOf(r.status)<0&&(mine||USER.role==='principal'))b+='<button class="s" onclick="exAct(\''+id+'\',\'cancel\',1)">Cancel request</button>';
  window.EXD={r:r,lr:lr,D:D,d:d,docs:docs};
  
  $('#main').innerHTML='<h2>Excursion</h2><div class="bar noprint"><button class="s" onclick="go(\'Excursions\')">Back to the list</button></div><div class="sec noprint"><b>Forms to print</b><div class="bar"><button class="s" onclick="exAppPdf()">Application form (PDF)</button><button class="s" onclick="exConsentPdf(false)">Consent forms for all learners (PDF)</button><button class="s" onclick="exConsentPdf(true)">Blank consent form (PDF)</button></div></div>'+h+'<div class="bar noprint">'+b+'</div>'
 }catch(e){toast(e.message)}}
async function exAct(id,op,ask,extra){
 var note='';
 if(ask){note=prompt(ask===2?'Why are you declining? (required)':'Add a note (optional)')||'';if(ask===2&&!note.trim())return toast('Give a reason')}
 try{var d=await api('excursionAct',Object.assign({id:id,op:op,note:note},extra||{}));await load('Excursions',true);toast('Done: '+d.status);exOpen(id)}catch(e){exMsg(e.message)}}
function exPrincipal(id){
 var chair=(DB.SgbMembers||[]).filter(function(m){return m.office==='Chairperson'})[0],ch=window.EXD.d.chain;
 $('#mbox').innerHTML='<h3>Pre-approve this excursion</h3>'+(ch.length?'<div class="note">It then goes to: '+esc(exChainText(ch))+'. Record that the SGB chairperson has signed the application.</div><label>Name of the SGB chairperson<input id="pa_sgb" value="'+esc(chair?chair.name:'')+'"></label><label>Date the SGB chairperson signed<input id="pa_date" type="date" value="'+new Date().toISOString().slice(0,10)+'"></label>':'<div class="note">This trip needs no outside approval.</div>')+'<label>Note (optional)<input id="pa_note"></label><div class="bar"><button class="p" onclick="exPrincipalDo(\''+id+'\')">Approve</button><button class="s" onclick="closeM()">Cancel</button></div>';
 $('#modal').style.display='flex'}
async function exPrincipalDo(id){
 try{var d=await api('excursionAct',{id:id,op:'principal_approve',note:$('#pa_note').value,sgbBy:$('#pa_sgb')?$('#pa_sgb').value:'',sgbDate:$('#pa_date')?$('#pa_date').value:''});closeM();await load('Excursions',true);toast('Done: '+d.status);exOpen(id)}catch(e){toast(e.message)}}
async function exDoc(id,k,on){
 try{var docs=Object.assign({},window.EXD.docs);if(on)docs[k]=1;else delete docs[k];window.EXD.docs=docs;await api('save',{table:'Excursions',record:{id:id,docs:JSON.stringify(docs)}})}catch(e){toast(e.message)}}
function exDrvForm(id){
 var g=function(k,l,t){return'<label>'+l+'<input id="d_'+k+'" type="'+(t||'text')+'"></label>'};
 $('#mbox').innerHTML='<h3>Add a driver</h3>'+g('name','Name of driver')+g('licenceNo','Driver\'s licence number')+g('licenceCode','Licence code (for example EC)')+g('licenceExpiry','Licence expires','date')+g('prdpExpiry','Professional driving permit expires','date')+g('insuranceCompany','Insurance company (company or owner)')+g('policyNo','Insurance policy number')+'<div class="bar"><button class="p" onclick="exDrvSave(\''+id+'\')">Save</button><button class="s" onclick="closeM()">Cancel</button></div>';
 $('#modal').style.display='flex'}
async function exDrvSave(id){
 var rec={excursionId:id,schoolId:SCHOOL};['name','licenceNo','licenceCode','licenceExpiry','prdpExpiry','insuranceCompany','policyNo'].forEach(function(k){rec[k]=$('#d_'+k).value});
 if(!rec.name)return toast('Enter the driver\'s name');
 try{await api('save',{table:'ExcursionDrivers',record:rec});await load('ExcursionDrivers',true);closeM();exOpen(id)}catch(e){toast(e.message)}}
async function exDrvDrop(rid,id){try{await api('remove',{table:'ExcursionDrivers',id:rid});await load('ExcursionDrivers',true);exOpen(id)}catch(e){toast(e.message)}}
async function exAddClass(id){
 var c=$('#exc').value;if(!c)return toast('Pick a class');
 var have={};DB.ExcursionLearners.forEach(function(x){if(x.excursionId===id)have[x.learnerId]=1});
 var recs=scoped('Learners').filter(function(l){return l.classId===c&&l.status!=='Left'&&!have[l.id]}).map(function(l){return{excursionId:id,learnerId:l.id,consent:'No',paid:'No',schoolId:SCHOOL}});
 if(!recs.length)return toast('That class is already on the list');
 try{await api('bulk',{table:'ExcursionLearners',records:recs});await load('ExcursionLearners',true);toast(recs.length+' learners added');exOpen(id)}catch(e){toast(e.message)}}
async function exConsent(rid,v){try{await api('save',{table:'ExcursionLearners',record:{id:rid,consent:v}});var x=DB.ExcursionLearners.filter(function(y){return y.id===rid})[0];if(x)x.consent=v}catch(e){toast(e.message)}}
async function exDrop(rid,id){try{await api('remove',{table:'ExcursionLearners',id:rid});await load('ExcursionLearners',true);exOpen(id)}catch(e){toast(e.message)}}

/* ---------- PDFs ---------- */
function exPdf(){
 var doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'}),P={doc:doc,y:16};
 P.page=function(){doc.addPage();P.y=16;xLogoPdf(doc,184,5,16)};xLogoPdf(doc,184,5,16);
 P.t=function(txt,o){o=o||{};doc.setFont('helvetica',o.b?'bold':'normal');doc.setFontSize(o.s||10);doc.splitTextToSize(String(txt==null?'':txt),o.w||186).forEach(function(l){if(P.y>284)P.page();doc.text(l,o.x||12,P.y);P.y+=(o.s||10)*0.42+1.2})};
 P.row=function(label,val,w){if(P.y>280)P.page();doc.setFont('helvetica','bold');doc.setFontSize(9);doc.text(label,12,P.y);doc.setFont('helvetica','normal');var ls=doc.splitTextToSize(String(val==null||val===''?'-':val),w||120);ls.forEach(function(l,i){doc.text(l,70,P.y+i*4.2)});P.y+=Math.max(5.2,ls.length*4.2+1)};
 P.h=function(txt){P.y+=3;if(P.y>270)P.page();doc.setFillColor(231,237,247);doc.rect(10,P.y-4.5,190,6.5,'F');doc.setFont('helvetica','bold');doc.setFontSize(10);doc.text(txt,12,P.y);P.y+=6};
 P.line=function(label){if(P.y>278)P.page();doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text(label,12,P.y);P.y+=9};
 return P}
async function exAppPdf(){
 try{
  await loadScript(LIB.jspdf);var X=window.EXD,r=X.r,d=X.d,sch=scoped('Schools')[0]||{},P=exPdf(),doc=P.doc,sg=(DB.SgbMembers||[]);
  P.t('APPLICATION FOR APPROVAL TO UNDERTAKE TRIPS, EDUCATIONAL TOURS OR EXCURSIONS',{b:1,s:12});P.t('Where learner and educator transportation will be required. Section 8 of the South African Schools Act (Act 84 of 1996).',{s:8.5});P.t('Status: '+r.status+'   Printed '+new Date().toISOString().slice(0,10),{s:8.5});
  P.h('SECTION A: BASIC SCHOOL INFORMATION');P.row('Name of school',sch.name||lab('Schools',SCHOOL));P.row('EMIS no.',sch.emisNo);P.row('Name of principal',sch.principal||r.principalBy);P.row('Principal\'s contact number',r.principalPhone||sch.phone);P.row('Name of trip organiser',r.requestedByName);P.row('Organiser\'s contact number',r.organiserPhone);P.row('Name of circuit',sch.circuit);P.row('Sub-district / district',sch.district);P.row('Trip dates','From '+exDay(r.date)+' to '+(exDay(r.endDate)||exDay(r.date)));P.row('Places to be visited',r.destination);P.row('Alternative emergency contact',r.alternativeContact);
  P.h('SECTION B: GOVERNING BODY CONTACT DETAILS');if(sg.length)sg.forEach(function(m){P.row(m.office,m.name+'   '+(m.phone||'')+'   term ends '+exDay(m.termEnd))});else P.t('No SGB members captured yet (add them under Admin, SGB Members).',{s:9});
  P.h('SECTION C: PURPOSE OF THE TRIP');P.row('C1. Objective',r.purpose);P.row('C2. Relevance to the curriculum',r.relevance);P.row('C3. Days and overnight stay',exDay(r.date)+' to '+(exDay(r.endDate)||exDay(r.date))+'; overnight: '+(r.overnight||'No')+(r.overnight==='Yes'?' ('+(r.nights||'?')+' nights)':''));P.row('C4. Type of accommodation',r.overnight==='Yes'?(r.accommodationType+' '+(r.accommodationName||'')):'Not applicable');P.row('C5. Catering',r.catering);P.row('C6. Learner activities',r.activities);
  P.h('SECTION D: PERSONNEL');P.row('Learners','Boys '+d.boys+', girls '+d.girls+', total '+d.learners);P.row('Educators','Male '+(r.educatorsMale||0)+', female '+(r.educatorsFemale||0)+', total '+((Number(r.educatorsMale)||0)+(Number(r.educatorsFemale)||0)));P.row('Parents','Male '+(r.parentsMale||0)+', female '+(r.parentsFemale||0)+', total '+((Number(r.parentsMale)||0)+(Number(r.parentsFemale)||0)));P.row('Names of adults',r.supervisors);
  P.h('SECTION E: FUNDING');P.row('Accommodation',zR(Number(r.costAccommodation)||0));P.row('Transport',zR(Number(r.costTransport)||0));P.row('Meals',zR(Number(r.costMeals)||0));P.row('TOTAL',zR((Number(r.costAccommodation)||0)+(Number(r.costTransport)||0)+(Number(r.costMeals)||0)||Number(r.totalCost)||0));P.row('How funds will be raised',r.fundingSource);P.row('Support for learners whose parents cannot pay',r.supportStrategy);
  P.h('SECTION F: TRANSPORT DETAILS');P.row('Transport',r.transport);P.row('A. Company or person',r.transportCompany);P.row('B. Physical address',r.transportAddress);P.row('C. Roadworthy certificate','Issued '+(exDay(r.roadworthyIssued)||'-')+'   Expires '+(exDay(r.roadworthyExpiry)||'-'));
  if(X.D.length)X.D.forEach(function(x,i){P.row('D. Driver '+(i+1),x.name+'; licence '+x.licenceNo+' code '+(x.licenceCode||'-')+' expires '+exDay(x.licenceExpiry)+'; PrDP expires '+exDay(x.prdpExpiry)+'; insurance '+x.insuranceCompany+' policy '+x.policyNo)});else P.row('D. Drivers','None');
  P.row('E. Route to be travelled',r.route);
  P.h('SECTION G: SIGNATURES');P.line('Name of organiser: '+(r.requestedByName||'')+'    Contact: '+(r.organiserPhone||'')+'    Signature: ____________    Date: ________');P.line('Name of principal: '+(r.principalBy||sch.principal||'')+'    Signature: ____________    Date: ________');P.line('Name of SGB chairperson: '+(r.sgbBy||'')+'    Signature: ____________    Date: '+(exDay(r.sgbDate)||'________'));
  P.h('SECTION H: FOR OFFICIAL USE (recorded in SM App)');
  [['Circuit manager','circuit'],['District','district'],['Province','province']].forEach(function(o){if(d.chain.indexOf(o[1])>-1||r[o[1]+'By'])P.row(o[0],(r[o[1]+'By']?r[o[1]+'By']+', '+String(r[o[1]+'At']).slice(0,16)+'. '+(r[o[1]+'Note']||''):'Not decided yet'))});
  P.page();P.t('SUPPORTING DOCUMENTS TO BE ATTACHED (application 3 months before the trip)',{b:1,s:11});P.y+=2;var need=exNeeds(r);
  EXDOCS.forEach(function(dd,i){P.row((i+1)+'.',(X.docs[dd[0]]?'[X] ':'[  ] ')+dd[1]+(need[dd[0]]?'  *':''),150)});P.y+=4;P.line('Name of school principal: ______________________   Signature: ____________   Date: ________');
  P.page();P.t('LIST OF LEARNERS GOING: '+r.title,{b:1,s:11});P.t('School stamp and signed by the principal',{s:8.5});P.y+=2;xSort(X.lr.map(function(z){return z.l}),'surname').forEach(function(l,i){var z=X.lr.filter(function(q){return q.l.id===l.id})[0];P.row((i+1)+'. '+xName(l),'Grade '+l.grade+'   class '+(lab('Classes',l.classId)||'')+'   consent '+(z.x.consent||'No'))});
  doc.save(xFile('application_'+r.title)+'.pdf')}catch(e){toast(e.message)}}
async function exConsentPdf(blank){
 try{
  await loadScript(LIB.jspdf);var X=window.EXD,r=X.r,sch=scoped('Schools')[0]||{},P=exPdf(),doc=P.doc,first=true;
  var list=blank?[null]:xSort(X.lr.map(function(z){return z.l}),'surname');
  if(!list.length)return toast('Add learners first');
  list.forEach(function(l){
   if(!first)P.page();first=false;
   var par=l?(DB.Parents||[]).filter(function(p){return p.learnerId===l.id})[0]:null;
   P.t('PARENTAL TOUR CONSENT FORM',{b:1,s:13});P.t('To be completed by the parent, legal guardian or person acting in a parental capacity of the learner who will go on the tour.',{s:8.5});
   P.h('1. DETAILS OF LEARNER');P.row('1.1 Name',l?xName(l):'');P.row('1.2 Grade',l?l.grade:'');P.row('1.3 School',sch.name||lab('Schools',SCHOOL));
   P.h('2. DETAILS OF THE SCHOOL');P.row('2.1 District',sch.district);P.row('2.2 Name of school',sch.name||lab('Schools',SCHOOL));P.row('2.3 Name of principal',sch.principal);
   P.h('3. DETAILS OF TOUR');P.row('3.1 Destination',r.destination);P.row('3.2 Purpose of tour',r.purpose);P.row('3.3 Proposed departure date',exDay(r.date)+(r.departTime?' at '+r.departTime:''));P.row('3.4 Proposed arrival date',(exDay(r.endDate)||exDay(r.date))+(r.returnTime?' at '+r.returnTime:''));P.row('Transport',r.transport);P.row('Cost per learner',zR(Number(r.cost)||X.d.perLearner||0));P.row('Tour manager and adults going',r.supervisors);
   P.h('4. CONSENT BY PARENT / LEGAL GUARDIAN / PERSON ACTING IN PARENTAL CAPACITY');
   P.t('I, ______________________________ (parent / legal guardian / acting in parental capacity) consent to the above learner going on the tour, and confirm that I:',{s:9});
   ['4.1 have been advised of, and fully understand, the purpose, nature and risks of the tour;','4.2 have been informed by the school of all relevant details of the tour, including the itinerary, travel, accommodation and the contact details of the tour manager;','4.3 understand that if my child has an accident or is injured, all reasonable steps will be taken to contact me and, if I cannot be reached, the relatives named below, to obtain consent for any necessary emergency medical treatment or operation;','4.4 have completed the attached medical questionnaire to keep my child safe; and','4.5 have been given a copy of the school\'s discipline and safety rules under which the learner will go on the tour.'].forEach(function(t){P.t(t,{s:9,x:16,w:180})});
   P.y+=1;P.t('Emergency contacts (Name, relationship, home / work / cell / email):',{b:1,s:9});P.line('1. ______________________________  ____________________  ________________________________________');P.line('2. ______________________________  ____________________  ________________________________________');
   P.h('5. DETAILS AND SIGNATURE OF PARENT / LEGAL GUARDIAN');P.line('5.1 Name: '+(par?par.name||'':'')+'   5.2 Capacity: __________________');P.line('5.3 Address: ____________________________________________________________');P.line('5.4 Telephone: '+(par?par.phone||'':'__________________')+'   Cell number: __________________');P.line('5.5 Signature: ______________________________   5.6 Date: ________________');
   P.page();P.t('MEDICAL QUESTIONNAIRE'+(l?': '+xName(l):''),{b:1,s:12});P.t(r.title+', '+r.destination+', '+exDay(r.date),{s:9});P.y+=2;
   ['Medical conditions (asthma, diabetes, epilepsy, other):','Medication taken and when (attach a note for the tour manager):','Allergies (food, insect stings, medicines):','Special dietary needs:','Medical aid name and number:','Family doctor name and phone:','Is your child up to date with tetanus? Yes / No','Is your child prone to travel sickness? Yes / No','Anything else the tour manager should know:'].forEach(function(q){P.t(q,{s:9.5});P.y+=7});
   P.y+=3;P.t('In an emergency I authorise the tour manager to obtain medical treatment for my child.',{s:9});P.y+=3;P.line('Parent signature: ______________________________   Date: ________________')});
  doc.save(xFile((blank?'blank_consent_':'consent_forms_')+r.title)+'.pdf')}catch(e){toast(e.message)}}
function exBlankConsent(){window.EXD={r:{title:'Excursion',destination:'',purpose:'',date:'',endDate:'',cost:0},lr:[],D:[],d:{perLearner:0,chain:[]},docs:{}};return exConsentPdf(true)}
xReg('Excursions',exPage,function(){return xCan('Excursions',false)});

/* ---------- circuit, district, province and national: requests waiting for them ---------- */
var EQ={status:'*waiting'};
async function eqPage(){
 $('#main').innerHTML='<h2>Excursion Approvals</h2><div class="note">Excursions the principals have pre-approved and sent to your office. Open one to read the whole application and approve or decline.</div><div class="bar"><label>Show<select id="eqs">'+opts([['*waiting','Waiting for me'],['Approved','Approved'],['','All']],EQ.status)+'</select></label></div><div id="eql">Loading...</div>';
 $('#eqs').onchange=function(){EQ.status=this.value;eqDraw()};eqDraw()}
async function eqDraw(){
 try{
  var R=await api('excursionQueue',EQ.status==='*waiting'?{}:{status:EQ.status});EQ.rows=R;
  $('#eql').innerHTML=R.length?R.map(function(r,i){return'<div class="sec" style="cursor:pointer" onclick="eqOpen('+i+')"><b>'+esc(r.title)+'</b> '+exPill(r.status)+'<div>'+esc(r.schoolName)+'</div><div class="note">'+esc(r.destination)+' | '+esc(exDay(r.date))+' | '+(Number(r.learners)||0)+' learners | '+zR(Number(r.cost)||0)+' | '+esc(r.scope||'')+(r.overnight==='Yes'?' | overnight':'')+'</div><div class="note">Pre-approved by '+esc(r.principalName)+'</div></div>'}).join(''):'<div class="card">Nothing here.</div>'
 }catch(e){$('#eql').innerHTML='<div class="card">'+esc(e.message)+'</div>'}}
async function eqOpen(i){
 var q=EQ.rows[i];
 try{
  var d=await api('excursionGet',{id:q.excursionId}),r=d.excursion,end=exDay(r.endDate)||exDay(r.date),bad=function(v){return!exDay(v)||exDay(v)<end},docs={};try{docs=JSON.parse(r.docs||'{}')}catch(e){}
  var tc=(Number(r.costAccommodation)||0)+(Number(r.costTransport)||0)+(Number(r.costMeals)||0)||Number(r.totalCost)||0,need=exNeeds(r),mine=/^Awaiting /.test(r.status);
  $('#mbox').innerHTML='<h3>'+esc(r.title)+'</h3><div>'+esc(q.schoolName)+', '+esc(q.district)+'</div>'+exPill(r.status)+' <span class="note">'+esc(exChainText(d.chain))+'</span>'+
   '<div class="sec">'+esc(r.destination)+'<br>'+esc(exDay(r.date))+(r.endDate?' to '+esc(exDay(r.endDate)):'')+', '+esc(r.departTime||'')+' to '+esc(r.returnTime||'')+'<br>Grades: '+esc(r.grades)+' | Learners: '+d.learners+' ('+d.boys+' boys, '+d.girls+' girls), consent received: '+d.consent+'<br>Educators: '+(Number(r.educatorsMale)||0)+' male, '+(Number(r.educatorsFemale)||0)+' female | Parents: '+(Number(r.parentsMale)||0)+' male, '+(Number(r.parentsFemale)||0)+' female<br>Adults: '+esc(r.supervisors||'-')+'</div>'+
   '<div class="sec"><b>Purpose</b><br>'+esc(r.purpose)+'<br>Curriculum: '+esc(r.relevance||'-')+'<br>Activities: '+esc(r.activities||'-')+'<br>Overnight: '+esc(r.overnight||'No')+(r.overnight==='Yes'?', '+esc(r.nights||'?')+' nights, '+esc(r.accommodationType||'')+' '+esc(r.accommodationName||'')+', catering: '+esc(r.catering||'-'):'')+(r.lateReason?'<br><b>Late application:</b> '+esc(r.lateReason):'')+(r.exceptionReason?'<br><b>Fourth term:</b> '+esc(r.exceptionReason):'')+'</div>'+
   '<div class="sec"><b>Money</b><br>Accommodation '+zR(Number(r.costAccommodation)||0)+', transport '+zR(Number(r.costTransport)||0)+', meals '+zR(Number(r.costMeals)||0)+'. <b>Total '+zR(tc)+'</b> ('+zR(d.perLearner||0)+' per learner)<br>Funds: '+esc(r.fundingSource||'-')+'<br>Support for those who cannot pay: '+esc(r.supportStrategy||'-')+'</div>'+
   '<div class="sec"><b>Transport</b><br>'+esc(r.transport||'-')+', '+esc(r.transportCompany||'')+' '+esc(r.transportAddress||'')+'<br>Roadworthy expires '+esc(exDay(r.roadworthyExpiry)||'-')+(r.roadworthyExpiry&&bad(r.roadworthyExpiry)?' <b style="color:#c0392b">(before the trip ends)</b>':'')+'<br>Route: '+esc(r.route||'-')+
   d.drivers.map(function(x){return'<div class="note">Driver: '+esc(x.name)+', licence '+esc(x.licenceNo)+' '+esc(x.licenceCode||'')+' expires '+esc(exDay(x.licenceExpiry))+(bad(x.licenceExpiry)?' (!)':'')+', PrDP expires '+esc(exDay(x.prdpExpiry))+(bad(x.prdpExpiry)?' (!)':'')+', insurance '+esc(x.insuranceCompany)+' '+esc(x.policyNo)+'</div>'}).join('')+'</div>'+
   '<div class="sec"><b>Documents the school says are attached</b>'+EXDOCS.map(function(dd){return'<div class="note">'+(docs[dd[0]]?'[X] ':'[ ] ')+esc(dd[1])+(need[dd[0]]&&!docs[dd[0]]?' <b>(needed)</b>':'')+'</div>'}).join('')+'</div>'+
   '<div class="sec"><b>Safety</b><br>Risks: '+esc(r.riskAssessment)+'<br>Emergency plan: '+esc(r.emergencyPlan||'-')+'<br>Organiser: '+esc(r.requestedByName)+', '+esc(r.organiserPhone||'')+'<br>Principal: '+esc(r.principalBy||'')+(r.sgbBy?'<br>SGB chairperson: '+esc(r.sgbBy)+', signed '+esc(exDay(r.sgbDate)):'')+'</div>'+
   '<div class="sec"><b>History</b>'+d.steps.map(function(s){return'<div class="note">'+esc(String(s.time).slice(0,16))+': '+esc(s.action)+' by '+esc(s.by)+(s.note?' - '+esc(s.note):'')+'</div>'}).join('')+'</div>'+
   (mine&&['circuit','district','region','province','national'].indexOf(USER.level)>-1?'<label>Note<input id="eqn" placeholder="Required if you decline"></label><div class="bar"><button class="p" onclick="eqDo(\''+r.id+'\',\'stage_approve\')">Approve</button><button class="s" onclick="eqDo(\''+r.id+'\',\'stage_decline\')">Decline</button><button class="s" onclick="closeM()">Close</button></div>':'<div class="bar"><button class="s" onclick="closeM()">Close</button></div>');
  $('#modal').style.display='flex'}catch(e){toast(e.message)}}
async function eqDo(id,op){
 try{await api('excursionAct',{id:id,op:op,note:$('#eqn').value});closeM();toast(op==='stage_approve'?'Approved':'Declined');eqDraw()}catch(e){toast(e.message)}}
xReg('Excursion Approvals',eqPage,function(){return!!USER&&['district','region','province','national','circuit'].indexOf(USER.level)>-1});
XGRAPH['Excursions']=async function(){
 await xLoadAll(['Excursions']);var R=scoped('Excursions'),m={},c={};
 R.forEach(function(r){m[r.status]=(m[r.status]||0)+1;var k=exDay(r.date).slice(0,7);if(k.length===7)c[k]=(c[k]||0)+1});var ks=Object.keys(m),mk=Object.keys(c).sort();
 return{title:'Excursions',charts:[{name:'Requests by status',spec:{type:'donut',cat:'Status',labels:ks,series:[{name:'Requests',values:ks.map(function(k){return m[k]})}]}},{name:'Excursions per month',spec:{type:'bar',cat:'Month',labels:mk.map(function(x){return XMON[Number(x.slice(5))-1]+' '+x.slice(2,4)}),series:[{name:'Excursions',values:mk.map(function(k){return c[k]})}]}}]}};
loadScript('features17.js').catch(function(){toast('Could not load features17.js')});
