/* SM App features, SA-SAMS human resource, learner and transport extras, plus finance comparisons. */

T.Staff='persalNo,idNo,firstName,surname,gender:sel(Male|Female),post,department,phone,email,startDate:date,status:sel(Active|Inactive),paidBy:sel(State|SGB),appointmentType:sel(Permanent|Temporary|Substitute),fullPart:sel(Full|Part),leftDate:date,leftReason,schoolId:ref(Schools)';
T.Training='staffId:ref(Staff),course,provider,category:sel(INSET|Subject content|Leadership|Safety and first aid|ICT|Other),date:date,hours:number,fundedBy:sel(Department|School|Self|Sponsor),schoolId:ref(Schools)';
T.Merits='learnerId:ref(Learners),date:date,kind:sel(Merit|Demerit),points:number,reason,awardedBy:ref(Staff),schoolId:ref(Schools)';
T.Mentors='learnerId:ref(Learners),staffId:ref(Staff),since:date,notes,schoolId:ref(Schools)';
T.BusRoutes='name,vehicle,driver,capacity:number,supplied:sel(School|Department),stops,notes,schoolId:ref(Schools)';
T.LearnerInfo='learnerId:ref(Learners),residence:sel(Home|Hostel),hostel,transport,leavingPlan,growthPlan,careerInterest,inclusion:sel(Mainstream|LSEN in mainstream|Special class|Special school),reportingLanguage,schoolId:ref(Schools)';
T.Activities='learnerId:ref(Learners),activity,type:sel(Sport|Cultural|Academic|Service|Robotics|Leadership),role,season,achievements,schoolId:ref(Schools)';
xAddMenu('Staff & Leave',['HR Dashboard','Appointment Register','Attrition Register','Appraisals','Training']);
xAddMenu('Learners',['Merits','Mentors','BusRoutes','Bus Riders','Bus Utilisation']);
xAddMenu('Finance',['Expense Comparison','Account Ledger']);

function hStaff(){return scoped('Staff')}
function hYears(d){var x=new Date(zD(d));return isNaN(x)?null:(Date.now()-x)/(365.25*864e5)}
function hIsTeacher(s){return/teacher|hod|deputy|principal|educator/i.test(s.post)}

/* =====================================================================
   HR DASHBOARD, APPOINTMENT REGISTER, ATTRITION REGISTER (SA-SAMS 2.8, 2.9, 2.16)
   ===================================================================== */
async function hrDash(){
 await xLoadAll(['Staff','StaffAttendance','LeaveRequests','Training','Appraisals','Schools']);
 var S=hStaff().filter(function(s){return s.status!=='Inactive'}),td=today(),y=xYear();
 var ids={};S.forEach(function(s){ids[s.id]=1});
 var absent=DB.StaffAttendance.filter(function(a){return ids[a.staffId]&&zD(a.date)===td&&a.status==='Absent'}).length,
  leave=DB.LeaveRequests.filter(function(r){return ids[r.staffId]&&r.status==='Approved'&&zD(r.from)<=td&&zD(r.to)>=td}).length,
  hours=aSum(DB.Training.filter(function(t){return ids[t.staffId]&&zD(t.date).slice(0,4)===y}),'hours'),
  left=hStaff().filter(function(s){return s.leftDate&&zD(s.leftDate).slice(0,4)===y}).length,
  ap=DB.Appraisals.filter(function(a){return ids[a.staffId]&&String(a.year)===y&&a.type==='Manager'}).length,
  yrs=xAvg(S.map(function(s){return hYears(s.startDate)}).filter(function(v){return v!==null}));
 var by=function(f){var o={};S.forEach(function(s){var k=f(s)||'Not set';o[k]=(o[k]||0)+1});return o};
 var bars=function(o,t){var m=Math.max.apply(null,Object.keys(o).map(function(k){return o[k]}).concat([1]));return'<div class="card"><b>'+t+'</b>'+Object.keys(o).sort(function(a,b){return o[b]-o[a]}).map(function(k){return xBar(k,100*o[k]/m,String(o[k]))}).join('')+'</div>'};
 $('#main').innerHTML='<h2>HR Dashboard</h2><div class="stats"><div class="stat"><b>'+S.length+'</b>Active staff</div><div class="stat"><b>'+S.filter(hIsTeacher).length+'</b>Educators</div><div class="stat"><b>'+absent+'</b>Absent today</div><div class="stat"><b>'+leave+'</b>On approved leave</div><div class="stat"><b>'+(yrs===null?'-':yrs.toFixed(1))+'</b>Average years of service</div><div class="stat"><b>'+hours+'</b>Training hours ('+y+')</div><div class="stat"><b>'+(S.length?Math.round(100*ap/S.length):0)+'%</b>Appraised ('+y+')</div><div class="stat"><b>'+left+'</b>Left in '+y+'</div></div>'+
  bars(by(function(s){return s.appointmentType}),'Type of appointment')+bars(by(function(s){return s.gender}),'Gender')+bars(by(function(s){return s.department}),'Department')+bars(by(function(s){return s.paidBy}),'Paid by')}
