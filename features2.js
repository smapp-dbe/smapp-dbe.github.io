/* SM App features, build A. Loaded by features.js.
   Adds: Year Rollover (with undo), Learner Profile (view, print, download), Sick Bay Report,
   Discipline Report, Download CSV and Print on every list. */

/* ---------- tables and menu ---------- */
T.Transfers='learnerId:ref(Learners),type:sel(Transfer out|Transfer in|Class change|Reinstated|Completed school),date:date,fromSchool,toSchool,reason,status:sel(Completed|Pending),schoolId:ref(Schools)';
T.SickBay='date:date,time,learnerId:ref(Learners),complaint,category:sel(Stomach bug|Headache|Fever or flu|Injury|Asthma or allergy|Period pain|Other),treatment,sentHome:sel(No|Yes),parentNotified:sel(Yes|No),attendedBy,followUp,schoolId:ref(Schools)';
T.Interviews='learnerId:ref(Learners),date:date,type:sel(Learner|Parent|Counselling|Disciplinary),conductedBy,remarks,followUp,confidential:sel(No|Yes),schoolId:ref(Schools)';
T.Detentions='learnerId:ref(Learners),date:date,reason,duration,served:sel(Yes|No),issuedBy,schoolId:ref(Schools)';
T.Activities='learnerId:ref(Learners),activity,type:sel(Sport|Cultural|Academic|Service|Robotics),role,season,achievements,schoolId:ref(Schools)';
T.YearPlan='grade,term:sel(1|2|3|4),date:date,title,type:sel(Assessment|Exam|Event|Meeting|Sport|Holiday),notes,schoolId:ref(Schools)';
T.LearnerInfo='learnerId:ref(Learners),residence:sel(Home|Hostel),hostel,transport,leavingPlan,growthPlan,careerInterest,scholarshipNotes,strengths,supportNotes,schoolId:ref(Schools)';
T.LearnerSensitive='learnerId:ref(Learners),sassaGrant:sel(No|Yes),grantType:sel(None|Child Support Grant|Foster Child Grant|Care Dependency Grant|Disability Grant|Child maintenance (court order)|Social Relief of Distress|Other),disability,learningChallenge,medicalConditions,allergies,medication,emergencyContact,counsellorNotes,consent:sel(Yes|No),schoolId:ref(Schools)';
xAddMenu('Learners',['Learner Profile','Activities']);
xAddMenu('Daily',['YearPlan','Detentions','Interviews']);
xAddMenu('Health & Welfare',['SickBay','Sick Bay Report','Discipline Report']);
xAddMenu('Admin',['Year Rollover']);

/* classes of earlier years are hidden from lists once a school has newer classes */
var _scopedY=scoped;
scoped=function(t){
 var r=_scopedY(t);
 if(t!=='Classes')return r;
 var mx={};(DB.Classes||[]).forEach(function(c){var y=Number(c.year)||0;if(y>(mx[c.schoolId]||0))mx[c.schoolId]=y});
 return r.filter(function(c){return(Number(c.year)||mx[c.schoolId]||0)>=(mx[c.schoolId]||0)})};

/* ---------- print + CSV for every list ---------- */
(function(){var st=document.createElement('style');st.textContent='@media print{body.pp main{display:none!important}header,nav,.bar,#toast,#modal,#pv,.noprint{display:none!important}body{background:#fff!important;color:#000!important}main{padding:0!important}table{font-size:10px}th{background:#ddd!important;color:#000!important}#pfo{position:static!important;background:#fff!important;color:#000!important}#pfo .lph{display:none!important}}#pfo{position:fixed;inset:0;background:var(--bg);display:none;flex-direction:column;z-index:15}#pfo .lph{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:8px;background:var(--hd);color:#fff}#pfo .lph b{flex:1;min-width:120px}#pfo .lph button{background:none;border:1px solid #ffffff66;color:#fff;border-radius:6px;padding:5px 9px}#pfb{flex:1;overflow:auto;padding:12px}.pill{display:inline-block;padding:2px 8px;border-radius:10px;font-size:11px;background:var(--bd);margin:2px 4px 2px 0}.pill.g{background:#1e8e5a33}.pill.r{background:#c0392b33}.sec{background:var(--card);border:1px solid var(--bd);border-radius:8px;padding:10px;margin-bottom:10px}.sec h4{margin:0 0 6px}';document.head.appendChild(st);
 var d=document.createElement('div');d.id='pfo';d.innerHTML='<div class="lph"><b id="pft"></b><button onclick="yProfPrint()">Print</button><button onclick="yProfPDF()">Download PDF</button><button id="pfe" onclick="yEdit()">Edit info</button><button onclick="yProfClose()">Close</button></div><div id="pfb"></div>';document.body.appendChild(d)})();
