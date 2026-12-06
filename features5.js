/* SM App features, SA-SAMS parity pack 2.
   Trial Balance and Balance Sheet (11.11.13/14), Bank Reconciliation (11.6),
   Timetable Check, Exclusions and Substitutions (timetable module). */

T.OpeningBalances='year,bank:number,debtors:number,schoolId:ref(Schools)';
T.BankStatement='date:date,description,amount:number,matched:sel(No|Yes),matchRef,schoolId:ref(Schools)';
T.TimetableExclusions='staffId:ref(Staff),classId:ref(Classes),day:sel(Mon|Tue|Wed|Thu|Fri),period:number,reason,schoolId:ref(Schools)';
xAddMenu('Finance',['Trial Balance','Balance Sheet','Bank Reconciliation','OpeningBalances','BankStatement']);
xAddMenu('Daily',['Timetable Check','Substitutions','TimetableExclusions']);
function aSum(a,k){return a.reduce(function(s,x){return s+(Number(k?x[k]:x)||0)},0)}
function aMonthEnd(){var d=new Date();return new Date(d.getFullYear(),d.getMonth()+1,0).toISOString().slice(0,10)}

/* =====================================================================
   ACCOUNTS: trial balance and balance sheet, built from fees, payments and expenses
   Fees raised: Dr Debtors, Cr Fee income. Exemptions: Dr Exemptions, Cr Debtors.
   Payments received: Dr Bank, Cr Debtors. Expenses paid: Dr Expenditure, Cr Bank.
   ===================================================================== */
var ZAL=['Learners','Invoices','Payments','FeeExemptions','Expenses','BudgetLines','Budgets','OpeningBalances','Schools'];
function aLedger(asAt){
 var sid=xSch(),y=asAt.slice(0,4),L={};
 DB.Learners.forEach(function(l){if(l.schoolId===sid)L[l.id]=l});
 var inY=function(d){d=zD(d);return d.slice(0,4)===y&&d<=asAt};
 var bu={};DB.Budgets.filter(function(b){return b.schoolId===sid}).forEach(function(b){bu[b.id]=1});
 var li={};DB.BudgetLines.filter(function(l){return bu[l.budgetId]}).forEach(function(l){li[l.id]=l});
 var inv=DB.Invoices.filter(function(i){return L[i.learnerId]&&inY(i.date)}),ex=DB.FeeExemptions.filter(function(e){return L[e.learnerId]&&inY(e.date)}),
  rec=DB.Payments.filter(function(p){return L[p.learnerId]&&inY(p.date)}),exp=DB.Expenses.filter(function(e){return li[e.budgetLineId]&&inY(e.date)});
 var o=DB.OpeningBalances.filter(function(b){return b.schoolId===sid&&String(b.year)===y})[0],ob={bank:Number(o&&o.bank)||0,debtors:Number(o&&o.debtors)||0,set:!!o};
 var cats={};exp.forEach(function(e){var c=li[e.budgetLineId].category;cats[c]=(cats[c]||0)+(Number(e.amount)||0)});
 var raised=aSum(inv,'amount'),exempt=aSum(ex,'amount'),receipts=aSum(rec,'amount'),paid=aSum(exp,'amount');
 return{y:y,sid:sid,L:L,li:li,rec:rec,exp:exp,ob:ob,cats:cats,raised:raised,exempt:exempt,receipts:receipts,paid:paid,
  bank:ob.bank+receipts-paid,debtors:ob.debtors+raised-exempt-receipts,opening:ob.bank+ob.debtors,surplus:raised-exempt-paid}}