xReg('HR Dashboard',hrDash,function(){return xCan('Staff',false)});

async function hrAppoint(){
 await xLoadAll(['Staff','Schools']);
 var S=xSort(hStaff().filter(function(s){return s.status!=='Inactive'}),'surname'),c={m:0,f:0,st:0,sgb:0},k={};
 var cell=function(s,t,f){return(s.appointmentType||'Permanent')===t&&(s.fullPart||'Full')===f?1:''};
 var rows=S.map(function(s){var ini=String(s.firstName||'').split(/\s+/).map(function(x){return x.charAt(0)}).join('');if(s.gender==='Male')c.m++;else if(s.gender==='Female')c.f++;if((s.paidBy||'State')==='State')c.st++;else c.sgb++;
  ['Permanent','Temporary','Substitute'].forEach(function(t){['Full','Part'].forEach(function(f){if(cell(s,t,f))k[t+f]=(k[t+f]||0)+1})});
  return'<tr><td>'+esc(s.persalNo)+'</td><td>'+esc(String(s.surname).toUpperCase()+', '+ini)+'</td><td>'+esc(s.post)+'</td><td>'+zD(s.startDate)+'</td><td>'+(s.gender==='Male'?1:'')+'</td><td>'+(s.gender==='Female'?1:'')+'</td><td>'+((s.paidBy||'State')==='State'?1:'')+'</td><td>'+(s.paidBy==='SGB'?1:'')+'</td>'+['Permanent','Temporary','Substitute'].map(function(t){return'<td>'+cell(s,t,'Full')+'</td><td>'+cell(s,t,'Part')+'</td>'}).join('')+'</tr>'});
 $('#main').innerHTML='<h2>Appointment Register</h2><div class="bar noprint"><button class="s" onclick="window.print()">Print</button><button class="s" onclick="zCSVOut(\'hax\',\'appointment-register\')">Export to Excel (CSV)</button></div><div id="hax">'+zHead('Educator Appointment Register','All active staff')+'<div class="tw"><table><thead><tr><th>Persal no</th><th>Surname and initials</th><th>Designation</th><th>Date appointed</th><th>Male</th><th>Female</th><th>State</th><th>SGB</th><th>Perm full</th><th>Perm part</th><th>Temp full</th><th>Temp part</th><th>Sub full</th><th>Sub part</th></tr></thead><tbody>'+rows.join('')+'<tr><td colspan="4"><b>Totals ('+S.length+')</b></td><td><b>'+c.m+'</b></td><td><b>'+c.f+'</b></td><td><b>'+c.st+'</b></td><td><b>'+c.sgb+'</b></td>'+['Permanent','Temporary','Substitute'].map(function(t){return'<td><b>'+(k[t+'Full']||0)+'</b></td><td><b>'+(k[t+'Part']||0)+'</b></td>'}).join('')+'</tr></tbody></table></div></div>'}
xReg('Appointment Register',hrAppoint,function(){return xCan('Staff',false)});