function xCSV(t){
 var fs=F(t).filter(function(f){return f.k!=='password'}),rows=scoped(t);
 var q=function(v){v=String(v==null?'':v);return/[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
 var csv=[fs.map(function(f){return f.k}).join(',')].concat(rows.map(function(r){return fs.map(function(f){var v=r[f.k];if(f.ty==='ref')v=lab(f.a,v);if(f.ty==='date')v=String(v||'').slice(0,10);return q(v)}).join(',')})).join('\n');
 var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=t+'.csv';a.click()}
var _gridY=grid;
grid=async function(t){
 await _gridY(t);
 var bar=document.querySelector('#main .bar');
 if(bar&&!bar.querySelector('.xtool'))bar.insertAdjacentHTML('beforeend','<span class="xtool"><button class="s" onclick="xCSV(\''+t+'\')">Download CSV</button> <button class="s" onclick="window.print()">Print</button></span>');
 if(t==='Learners'){
  var tb=document.getElementById('tb');
  var add=function(){tb.querySelectorAll('tr').forEach(function(tr){if(tr.querySelector('.pbtn'))return;var b=tr.querySelector('button[onclick^="openForm("]');if(!b)return;var m=/openForm\('Learners','([^']+)'\)/.exec(b.getAttribute('onclick'));if(m)b.insertAdjacentHTML('beforebegin','<button class="s pbtn" onclick="yProf(\''+m[1]+'\')">Profile</button> ')})};
  add();new MutationObserver(add).observe(tb,{childList:true})}};

/* =====================================================================
   LEARNER PROFILE
   ===================================================================== */
var YP={P:null,lid:''};
function yAllowed(t){return xCan(t,false)}
async function yLoadProfile(){
 var list=['Learners','Classes','Subjects','Tasks','Marks','Attendance','Reports','Promotion','Parents','LearnerInfo','Incidents','Detentions','Library','LibraryLoans','Activities','YearPlan','Schools','Staff','Transfers'];
 ['LearnerSensitive','SickBay','Interviews'].forEach(function(t){if(yAllowed(t))list.push(t)});
 await xLoadAll(list);['LearnerSensitive','SickBay','Interviews'].forEach(function(t){if(!DB[t])DB[t]=[]});xBuildMI()}
function yLvlName(v){return v===null?'-':Math.round(v)+'% (L'+lvl(Math.round(v))+')'}
function yBuild(lid){
 var l=DB.Learners.filter(function(x){return x.id===lid})[0],y=xYear(),P={l:l};
 var cls=DB.Classes.filter(function(c){return c.id===l.classId})[0];P.cls=cls;P.school=DB.Schools.filter(function(s){return s.id===l.schoolId})[0];
 var cs=classStats(l.classId),me=cs.filter(function(d){return d.l.id===lid})[0];
 P.subjects=me?me.v.subs.map(function(sb){var t=me.v.tp[sb],g=t.filter(function(x){return x!==null});return{name:lab('Subjects',sb),t:t,yr:xAvg(g),latest:g.length?g[g.length-1]:null}}):[];
 P.terms=me?me.avg:[null,null,null,null];
 var got=P.terms.filter(function(x){return x!==null});P.latestAvg=got.length?got[got.length-1]:null;P.prevAvg=got.length>1?got[got.length-2]:null;
 var lt=P.terms.reduce(function(p,x,i){return x!==null?i:p},-1);
 var all=cs.map(function(d){return d.avg[lt]}).filter(function(x){return x!==null});P.pos=lt>=0&&P.terms[lt]!==null?1+all.filter(function(x){return x>P.terms[lt]}).length:null;P.of=all.length;
 var att=DB.Attendance.filter(function(a){return a.learnerId===lid&&String(a.date).slice(0,4)===y});
 P.absent=att.filter(function(a){return a.status==='Absent'}).length;P.late=att.filter(function(a){return a.status==='Late'}).length;
 P.inc=DB.Incidents.filter(function(i){return i.learnerId===lid});P.det=DB.Detentions.filter(function(d){return d.learnerId===lid});
 P.intv=DB.Interviews.filter(function(i){return i.learnerId===lid});P.sick=DB.SickBay.filter(function(s){return s.learnerId===lid});
 P.parents=DB.Parents.filter(function(p){return p.learnerId===lid});
 P.info=DB.LearnerInfo.filter(function(i){return i.learnerId===lid})[0]||null;P.sens=DB.LearnerSensitive.filter(function(i){return i.learnerId===lid})[0]||null;
 P.acts=DB.Activities.filter(function(a){return a.learnerId===lid});
 var loans=DB.LibraryLoans.filter(function(x){return x.borrowerType==='Learner'&&x.borrowerId===lid}).map(function(x){return{title:lab('Library',x.bookId),issued:String(x.issued).slice(0,10),due:String(x.due).slice(0,10),returned:String(x.returned||'').slice(0,10)}});
 P.out=loans.filter(function(x){return!x.returned});P.loans=loans;
 P.plan=DB.YearPlan.filter(function(p){return(p.schoolId===l.schoolId||p.schoolId==='')&&String(p.grade)===String(l.grade)}).sort(function(a,b){return String(a.date)<String(b.date)?-1:1});
 var hist={};DB.Reports.filter(function(r){return r.learnerId===lid&&String(r.year)!==y}).forEach(function(r){var o=hist[r.year]||(hist[r.year]=[]);o.push(Number(r.termMark))});
 P.hist=Object.keys(hist).sort().map(function(k){return{year:k,avg:xAvg(hist[k])}});
 P.promo=DB.Promotion.filter(function(p){return p.learnerId===lid}).sort(function(a,b){return String(a.year)<String(b.year)?-1:1});
 P.ins=yInsights(P);return P}
/* indicators only: not a diagnosis or a psychological assessment */
function yInsights(P){
 var o={strengths:[],needs:[],flags:[],steps:[],scholar:null},s=P.subjects.filter(function(x){return x.latest!==null}).sort(function(a,b){return b.latest-a.latest});
 s.slice(0,2).forEach(function(x){if(x.latest>=65)o.strengths.push(x.name+' ('+Math.round(x.latest)+'%)')});
 s.slice(-2).reverse().forEach(function(x){if(x.latest<50)o.needs.push(x.name+' ('+Math.round(x.latest)+'%)')});
 if(P.latestAvg!==null&&P.prevAvg!==null){var d=P.latestAvg-P.prevAvg;if(d>=5)o.strengths.push('Improving: up '+Math.round(d)+' points on the previous term');if(d<=-5){o.needs.push('Dropping: down '+Math.round(-d)+' points on the previous term');o.steps.push('Meet the learner and guardian to find out what has changed this term.')}}
 if(P.absent>=10){o.flags.push(P.absent+' days absent this year');o.steps.push('Discuss attendance with the guardian and check for health or transport problems.')}
 if(P.inc.length+P.det.length>=3){o.flags.push((P.inc.length)+' incidents and '+P.det.length+' detentions recorded');o.steps.push('Arrange a support conversation or counsellor referral.')}
 if(P.sick.length>=4){o.flags.push(P.sick.length+' sick bay visits');o.steps.push('Check with the guardian whether a medical follow-up is needed.')}
 if(!P.acts.length)o.steps.push('Encourage the learner to join a sport, cultural or academic activity.');
 if(o.needs.length)o.steps.push('Offer extra support or a catch-up programme in: '+o.needs.map(function(x){return x.replace(/ \(.*/,'')}).join(', ')+'.');
 if(P.latestAvg!==null&&P.latestAvg>=75&&(P.prevAvg===null||P.prevAvg>=70)&&P.absent<10&&P.inc.length<=1){o.scholar={eligible:true,why:'Average '+Math.round(P.latestAvg)+'% with good attendance and behaviour'};o.steps.push('Add to the bursary and scholarship shortlist. Consider extension work, Olympiads or leadership roles.')}
 else if(P.latestAvg!==null&&P.latestAvg>=65)o.steps.push('Offer extension work to build towards a merit award.');
 return o}
async function yProf(lid){
 YP.lid=lid;$('#pfo').style.display='flex';$('#pfb').innerHTML='<p>Loading profile...</p>';
 try{await yLoadProfile();YP.P=yBuild(lid);yProfDraw();if(YP.P.sens)api('audit',{table:'LearnerSensitive',id:lid,what:'view profile'}).catch(function(){})}catch(e){$('#pfb').innerHTML='<div class="card err">'+esc(e.message)+'</div>'}}
function yProfClose(){$('#pfo').style.display='none'}
function yPill(t,c){return'<span class="pill '+(c||'')+'">'+esc(t)+'</span>'}
function yProfDraw(){
 var P=YP.P,l=P.l,I=P.info||{},S=P.sens,h='';
 $('#pft').textContent=xName(l);$('#pfe').style.display=xCan('LearnerInfo',true)?'':'none';
 h+='<div class="sec"><b style="font-size:16px">'+esc(xName(l))+'</b><br>'+esc(P.school?P.school.name:'')+'<br>Learner no '+esc(l.learnerNo)+' | Grade '+esc(l.grade)+' | Class '+esc(P.cls?P.cls.name:'')+' | '+esc(l.gender)+' | Born '+esc(String(l.dob).slice(0,10))+'<br>'+yPill(I.residence==='Hostel'?'Boarder: '+(I.hostel||'hostel'):'Lives at home')+(I.transport?yPill('Transport: '+I.transport):'')+(l.status==='Left'?yPill('Left school','r'):'')+(P.ins.scholar?yPill('Scholarship candidate','g'):'')+'</div>';
 h+='<div class="sec"><h4>Guardian contacts</h4>'+(P.parents.length?P.parents.map(function(p){return esc(p.name)+' ('+esc(p.relationship)+'): '+esc(p.phone)+(p.email?', '+esc(p.email):'')}).join('<br>'):'<span class="note">No guardian on file</span>')+'</div>';
 h+='<div class="sec"><h4>Academic performance</h4><div class="tw"><table><thead><tr><th>Subject</th><th>T1</th><th>T2</th><th>T3</th><th>T4</th><th>Year</th></tr></thead><tbody>'+P.subjects.map(function(s){return'<tr><td>'+esc(s.name)+'</td>'+s.t.map(function(v){return'<td>'+(v===null?'-':Math.round(v))+'</td>'}).join('')+'<td><b>'+(s.yr===null?'-':Math.round(s.yr))+'</b></td></tr>'}).join('')+'<tr><td><b>Average</b></td>'+P.terms.map(function(v){return'<td><b>'+(v===null?'-':Math.round(v))+'</b></td>'}).join('')+'<td></td></tr></tbody></table></div>'+(P.pos?'Class position: '+P.pos+' of '+P.of+'. ':'')+(P.hist.length?'Previous years: '+P.hist.map(function(x){return x.year+': '+Math.round(x.avg)+'%'}).join(', '):'')+'</div>';
 h+='<div class="sec"><h4>Attendance and behaviour (this year)</h4>Days absent: <b>'+P.absent+'</b> | Late: '+P.late+' | Incidents: '+P.inc.length+' | Detentions: '+P.det.length+'<br>'+P.inc.slice(-5).map(function(i){return esc(String(i.date).slice(0,10))+': '+esc(i.type)+' ('+esc(i.action)+')'}).join('<br>')+(P.det.length?'<br>Detentions: '+P.det.slice(-3).map(function(d){return esc(String(d.date).slice(0,10))+' '+esc(d.reason)}).join('; '):'')+'</div>';
 if(P.intv.length)h+='<div class="sec"><h4>Interviews and remarks</h4>'+P.intv.map(function(i){return esc(String(i.date).slice(0,10))+' ('+esc(i.type)+', '+esc(i.conductedBy)+'): '+esc(i.remarks)+(i.followUp?' <i>Follow-up: '+esc(i.followUp)+'</i>':'')}).join('<br>')+'</div>';
 h+='<div class="sec"><h4>Activities</h4>'+(P.acts.length?P.acts.map(function(a){return yPill(a.activity+(a.role?' - '+a.role:''))}).join(''):'<span class="note">None recorded</span>')+'</div>';
 h+='<div class="sec"><h4>Library</h4>'+(P.out.length?'On loan: '+P.out.map(function(x){return esc(x.title)+' (due '+esc(x.due)+')'}).join(', '):'No books on loan')+(P.loans.length?'<br><span class="note">History: '+P.loans.map(function(x){return esc(x.title)+' '+esc(x.issued)}).join('; ')+'</span>':'')+'</div>';
 h+='<div class="sec"><h4>Plans</h4>School leaving plan: <b>'+esc(I.leavingPlan||'Not set')+'</b><br>Growth plan: <b>'+esc(I.growthPlan||'Not set')+'</b><br>Career interest: '+esc(I.careerInterest||'-')+'</div>';
 if(P.plan.length)h+='<div class="sec"><h4>Year plan for Grade '+esc(l.grade)+'</h4>'+P.plan.map(function(p){return'Term '+esc(p.term)+', '+esc(String(p.date).slice(0,10))+': '+esc(p.title)+' ('+esc(p.type)+')'}).join('<br>')+'</div>';
 if(yAllowed('SickBay')||S)h+='<div class="sec"><h4>Health <span class="note">(confidential)</span></h4>Sick bay visits: '+P.sick.length+(P.sick.length?' ('+P.sick.slice(-3).map(function(s){return esc(String(s.date).slice(0,10))+' '+esc(s.category)}).join(', ')+')':'')+(S?'<br>Medical conditions: '+esc(S.medicalConditions||'None recorded')+'<br>Allergies: '+esc(S.allergies||'None recorded')+'<br>Medication: '+esc(S.medication||'None recorded')+'<br>Learning challenge: '+esc(S.learningChallenge||'None recorded')+'<br>Disability: '+esc(S.disability||'None recorded')+'<br>SASSA grant: '+esc(S.sassaGrant||'Not recorded')+(S.grantType&&S.grantType!=='None'?' ('+esc(S.grantType)+')':'')+'<br>Emergency contact: '+esc(S.emergencyContact||'-'):'')+'</div>';
 h+='<div class="sec"><h4>Strengths and support needs</h4><div class="note">Indicators from marks, attendance and behaviour only. This is not a diagnosis or psychological assessment. Discuss concerns with the school counsellor.</div>Strengths: '+(P.ins.strengths.length?P.ins.strengths.map(function(x){return yPill(x,'g')}).join(''):'<span class="note">Not enough data yet</span>')+'<br>Needs improvement: '+(P.ins.needs.length?P.ins.needs.map(function(x){return yPill(x,'r')}).join(''):'<span class="note">None flagged</span>')+(P.ins.flags.length?'<br>Flags: '+P.ins.flags.map(function(x){return yPill(x,'r')}).join(''):'')+(P.ins.scholar?'<br><b>Scholarship eligible:</b> '+esc(P.ins.scholar.why):'')+(P.ins.steps.length?'<br>Suggested next steps:<ul>'+P.ins.steps.map(function(x){return'<li>'+esc(x)+'</li>'}).join('')+'</ul>':'')+'</div>';
 $('#pfb').innerHTML=h}
function yProfPrint(){document.body.classList.add('pp');window.print();setTimeout(function(){document.body.classList.remove('pp')},800)}
function yEdit(){
 var P=YP.P,I=P.info||{},S=P.sens||{},canS=xCan('LearnerSensitive',true);
 var fld=function(p,k,lb,v,sel){return'<label>'+lb+(sel?'<select id="'+p+k+'">'+opts(sel.map(function(o){return[o,o]}),v||sel[0])+'</select>':'<input id="'+p+k+'" value="'+esc(v||'')+'">')+'</label>'};
 var h='<div class="sec"><h4>Edit: '+esc(xName(P.l))+'</h4><div class="bar" style="align-items:flex-start;flex-direction:column">'+fld('ei_','residence','Residence',I.residence,['Home','Hostel'])+fld('ei_','hostel','Hostel or block',I.hostel)+fld('ei_','transport','How the learner gets to school',I.transport)+fld('ei_','leavingPlan','School leaving plan',I.leavingPlan)+fld('ei_','growthPlan','Growth plan',I.growthPlan)+fld('ei_','careerInterest','Career interest',I.careerInterest)+'</div>';
 if(canS)h+='<h4>Confidential</h4><div class="bar" style="align-items:flex-start;flex-direction:column">'+fld('es_','sassaGrant','Receives a grant',S.sassaGrant,['No','Yes'])+fld('es_','grantType','Type of grant',S.grantType||'None',['None','Child Support Grant','Foster Child Grant','Care Dependency Grant','Disability Grant','Child maintenance (court order)','Social Relief of Distress','Other'])+fld('es_','medicalConditions','Medical conditions',S.medicalConditions)+fld('es_','allergies','Allergies',S.allergies)+fld('es_','medication','Medication',S.medication)+fld('es_','learningChallenge','Learning challenges',S.learningChallenge)+fld('es_','disability','Disability',S.disability)+fld('es_','emergencyContact','Emergency contact',S.emergencyContact)+fld('es_','consent','Guardian consent to record this',S.consent,['Yes','No'])+'</div>';
 h+='<div class="bar" style="margin-top:10px"><button class="p" onclick="yEditSave()">Save</button><button class="s" onclick="yProfDraw()">Cancel</button></div></div>';
 $('#pfb').innerHTML=h}
async function yEditSave(){
 var P=YP.P,g=function(p,k){var e=document.getElementById(p+k);return e?e.value.trim():''};
 var ri={learnerId:P.l.id,schoolId:P.l.schoolId,residence:g('ei_','residence'),hostel:g('ei_','hostel'),transport:g('ei_','transport'),leavingPlan:g('ei_','leavingPlan'),growthPlan:g('ei_','growthPlan'),careerInterest:g('ei_','careerInterest'),updated:today()};
 if(P.info)ri.id=P.info.id;
 try{await api('save',{table:'LearnerInfo',record:ri});
  if(xCan('LearnerSensitive',true)&&document.getElementById('es_medicalConditions')){var rs={learnerId:P.l.id,schoolId:P.l.schoolId,updated:today()};['sassaGrant','grantType','medicalConditions','allergies','medication','learningChallenge','disability','emergencyContact','consent'].forEach(function(k){rs[k]=g('es_',k)});if(P.sens)rs.id=P.sens.id;await api('save',{table:'LearnerSensitive',record:rs});await api('audit',{table:'LearnerSensitive',id:P.l.id,what:'edit'}).catch(function(){})}
  await load('LearnerInfo',true);if(xCan('LearnerSensitive',false))await load('LearnerSensitive',true);YP.P=yBuild(P.l.id);toast('Saved');yProfDraw()}catch(e){toast(e.message)}}
async function yProfPDF(){
 var P=YP.P;if(!P)return;
 try{await loadScript(LIB.jspdf);var doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'}),y=32,I=P.info||{},S=P.sens;xLogoPdf(doc,176,6,22);
  var nl=function(t,b,sz){doc.setFont('helvetica',b?'bold':'normal');doc.setFontSize(sz||9);doc.splitTextToSize(String(t),182).forEach(function(s){if(y>282){doc.addPage();y=20}doc.text(s,14,y);y+=(sz||9)*0.5+1.2})};
  var hd=function(t){y+=3;nl(t,true,11)};
  doc.setFillColor(22,35,59);doc.rect(0,0,210,24,'F');doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(15);doc.text(String(P.school?P.school.name:'School'),14,11);doc.setFontSize(10);doc.setFont('helvetica','normal');doc.text('Learner Profile - '+xYear(),14,18);doc.setTextColor(30,30,30);
  nl(xName(P.l),true,13);nl('Learner no '+P.l.learnerNo+'   Grade '+P.l.grade+'   Class '+(P.cls?P.cls.name:'')+'   '+P.l.gender+'   Born '+String(P.l.dob).slice(0,10));
  nl((I.residence==='Hostel'?'Boarder ('+(I.hostel||'hostel')+')':'Lives at home')+(I.transport?'   Transport: '+I.transport:''));
  hd('Guardian contacts');if(P.parents.length)P.parents.forEach(function(p){nl(p.name+' ('+p.relationship+'): '+p.phone+(p.email?', '+p.email:''))});else nl('None on file');
  hd('Academic performance');P.subjects.forEach(function(s){nl(s.name+':  '+s.t.map(function(v,i){return'T'+(i+1)+' '+(v===null?'-':Math.round(v))}).join('   ')+'   Year '+(s.yr===null?'-':Math.round(s.yr)))});
  nl('Term averages: '+P.terms.map(function(v,i){return'T'+(i+1)+' '+(v===null?'-':Math.round(v))}).join('   ')+(P.pos?'   Position '+P.pos+' of '+P.of:''),true);
  if(P.hist.length)nl('Previous years: '+P.hist.map(function(x){return x.year+' '+Math.round(x.avg)+'%'}).join(', '));
  hd('Attendance and behaviour');nl('Days absent '+P.absent+'   Late '+P.late+'   Incidents '+P.inc.length+'   Detentions '+P.det.length);
  P.inc.slice(-6).forEach(function(i){nl(String(i.date).slice(0,10)+': '+i.type+' - '+i.description+' ('+i.action+')')});
  if(P.intv.length){hd('Interviews and remarks');P.intv.forEach(function(i){nl(String(i.date).slice(0,10)+' ('+i.type+', '+i.conductedBy+'): '+i.remarks)})}
  hd('Activities');nl(P.acts.length?P.acts.map(function(a){return a.activity+(a.role?' ('+a.role+')':'')}).join(', '):'None recorded');
  hd('Library');nl(P.out.length?'On loan: '+P.out.map(function(x){return x.title+' (due '+x.due+')'}).join(', '):'No books on loan');if(P.loans.length)nl('History: '+P.loans.map(function(x){return x.title+' '+x.issued}).join('; '));
  hd('Plans');nl('School leaving plan: '+(I.leavingPlan||'Not set'));nl('Growth plan: '+(I.growthPlan||'Not set'));nl('Career interest: '+(I.careerInterest||'-'));
  if(P.plan.length){hd('Year plan: Grade '+P.l.grade);P.plan.forEach(function(p){nl('Term '+p.term+', '+String(p.date).slice(0,10)+': '+p.title+' ('+p.type+')')})}
  if(S||P.sick.length){hd('Health (confidential)');nl('Sick bay visits: '+P.sick.length);if(S){nl('Medical conditions: '+(S.medicalConditions||'None recorded'));nl('Allergies: '+(S.allergies||'None recorded'));nl('Medication: '+(S.medication||'None recorded'));nl('Learning challenge: '+(S.learningChallenge||'None recorded')+'   Disability: '+(S.disability||'None recorded'));nl('Grant: '+(S.sassaGrant||'Not recorded')+(S.grantType&&S.grantType!=='None'?' ('+S.grantType+')':'')+'   Emergency contact: '+(S.emergencyContact||'-'))}}
  hd('Strengths and support needs');nl('Indicators from marks, attendance and behaviour only. Not a diagnosis or psychological assessment.');nl('Strengths: '+(P.ins.strengths.join('; ')||'Not enough data yet'));nl('Needs improvement: '+(P.ins.needs.join('; ')||'None flagged'));if(P.ins.flags.length)nl('Flags: '+P.ins.flags.join('; '));if(P.ins.scholar)nl('Scholarship eligible: '+P.ins.scholar.why,true);P.ins.steps.forEach(function(s){nl('- '+s)});
  await viewPdf(doc.output('blob'),'Profile-'+P.l.surname+'-'+P.l.firstName+'.pdf')}catch(e){toast(e.message)}}
async function yProfScreen(){
 await xLoadAll(['Learners','Classes']);
 $('#main').innerHTML='<h2>Learner Profile</h2><div class="bar"><label>Search<input id="ps" placeholder="Name, learner no or ID number"></label><label>Class<select id="pk">'+opts([['','All classes']].concat(xSort(scoped('Classes'),'name').map(function(c){return[c.id,c.name]})),'')+'</select></label></div><div class="tw"><table><thead><tr><th>Learner</th><th>Class</th><th></th></tr></thead><tbody id="pl"></tbody></table></div>';
 var draw=function(){var q=$('#ps').value.toLowerCase(),k=$('#pk').value;$('#pl').innerHTML=xSort(scoped('Learners').filter(function(l){return l.status!=='Left'&&(!k||l.classId===k)&&(!q||(xName(l)+l.learnerNo+l.idNo).toLowerCase().indexOf(q)>-1)}),'surname').slice(0,40).map(function(l){return'<tr><td>'+esc(xName(l))+'</td><td>'+esc(lab('Classes',l.classId))+'</td><td><button class="s" onclick="yProf(\''+l.id+'\')">Open profile</button></td></tr>'}).join('')};
 $('#ps').oninput=draw;$('#pk').onchange=draw;draw()}
xReg('Learner Profile',yProfScreen,function(){return xCan('Learners',false)});

/* =====================================================================
   SICK BAY REPORT and DISCIPLINE REPORT
   ===================================================================== */
function yFrom(v){var y=xYear(),d=new Date();if(v==='y')return y+'-01-01';if(v==='30'){d.setDate(d.getDate()-30);return d.toISOString().slice(0,10)}var t=Number(v);return y+'-'+['01-01','04-01','07-01','10-01'][t-1]}
var YPER=[['y','This year'],['30','Last 30 days'],['1','Term 1 onwards'],['2','Term 2 onwards'],['3','Term 3 onwards'],['4','Term 4 onwards']];
async function ySick(){
 await xLoadAll(['SickBay','Learners','Classes']);
 $('#main').innerHTML='<h2>Sick Bay Report</h2><div class="bar"><label>Period<select id="sp">'+opts(YPER,'y')+'</select></label><button class="s" onclick="window.print()">Print</button></div><div id="sx"></div>';
 $('#sp').onchange=ySickDraw;ySickDraw()}
function ySickDraw(){
 var from=yFrom($('#sp').value),L={};scoped('Learners').forEach(function(l){L[l.id]=l});
 var r=scoped('SickBay').filter(function(x){return String(x.date).slice(0,10)>=from&&L[x.learnerId]});
 var by={},mo={},per={},home=0;r.forEach(function(x){by[x.category]=(by[x.category]||0)+1;var m=String(x.date).slice(0,7);mo[m]=(mo[m]||0)+1;per[x.learnerId]=(per[x.learnerId]||0)+1;if(x.sentHome==='Yes')home++});
 var mx=Math.max.apply(null,Object.keys(by).map(function(k){return by[k]}).concat([1])),mm=Math.max.apply(null,Object.keys(mo).map(function(k){return mo[k]}).concat([1]));
 var freq=Object.keys(per).filter(function(k){return per[k]>=3}).sort(function(a,b){return per[b]-per[a]});
 $('#sx').innerHTML='<div class="stats"><div class="stat"><b>'+r.length+'</b>Visits</div><div class="stat"><b>'+home+'</b>Sent home</div><div class="stat"><b>'+Object.keys(per).length+'</b>Learners seen</div><div class="stat"><b>'+freq.length+'</b>Frequent visitors (3+)</div></div>'+
 '<div class="card"><b>By type of illness</b>'+Object.keys(by).sort(function(a,b){return by[b]-by[a]}).map(function(k){return xBar(k,100*by[k]/mx,by[k]+' ('+Math.round(100*by[k]/r.length)+'%)')}).join('')+'</div>'+
 '<div class="card"><b>By month</b>'+Object.keys(mo).sort().map(function(k){return xBar(k,100*mo[k]/mm,String(mo[k]))}).join('')+'</div>'+
 '<div class="card"><b>Frequent visitors</b>'+(freq.length?'<div class="tw"><table><thead><tr><th>Learner</th><th>Class</th><th>Visits</th></tr></thead><tbody>'+freq.map(function(k){return'<tr><td>'+esc(xName(L[k]))+'</td><td>'+esc(lab('Classes',L[k].classId))+'</td><td>'+per[k]+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="note">None</div>')+'</div>'}
xReg('Sick Bay Report',ySick,function(){return xCan('SickBay',false)});
async function yDisc(){
 await xLoadAll(['Incidents','Detentions','Interviews','Learners','Classes']);
 $('#main').innerHTML='<h2>Discipline Report</h2><div class="bar"><label>Period<select id="dp">'+opts(YPER,'y')+'</select></label><button class="s" onclick="window.print()">Print</button></div><div id="dx2"></div>';
 $('#dp').onchange=yDiscDraw;yDiscDraw()}
function yDiscDraw(){
 var from=yFrom($('#dp').value),L={};scoped('Learners').forEach(function(l){L[l.id]=l});
 var inc=scoped('Incidents').filter(function(x){return String(x.date).slice(0,10)>=from&&L[x.learnerId]}),det=DB.Detentions.filter(function(x){return String(x.date).slice(0,10)>=from&&L[x.learnerId]}),iv=xCan('Interviews',false)?DB.Interviews.filter(function(x){return String(x.date).slice(0,10)>=from&&L[x.learnerId]&&x.type==='Disciplinary'}):[];
 var ty={},cl={},per={};inc.forEach(function(x){ty[x.type]=(ty[x.type]||0)+1;var c=lab('Classes',L[x.learnerId].classId);cl[c]=(cl[c]||0)+1;per[x.learnerId]=(per[x.learnerId]||0)+1});det.forEach(function(x){per[x.learnerId]=(per[x.learnerId]||0)+1});
 var mt=Math.max.apply(null,Object.keys(ty).map(function(k){return ty[k]}).concat([1])),mc=Math.max.apply(null,Object.keys(cl).map(function(k){return cl[k]}).concat([1]));
 var rep=Object.keys(per).filter(function(k){return per[k]>=2}).sort(function(a,b){return per[b]-per[a]}),served=det.filter(function(d){return d.served==='Yes'}).length;
 $('#dx2').innerHTML='<div class="stats"><div class="stat"><b>'+inc.length+'</b>Incidents</div><div class="stat"><b>'+det.length+'</b>Detentions ('+served+' served)</div><div class="stat"><b>'+iv.length+'</b>Disciplinary interviews</div><div class="stat"><b>'+rep.length+'</b>Repeat learners (2+)</div></div>'+
 '<div class="card"><b>Incidents by type</b>'+Object.keys(ty).sort(function(a,b){return ty[b]-ty[a]}).map(function(k){return xBar(k,100*ty[k]/mt,String(ty[k]))}).join('')+'</div>'+
 '<div class="card"><b>Incidents by class</b>'+Object.keys(cl).sort(function(a,b){return cl[b]-cl[a]}).map(function(k){return xBar(k,100*cl[k]/mc,String(cl[k]))}).join('')+'</div>'+
 '<div class="card"><b>Repeat learners</b>'+(rep.length?'<div class="tw"><table><thead><tr><th>Learner</th><th>Class</th><th>Incidents and detentions</th><th></th></tr></thead><tbody>'+rep.map(function(k){return'<tr><td>'+esc(xName(L[k]))+'</td><td>'+esc(lab('Classes',L[k].classId))+'</td><td>'+per[k]+'</td><td class="noprint"><button class="s" onclick="yProf(\''+k+'\')">Profile</button></td></tr>'}).join('')+'</tbody></table></div>':'<div class="note">None</div>')+'</div>'}
xReg('Discipline Report',yDisc,function(){return xCan('Incidents',false)});

/* =====================================================================
   YEAR ROLLOVER (archive results, move learners, create next year's classes, undo)
   ===================================================================== */
function yId(){return(self.crypto&&crypto.randomUUID)?crypto.randomUUID():'id'+Date.now()+Math.random().toString(16).slice(2)}
function yGradeOf(name,fallback){var m=/^\s*(\d+)/.exec(String(name));return m?Number(m[1]):fallback}
function ySuffix(name){return String(name).replace(/^\s*\d+\s*/,'')}
/* pure planning step: who moves where */
function yRollPlan(classes,learners,promos,map,toYear){
 var out={moves:[],missing:[],promoted:0,retained:0,left:0},pc={};
 promos.forEach(function(p){pc[p.learnerId]=p.code});
 learners.forEach(function(l){
  var c=classes.filter(function(x){return x.id===l.classId})[0];if(!c||l.status==='Left')return;
  var g=Number(c.grade)||Number(l.grade),code=pc[l.id],m=map[c.id]||{};
  if(g>=12){out.moves.push({l:l,c:c,kind:'left',toName:'',toGrade:g});out.left++;return}
  if(code==='P'||code==='PG'){var nm=m.up;if(!nm){out.moves.push({l:l,c:c,kind:'left',toName:'',toGrade:g});out.left++}else{out.moves.push({l:l,c:c,kind:'up',toName:nm,toGrade:yGradeOf(nm,g+1)});out.promoted++}}
  else if(code==='NP'||code==='RT'){var nm2=m.stay||c.name;out.moves.push({l:l,c:c,kind:'stay',toName:nm2,toGrade:yGradeOf(nm2,g)});out.retained++}
  else out.missing.push(l)});
 return out}
var YR={};
async function yRoll(){
 await xLoadAll(['Classes','Learners','Promotion','Tasks','Marks','Subjects','ClassSubjects','Schools','Reports','Rollovers','RolloverSnapshots','Transfers']);xBuildMI();
 var sid=xSch(),cl=DB.Classes.filter(function(c){return c.schoolId===sid});
 var fy=Math.max.apply(null,cl.map(function(c){return Number(c.year)||0}).concat([Number(xYear())])),cur=cl.filter(function(c){return(Number(c.year)||fy)===fy}).sort(function(a,b){return a.grade-b.grade||String(a.name).localeCompare(b.name)});
 YR={sid:sid,fy:String(fy),ty:String(fy+1),cur:cur,school:lab('Schools',sid)};
 var grades={};cur.forEach(function(c){grades[Number(c.grade)]=1});
 YR.map={};cur.forEach(function(c){var g=Number(c.grade),up=grades[g+1]&&g<12?(g+1)+ySuffix(c.name):'';YR.map[c.id]={up:up,stay:c.name}});
 var last=DB.Rollovers.filter(function(r){return r.schoolId===sid}).sort(function(a,b){return String(a.time)<String(b.time)?-1:1}).pop();
 $('#main').innerHTML='<h2>Year Rollover</h2><div class="note">Moves the learners of <b>'+esc(YR.school)+'</b> from '+YR.fy+' to '+YR.ty+'. Before anything moves, every learner\'s year results are archived so old reports stay available. Learners who passed move up, learners who did not stay in their grade, and Grade 12 learners are marked as completed. A snapshot is saved so the whole rollover can be undone.</div><div id="rs"></div><div class="bar noprint"><button class="s" onclick="yRollDraw()">Refresh preview</button><button class="p" onclick="yRollRun()">Run rollover</button>'+(last?'<button class="s" onclick="yRollUndo(\''+last.id+'\')">Undo last rollover ('+esc(String(last.fromYear))+' to '+esc(String(last.toYear))+')</button>':'')+'</div><div class="tw"><table><thead><tr><th>Class</th><th>Learners</th><th>Promoted</th><th>Not promoted</th><th>No decision</th><th>Promoted go to</th><th>Not promoted stay in</th></tr></thead><tbody id="rb2"></tbody></table></div><div class="note">Leave "Promoted go to" empty for a school\'s top grade: those learners are marked as having completed school. New Grade 1 or Grade R learners are admitted separately under Transfer Learner or Import Data.</div>';
 yRollDraw(true)}
function yRollRead(){YR.cur.forEach(function(c,i){var u=document.getElementById('ru'+i),s=document.getElementById('rt'+i);if(u)YR.map[c.id]={up:u.value.trim(),stay:s.value.trim()}})}
function yRollDraw(first){
 if(!first)yRollRead();
 var ls=DB.Learners.filter(function(l){return l.schoolId===YR.sid&&l.status!=='Left'}),pr=DB.Promotion.filter(function(p){return String(p.year)===YR.fy});
 YR.plan=yRollPlan(YR.cur,ls,pr,YR.map,YR.ty);
 $('#rb2').innerHTML=YR.cur.map(function(c,i){var m=YR.plan.moves.filter(function(x){return x.c.id===c.id}),ms=YR.plan.missing.filter(function(l){return l.classId===c.id}),tot=ls.filter(function(l){return l.classId===c.id}).length,g=Number(c.grade);
  return'<tr><td><b>'+esc(c.name)+'</b> (Gr '+esc(c.grade)+')</td><td>'+tot+'</td><td>'+m.filter(function(x){return x.kind==='up'||(x.kind==='left'&&g<12)}).length+'</td><td>'+m.filter(function(x){return x.kind==='stay'}).length+'</td><td'+(ms.length?' style="color:var(--er)"':'')+'>'+(g>=12?'n/a':ms.length)+'</td><td>'+(g>=12?'<span class="note">Leave school</span>':'<input id="ru'+i+'" value="'+esc(YR.map[c.id].up)+'" style="width:90px">')+'</td><td><input id="rt'+i+'" value="'+esc(YR.map[c.id].stay)+'" style="width:90px"></td></tr>'}).join('');
 var p=YR.plan;$('#rs').innerHTML='<div class="stats"><div class="stat"><b>'+p.promoted+'</b>Move up</div><div class="stat"><b>'+p.retained+'</b>Stay in grade</div><div class="stat"><b>'+p.left+'</b>Leave school</div><div class="stat" '+(p.missing.length?'style="border-left-color:var(--er)"':'')+'><b>'+p.missing.length+'</b>No promotion decision</div></div>'+(p.missing.length?'<div class="card err">'+p.missing.length+' learners have no promotion decision. Run the Promotion Run for those classes and save it first.</div>':'')}
async function yRollRun(){
 yRollRead();yRollDraw();var p=YR.plan;
 if(p.missing.length)return toast('Save promotion decisions for every class first');
 if(!p.moves.length)return toast('Nothing to roll over');
 if(!confirm('Roll '+YR.school+' over from '+YR.fy+' to '+YR.ty+'?\n\n'+p.promoted+' move up, '+p.retained+' stay, '+p.left+' leave.\n\nA snapshot is saved so you can undo.'))return;
 var rid=yId(),snap={learners:p.moves.map(function(m){var l=m.l;return{id:l.id,grade:l.grade,classId:l.classId,yearsInGrade:l.yearsInGrade,yearsInPhase:l.yearsInPhase,status:l.status}}),classes:[],classSubjects:[],transfers:[]};
 try{
  toast('Saving snapshot...');
  var js=JSON.stringify(snap),parts=[];for(var i=0;i<js.length;i+=40000)parts.push(js.slice(i,i+40000));
  /* classes and links to create (ids are fixed here so undo can find them) */
  var names={};p.moves.forEach(function(m){if(m.toName)names[m.toName]={grade:m.toGrade}});
  var newC=[],cs=[],ids={};
  Object.keys(names).forEach(function(nm){var old=YR.cur.filter(function(c){return c.name===nm})[0]||YR.cur.filter(function(c){return Number(c.grade)===names[nm].grade})[0],id=yId();ids[nm]=id;
   newC.push({id:id,name:nm,grade:names[nm].grade,teacherId:old?old.teacherId:'',year:Number(YR.ty),schoolId:YR.sid});
   if(old)DB.ClassSubjects.filter(function(x){return x.classId===old.id}).forEach(function(x){cs.push({id:yId(),classId:id,subjectId:x.subjectId,teacherId:x.teacherId})})});
  snap.classes=newC.map(function(c){return c.id});snap.classSubjects=cs.map(function(c){return c.id});
  var lv=p.moves.filter(function(m){return m.kind==='left'}),tr=lv.map(function(m){return{id:yId(),learnerId:m.l.id,type:'Completed school',date:today(),fromSchool:YR.school,toSchool:'',reason:'Completed Grade '+m.toGrade+' at year end '+YR.fy,status:'Completed',schoolId:YR.sid}});
  snap.transfers=tr.map(function(t){return t.id});
  js=JSON.stringify(snap);parts=[];for(var k=0;k<js.length;k+=40000)parts.push(js.slice(k,k+40000));
  await api('bulk',{table:'RolloverSnapshots',records:parts.map(function(d,j){return{id:yId(),rolloverId:rid,part:j,data:d}})});
  await api('bulk',{table:'Rollovers',records:[{id:rid,schoolId:YR.sid,fromYear:YR.fy,toYear:YR.ty,time:new Date().toISOString().slice(0,19).replace('T',' '),by:USER.id,promoted:p.promoted,retained:p.retained,left:p.left,created:newC.length,snapshotParts:parts.length}]});
  toast('Archiving results...');
  var done=0,lrn=DB.Learners.filter(function(l){return l.schoolId===YR.sid&&l.status!=='Left'});
  for(var a=0;a<lrn.length;a+=60){var chunk=lrn.slice(a,a+60),recs=[];
   chunk.forEach(function(l){var d=classStats(l.classId).filter(function(x){return x.l.id===l.id})[0];if(!d)return;d.v.subs.forEach(function(sb){d.v.tp[sb].forEach(function(v,t){if(v!==null)recs.push({learnerId:l.id,year:YR.fy,term:t+1,subjectId:sb,termMark:Math.round(v),level:lvl(Math.round(v)),comment:'Archived at year rollover'})})})});
   await api('replace',{table:'Reports',match:{learnerId:chunk.map(function(l){return l.id}),year:YR.fy},records:recs});done+=recs.length}
  toast('Creating classes...');
  await api('bulk',{table:'Classes',records:newC});
  for(var b=0;b<cs.length;b+=400)await api('bulk',{table:'ClassSubjects',records:cs.slice(b,b+400)});
  toast('Moving learners...');
  var ups=p.moves.map(function(m){var l=m.l,yg=Number(l.yearsInGrade)||1,yp=Number(l.yearsInPhase)||1,g0=Number(m.c.grade)||Number(l.grade);
   if(m.kind==='left')return{id:l.id,status:'Left'};
   if(m.kind==='up')return{id:l.id,grade:m.toGrade,classId:ids[m.toName],yearsInGrade:1,yearsInPhase:xPhase(m.toGrade)!==xPhase(g0)?1:yp+1};
   return{id:l.id,grade:m.toGrade,classId:ids[m.toName],yearsInGrade:yg+1,yearsInPhase:yp+1}});
  await api('updateMany',{table:'Learners',updates:ups});
  if(tr.length)await api('bulk',{table:'Transfers',records:tr});
  toast('Rollover complete: '+p.promoted+' moved up, '+p.retained+' stayed, '+p.left+' left');
  yRoll()}catch(e){toast(e.message);$('#rs').innerHTML+='<div class="card err">Stopped: '+esc(e.message)+'. A snapshot was saved, so you can use Undo last rollover to put everything back.</div>'}}
async function yRollUndo(rid){
 if(!confirm('Undo the last rollover? Learners go back to their previous grade and class, and the classes it created are removed.'))return;
 try{var parts=DB.RolloverSnapshots.filter(function(s){return s.rolloverId===rid}).sort(function(a,b){return Number(a.part)-Number(b.part)});
  if(!parts.length)return toast('Snapshot not found');
  var snap=JSON.parse(parts.map(function(s){return s.data}).join(''));
  await api('updateMany',{table:'Learners',updates:snap.learners});
  if(snap.transfers.length)await api('deleteMany',{table:'Transfers',ids:snap.transfers});
  if(snap.classSubjects.length)await api('deleteMany',{table:'ClassSubjects',ids:snap.classSubjects});
  if(snap.classes.length)await api('deleteMany',{table:'Classes',ids:snap.classes});
  await api('deleteMany',{table:'RolloverSnapshots',ids:parts.map(function(s){return s.id})});
  await api('deleteMany',{table:'Rollovers',ids:[rid]});
  toast('Rollover undone');yRoll()}catch(e){toast(e.message)}}
xReg('Year Rollover',yRoll,function(){return xPrin()});
if(typeof buildNav==='function'&&document.getElementById('app')&&document.getElementById('app').style.display==='block')buildNav();

loadScript('features3.js').catch(function(){toast('Could not load features3.js')});
