/* SM App features. Loaded after the main page script, so it can use its helpers.
   Adds: Promotion Run, Timetable Generator, Homework Tracker, Transfer Learner,
   Mark Locks, Grade 12, DDD Dashboard. */

/* ---------- small helpers ---------- */
function xPrin(){return !!USER&&['admin','principal'].indexOf(USER.role)>-1}
function xCan(t,w){return !PERM||(w?PERM.write:PERM.read).indexOf(t)>-1}
function xYear(){return String(new Date().getFullYear())}
function xAvg(a){return a.length?a.reduce(function(p,x){return p+x},0)/a.length:null}
function xSort(a,k){return a.slice().sort(function(x,y){return String(x[k]).localeCompare(String(y[k]))})}
function xName(l){return l.surname+', '+l.firstName}
function xSch(){return SCHOOL||(DB.Schools&&DB.Schools[0]?DB.Schools[0].id:'')}
function xRole(name){var n=String(name).toLowerCase();if(/home language/.test(n))return'HL';if(/first additional/.test(n))return'FAL';if(/^math/.test(n)&&!/liter/.test(n))return'MATHS';if(/life (orientation|skills)/.test(n))return'LO';return'OTHER'}
function xBuildMI(){MI={};CS={};(DB.Marks||[]).forEach(function(m){MI[m.taskId+'|'+m.learnerId]=m.mark})}
function xLoadAll(list){return Promise.all(list.map(function(t){return load(t,true).catch(function(){DB[t]=[]})}))}
function xSel(id,list,sel){return'<select id="'+id+'">'+opts(list,sel)+'</select>'}
function xOK(msg){toast(msg)}

/* ---------- registration into the existing menu ---------- */
var XFE={},XFP={};
function xReg(name,fn,perm){XFE[name]=fn;XFP[name]=perm}
function xAddMenu(g,items){var m=MENU.filter(function(x){return x[0]===g})[0];if(m)items.forEach(function(i){m[1].push(i)});else MENU.push([g,items])}
T.Transfers='learnerId:ref(Learners),type:sel(Transfer out|Transfer in|Class change|Reinstated),date:date,fromSchool,toSchool,reason,status:sel(Completed|Pending),schoolId:ref(Schools)';
T.Homework='classId:ref(Classes),subjectId:ref(Subjects),type:sel(Homework|Project|Assignment),title,description,assigned:date,due:date,maxMark:number,teacherId:ref(Staff),schoolId:ref(Schools)';
xAddMenu('Overview',['DDD Dashboard']);
xAddMenu('Learners',['Transfer Learner','Transfers']);
xAddMenu('Daily',['Timetable Generator','Homework Tracker','Homework']);
xAddMenu('Assessment',['Promotion Run','Grade 12','Mark Locks']);
var _go=go;
go=function(n){
 if(!XFE[n])return _go(n);
 CUR=n;
 document.querySelectorAll('nav a').forEach(function(a){a.classList.toggle('on',a.textContent===n)});
 $('#nav').classList.remove('open');$('#main').innerHTML='<p>Loading...</p>';
 XFE[n]().catch(function(e){$('#main').innerHTML='<div class="card err">'+esc(e.message)+'</div>'})};
var _okMenu=okMenu;
okMenu=function(n){return XFE[n]?XFP[n]():_okMenu(n)};

/* =====================================================================
   MARK LOCKS
   ===================================================================== */
function xLockOf(sid,term,cid){
 var hit=(DB.MarkLocks||[]).filter(function(l){return String(l.term)===String(term)&&(l.classId===''||l.classId===cid)&&(l.schoolId===''||l.schoolId===sid)}).sort(function(a,b){return String(a.time)<String(b.time)?-1:1});
 var l=hit[hit.length-1];return l&&String(l.locked)==='true'?l:null}
async function xLocks(){
 await xLoadAll(['Classes','MarkLocks','Schools']);
 var sid=xSch(),cl=xSort(DB.Classes.filter(function(c){return c.schoolId===sid}),'name'),rows=[{id:'',name:'All classes'}].concat(cl);
 var h='<h2>Mark Locks</h2><div class="note">A locked term stops teachers from adding or changing marks and tasks. Only the principal or admin can lock or unlock, and unlocking needs a reason. Every change is recorded.</div><div class="tw"><table><thead><tr><th>Class</th>'+[1,2,3,4].map(function(t){return'<th>Term '+t+'</th>'}).join('')+'</tr></thead><tbody>';
 rows.forEach(function(c){h+='<tr><td><b>'+esc(c.name)+'</b></td>'+[1,2,3,4].map(function(t){var l=xLockOf(sid,t,c.id);
  return'<td>'+(l?'<span style="color:var(--er)">Locked</span>':'Open')+(xPrin()?' <button class="s" onclick="xLock(\''+sid+'\','+t+',\''+c.id+'\','+(l?'false':'true')+')">'+(l?'Unlock':'Lock')+'</button>':'')+'</td>'}).join('')+'</tr>'});
 $('#main').innerHTML=h+'</tbody></table></div><div class="note">Showing: '+esc(lab('Schools',sid))+'. Use the school picker at the top to switch.</div>'}
async function xLock(sid,term,cid,lock){
 var reason=prompt(lock?'Reason for locking (optional):':'Reason for unlocking (required):','');
 if(reason===null)return;if(!lock&&!reason.trim())return toast('A reason is required to unlock');
 try{await api('save',{table:'MarkLocks',record:{schoolId:sid,term:term,classId:cid,locked:lock,reason:reason}});await load('MarkLocks',true);xLocks();toast(lock?'Locked':'Unlocked')}catch(e){toast(e.message)}}
xReg('Mark Locks',xLocks,function(){return xCan('MarkLocks',false)});

/* lock awareness inside Capture Marks (wraps the existing screen) */
var _marks=marks;
marks=async function(){try{await load('MarkLocks',true)}catch(e){DB.MarkLocks=[]}return _marks()};
var _mDraw=mDraw;
mDraw=function(){_mDraw();xMarkLockUI()};
function xMarkLocked(){if(!MT||xPrin())return null;var c=(DB.Classes||[]).filter(function(x){return x.id===MT.classId})[0];return xLockOf(c?c.schoolId:'',MT.term,MT.classId)}
function xMarkLockUI(){
 if(!xMarkLocked())return;
 document.querySelectorAll('#mb2 input').forEach(function(i){i.disabled=true});
 $('#mi').innerHTML+='  <b style="color:var(--er)">Term '+esc(MT.term)+' marks are locked. Ask the principal to unlock them.</b>'}
var _mSave=mSave;
mSave=function(){if(xMarkLocked()){toast('These marks are locked');return Promise.resolve()}return _mSave()};

/* =====================================================================
   PROMOTION RUN (rules in one place: edit PROMO_RULES to match your circulars)
   ===================================================================== */