function aTable(head,rows){return'<div class="tw"><table><thead><tr>'+head.map(function(x){return'<th>'+x+'</th>'}).join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>'}
function aRow(c,b){return'<tr>'+c.map(function(x){return'<td'+(b?' style="font-weight:bold"':'')+'>'+x+'</td>'}).join('')+'</tr>'}
async function aStatement(kind){
 await xLoadAll(ZAL);
 $('#main').innerHTML='<h2>'+(kind==='tb'?'Trial Balance':'Balance Sheet')+'</h2><div class="bar"><label>As at<input id="ad2" type="date" value="'+aMonthEnd()+'"></label><button class="s noprint" onclick="window.print()">Print</button><button class="s noprint" onclick="zCSVOut(\'ax\',\''+(kind==='tb'?'trial-balance':'balance-sheet')+'\')">Export to Excel (CSV)</button></div><div id="ax"></div>';
 $('#ad2').onchange=function(){aStDraw(kind)};aStDraw(kind)}
function aStDraw(kind){
 var at=$('#ad2').value,A=aLedger(at),h=zHead(kind==='tb'?'Trial Balance':'Balance Sheet','As at '+at);
 var note=A.ob.set?'':'<div class="note">No opening balances are set for '+A.y+'. Amounts start from zero. Add them under Opening Balances.</div>';
 if(kind==='tb'){
  var dr=[],cr=[];
  var add=function(name,v,debitNature){var d=debitNature?v:-v;if(Math.abs(d)<0.005)return;(d>0?dr:cr).push([name,Math.abs(d)])};
  add('Bank',A.bank,true);add('Debtors control',A.debtors,true);add('School fees income',A.raised,false);add('Fee exemptions granted',A.exempt,true);
  Object.keys(A.cats).sort().forEach(function(c){add(c,A.cats[c],true)});if(Math.abs(A.opening)>=0.005)add('Accumulated funds (opening)',A.opening,false);
  var td=aSum(dr.map(function(x){return x[1]})),tc=aSum(cr.map(function(x){return x[1]})),rows=[];
  dr.forEach(function(x){rows.push(aRow([esc(x[0]),zR(x[1]),'']))});cr.forEach(function(x){rows.push(aRow([esc(x[0]),'',zR(x[1])]))});
  rows.push(aRow(['Totals',zR(td),zR(tc)],1));
  h+=note+aTable(['Account','Debit','Credit'],rows)+'<div class="note">'+(Math.abs(td-tc)<0.01?'Debits equal credits.':'<span class="err">Debits and credits differ by '+zR(td-tc)+'. Check the records.</span>')+'</div>'}
 else{
  var assets=[],liab=[];
  if(A.bank>=0)assets.push(['Bank',A.bank]);else liab.push(['Bank overdraft',-A.bank]);
  if(A.debtors>=0)assets.push(['Debtors (school fees owing)',A.debtors]);else liab.push(['Fees received in advance',-A.debtors]);
  var ta=aSum(assets.map(function(x){return x[1]})),tl=aSum(liab.map(function(x){return x[1]})),funds=A.opening+A.surplus;
  h+=note+aTable(['Assets','Amount'],assets.map(function(x){return aRow([esc(x[0]),zR(x[1])])}).concat([aRow(['Total assets',zR(ta)],1)]))+
   aTable(['Liabilities and funds','Amount'],liab.map(function(x){return aRow([esc(x[0]),zR(x[1])])}).concat([aRow(['Accumulated funds (opening)',zR(A.opening)]),aRow(['Surplus / (deficit) for '+A.y,zR(A.surplus)]),aRow(['Total liabilities and funds',zR(tl+funds)],1)]))+
   '<div class="note">'+(Math.abs(ta-(tl+funds))<0.01?'The balance sheet balances.':'<span class="err">Out of balance by '+zR(ta-tl-funds)+'.</span>')+'</div>'}
 $('#ax').innerHTML=h}
xReg('Trial Balance',function(){return aStatement('tb')},function(){return xCan('Payments',false)});
xReg('Balance Sheet',function(){return aStatement('bs')},function(){return xCan('Payments',false)});

/* =====================================================================
   BANK RECONCILIATION
   ===================================================================== */
function aBankData(at){
 var A=aLedger(at),items=[];
 A.rec.forEach(function(p){items.push({id:p.id,d:zD(p.date),t:'Receipt: '+(A.L[p.learnerId]?xName(A.L[p.learnerId]):'')+(p.reference?' ('+p.reference+')':''),a:Number(p.amount)||0})});
 A.exp.forEach(function(e){items.push({id:e.id,d:zD(e.date),t:'Payment: '+e.description,a:-(Number(e.amount)||0)})});
 var bank=DB.BankStatement.filter(function(b){return b.schoolId===A.sid&&zD(b.date)<=at&&zD(b.date).slice(0,4)===A.y}),mt={};
 bank.forEach(function(b){if(String(b.matched)==='Yes'&&b.matchRef)mt[b.matchRef]=1});
 var outDep=items.filter(function(i){return i.a>0&&!mt[i.id]}),outPay=items.filter(function(i){return i.a<0&&!mt[i.id]}),unBank=bank.filter(function(b){return String(b.matched)!=='Yes'});
 var bankBal=A.ob.bank+aSum(bank,'amount'),cashBal=A.bank;
 var adjBank=bankBal+aSum(outDep.map(function(x){return x.a}))+aSum(outPay.map(function(x){return x.a})),adjCash=cashBal+aSum(unBank,'amount');
 return{A:A,items:items,bank:bank,mt:mt,outDep:outDep,outPay:outPay,unBank:unBank,bankBal:bankBal,cashBal:cashBal,adjBank:adjBank,adjCash:adjCash,diff:adjBank-adjCash}}
function aAutoPlan(D){
 var taken={},ups=[];
 D.unBank.slice().sort(function(a,b){return zD(a.date)<zD(b.date)?-1:1}).forEach(function(b){
  var best=null,bd=99;
  D.items.forEach(function(i){if(D.mt[i.id]||taken[i.id])return;if(Math.abs(i.a-(Number(b.amount)||0))>0.005)return;var dd=Math.abs((new Date(i.d)-new Date(zD(b.date)))/864e5);if(dd<=7&&dd<bd){bd=dd;best=i}});
  if(best){taken[best.id]=1;ups.push({id:b.id,matched:'Yes',matchRef:best.id})}});
 return ups}
async function aBank(){
 await xLoadAll(ZAL.concat(['BankStatement']));
 $('#main').innerHTML='<h2>Bank Reconciliation</h2><div class="note">Import the bank statement lines under Bank Statement (deposits positive, withdrawals negative), then tap Auto-match. A line matches a receipt or payment of the same amount within 7 days.</div><div class="bar"><label>Reconcile up to<input id="ba3" type="date" value="'+aMonthEnd()+'"></label><button class="p noprint" onclick="aAuto()">Auto-match</button><button class="s noprint" onclick="window.print()">Print</button></div><div id="bx"></div>';
 $('#ba3').onchange=aBankDraw;aBankDraw()}
function aBankDraw(){
 var D=aBankData($('#ba3').value),A=D.A;
 var list=function(a,f){return a.length?aTable(f.h,a.map(f.r)):'<div class="note">None</div>'};
 $('#bx').innerHTML=zHead('Bank Reconciliation','Up to '+$('#ba3').value)+
  aTable(['Reconciliation statement','Amount'],[aRow(['Balance per bank statement',zR(D.bankBal)]),aRow(['Add: deposits not yet on the statement',zR(aSum(D.outDep.map(function(x){return x.a})))]),aRow(['Less: payments not yet on the statement',zR(aSum(D.outPay.map(function(x){return x.a})))]),aRow(['Adjusted bank balance',zR(D.adjBank)],1),aRow(['Balance per cash book',zR(D.cashBal)]),aRow(['Add: bank items not in the cash book',zR(aSum(D.unBank,'amount'))]),aRow(['Adjusted cash book balance',zR(D.adjCash)],1),aRow(['Difference',zR(D.diff)],1)])+
  '<div class="note">'+(Math.abs(D.diff)<0.01?'<b>Reconciled.</b> The adjusted balances agree.':'<span class="err">Not reconciled: difference of '+zR(D.diff)+'.</span>')+'</div>'+
  '<h4>Deposits in the cash book not on the bank statement</h4>'+list(D.outDep,{h:['Date','Description','Amount'],r:function(i){return aRow([i.d,esc(i.t),zR(i.a)])}})+
  '<h4>Payments in the cash book not on the bank statement</h4>'+list(D.outPay,{h:['Date','Description','Amount'],r:function(i){return aRow([i.d,esc(i.t),zR(i.a)])}})+
  '<h4>Bank statement lines not in the cash book</h4>'+list(D.unBank,{h:['Date','Description','Amount'],r:function(b){return aRow([zD(b.date),esc(b.description),zR(b.amount)])}})}
async function aAuto(){
 var D=aBankData($('#ba3').value),ups=aAutoPlan(D);
 if(!ups.length)return toast('Nothing new to match');
 try{await api('updateMany',{table:'BankStatement',updates:ups});await load('BankStatement',true);toast(ups.length+' lines matched');aBankDraw()}catch(e){toast(e.message)}}
xReg('Bank Reconciliation',aBank,function(){return xCan('BankStatement',false)});

/* =====================================================================
   TIMETABLE CHECK (inputs wizard, allocations and free periods)
   ===================================================================== */
async function aTTCheck(){
 await xLoadAll(['Classes','ClassSubjects','Subjects','Staff','Timetable','Learners','Schools']);
 var sid=xSch(),cl=xSort(DB.Classes.filter(function(c){return c.schoolId===sid}),'name'),ci={};cl.forEach(function(c){ci[c.id]=c});
 var cs=DB.ClassSubjects.filter(function(x){return ci[x.classId]}),tt=DB.Timetable.filter(function(x){return ci[x.classId]});
 var staff=DB.Staff.filter(function(s){return s.schoolId===sid&&s.status!=='Inactive'}),tchr=staff.filter(function(s){return/teacher|hod|deputy|principal/i.test(s.post)});
 var per=tt.reduce(function(m,r){return Math.max(m,Number(r.period)||0)},0),days={};tt.forEach(function(r){days[r.day]=1});
 var chk=[],bad=function(t,d,ok){chk.push({t:t,ok:ok,d:d})};
 bad('1. Cycle details',tt.length?per+' periods a day over '+Object.keys(days).length+' days ('+tt.length+' lessons saved)':'No timetable saved yet. Generate one under Timetable Generator.',tt.length>0);
 var noSub=cl.filter(function(c){return!cs.some(function(x){return x.classId===c.id})});
 bad('2. Class details',noSub.length?'Classes with no subjects: '+noSub.map(function(c){return c.name}).join(', '):'All '+cl.length+' classes have subjects.',!noSub.length);
 var noT=cs.filter(function(x){return!x.teacherId});
 bad('3. Educator details',noT.length?noT.length+' class subjects have no teacher (for example '+noT.slice(0,3).map(function(x){return lab('Classes',x.classId)+' '+lab('Subjects',x.subjectId)}).join(', ')+')':'Every class subject has a teacher.',!noT.length);
 var used={};tt.forEach(function(r){used[r.subjectId]=1});var unused=Object.keys(cs.reduce(function(o,x){o[x.subjectId]=1;return o},{})).filter(function(s){return tt.length&&!used[s]});
 bad('4. Subject details',unused.length?'Subjects with no lessons: '+unused.map(function(s){return lab('Subjects',s)}).join(', '):'Every subject has lessons.',!unused.length);
 var lrn=DB.Learners.filter(function(l){return l.schoolId===sid&&l.status!=='Left'}).length,ratio=tchr.length?lrn/tchr.length:null;
 bad('5. Educator/learner ratio',ratio===null?'No teachers recorded':lrn+' learners and '+tchr.length+' teachers: '+ratio.toFixed(1)+' learners per teacher.',ratio!==null&&ratio<=40);
 var load={};tt.forEach(function(r){if(r.teacherId)load[r.teacherId]=(load[r.teacherId]||0)+1});
 var slots=(per||7)*5,heavy=Object.keys(load).filter(function(t){return load[t]>30});
 bad('6. Maximum periods and supervision',heavy.length?heavy.map(function(t){return lab('Staff',t)+' has '+load[t]+' periods'}).join('; '):'No teacher has more than 30 periods. Free periods below can be used for supervision and substitutions.',!heavy.length);
 var h='<h2>Timetable Check</h2><div class="note">The same checks as the SA-SAMS timetable inputs wizard. Fix anything marked Check before you generate or print the timetable.</div>'+chk.map(function(c){return'<div class="card" style="border-left:4px solid var(--'+(c.ok?'ac':'er')+')"><b>'+esc(c.t)+'</b> <span class="pill '+(c.ok?'g':'r')+'">'+(c.ok?'OK':'Check')+'</span><br>'+esc(c.d)+'</div>'}).join('');
 var tp=Object.keys(load).sort(function(a,b){return load[b]-load[a]});
 h+='<h4>Educator allocations</h4>'+aTable(['Teacher','Lessons a week','Free periods','Classes and subjects'],tchr.concat(staff.filter(function(s){return load[s.id]&&tchr.indexOf(s)<0})).map(function(t){var n=load[t.id]||0,mine=cs.filter(function(x){return x.teacherId===t.id}).map(function(x){return lab('Classes',x.classId)+' '+lab('Subjects',x.subjectId)});return aRow([esc(xName(t)),n,Math.max(0,slots-n),esc(mine.join(', '))])}))+
  '<h4>Class allocations</h4>'+aTable(['Class','Subjects','Lessons placed'],cl.map(function(c){return aRow([esc(c.name),cs.filter(function(x){return x.classId===c.id}).length,tt.filter(function(x){return x.classId===c.id}).length])}));
 $('#main').innerHTML=h}
xReg('Timetable Check',aTTCheck,function(){return xCan('Timetable',false)});

/* =====================================================================
   SUBSTITUTIONS
   ===================================================================== */
var AS={};
function aWeekday(d){return['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(d+'T00:00:00').getDay()]}
function aTeachers(sid){return DB.Staff.filter(function(s){return s.schoolId===sid&&s.status!=='Inactive'&&/teacher|hod|deputy|principal/i.test(s.post)})}
async function aSubs(){
 await xLoadAll(['Classes','Timetable','Staff','Subjects','Substitutions','LeaveRequests','StaffAttendance','Schools']);
 var sid=xSch(),ci={};DB.Classes.filter(function(c){return c.schoolId===sid}).forEach(function(c){ci[c.id]=1});
 AS={sid:sid,tt:DB.Timetable.filter(function(r){return ci[r.classId]})};
 var tl={};AS.tt.forEach(function(r){if(r.teacherId)tl[r.teacherId]=1});
 $('#main').innerHTML='<h2>Substitutions</h2><div class="note">Pick the date and the absent teacher. SM App lists their lessons for that day and suggests teachers who are free in each period, the least busy first. Teachers on leave or marked absent are left out.</div><div class="bar"><label>Date<input id="sd" type="date" value="'+today()+'"></label><label>Absent teacher<select id="st2">'+opts(Object.keys(tl).map(function(t){return[t,lab('Staff',t)]}),'')+'</select></label><label>Reason<input id="sr" value="Absent"></label><button class="p" onclick="aSubShow()">Show lessons</button></div><div id="sl1"></div><div id="sl2"></div>';
 $('#sd').onchange=aSubSheet;aSubSheet()}
function aSubBusy(date,sid){var out={};DB.Substitutions.filter(function(r){return r.schoolId===sid&&String(r.date).slice(0,10)===date}).forEach(function(r){out[r.substituteId+'|'+r.period]=r.absentTeacherId});return out}
function aSubShow(){
 var date=$('#sd').value,abs=$('#st2').value,wd=aWeekday(date),sid=AS.sid;
 if(wd==='Sat'||wd==='Sun')return toast('That date is a weekend');
 var lessons=AS.tt.filter(function(r){return r.teacherId===abs&&r.day===wd}).sort(function(a,b){return Number(a.period)-Number(b.period)});
 if(!lessons.length){$('#sl1').innerHTML='<div class="card">'+esc(lab('Staff',abs))+' has no lessons on '+wd+'.</div>';return}
 var away={};DB.LeaveRequests.forEach(function(r){if(r.status==='Approved'&&zD(r.from)<=date&&zD(r.to)>=date)away[r.staffId]=1});DB.StaffAttendance.forEach(function(a){if(zD(a.date)===date&&a.status==='Absent')away[a.staffId]=1});away[abs]=1;
 var busy=aSubBusy(date,sid),mine={};DB.Substitutions.forEach(function(r){if(r.schoolId===sid&&zD(r.date)===date&&r.absentTeacherId===abs)mine[r.period]=r.substituteId});
 var teach=aTeachers(sid),today2={},week={};AS.tt.forEach(function(r){if(r.teacherId){week[r.teacherId]=(week[r.teacherId]||0)+1;if(r.day===wd)today2[r.teacherId]=(today2[r.teacherId]||0)+1}});
 AS.lessons=lessons;
 var h='<div class="tw"><table><thead><tr><th>Period</th><th>Class</th><th>Subject</th><th>Substitute</th></tr></thead><tbody>'+lessons.map(function(l,i){
  var free=teach.filter(function(t){return!away[t.id]&&!AS.tt.some(function(r){return r.teacherId===t.id&&r.day===wd&&Number(r.period)===Number(l.period)})&&!(busy[t.id+'|'+l.period]&&busy[t.id+'|'+l.period]!==abs)}).sort(function(a,b){return(today2[a.id]||0)-(today2[b.id]||0)||(week[a.id]||0)-(week[b.id]||0)});
  return'<tr><td>'+esc(l.period)+'</td><td>'+esc(lab('Classes',l.classId))+'</td><td>'+esc(lab('Subjects',l.subjectId))+'</td><td><select id="sb'+i+'">'+opts([['','(no cover)']].concat(free.map(function(t){return[t.id,xName(t)+' ('+(today2[t.id]||0)+' lessons today)']})),mine[l.period]||(free[0]?free[0].id:''))+'</select></td></tr>'}).join('')+'</tbody></table></div><div class="bar noprint"><button class="p" onclick="aSubSave()">Save substitutions</button><button class="s" onclick="aSubClear()">Clear for this teacher</button></div>';
 $('#sl1').innerHTML=h}
async function aSubSave(){
 var date=$('#sd').value,abs=$('#st2').value,recs=[];
 AS.lessons.forEach(function(l,i){var s=$('#sb'+i).value;if(s)recs.push({schoolId:AS.sid,date:date,classId:l.classId,period:l.period,subjectId:l.subjectId,absentTeacherId:abs,substituteId:s,reason:$('#sr').value,status:'Assigned'})});
 try{await api('replace',{table:'Substitutions',match:{schoolId:AS.sid,date:date,absentTeacherId:abs},records:recs});await load('Substitutions',true);toast('Saved '+recs.length+' substitutions');aSubSheet()}catch(e){toast(e.message)}}
async function aSubClear(){
 try{await api('replace',{table:'Substitutions',match:{schoolId:AS.sid,date:$('#sd').value,absentTeacherId:$('#st2').value},records:[]});await load('Substitutions',true);toast('Cleared');aSubSheet();$('#sl1').innerHTML=''}catch(e){toast(e.message)}}
function aSubSheet(){
 var date=$('#sd').value,rows=DB.Substitutions.filter(function(r){return r.schoolId===AS.sid&&zD(r.date)===date}).sort(function(a,b){return Number(a.period)-Number(b.period)});
 $('#sl2').innerHTML='<h4>Substitution sheet for '+date+'</h4>'+(rows.length?aTable(['Period','Class','Subject','Absent','Substitute','Reason'],rows.map(function(r){return aRow([esc(r.period),esc(lab('Classes',r.classId)),esc(lab('Subjects',r.subjectId)),esc(lab('Staff',r.absentTeacherId)),esc(lab('Staff',r.substituteId)),esc(r.reason)])}))+'<div class="bar noprint"><button class="s" onclick="window.print()">Print</button><button class="s" onclick="aSubMail()">Email the substitutes</button></div>':'<div class="note">No substitutions saved for this date.</div>')}
async function aSubMail(){
 try{var r=await api('mailSubs',{table:'Substitutions',date:$('#sd').value,schoolId:AS.sid});toast(r.sent+' emails sent'+(r.noEmail&&r.noEmail.length?'. No email address for: '+r.noEmail.join(', '):''))}catch(e){toast(e.message)}}
xReg('Substitutions',aSubs,function(){return xCan('Substitutions',true)});
if(typeof buildNav==='function'&&document.getElementById('app')&&document.getElementById('app').style.display==='block')buildNav();

loadScript('features6.js').catch(function(){toast('Could not load features6.js')});