async function hrAttrition(){
 await xLoadAll(['Staff','Schools']);
 var L=hStaff().filter(function(s){return s.leftDate||s.status==='Inactive'}).sort(function(a,b){return zD(b.leftDate)<zD(a.leftDate)?-1:1}),all=hStaff().length,rs={};
 L.forEach(function(s){var r=s.leftReason||'Not recorded';rs[r]=(rs[r]||0)+1});var m=Math.max.apply(null,Object.keys(rs).map(function(k){return rs[k]}).concat([1]));
 $('#main').innerHTML='<h2>Attrition Register</h2><div class="note">Staff who have left. To record a departure, edit the staff member under Staff, set Status to Inactive and fill in the date and reason.</div><div class="stats"><div class="stat"><b>'+L.length+'</b>Staff who left</div><div class="stat"><b>'+(all?Math.round(100*L.length/all):0)+'%</b>Of all staff records</div></div><div class="card"><b>Reasons</b>'+(Object.keys(rs).map(function(k){return xBar(k,100*rs[k]/m,String(rs[k]))}).join('')||'<div class="note">None</div>')+'</div><div class="tw"><table><thead><tr><th>Name</th><th>Designation</th><th>Appointed</th><th>Left</th><th>Years of service</th><th>Reason</th></tr></thead><tbody>'+L.map(function(s){var a=new Date(zD(s.startDate)),b=new Date(zD(s.leftDate)||today());return'<tr><td>'+esc(xName(s))+'</td><td>'+esc(s.post)+'</td><td>'+zD(s.startDate)+'</td><td>'+zD(s.leftDate)+'</td><td>'+(isNaN(a)?'-':((b-a)/(365.25*864e5)).toFixed(1))+'</td><td>'+esc(s.leftReason)+'</td></tr>'}).join('')+'</tbody></table></div>'}
xReg('Attrition Register',hrAttrition,function(){return xCan('Staff',false)});

/* =====================================================================
   APPRAISALS: self-evaluation, manager rating and learner outcomes (SA-SAMS 2.18)
   ===================================================================== */
var HA_C=[['teaching','Teaching and learning'],['planning','Planning and preparation'],['assessment','Assessment and feedback'],['professional','Professional development'],['conduct','Conduct and teamwork']];
var HA={};
async function hrAppr(){
 await xLoadAll(['Staff','Appraisals','Classes','ClassSubjects','Subjects','Tasks','Marks','Learners','Schools']);xBuildMI();
 var S=xSort(hStaff().filter(function(s){return s.status!=='Inactive'}),'surname');
 $('#main').innerHTML='<h2>Appraisals</h2><div class="note">Rate each area from 1 (needs support) to 5 (outstanding). The self-evaluation and the manager rating are shown side by side so differences can be discussed. Learner results for the classes the educator teaches are shown as supporting evidence, not as a score.</div><div class="bar"><label>Staff member<select id="ha1">'+opts(S.map(function(s){return[s.id,xName(s)+' ('+s.post+')']}),S[0]?S[0].id:'')+'</select></label><label>Year<input id="ha2" type="number" value="'+xYear()+'" style="width:90px"></label></div><div id="hax2"></div><div id="hax3"></div>';
 $('#ha1').onchange=$('#ha2').onchange=hrApprDraw;hrApprDraw()}
function hrApprDraw(){
 var sid=$('#ha1').value,y=$('#ha2').value,rows=DB.Appraisals.filter(function(a){return a.staffId===sid&&String(a.year)===y});
 HA={sid:sid,y:y,self:rows.filter(function(a){return a.type==='Self-evaluation'})[0]||{},mgr:rows.filter(function(a){return a.type==='Manager'})[0]||{}};
 var sel=function(id,v){return'<select id="'+id+'">'+opts([['','-']].concat([1,2,3,4,5].map(function(n){return[String(n),String(n)]})),String(v||''))+'</select>'};
 $('#hax2').innerHTML='<div class="tw"><table><thead><tr><th>Area</th><th>Self</th><th>Manager</th><th>Gap</th></tr></thead><tbody>'+HA_C.map(function(c){var a=Number(HA.self[c[0]])||0,b=Number(HA.mgr[c[0]])||0,gap=a&&b?Math.abs(a-b):'';return'<tr><td>'+c[1]+'</td><td>'+sel('hs_'+c[0],HA.self[c[0]])+'</td><td>'+sel('hm_'+c[0],HA.mgr[c[0]])+'</td><td'+(gap>=2?' style="color:var(--er);font-weight:bold"':'')+'>'+gap+'</td></tr>'}).join('')+'</tbody></table></div>'+
  '<div class="bar" style="flex-direction:column;align-items:stretch"><label>Strengths<input id="ha3" value="'+esc(HA.mgr.strengths||HA.self.strengths||'')+'"></label><label>Development needs<input id="ha4" value="'+esc(HA.mgr.needs||HA.self.needs||'')+'"></label><label>Agreed development plan<input id="ha5" value="'+esc(HA.mgr.plan||HA.self.plan||'')+'"></label></div><div class="bar"><button class="p" onclick="hrApprSave()">Save appraisal</button></div>';
 var cs=DB.ClassSubjects.filter(function(x){return x.teacherId===sid}),h='';
 cs.forEach(function(x){var d=classStats(x.classId),v=[];d.forEach(function(p){var a=p.v.tp[x.subjectId];if(a){var g=a.filter(function(z){return z!==null});if(g.length)v.push(g[g.length-1])}});if(!v.length)return;
  h+='<tr><td>'+esc(lab('Classes',x.classId))+'</td><td>'+esc(lab('Subjects',x.subjectId))+'</td><td>'+v.length+'</td><td>'+xAvg(v).toFixed(1)+'%</td><td>'+Math.round(100*v.filter(function(z){return z>=50}).length/v.length)+'%</td></tr>'});
 $('#hax3').innerHTML='<h4>Learner results in the classes taught (latest term)</h4>'+(h?'<div class="tw"><table><thead><tr><th>Class</th><th>Subject</th><th>Learners</th><th>Average</th><th>At 50%+</th></tr></thead><tbody>'+h+'</tbody></table></div>':'<div class="note">No marks recorded for this educator\'s classes yet.</div>')+
  '<h4>Appraisal status for '+esc(y)+'</h4><div class="tw"><table><thead><tr><th>Staff</th><th>Self</th><th>Manager</th><th>Average</th></tr></thead><tbody>'+hStaff().filter(function(s){return s.status!=='Inactive'}).map(function(s){var r=DB.Appraisals.filter(function(a){return a.staffId===s.id&&String(a.year)===y}),m=r.filter(function(a){return a.type==='Manager'})[0];return'<tr><td>'+esc(xName(s))+'</td><td>'+(r.some(function(a){return a.type==='Self-evaluation'})?'Done':'-')+'</td><td>'+(m?'Done':'-')+'</td><td>'+(m&&m.average!==''?esc(m.average):'-')+'</td></tr>'}).join('')+'</tbody></table></div>'}