var PROMO_RULES={
 FP:{label:'Foundation Phase (Gr 1-3)',hl:50,fal:40,maths:40,others:[],mathsCondoneMin:null,condone2:false},
 IP:{label:'Intermediate Phase (Gr 4-6)',hl:50,fal:40,maths:40,others:[],mathsCondoneMin:20,condone2:false},
 SP:{label:'Senior Phase (Gr 7-9)',hl:50,fal:40,maths:40,others:[{n:3,min:40},{n:2,min:30}],mathsCondoneMin:20,condone2:true},
 FET:{label:'FET (Gr 10-11)',hl:40,fal:null,maths:null,others:[{n:2,min:40},{n:3,min:30}],mathsCondoneMin:null,condone2:false}};
function xPhase(g){return g<=3?'FP':g<=6?'IP':g<=9?'SP':'FET'}
function xPromoEval(grade,subs,yrsPhase){
 var R=PROMO_RULES[xPhase(grade)],fails=[],notes=[];
 var got=subs.filter(function(s){return s.mark!==null});
 var by=function(r){return got.filter(function(s){return s.role===r})[0]};
 function chk(s,min,label,role){if(min==null)return;if(!s){notes.push(label+' has no marks');return}if(s.mark<min)fails.push({label:label+' '+s.mark+'% (needs '+min+'%)',mark:s.mark,need:min,role:role})}
 chk(by('HL'),R.hl,'Home Language','HL');chk(by('FAL'),R.fal,'First Additional Language','FAL');chk(by('MATHS'),R.maths,'Mathematics','MATHS');
 var broad=R.fal==null&&R.maths==null;
 var pool=got.filter(function(s){return broad?s.role!=='HL':(s.role==='OTHER'||s.role==='LO')}).map(function(s){return{label:s.name,mark:s.mark}}).sort(function(a,b){return b.mark-a.mark}),i=0;
 R.others.forEach(function(sp){for(var k=0;k<sp.n;k++){var p=pool[i++];if(!p){notes.push('Not enough subjects with marks for the other-subjects rule');return}if(p.mark<sp.min)fails.push({label:p.label+' '+p.mark+'% (needs '+sp.min+'%)',mark:p.mark,need:sp.min,role:'OTHER'})}});
 var avg=xAvg(got.map(function(s){return s.mark})),nt=notes.join('; ');
 if(!fails.length)return{code:'P',avg:avg,condoned:false,comment:nt,reasons:nt};
 if(fails.length===1){var f=fails[0];
  if(f.role==='MATHS'&&R.mathsCondoneMin!=null&&f.mark>=R.mathsCondoneMin)return{code:'P',avg:avg,condoned:true,comment:'Learner is promoted to the next grade after the Mathematics mark has been condoned',reasons:f.label};
  if(R.condone2&&f.need-f.mark<=2)return{code:'P',avg:avg,condoned:true,comment:'Promoted: 2% condonation applied ('+f.label+')',reasons:f.label}}
 var why=fails.map(function(f){return f.label}).join('; ');
 if(yrsPhase>=4)return{code:'P',avg:avg,condoned:false,comment:'Progressed: learner has spent the maximum of 4 years in the phase. '+why,reasons:why};
 return{code:'NP',avg:avg,condoned:false,comment:why,reasons:why}}
var XPR={rows:[],cid:''};
async function xPromo(){
 await xLoadAll(['Classes','Learners','Tasks','Marks','Subjects','Attendance','Promotion','Schools']);xBuildMI();
 var cl=xSort(scoped('Classes').filter(function(c){return Number(c.grade)<12}),'grade');
 if(!cl.length){$('#main').innerHTML='<h2>Promotion Run</h2><div class="card">No classes found for this school.</div>';return}
 $('#main').innerHTML='<h2>Promotion Run</h2><div class="note">Year marks are the average of the terms with marks. Decisions follow the promotion rules for each phase. The rules and condonation limits are in PROMO_RULES in features.js: check them against your current DBE circulars. Grade 12 results are on the Grade 12 screen.</div><div class="bar"><label>Class<select id="pc">'+opts(cl.map(function(c){return[c.id,c.name+' (Grade '+c.grade+')']}),cl[0].id)+'</select></label><button class="p" onclick="xPromoSave()">Save decisions</button></div><div id="pcs" class="note"></div><div class="tw"><table id="pt"></table></div>';
 $('#pc').onchange=xPromoDraw;xPromoDraw()}
function xYearMark(d,sb){var a=xAvg(d.v.tp[sb].filter(function(x){return x!==null}));return a===null?null:Math.round(a)}
function xPromoDraw(){
 var cid=$('#pc').value,y=xYear(),data=classStats(cid),cls=DB.Classes.filter(function(c){return c.id===cid})[0],grade=Number(cls.grade);
 XPR.cid=cid;
 XPR.rows=data.map(function(d){
  var subs=d.v.subs.map(function(sb){var nm=lab('Subjects',sb);return{name:nm,role:xRole(nm),mark:xYearMark(d,sb)}});
  var ev=xPromoEval(grade,subs,Number(d.l.yearsInPhase)||1);
  var abs=DB.Attendance.filter(function(a){return a.learnerId===d.l.id&&a.status==='Absent'&&String(a.date).slice(0,4)===y}).length;
  var ex=DB.Promotion.filter(function(p){return p.learnerId===d.l.id&&String(p.year)===y})[0];
  return{l:d.l,subs:subs,ev:ev,abs:abs,ex:ex}});
 var hdr=XPR.rows.length?XPR.rows[0].subs:[],np=XPR.rows.filter(function(r){return r.ev.code==='NP'}).length;
 $('#pcs').textContent=XPR.rows.length+' learners: '+(XPR.rows.length-np)+' promoted or progressed, '+np+' not promoted. Rules: '+PROMO_RULES[xPhase(grade)].label+'.';
 $('#pt').innerHTML='<thead><tr><th>#</th><th>Learner</th><th>Yrs gr/ph</th><th>Absent</th>'+hdr.map(function(s){return'<th title="'+esc(s.name)+'">'+esc(s.name.slice(0,4))+'</th>'}).join('')+'<th>Avg</th><th>Auto</th><th>Override</th><th>Comment</th><th>Saved</th></tr></thead><tbody>'+XPR.rows.map(function(r,i){
  return'<tr><td>'+(i+1)+'</td><td>'+esc(xName(r.l))+'</td><td>'+esc(r.l.yearsInGrade||1)+'/'+esc(r.l.yearsInPhase||1)+'</td><td>'+r.abs+'</td>'+r.subs.map(function(s){return'<td>'+(s.mark===null?'-':s.mark)+'</td>'}).join('')+'<td>'+(r.ev.avg===null?'-':r.ev.avg.toFixed(0))+'</td><td><b>'+r.ev.code+'</b></td><td><select id="po'+i+'">'+opts([['','(auto)'],['P','P'],['NP','NP'],['PG','PG'],['RT','RT']],'')+'</select></td><td><input id="pm'+i+'" value="'+esc(r.ev.comment)+'" style="min-width:220px"></td><td>'+(r.ex?esc(r.ex.code):'')+'</td></tr>'}).join('')+'</tbody>'}