async function hrApprSave(){
 var s=HA.sid,y=HA.y,out=[];
 [['Self-evaluation','hs_',HA.self],['Manager','hm_',HA.mgr]].forEach(function(p){
  var rec={schoolId:xSch(),staffId:s,year:y,type:p[0],strengths:$('#ha3').value,needs:$('#ha4').value,plan:$('#ha5').value,status:'Complete',by:USER.id},vals=[];
  HA_C.forEach(function(c){var v=$(p[1]+c[0]).value;rec[c[0]]=v;if(v!=='')vals.push(Number(v))});
  if(!vals.length)return;rec.average=Math.round(100*xAvg(vals))/100;if(p[2].id)rec.id=p[2].id;out.push(rec)});
 if(!out.length)return toast('Rate at least one area');
 try{for(var i=0;i<out.length;i++)await api('save',{table:'Appraisals',record:out[i]});await load('Appraisals',true);toast('Appraisal saved');hrApprDraw()}catch(e){toast(e.message)}}
xReg('Appraisals',hrAppr,function(){return xCan('Appraisals',false)});

/* =====================================================================
   BUS RIDERS AND UTILISATION (SA-SAMS 3.9)
   ===================================================================== */
var HB={};
async function busRiders(){
 await xLoadAll(['BusRoutes','BusRiders','Learners','Classes','Schools']);
 var R=scoped('BusRoutes');if(!R.length){$('#main').innerHTML='<h2>Bus Riders</h2><div class="card">Add a bus route first under Bus Routes.</div>';return}
 $('#main').innerHTML='<h2>Bus Riders</h2><div class="bar"><label>Route<select id="hb1">'+opts(R.map(function(r){return[r.id,r.name+' ('+r.capacity+' seats)']}),R[0].id)+'</select></label><label>Class<select id="hb2">'+opts([['','All classes']].concat(xSort(scoped('Classes'),'name').map(function(c){return[c.id,c.name]})),'')+'</select></label><button class="p" onclick="busSave()">Save riders</button></div><div id="hbs" class="note"></div><div class="tw"><table><thead><tr><th></th><th>Learner</th><th>Class</th><th>Route</th></tr></thead><tbody id="hbl"></tbody></table></div>';
 $('#hb1').onchange=$('#hb2').onchange=busDraw;busDraw()}