async function xPromoSave(){
 var y=xYear(),cls=DB.Classes.filter(function(c){return c.id===XPR.cid})[0],bad=false;
 var recs=XPR.rows.map(function(r,i){var ov=$('#po'+i).value,cm=$('#pm'+i).value.trim();if(ov&&ov!==r.ev.code&&!cm)bad=true;
  return{learnerId:r.l.id,year:y,code:ov||r.ev.code,deviationComment:cm,condoned:!!r.ev.condoned,average:r.ev.avg===null?'':Math.round(r.ev.avg*10)/10,reasons:r.ev.reasons||'',auto:ov?'No':'Yes',pass:'',schoolId:cls.schoolId}});
 if(bad)return toast('Add a comment for every manual override');
 try{var d=await api('replace',{table:'Promotion',match:{learnerId:recs.map(function(x){return x.learnerId}),year:y},records:recs});await load('Promotion',true);toast('Saved '+d.added+' decisions');xPromoDraw()}catch(e){toast(e.message)}}
xReg('Promotion Run',xPromo,function(){return xCan('Promotion',true)});

/* =====================================================================
   GRADE 12 (SBA 25% + exam 75%, NSC pass levels)
   ===================================================================== */
function xFinal(sba,prelim,exam){var e=exam!==''&&exam!=null?Number(exam):(prelim!==''&&prelim!=null?Number(prelim):null);if(e===null||sba===''||sba==null)return null;return Math.round(.25*Number(sba)+.75*e)}
function xNSC(subs){
 var s=subs.filter(function(x){return x.mark!==null});
 if(s.length<7)return{pass:'Incomplete',why:s.length+' of 7 subjects have final marks'};
 var hl=s.filter(function(x){return x.hl})[0];
 if(!hl)return{pass:'Not achieved',why:'No Home Language subject entered'};
 var passed=s.filter(function(x){return x.mark>=30}).length,why=[];
 var des=s.filter(function(x){return x.des&&!x.lo}),n50=des.filter(function(x){return x.mark>=50}).length,n40=des.filter(function(x){return x.mark>=40}).length;
 var base=hl.mark>=40&&passed>=6;
 if(base&&n50>=4)return{pass:'Bachelor',why:'4+ designated subjects at 50%'};
 if(base&&n40>=4)return{pass:'Diploma',why:'4+ designated subjects at 40%'};
 var o=s.filter(function(x){return x!==hl}).map(function(x){return x.mark}).sort(function(a,b){return b-a});
 if(hl.mark>=40&&o[0]>=40&&o[1]>=40&&o[2]>=30&&o[3]>=30&&o[4]>=30)return{pass:'Higher Certificate',why:'Home Language 40%, two more at 40%, three at 30%'};
 if(hl.mark<40)why.push('Home Language '+hl.mark+'% (needs 40%)');
 if(passed<6)why.push('Only '+passed+' of 7 subjects at 30% or more');
 return{pass:'Not achieved',why:why.join('; ')||'Does not meet the minimum pass levels'}}
var XG={};
async function xG12(){
 await xLoadAll(['Classes','Learners','Subjects','Grade12Subjects','Tasks','Marks','Promotion','Schools']);xBuildMI();
 var cl=xSort(scoped('Classes').filter(function(c){return Number(c.grade)===12}),'name');
 if(!cl.length){$('#main').innerHTML='<h2>Grade 12</h2><div class="card">No Grade 12 class found for this school. Add a class with grade 12 under Classes first.</div>';return}
 $('#main').innerHTML='<h2>Grade 12</h2><div class="note">Final mark = 25% SBA + 75% exam (the preliminary exam is used until the final exam mark is entered, and results then show as provisional). Pass levels follow the NSC rules: Bachelor, Diploma, Higher Certificate. Mark each subject as designated or not: Life Orientation never counts.</div><div class="bar"><label>Class<select id="gc">'+opts(cl.map(function(c){return[c.id,c.name]}),cl[0].id)+'</select></label><label>View<select id="gm">'+opts([['cap','Capture marks'],['res','Results']],'cap')+'</select></label><label id="gsl">Subject<select id="gs">'+opts(DB.Subjects.map(function(s){return[s.id,s.name]}),'')+'</select></label></div><div id="gx"></div>';
 $('#gc').onchange=$('#gm').onchange=$('#gs').onchange=xG12Draw;xG12Draw()}
function xG12Rows(lid){return DB.Grade12Subjects.filter(function(r){return r.learnerId===lid&&String(r.year)===xYear()})}
function xG12Draw(){
 var cid=$('#gc').value,mode=$('#gm').value;XG.cid=cid;$('#gsl').style.display=mode==='cap'?'':'none';
 XG.L=xSort(DB.Learners.filter(function(l){return l.classId===cid&&l.status!=='Left'}),'surname');
 if(mode==='cap'){
  var sb=$('#gs').value;XG.sb=sb;var isLO=xRole(lab('Subjects',sb))==='LO';
  XG.ex=XG.L.map(function(l){return DB.Grade12Subjects.filter(function(r){return r.learnerId===l.id&&r.subjectId===sb&&String(r.year)===xYear()})[0]});
  $('#gx').innerHTML='<div class="bar"><button class="p" onclick="xG12Save()">Save marks</button><button class="s" onclick="xG12Pull()">Fill SBA from tasks</button></div><div class="tw"><table><thead><tr><th>#</th><th>Learner</th><th>SBA %</th><th>Prelim %</th><th>Exam %</th><th>Final</th><th>Designated</th></tr></thead><tbody>'+XG.L.map(function(l,i){var e=XG.ex[i]||{};
   return'<tr><td>'+(i+1)+'</td><td>'+esc(xName(l))+'</td><td><input id="gb'+i+'" type="number" min="0" max="100" value="'+esc(e.sba==null?'':e.sba)+'"></td><td><input id="gp'+i+'" type="number" min="0" max="100" value="'+esc(e.prelim==null?'':e.prelim)+'"></td><td><input id="ge'+i+'" type="number" min="0" max="100" value="'+esc(e.exam==null?'':e.exam)+'"></td><td>'+(e.final==null||e.final===''?'-':esc(e.final))+'</td><td><select id="gd'+i+'">'+opts([['Yes','Yes'],['No','No']],e.designated?e.designated:(isLO?'No':'Yes'))+'</select></td></tr>'}).join('')+'</tbody></table></div>'}
 else{
  XG.res=XG.L.map(function(l){var rows=xG12Rows(l.id);
   var subs=rows.map(function(r){var nm=lab('Subjects',r.subjectId),ro=xRole(nm);return{name:nm,mark:xFinal(r.sba,r.prelim,r.exam),hl:ro==='HL',lo:ro==='LO',des:r.designated!=='No',prov:r.exam===''||r.exam==null}});
   var res=xNSC(subs);return{l:l,subs:subs,res:res,prov:subs.some(function(s){return s.prov})}});
  var cnt={};XG.res.forEach(function(r){cnt[r.res.pass]=(cnt[r.res.pass]||0)+1});
  var ok=XG.res.filter(function(r){return['Bachelor','Diploma','Higher Certificate'].indexOf(r.res.pass)>-1}).length;
  $('#gx').innerHTML='<div class="bar"><button class="p" onclick="xG12SaveRes()">Save results</button></div><div class="note">'+Object.keys(cnt).map(function(k){return k+': '+cnt[k]}).join(' | ')+' | Pass rate: '+(XG.res.length?Math.round(100*ok/XG.res.length):0)+'%</div><div class="tw"><table><thead><tr><th>#</th><th>Learner</th><th>Subjects</th><th>Marks</th><th>Result</th><th>Why</th></tr></thead><tbody>'+XG.res.map(function(r,i){
   return'<tr><td>'+(i+1)+'</td><td>'+esc(xName(r.l))+'</td><td>'+r.subs.length+'</td><td style="white-space:normal">'+r.subs.map(function(s){return esc(s.name.slice(0,4))+' '+(s.mark===null?'-':s.mark)}).join(', ')+'</td><td><b>'+esc(r.res.pass)+(r.prov&&r.res.pass!=='Incomplete'?' (provisional)':'')+'</b></td><td style="white-space:normal">'+esc(r.res.why)+'</td></tr>'}).join('')+'</tbody></table></div>'}}