function busDraw(){
 var r=$('#hb1').value,c=$('#hb2').value,mine={},other={};
 DB.BusRiders.forEach(function(x){if(x.routeId===r)mine[x.learnerId]=1;else other[x.learnerId]=lab('BusRoutes',x.routeId)});
 HB.L=xSort(scoped('Learners').filter(function(l){return l.status!=='Left'&&(!c||l.classId===c)}),'surname');
 $('#hbl').innerHTML=HB.L.map(function(l,i){return'<tr><td><input type="checkbox" id="hc'+i+'"'+(mine[l.id]?' checked':'')+'></td><td>'+esc(xName(l))+'</td><td>'+esc(lab('Classes',l.classId))+'</td><td>'+esc(other[l.id]||'')+'</td></tr>'}).join('');
 var rt=DB.BusRoutes.filter(function(x){return x.id===r})[0];$('#hbs').textContent=(rt?'Capacity '+rt.capacity+', riders on this route: '+Object.keys(mine).length+'.':'')}
async function busSave(){
 var r=$('#hb1').value,rt=DB.BusRoutes.filter(function(x){return x.id===r})[0],shown={},keep=[];HB.L.forEach(function(l){shown[l.id]=1});
 DB.BusRiders.forEach(function(x){if(x.routeId===r&&!shown[x.learnerId])keep.push(x.learnerId)});
 var ids=keep.concat(HB.L.filter(function(l,i){return $('#hc'+i).checked}).map(function(l){return l.id}));
 if(rt&&Number(rt.capacity)&&ids.length>Number(rt.capacity)&&!confirm(ids.length+' riders is more than the '+rt.capacity+' seats. Save anyway?'))return;
 try{await api('replace',{table:'BusRiders',match:{routeId:r},records:ids.map(function(id){return{schoolId:xSch(),routeId:r,learnerId:id}})});await load('BusRiders',true);toast('Saved '+ids.length+' riders');busDraw()}catch(e){toast(e.message)}}
xReg('Bus Riders',busRiders,function(){return xCan('BusRiders',true)});
async function busUtil(){
 await xLoadAll(['BusRoutes','BusRiders','Learners','Schools']);
 var R=scoped('BusRoutes'),cnt={};DB.BusRiders.forEach(function(x){cnt[x.routeId]=(cnt[x.routeId]||0)+1});
 var tot=R.reduce(function(s,r){return s+(cnt[r.id]||0)},0),cap=aSum(R,'capacity'),under=R.filter(function(r){return Number(r.capacity)&&(cnt[r.id]||0)/r.capacity<0.6}),over=R.filter(function(r){return(cnt[r.id]||0)>Number(r.capacity)});
 $('#main').innerHTML='<h2>Bus Utilisation</h2><div class="stats"><div class="stat"><b>'+R.length+'</b>Routes</div><div class="stat"><b>'+tot+'</b>Learners using buses</div><div class="stat"><b>'+cap+'</b>Seats available</div><div class="stat"><b>'+(cap?Math.round(100*tot/cap):0)+'%</b>Overall use</div></div><div class="card"><b>Capacity used per route</b>'+R.map(function(r){var u=Number(r.capacity)?100*(cnt[r.id]||0)/r.capacity:0;return xBar(r.name+' ('+r.supplied+')',u,(cnt[r.id]||0)+' of '+r.capacity,u>100||u<60)}).join('')+'</div><div class="note">Under-used (below 60%): '+(under.map(function(r){return esc(r.name)}).join(', ')||'none')+'<br>Over capacity: '+(over.map(function(r){return esc(r.name)}).join(', ')||'none')+'</div>'}
xReg('Bus Utilisation',busUtil,function(){return xCan('BusRoutes',false)});

/* =====================================================================
   EXPENSE COMPARISON (this year against last year) and ACCOUNT LEDGER
   ===================================================================== */
function hrExp(){
 var sid=xSch(),bu={};DB.Budgets.filter(function(b){return b.schoolId===sid}).forEach(function(b){bu[b.id]=1});
 var li={};DB.BudgetLines.filter(function(l){return bu[l.budgetId]}).forEach(function(l){li[l.id]=l});
 return{li:li,ex:DB.Expenses.filter(function(e){return li[e.budgetLineId]})}}
async function expCompare(){
 await xLoadAll(['Expenses','BudgetLines','Budgets','Schools']);
 $('#main').innerHTML='<h2>Expense Comparison</h2><div class="bar"><label>Year<input id="hx1" type="number" value="'+xYear()+'" style="width:90px"></label><button class="s noprint" onclick="window.print()">Print</button><button class="s noprint" onclick="zCSVOut(\'hx4\',\'expense-comparison\')">Export to Excel (CSV)</button></div><div id="hx4"></div>';
 $('#hx1').onchange=expDraw;expDraw()}