function xG12Pull(){
 var tasks=DB.Tasks.filter(function(k){return k.classId===XG.cid&&k.subjectId===XG.sb});
 if(!tasks.length)return toast('No tasks found for this subject and class');
 XG.L.forEach(function(l,i){var a=wavg(tasks,function(k){var m=MI[k.id+'|'+l.id];return m===undefined||m===''?null:Number(m)},'sbaWeight');if(a!==null)$('#gb'+i).value=Math.round(a)});toast('SBA filled from task marks')}
async function xG12Save(){
 var cls=DB.Classes.filter(function(c){return c.id===XG.cid})[0],recs=[];
 XG.L.forEach(function(l,i){var sba=$('#gb'+i).value,pre=$('#gp'+i).value,ex=$('#ge'+i).value;if(sba===''&&pre===''&&ex==='')return;
  var f=xFinal(sba,pre,ex);recs.push({schoolId:cls.schoolId,learnerId:l.id,subjectId:XG.sb,year:xYear(),sba:sba,prelim:pre,exam:ex,final:f===null?'':f,designated:$('#gd'+i).value})});
 try{await api('replace',{table:'Grade12Subjects',match:{learnerId:XG.L.map(function(l){return l.id}),subjectId:XG.sb,year:xYear()},records:recs});await load('Grade12Subjects',true);toast('Saved '+recs.length+' marks');xG12Draw()}catch(e){toast(e.message)}}
async function xG12SaveRes(){
 var cls=DB.Classes.filter(function(c){return c.id===XG.cid})[0];
 var recs=XG.res.map(function(r){var p=r.res.pass,ok=['Bachelor','Diploma','Higher Certificate'].indexOf(p)>-1;return{learnerId:r.l.id,year:xYear(),code:p==='Incomplete'?'':(ok?'P':'NP'),deviationComment:'',condoned:false,average:'',reasons:r.res.why,auto:'Yes',pass:p,schoolId:cls.schoolId}});
 try{await api('replace',{table:'Promotion',match:{learnerId:recs.map(function(x){return x.learnerId}),year:xYear()},records:recs});await load('Promotion',true);toast('Results saved')}catch(e){toast(e.message)}}
xReg('Grade 12',xG12,function(){return xCan('Grade12Subjects',true)});

/* =====================================================================
   TIMETABLE GENERATOR
   ===================================================================== */
var XDAYS=['Mon','Tue','Wed','Thu','Fri'];
var XBLOCK=null;
function xLoadDefault(name){var n=String(name).toLowerCase();return/home language/.test(n)?5:/first additional/.test(n)?4:/^math/.test(n)?4:/natural sci/.test(n)?3:/social sci/.test(n)?3:2}
function xRng(s){return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function xGen(classes,cs,load,per,seed){
 var rnd=xRng(seed),tb={},tdc={},out=[],bad=0;
 classes.slice().sort(function(){return rnd()-.5}).forEach(function(c){
  var cb={},sdc={},cdc={};
  cs.filter(function(x){return x.classId===c.id}).map(function(x){return{x:x,n:load[x.subjectId]||0}}).filter(function(i){return i.n>0}).sort(function(a,b){return b.n-a.n}).forEach(function(it){
   var cap=it.n<=5?1:2,core=/^(HL|FAL|MATHS)$/.test(it.x.role),t=it.x.teacherId;
   for(var k=0;k<it.n;k++){
    var best=null,bs=1e9;
    for(var d=0;d<5;d++)for(var p=1;p<=per;p++){
     var key=d+'|'+p;if(cb[key])continue;if(t&&tb[t+'|'+key])continue;if(XBLOCK&&((t&&XBLOCK['T|'+t+'|'+key])||XBLOCK['C|'+c.id+'|'+key]))continue;
     var sd=sdc[it.x.subjectId+'|'+d]||0;if(sd>=cap)continue;
     var sc=rnd()*1.5+(cdc[d]||0)*.8+(t?(tdc[t+'|'+d]||0)*.4:0)+(core?p*.35:0)+sd*2;
     if(sc<bs){bs=sc;best={d:d,p:p}}}
    if(!best){bad++;continue}
    var kk=best.d+'|'+best.p;cb[kk]=1;if(t)tb[t+'|'+kk]=1;
    sdc[it.x.subjectId+'|'+best.d]=(sdc[it.x.subjectId+'|'+best.d]||0)+1;cdc[best.d]=(cdc[best.d]||0)+1;if(t)tdc[t+'|'+best.d]=(tdc[t+'|'+best.d]||0)+1;
    out.push({classId:c.id,day:XDAYS[best.d],period:best.p,subjectId:it.x.subjectId,teacherId:t||'',room:'',schoolId:c.schoolId})}})});
 return{rows:out,bad:bad}}
var XTT={rows:[],cs:[],classes:[]};
async function xTimetable(){
 await xLoadAll(['Classes','ClassSubjects','Subjects','Staff','Timetable','Schools','TimetableExclusions']);
 XBLOCK={};(DB.TimetableExclusions||[]).forEach(function(e){var d=XDAYS.indexOf(e.day);if(d<0)return;var ps=e.period===''||e.period==null?[1,2,3,4,5,6,7,8,9,10]:[Number(e.period)];ps.forEach(function(p){var k=d+'|'+p;if(e.staffId)XBLOCK['T|'+e.staffId+'|'+k]=1;if(e.classId)XBLOCK['C|'+e.classId+'|'+k]=1})});
 var sid=xSch();XTT.classes=xSort(DB.Classes.filter(function(c){return c.schoolId===sid}),'name');
 var ids={};XTT.classes.forEach(function(c){ids[c.id]=1});
 XTT.cs=DB.ClassSubjects.filter(function(x){return ids[x.classId]}).map(function(x){return{classId:x.classId,subjectId:x.subjectId,teacherId:x.teacherId,role:xRole(lab('Subjects',x.subjectId))}});
 XTT.rows=DB.Timetable.filter(function(r){return ids[r.classId]}).map(function(r){return{classId:r.classId,day:r.day,period:Number(r.period),subjectId:r.subjectId,teacherId:r.teacherId,room:r.room||'',schoolId:sid}});
 var subs={};XTT.cs.forEach(function(x){subs[x.subjectId]=1});
 $('#main').innerHTML='<h2>Timetable Generator</h2><div class="note">Builds a clash-free weekly timetable from Class Subjects (which teacher teaches which subject in each class). No teacher is double-booked, subjects are spread across the week and core subjects are placed early. School: <b>'+esc(lab('Schools',sid))+'</b>.</div><div class="card"><div class="bar"><label>Periods per day<input id="tp" type="number" min="5" max="10" value="7" style="width:70px"></label></div><div class="note">Periods per week for each subject:</div><div class="bar">'+Object.keys(subs).map(function(s){return'<label>'+esc(lab('Subjects',s))+'<input id="tl_'+s+'" type="number" min="0" max="10" value="'+xLoadDefault(lab('Subjects',s))+'" style="width:64px"></label>'}).join('')+'</div><div class="bar"><button class="p" onclick="xTTGen()">Generate timetable</button><button class="s" onclick="xTTSave()">Save to school</button></div><div id="ts" class="note"></div></div><div class="bar"><label>View<select id="tv">'+opts([['c','By class'],['t','By teacher']],'c')+'</select></label><label>Pick<select id="tpk"></select></label></div><div class="tw" id="tg"></div>';
 $('#tv').onchange=xTTPick;$('#tpk').onchange=xTTShow;xTTPick();
 if(!XTT.cs.length)$('#ts').textContent='No Class Subjects found for this school. Add them under Learners, then Class Subjects.';
 else if(XTT.rows.length)$('#ts').textContent='Showing the saved timetable ('+XTT.rows.length+' lessons).'}
function xTTPick(){
 var by=$('#tv').value;
 if(by==='c')$('#tpk').innerHTML=opts(XTT.classes.map(function(c){return[c.id,c.name]}),XTT.classes[0]?XTT.classes[0].id:'');
 else{var t={};XTT.cs.forEach(function(x){if(x.teacherId)t[x.teacherId]=1});$('#tpk').innerHTML=opts(Object.keys(t).map(function(i){return[i,lab('Staff',i)]}),'')}
 xTTShow()}
function xTTShow(){
 var by=$('#tv').value,k=$('#tpk').value,per=Number($('#tp').value)||7,g={};
 XTT.rows.forEach(function(r){if((by==='c'?r.classId:r.teacherId)===k)g[r.day+'|'+r.period]=r});
 var h='<table><thead><tr><th>Period</th>'+XDAYS.map(function(d){return'<th>'+d+'</th>'}).join('')+'</tr></thead><tbody>';
 for(var p=1;p<=per;p++)h+='<tr><td><b>'+p+'</b></td>'+XDAYS.map(function(d){var r=g[d+'|'+p];return'<td style="white-space:normal">'+(r?esc(lab('Subjects',r.subjectId))+'<br><span class="note">'+esc(by==='c'?lab('Staff',r.teacherId):lab('Classes',r.classId))+'</span>':'')+'</td>'}).join('')+'</tr>';
 $('#tg').innerHTML=h+'</tbody></table>'}
function xTTGen(){
 if(!XTT.cs.length)return toast('Add Class Subjects first');
 var per=Number($('#tp').value)||7,load={};XTT.cs.forEach(function(x){load[x.subjectId]=Number($('#tl_'+x.subjectId).value)||0});
 var tl={};XTT.cs.forEach(function(x){if(x.teacherId)tl[x.teacherId]=(tl[x.teacherId]||0)+(load[x.subjectId]||0)});
 var over=Object.keys(tl).filter(function(t){return tl[t]>per*5});
 if(over.length)return toast(lab('Staff',over[0])+' is given '+tl[over[0]]+' periods a week, more than the '+per*5+' available. Reassign some subjects first.');
 var best=null;for(var s=1;s<=30;s++){var r=xGen(XTT.classes,XTT.cs,load,per,s*7919);if(!best||r.bad<best.bad)best=r;if(!r.bad)break}
 XTT.rows=best.rows;xTTShow();
 $('#ts').innerHTML=best.rows.length+' lessons placed'+(best.bad?', <b style="color:var(--er)">'+best.bad+' could not be placed</b> (a teacher has too many lessons for the slots)':', no clashes')+'. Check it, then tap Save to school.'}
async function xTTSave(){
 if(!XTT.rows.length)return toast('Generate a timetable first');
 try{var d=await api('replace',{table:'Timetable',match:{schoolId:xSch()},records:XTT.rows});await load('Timetable',true);toast('Saved '+d.added+' lessons')}catch(e){toast(e.message)}}
xReg('Timetable Generator',xTimetable,function(){return xCan('Timetable',true)});

/* =====================================================================
   HOMEWORK TRACKER
   ===================================================================== */
var XH={};
async function xHomework(){
 await xLoadAll(['Classes','Learners','Homework','HomeworkSubmissions','Subjects','Staff']);
 var cl=xSort(scoped('Classes'),'name');
 $('#main').innerHTML='<h2>Homework Tracker</h2><div class="bar"><label>Class<select id="hc">'+opts(cl.map(function(c){return[c.id,c.name]}),cl[0]?cl[0].id:'')+'</select></label><label>Homework or project<select id="hw"></select></label><button class="s" onclick="openForm(\'Homework\')">Add homework or project</button></div><div id="hi" class="note"></div><div class="bar"><button class="p" onclick="xHwSave()">Save</button><button class="s" onclick="xHwAll(\'Submitted\')">Mark all submitted</button></div><div class="tw"><table><thead><tr><th>#</th><th>Learner</th><th>Status</th><th>Mark</th><th>Comment</th></tr></thead><tbody id="hbd"></tbody></table></div>';
 $('#hc').onchange=xHwList;$('#hw').onchange=xHwDraw;xHwList()}
function xHwList(){
 var hs=DB.Homework.filter(function(h){return h.classId===$('#hc').value}).sort(function(a,b){return String(b.due)<String(a.due)?-1:1});
 $('#hw').innerHTML=opts(hs.map(function(h){return[h.id,h.type+': '+h.title+' (due '+String(h.due).slice(0,10)+')']}),hs[0]?hs[0].id:'');xHwDraw()}
function xHwDraw(){
 var h=DB.Homework.filter(function(x){return x.id===$('#hw').value})[0];XH.h=h;
 XH.L=xSort(DB.Learners.filter(function(l){return l.classId===$('#hc').value&&l.status!=='Left'}),'surname');
 if(!h){$('#hi').textContent='No homework or projects for this class yet.';$('#hbd').innerHTML='';return}
 XH.sub=XH.L.map(function(l){return DB.HomeworkSubmissions.filter(function(s){return s.homeworkId===h.id&&s.learnerId===l.id})[0]});
 var done=XH.sub.filter(function(s){return s&&['Submitted','Late','Marked'].indexOf(s.status)>-1}).length;
 $('#hi').textContent=lab('Subjects',h.subjectId)+', set '+String(h.assigned).slice(0,10)+', due '+String(h.due).slice(0,10)+'. Out of '+(h.maxMark||'-')+'. Handed in: '+done+' of '+XH.L.length+'.';
 $('#hbd').innerHTML=XH.L.map(function(l,i){var s=XH.sub[i]||{};return'<tr><td>'+(i+1)+'</td><td>'+esc(xName(l))+'</td><td><select id="hs'+i+'">'+opts(['Not submitted','Submitted','Late','Marked','Excused'].map(function(o){return[o,o]}),s.status||'Not submitted')+'</select></td><td><input id="hm'+i+'" type="number" step="any" min="0" '+(h.maxMark?'max="'+esc(h.maxMark)+'"':'')+' value="'+esc(s.mark==null?'':s.mark)+'"></td><td><input id="hk'+i+'" value="'+esc(s.comment||'')+'"></td></tr>'}).join('')}
function xHwAll(v){XH.L.forEach(function(l,i){$('#hs'+i).value=v})}
async function xHwSave(){
 var h=XH.h;if(!h)return;var recs=[];
 for(var i=0;i<XH.L.length;i++){var st=$('#hs'+i).value,m=$('#hm'+i).value,c=$('#hk'+i).value;
  if(m!==''&&h.maxMark&&Number(m)>Number(h.maxMark))return toast(xName(XH.L[i])+': mark is above '+h.maxMark);
  if(st==='Not submitted'&&m===''&&!c)continue;
  recs.push({homeworkId:h.id,learnerId:XH.L[i].id,status:st,mark:m,comment:c,schoolId:h.schoolId})}
 try{await api('replace',{table:'HomeworkSubmissions',match:{homeworkId:h.id},records:recs});await load('HomeworkSubmissions',true);toast('Saved');xHwDraw()}catch(e){toast(e.message)}}
xReg('Homework Tracker',xHomework,function(){return xCan('HomeworkSubmissions',true)});

/* =====================================================================
   LEARNER TRANSFERS
   ===================================================================== */
async function xTransfer(){
 await xLoadAll(['Learners','Classes','Schools','Transfers']);
 $('#main').innerHTML='<h2>Transfer Learner</h2><div class="card"><div class="bar"><label>What do you want to do?<select id="ta">'+opts([['out','Transfer a learner out'],['in','New admission or transfer in'],['class','Change a learner\'s class'],['back','Reinstate a learner']],'out')+'</select></label></div><div id="tf"></div></div><h3>Recent transfers</h3><div class="tw"><table><thead><tr><th>Date</th><th>Learner</th><th>Type</th><th>From</th><th>To</th><th>Reason</th></tr></thead><tbody>'+xSort(scoped('Transfers'),'date').reverse().slice(0,20).map(function(t){return'<tr><td>'+esc(String(t.date).slice(0,10))+'</td><td>'+esc(lab('Learners',t.learnerId))+'</td><td>'+esc(t.type)+'</td><td>'+esc(t.fromSchool)+'</td><td>'+esc(t.toSchool)+'</td><td>'+esc(t.reason)+'</td></tr>'}).join('')+'</tbody></table></div>';
 $('#ta').onchange=xTfForm;xTfForm()}
function xLearnerOpts(filter){return xSort(scoped('Learners').filter(filter),'surname').map(function(l){var c=DB.Classes.filter(function(x){return x.id===l.classId})[0];return[l.id,xName(l)+(c?' ('+c.name+')':'')]})}
function xTfForm(){
 var a=$('#ta').value,cl=xSort(scoped('Classes'),'name').map(function(c){return[c.id,c.name]}),h='';
 var inp=function(id,lb,ty,v){return'<label>'+lb+'<input id="'+id+'" type="'+(ty||'text')+'" value="'+esc(v||'')+'"></label>'};
 if(a==='out'){var others=DB.Schools.filter(function(s){return s.id!==xSch()}).map(function(s){return[s.id,s.name+' (on this system)']});
  h='<div class="bar"><label>Learner<select id="f1">'+opts(xLearnerOpts(function(l){return l.status!=='Left'}),'')+'</select></label>'+inp('f2','Date','date',today())+'<label>Going to<select id="f3">'+opts([['','Another school (type name below)']].concat(others),'')+'</select></label>'+inp('f4','School name (if not on this system)')+inp('f5','Reason')+'</div><button class="p" onclick="xTfOut()">Transfer out</button><div class="note">The learner is marked as Left, so they no longer appear in registers, reports or class lists. Their marks and history are kept. If the new school is on this system, a new learner record is created there.</div>'}
 else if(a==='in'){h='<div class="bar">'+inp('f1','First name')+inp('f2','Surname')+'<label>Gender<select id="f3">'+opts([['Male','Male'],['Female','Female']],'')+'</select></label>'+inp('f4','Date of birth','date')+inp('f5','ID number')+'<label>Class<select id="f6">'+opts(cl,'')+'</select></label>'+inp('f7','Previous school')+inp('f8','Admission date','date',today())+'</div><button class="p" onclick="xTfIn()">Admit learner</button>'}
 else if(a==='class'){h='<div class="bar"><label>Learner<select id="f1">'+opts(xLearnerOpts(function(l){return l.status!=='Left'}),'')+'</select></label><label>New class<select id="f2">'+opts(cl,'')+'</select></label>'+inp('f3','Reason')+'</div><button class="p" onclick="xTfClass()">Change class</button>'}
 else{h='<div class="bar"><label>Learner<select id="f1">'+opts(xLearnerOpts(function(l){return l.status==='Left'}),'')+'</select></label><label>Class<select id="f2">'+opts(cl,'')+'</select></label>'+inp('f3','Reason')+'</div><button class="p" onclick="xTfBack()">Reinstate</button>'}
 $('#tf').innerHTML=h}
function xV(id){return $('#'+id).value.trim()}
async function xTfLog(l,type,from,to,reason,date){return api('save',{table:'Transfers',record:{learnerId:l.id,type:type,date:date||today(),fromSchool:from,toSchool:to,reason:reason,status:'Completed',schoolId:l.schoolId}})}
async function xTfOut(){
 var l=DB.Learners.filter(function(x){return x.id===xV('f1')})[0];if(!l)return toast('Choose a learner');
 var dest=xV('f3'),name=dest?lab('Schools',dest):xV('f4');if(!name)return toast('Enter the school the learner is going to');
 try{await xLog_out(l,dest,name);toast('Learner transferred out');xTransfer()}catch(e){toast(e.message)}}
async function xLog_out(l,dest,name){
 await xTfLog(l,'Transfer out',lab('Schools',l.schoolId),name,xV('f5'),xV('f2'));
 await api('save',{table:'Learners',record:{id:l.id,status:'Left'}});
 if(dest){var nid=await api('save',{table:'Learners',record:{learnerNo:'T-'+l.learnerNo,idNo:'',firstName:l.firstName,surname:l.surname,gender:l.gender,dob:String(l.dob).slice(0,10),grade:l.grade,classId:'',homeLanguage:l.homeLanguage,status:'Active',admitted:xV('f2'),previousSchool:lab('Schools',l.schoolId),yearsInGrade:l.yearsInGrade||1,yearsInPhase:l.yearsInPhase||1,schoolId:dest}});
  await api('save',{table:'Transfers',record:{learnerId:nid,type:'Transfer in',date:xV('f2'),fromSchool:lab('Schools',l.schoolId),toSchool:name,reason:xV('f5'),status:'Completed',schoolId:dest}})}}
async function xTfIn(){
 if(!xV('f1')||!xV('f2'))return toast('Enter the first name and surname');
 var c=DB.Classes.filter(function(x){return x.id===xV('f6')})[0],n=scoped('Learners').length+1;
 try{var id=await api('save',{table:'Learners',record:{learnerNo:'ADM-'+(1000+n),idNo:xV('f5'),firstName:xV('f1'),surname:xV('f2'),gender:xV('f3'),dob:xV('f4'),grade:c?c.grade:'',classId:c?c.id:'',status:'Active',admitted:xV('f8'),previousSchool:xV('f7'),yearsInGrade:1,yearsInPhase:1,schoolId:xSch()}});
  await api('save',{table:'Transfers',record:{learnerId:id,type:'Transfer in',date:xV('f8'),fromSchool:xV('f7'),toSchool:lab('Schools',xSch()),reason:'New admission',status:'Completed',schoolId:xSch()}});
  toast('Learner admitted');xTransfer()}catch(e){toast(e.message)}}
async function xTfClass(){
 var l=DB.Learners.filter(function(x){return x.id===xV('f1')})[0],c=DB.Classes.filter(function(x){return x.id===xV('f2')})[0];if(!l||!c)return toast('Choose a learner and class');
 try{await api('save',{table:'Learners',record:{id:l.id,classId:c.id,grade:c.grade}});await xTfLog(l,'Class change',lab('Classes',l.classId),c.name,xV('f3'));toast('Class changed');xTransfer()}catch(e){toast(e.message)}}
async function xTfBack(){
 var l=DB.Learners.filter(function(x){return x.id===xV('f1')})[0],c=DB.Classes.filter(function(x){return x.id===xV('f2')})[0];if(!l)return toast('Choose a learner');
 try{await api('save',{table:'Learners',record:{id:l.id,status:'Active',classId:c?c.id:l.classId,grade:c?c.grade:l.grade}});await xTfLog(l,'Reinstated','',c?c.name:'',xV('f3'));toast('Learner reinstated');xTransfer()}catch(e){toast(e.message)}}
xReg('Transfer Learner',xTransfer,function(){return xCan('Transfers',true)});

/* =====================================================================
   DDD DASHBOARD (school indicators, with a district view across schools)
   ===================================================================== */
function xBar(label,pct,txt,warn){var p=Math.max(0,Math.min(100,pct||0));return'<div style="margin:6px 0"><div style="display:flex;justify-content:space-between;font-size:12px"><span>'+esc(label)+'</span><b>'+esc(txt)+'</b></div><div style="background:var(--bd);border-radius:4px;height:8px"><div style="width:'+p+'%;height:8px;border-radius:4px;background:'+(warn?'var(--er)':'var(--ac)')+'"></div></div></div>'}
function xMet(sid){
 var inS=function(r){return!sid||r.schoolId===sid},td=today(),y=xYear();
 var L=DB.Learners.filter(function(l){return inS(l)&&l.status!=='Left'}),ids={};L.forEach(function(l){ids[l.id]=l});
 var S=DB.Staff.filter(function(s){return inS(s)&&s.status!=='Inactive'}),teach=S.filter(function(s){return/teacher|hod|deputy|principal/i.test(s.post)});
 var m={enrol:L.length,boys:L.filter(function(l){return l.gender==='Male'}).length,staff:S.length,teach:teach.length,alerts:[]};
 m.girls=m.enrol-m.boys;m.ratio=teach.length?m.enrol/teach.length:null;
 var by={},absY={};
 DB.Attendance.forEach(function(a){if(!ids[a.learnerId])return;var d=String(a.date).slice(0,10),o=by[d]||(by[d]={n:0,ab:0});o.n++;if(a.status==='Absent'){o.ab++;if(String(a.date).slice(0,4)===y)absY[a.learnerId]=(absY[a.learnerId]||0)+1}});
 var full=Object.keys(by).filter(function(d){return by[d].n>=.8*L.length}),tn=0,ta=0;full.forEach(function(d){tn+=by[d].n;ta+=by[d].ab});
 m.att=tn?100*(1-ta/tn):null;m.attDays=full.length;
 var stIds={};S.forEach(function(s){stIds[s.id]=1});
 m.staffAbsent=DB.StaffAttendance.filter(function(a){return stIds[a.staffId]&&String(a.date).slice(0,10)===td&&a.status==='Absent'}).length;
 m.onLeave=DB.LeaveRequests.filter(function(r){return stIds[r.staffId]&&r.status==='Approved'&&String(r.from).slice(0,10)<=td&&String(r.to).slice(0,10)>=td}).length;
 var all=[],risk=[],subj={},grade={};
 DB.Classes.filter(inS).forEach(function(c){classStats(c.id).forEach(function(d){
  var a=null,t;for(t=3;t>=0;t--)if(d.avg[t]!==null){a=d.avg[t];break}
  if(a!==null){all.push(a);var g=grade[c.grade]||(grade[c.grade]={n:0,ok:0});g.n++;if(a>=50)g.ok++;
   d.v.subs.forEach(function(sb){var v=d.v.tp[sb][t];if(v!==null){var nm=lab('Subjects',sb),o=subj[nm]||(subj[nm]={s:0,n:0});o.s+=v;o.n++}})}
  if((a!==null&&a<40)||(absY[d.l.id]||0)>=10)risk.push({l:d.l,a:a,ab:absY[d.l.id]||0})})});
 m.avg=xAvg(all);m.p50=all.length?100*all.filter(function(a){return a>=50}).length/all.length:null;m.risk=risk;m.subj=subj;m.grade=grade;
 var tb=DB.Textbooks.filter(inS),ord=tb.reduce(function(p,x){return p+(Number(x.qtyOrdered)||0)},0),rec=tb.reduce(function(p,x){return p+(Number(x.qtyReceived)||0)},0);m.tb=ord?100*rec/ord:null;
 var fl=DB.FeedingLog.filter(inS),fa=xAvg(fl.map(function(x){return Number(x.learnersFed)||0}));m.fed=fa!==null&&m.enrol?100*fa/m.enrol:null;
 var bu=DB.Budgets.filter(inS),bi={};bu.forEach(function(b){bi[b.id]=1});
 var bl=DB.BudgetLines.filter(function(l){return bi[l.budgetId]}),li={};bl.forEach(function(l){li[l.id]=l;l.spent=0});
 DB.Expenses.forEach(function(e){if(li[e.budgetLineId])li[e.budgetLineId].spent+=Number(e.amount)||0});
 m.lines=bl;m.alloc=bl.reduce(function(p,l){return p+(Number(l.allocated)||0)},0);m.spent=bl.reduce(function(p,l){return p+l.spent},0);m.bud=m.alloc?100*m.spent/m.alloc:null;
 var low=function(rows,k,n,t){rows.filter(inS).forEach(function(x){if(Number(x[k])<Number(x.minLevel))m.alerts.push(t+': '+x[n]+' ('+x[k]+' left, minimum '+x.minLevel+')')})};
 low(DB.FeedingStock,'quantity','item','Feeding stock');low(DB.Stationery,'quantity','item','Stationery');low(DB.CleaningEquipment,'qty','item','Cleaning');
 var lim=new Date();lim.setDate(lim.getDate()+60);var ls=lim.toISOString().slice(0,10);
 DB.SoftwareLicenses.filter(inS).forEach(function(x){var e=String(x.expiry).slice(0,10);if(e&&e<=ls)m.alerts.push('Licence expires '+e+': '+x.program)});
 DB.Assets.filter(inS).forEach(function(x){if(x.condition==='Poor'||x.condition==='Written off')m.alerts.push('Asset in poor condition: '+x.name)});
 return m}
async function xDDD(){
 await xLoadAll(['Schools','Learners','Staff','Classes','Subjects','Tasks','Marks','Attendance','StaffAttendance','LeaveRequests','Textbooks','FeedingLog','FeedingStock','Budgets','BudgetLines','Expenses','Stationery','CleaningEquipment','Assets','SoftwareLicenses']);xBuildMI();
 $('#main').innerHTML='<h2>DDD Dashboard</h2><div class="note">School indicators in the style of the Data Driven Districts dashboard, calculated from the data in this system. Pick a school, or all schools for the district view.</div><div class="bar"><label>View<select id="dd">'+opts([['','All schools (district view)']].concat(DB.Schools.map(function(s){return[s.id,s.name]})),SCHOOL)+'</select></label></div><div id="dx"></div>';
 $('#dd').onchange=xDDDDraw;xDDDDraw()}
function xF(v,d,u){return v===null||v===undefined?'-':v.toFixed(d||0)+(u||'')}
function xDDDDraw(){
 var sid=$('#dd').value,m=xMet(sid),h='';
 var kp=function(l,v,w){return'<div class="stat"'+(w?' style="border-left-color:var(--er)"':'')+'><b>'+v+'</b>'+l+'</div>'};
 h+='<div class="stats">'+kp('Learners',m.enrol)+kp('Girls / boys',m.girls+' / '+m.boys)+kp('Learners per teacher',xF(m.ratio,1),m.ratio>35)+kp('Attendance ('+m.attDays+' days)',xF(m.att,1,'%'),m.att!==null&&m.att<90)+kp('Learners at 50%+',xF(m.p50,0,'%'))+kp('Average mark',xF(m.avg,1,'%'))+kp('Staff absent or on leave today',m.staffAbsent+m.onLeave)+kp('Learners at risk',m.risk.length,m.risk.length>0)+'</div>';
 if(!sid){
  h+='<h3>School comparison</h3><div class="tw"><table><thead><tr><th>School</th><th>Learners</th><th>L:T</th><th>Attendance</th><th>50%+</th><th>At risk</th><th>Textbooks</th><th>Budget used</th></tr></thead><tbody>'+DB.Schools.map(function(s){var x=xMet(s.id);return'<tr><td>'+esc(s.name)+'</td><td>'+x.enrol+'</td><td>'+xF(x.ratio,1)+'</td><td>'+xF(x.att,1,'%')+'</td><td>'+xF(x.p50,0,'%')+'</td><td>'+x.risk.length+'</td><td>'+xF(x.tb,0,'%')+'</td><td>'+xF(x.bud,0,'%')+'</td></tr>'}).join('')+'</tbody></table></div>'}
 else{
  h+='<div class="card"><b>Learners at 50% or more, by grade</b>'+Object.keys(m.grade).sort(function(a,b){return a-b}).map(function(g){var o=m.grade[g];return xBar('Grade '+g,100*o.ok/o.n,Math.round(100*o.ok/o.n)+'% of '+o.n,100*o.ok/o.n<60)}).join('')+'</div>';
  h+='<div class="card"><b>Average mark by subject (latest term)</b>'+Object.keys(m.subj).map(function(k){var a=m.subj[k].s/m.subj[k].n;return xBar(k,a,a.toFixed(1)+'%',a<50)}).join('')+'</div>';
  h+='<div class="card"><b>Budget used</b>'+(m.lines.length?m.lines.map(function(l){var p=Number(l.allocated)?100*l.spent/l.allocated:0;return xBar(l.category,p,'R'+Math.round(l.spent).toLocaleString()+' of R'+Math.round(Number(l.allocated)).toLocaleString(),p>90)}).join(''):'<div class="note">No budget lines</div>')+'</div>';
  h+='<div class="card"><b>Other indicators</b>'+xBar('Textbooks received',m.tb,xF(m.tb,0,'%'),m.tb!==null&&m.tb<90)+xBar('Learners fed (nutrition programme)',m.fed,xF(m.fed,0,'%'),m.fed!==null&&m.fed<70)+'</div>';
  h+='<div class="card"><b>Learners at risk</b> <span class="note">(average under 40% or 10+ days absent)</span>'+(m.risk.length?'<div class="tw"><table><thead><tr><th>Learner</th><th>Average</th><th>Days absent</th></tr></thead><tbody>'+m.risk.slice(0,15).map(function(r){return'<tr><td>'+esc(xName(r.l))+'</td><td>'+xF(r.a,0,'%')+'</td><td>'+r.ab+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="note">None</div>')+'</div>';
  h+='<div class="card"><b>Alerts</b>'+(m.alerts.length?'<ul>'+m.alerts.slice(0,25).map(function(a){return'<li>'+esc(a)+'</li>'}).join('')+'</ul>':'<div class="note">Nothing to flag</div>')+'</div>'}
 $('#dx').innerHTML=h}
xReg('DDD Dashboard',xDDD,function(){return xCan('Promotion',true)});

/* build A: year rollover, learner profile, welfare reports */
loadScript('features2.js').catch(function(){toast('Could not load features2.js')});