function expDraw(){
 var y=Number($('#hx1').value),D=hrExp(),cat={},mon={};
 D.ex.forEach(function(e){var yy=Number(zD(e.date).slice(0,4)),c=D.li[e.budgetLineId].category,a=Number(e.amount)||0;if(yy!==y&&yy!==y-1)return;var o=cat[c]||(cat[c]={cur:0,prev:0});if(yy===y)o.cur+=a;else o.prev+=a;var m=Number(zD(e.date).slice(5,7))-1,q=mon[m]||(mon[m]={cur:0,prev:0});if(yy===y)q.cur+=a;else q.prev+=a});
 var tc=0,tp=0,rows=Object.keys(cat).sort().map(function(k){var o=cat[k];tc+=o.cur;tp+=o.prev;var ch=o.prev?100*(o.cur-o.prev)/o.prev:null;return aRow([esc(k),zR(o.prev),zR(o.cur),zR(o.cur-o.prev),ch===null?'new':(ch>=0?'+':'')+ch.toFixed(1)+'%'+(ch>20?' (review)':'')])});
 rows.push(aRow(['Total',zR(tp),zR(tc),zR(tc-tp),tp?((tc-tp)/tp*100).toFixed(1)+'%':'-'],1));
 $('#hx4').innerHTML=zHead('Expense Comparison',(y-1)+' against '+y)+aTable(['Category',String(y-1),String(y),'Change','Change %'],rows)+'<h4>By month</h4>'+aTable(['Month',String(y-1),String(y),'Change'],ZMON.map(function(m,i){var q=mon[i]||{cur:0,prev:0};return aRow([m,zR(q.prev),zR(q.cur),zR(q.cur-q.prev)])}))+'<div class="note">Categories that rose by more than 20% are marked for review. Compare like with like before drawing conclusions: a rise may be a larger quantity, not a higher price.</div>'}
xReg('Expense Comparison',expCompare,function(){return xCan('Expenses',false)});
async function ledger(){
 await xLoadAll(['Expenses','BudgetLines','Budgets','Schools']);var D=hrExp(),ids=Object.keys(D.li);
 $('#main').innerHTML='<h2>Account Ledger</h2><div class="bar"><label>Account<select id="hl1">'+opts([['','All accounts (summary)']].concat(ids.map(function(i){return[i,D.li[i].category]})),'')+'</select></label><label>Year<input id="hl2" type="number" value="'+xYear()+'" style="width:90px"></label><button class="s noprint" onclick="window.print()">Print</button><button class="s noprint" onclick="zCSVOut(\'hlx\',\'account-ledger\')">Export to Excel (CSV)</button></div><div id="hlx"></div>';
 $('#hl1').onchange=$('#hl2').onchange=ledDraw;ledDraw()}
function ledDraw(){
 var D=hrExp(),a=$('#hl1').value,y=$('#hl2').value,h;
 var ex=D.ex.filter(function(e){return zD(e.date).slice(0,4)===y&&(!a||e.budgetLineId===a)}).sort(function(p,q){return zD(p.date)<zD(q.date)?-1:1});
 if(!a){var o={};ex.forEach(function(e){o[e.budgetLineId]=(o[e.budgetLineId]||0)+(Number(e.amount)||0)});
  h=zHead('Account summary','Year '+y)+aTable(['Account','Budget','Spent','Remaining'],Object.keys(D.li).map(function(i){var b=Number(D.li[i].allocated)||0,s=o[i]||0;return aRow([esc(D.li[i].category),zR(b),zR(s),zR(b-s)])}))}
 else{var l=D.li[a],run=0,b=Number(l.allocated)||0;h=zHead('Ledger: '+l.category,'Year '+y+', budget '+zR(b))+aTable(['Date','Supplier','Description','Invoice','Amount','Running total','Remaining'],ex.map(function(e){run+=Number(e.amount)||0;return aRow([zD(e.date),esc(e.supplier),esc(e.description),esc(e.invoiceNo),zR(e.amount),zR(run),zR(b-run)])}).concat([aRow(['Total','','','',zR(run),'',zR(b-run)],1)]))}
 $('#hlx').innerHTML=h}
xReg('Account Ledger',ledger,function(){return xCan('Expenses',false)});
if(typeof buildNav==='function'&&document.getElementById('app')&&document.getElementById('app').style.display==='block')buildNav();
