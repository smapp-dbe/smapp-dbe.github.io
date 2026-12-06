/* SM App: staff attendance views, leave balances, change report, grass rotation plan,
   Term 4 / Final report cards, class register default, and graphs for more screens. */

xAddMenu('Staff & Leave',['Staff Attendance Report','Leave Balance Summary']);
xAddMenu('Service Desk',['Change Report']);

/* ---------- class register opens on the first class ---------- */
var _att10=attend;
attend=async function(){await _att10();var s=document.getElementById('ac');if(s&&s.options.length>1){s.selectedIndex=1;if(s.onchange)s.onchange()}};

/* =====================================================================
   STAFF ATTENDANCE: weekly, monthly, annual
   ===================================================================== */
function saMonday(d){var x=new Date(d+'T00:00:00'),k=(x.getDay()+6)%7;x.setDate(x.getDate()-k);return x.toISOString().slice(0,10)}
function saDays(a,b){var o=[],x=new Date(a+'T00:00:00'),e=new Date(b+'T00:00:00'),t=today();while(x<=e){var s=x.toISOString().slice(0,10);if(x.getDay()>0&&x.getDay()<6&&s<=t)o.push(s);x.setDate(x.getDate()+1)}return o}
function saData(from,to){
 var S=hStaff().filter(function(s){return s.status!=='Inactive'}),rec={},lv={};
 DB.StaffAttendance.forEach(function(r){rec[r.staffId+'|'+zD(r.date)]=r.status});
 DB.LeaveRequests.forEach(function(r){if(r.status!=='Approved')return;saDays(zD(r.from),zD(r.to)).forEach(function(d){lv[r.staffId+'|'+d]=1})});
 var days=saDays(from,to),per={},rows=days.map(function(d){var o={d:d,p:0,l:0,a:0,v:0};S.forEach(function(s){var st=rec[s.id+'|'+d],c=st==='Absent'?'a':st==='Late'?'l':(st==='On leave'||lv[s.id+'|'+d])?'v':'p';o[c]++;var q=per[s.id]||(per[s.id]={p:0,l:0,a:0,v:0,grid:{}});q[c]++;q.grid[d]=c});return o});
 return{S:S,days:days,rows:rows,per:per}}
var SA={view:'w'};
function saPct(o){var t=o.p+o.l+o.a+o.v;return t?100*(o.p+o.l)/t:0}
async function saPage(){
 await xLoadAll(['Staff','StaffAttendance','LeaveRequests','Schools']);
 var d=today();
 $('#main').innerHTML='<h2>Staff Attendance Report</h2><div class="bar"><label>View<select id="sa1">'+opts([['w','Weekly'],['m','Monthly'],['y','Annual']],SA.view)+'</select></label><label id="sa2l">Week of<input id="sa2" type="date" value="'+saMonday(d)+'"></label><label id="sa3l">Month<input id="sa3" type="month" value="'+d.slice(0,7)+'"></label><label id="sa4l">Year<input id="sa4" type="number" value="'+d.slice(0,4)+'" style="width:90px"></label><button class="s noprint" onclick="window.print()">Print</button></div><div class="note">Days with no record count as present. Late arrivals count as present. Approved leave is shown separately.</div><div id="sax"></div>';
 ['sa1','sa2','sa3','sa4'].forEach(function(i){$('#'+i).onchange=saDraw});saDraw()}
function saState(){
 var v=$('#sa1').value,from,to,title;
 if(v==='w'){from=saMonday($('#sa2').value);var e=new Date(from+'T00:00:00');e.setDate(e.getDate()+4);to=e.toISOString().slice(0,10);title='Week of '+from}
 else if(v==='m'){var m=$('#sa3').value;from=m+'-01';to=new Date(Number(m.slice(0,4)),Number(m.slice(5,7)),0).toISOString().slice(0,10);title=ZMON[Number(m.slice(5,7))-1]+' '+m.slice(0,4)}
 else{var y=$('#sa4').value;from=y+'-01-01';to=y+'-12-31';title='Year '+y}
 return{v:v,from:from,to:to,title:title}}
function saDraw(){
 var st=saState();SA.view=st.v;['sa2l','sa3l','sa4l'].forEach(function(i){document.getElementById(i).style.display='none'});document.getElementById({w:'sa2l',m:'sa3l',y:'sa4l'}[st.v]).style.display='';
 var D=saData(st.from,st.to),h=zHead('Staff Attendance',st.title),L={p:'P',l:'L',a:'A',v:'V'};
 if(st.v==='w'){
  h+='<div class="tw"><table><thead><tr><th>Staff</th>'+['Mon','Tue','Wed','Thu','Fri'].map(function(x,i){var d=new Date(st.from+'T00:00:00');d.setDate(d.getDate()+i);return'<th>'+x+'<br>'+d.toISOString().slice(5,10)+'</th>'}).join('')+'<th>Present</th></tr></thead><tbody>'+D.S.map(function(s){var q=D.per[s.id]||{grid:{},p:0,l:0,a:0,v:0};return'<tr><td>'+esc(xName(s))+'</td>'+[0,1,2,3,4].map(function(i){var d=new Date(st.from+'T00:00:00');d.setDate(d.getDate()+i);var c=q.grid[d.toISOString().slice(0,10)];return'<td'+(c==='a'?' style="color:var(--er);font-weight:bold"':'')+'>'+(c?L[c]:'')+'</td>'}).join('')+'<td>'+(q.p+q.l)+' of '+D.days.length+'</td></tr>'}).join('')+'</tbody></table></div><div class="note">P present, L late, A absent, V on leave</div>'}
 else if(st.v==='m'){
  h+='<div class="tw"><table><thead><tr><th>Staff</th><th>Present</th><th>Late</th><th>Absent</th><th>On leave</th><th>Attendance</th></tr></thead><tbody>'+D.S.map(function(s){var q=D.per[s.id]||{p:0,l:0,a:0,v:0};return'<tr><td>'+esc(xName(s))+'</td><td>'+q.p+'</td><td>'+q.l+'</td><td>'+q.a+'</td><td>'+q.v+'</td><td><b>'+Math.round(saPct(q))+'%</b></td></tr>'}).join('')+'</tbody></table></div>'}
 else{
  var mo=[];for(var i=0;i<12;i++){var r=D.rows.filter(function(x){return Number(x.d.slice(5,7))-1===i}),o={p:0,l:0,a:0,v:0,n:r.length};r.forEach(function(x){o.p+=x.p;o.l+=x.l;o.a+=x.a;o.v+=x.v});mo.push(o)}
  h+='<div class="tw"><table><thead><tr><th>Month</th><th>School days</th><th>Absent days</th><th>Late</th><th>On leave</th><th>Attendance</th></tr></thead><tbody>'+mo.map(function(o,i){return o.n?'<tr><td>'+ZMON[i]+'</td><td>'+o.n+'</td><td>'+o.a+'</td><td>'+o.l+'</td><td>'+o.v+'</td><td><b>'+Math.round(saPct(o))+'%</b></td></tr>':''}).join('')+'</tbody></table></div><h4>Staff with the lowest attendance</h4><div class="tw"><table><thead><tr><th>Staff</th><th>Absent</th><th>Late</th><th>On leave</th><th>Attendance</th></tr></thead><tbody>'+D.S.slice().sort(function(a,b){return saPct(D.per[a.id]||{})-saPct(D.per[b.id]||{})}).map(function(s){var q=D.per[s.id]||{p:0,l:0,a:0,v:0};return'<tr><td>'+esc(xName(s))+'</td><td>'+q.a+'</td><td>'+q.l+'</td><td>'+q.v+'</td><td><b>'+Math.round(saPct(q))+'%</b></td></tr>'}).join('')+'</tbody></table></div>'}
 $('#sax').innerHTML=h}
async function saGraphs(){
 var st=saState(),D=saData(st.from,st.to),charts=[];
 var stk=function(labels,rows){return{type:'stack',cat:'Day',labels:labels,series:[{name:'Present',values:rows.map(function(r){return r.p}),color:'#1f5fbf'},{name:'Late',values:rows.map(function(r){return r.l}),color:'#8fb3e8'},{name:'Absent',values:rows.map(function(r){return r.a}),color:'#c0392b'},{name:'On leave',values:rows.map(function(r){return r.v}),color:'#6b7a99'}]}};
 if(st.v==='w')charts.push({name:'Staff present each day',spec:stk(D.rows.map(function(r){return dWeekday(r.d).slice(0,3)}),D.rows)});
 else if(st.v==='m'){var wk={};D.rows.forEach(function(r){var k=saMonday(r.d),o=wk[k]||(wk[k]={p:0,l:0,a:0,v:0});o.p+=r.p;o.l+=r.l;o.a+=r.a;o.v+=r.v});var ks=Object.keys(wk).sort();charts.push({name:'By week',note:'Staff-days in each week',spec:stk(ks.map(function(k){return'Wk '+k.slice(5)}),ks.map(function(k){return wk[k]}))});charts.push({name:'Absent staff each day',spec:{type:'line',cat:'Day',labels:D.rows.map(function(r){return r.d.slice(8)}),series:[{name:'Absent',values:D.rows.map(function(r){return r.a}),color:'#c0392b'},{name:'Late',values:D.rows.map(function(r){return r.l})}]}})}
 else{var mo=[];for(var i=0;i<12;i++){var r=D.rows.filter(function(x){return Number(x.d.slice(5,7))-1===i}),o={p:0,l:0,a:0,v:0,n:r.length};r.forEach(function(x){o.p+=x.p;o.l+=x.l;o.a+=x.a;o.v+=x.v});mo.push(o)}mo=mo.map(function(o,i){o.m=ZMON[i].slice(0,3);return o}).filter(function(o){return o.n});
  charts.push({name:'Attendance % by month',spec:{type:'line',unit:'%',cat:'Month',labels:mo.map(function(o){return o.m}),series:[{name:'Attendance',values:mo.map(saPct)}],max:100}});charts.push({name:'Absent, late and leave by month',spec:stk(mo.map(function(o){return o.m}),mo)});
  var ps=D.S.map(function(s){return{n:xName(s),q:D.per[s.id]||{p:0,l:0,a:0,v:0}}}).sort(function(a,b){return b.q.a-a.q.a}).slice(0,10);charts.push({name:'Absent days by staff member',spec:{type:'bar',cat:'Staff',labels:ps.map(function(x){return x.n.split(',')[0]}),series:[{name:'Absent days',values:ps.map(function(x){return x.q.a}),color:'#c0392b'}]}})}
 return{title:'Staff attendance: '+st.title,charts:charts}}
XGRAPH['Staff Attendance Report']=saGraphs;
XGRAPH['StaffAttendance']=async function(){await xLoadAll(['Staff','StaffAttendance','LeaveRequests']);var y=xYear(),D=saData(y+'-01-01',y+'-12-31'),mo=[];for(var i=0;i<12;i++){var r=D.rows.filter(function(x){return Number(x.d.slice(5,7))-1===i}),o={p:0,l:0,a:0,v:0,n:r.length};r.forEach(function(x){o.p+=x.p;o.l+=x.l;o.a+=x.a;o.v+=x.v});if(o.n)mo.push({m:ZMON[i].slice(0,3),o:o})}return{title:'Staff attendance '+y,charts:[{name:'Attendance % by month',spec:{type:'line',unit:'%',cat:'Month',labels:mo.map(function(x){return x.m}),series:[{name:'Attendance',values:mo.map(function(x){return saPct(x.o)})}],max:100}}]}};
xReg('Staff Attendance Report',saPage,function(){return xCan('StaffAttendance',false)});

/* =====================================================================
   LEAVE BALANCE SUMMARY
   ===================================================================== */
async function lbPage(){
 await xLoadAll(['Staff','LeaveTypes','LeaveBalances','LeaveRequests','Schools']);
 $('#main').innerHTML='<h2>Leave Balance Summary</h2><div class="bar"><label>Year<input id="lb1" type="number" value="'+xYear()+'" style="width:90px"></label><button class="s noprint" onclick="window.print()">Print</button><button class="s noprint" onclick="zCSVOut(\'lbx\',\'leave-balances\')">Export to Excel (CSV)</button></div><div class="note">Balance = days allowed for the year minus approved days taken. Pending requests are shown in brackets.</div><div id="lbx"></div>';
 $('#lb1').onchange=lbDraw;lbDraw()}
function lbDraw(){
 var y=$('#lb1').value,S=xSort(hStaff().filter(function(s){return s.status!=='Inactive'}),'surname'),T2=DB.LeaveTypes;
 $('#lbx').innerHTML=zHead('Leave balances',y)+'<div class="tw"><table><thead><tr><th>Staff</th>'+T2.map(function(t){return'<th>'+esc(t.name)+'<br>balance of '+esc(t.daysPerYear)+'</th>'}).join('')+'</tr></thead><tbody>'+S.map(function(s){var B=lvBalances(s.id,y);return'<tr><td>'+esc(xName(s))+'</td>'+B.map(function(b){return'<td'+(b.balance<=2?' style="color:var(--er);font-weight:bold"':'')+'>'+b.balance+(b.pending?' ('+b.pending+' pending)':'')+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>'}
async function lbGraph(){
 await xLoadAll(['Staff','LeaveTypes','LeaveBalances','LeaveRequests']);var y=($('#lb1')&&$('#lb1').value)||xYear(),S=xSort(hStaff().filter(function(s){return s.status!=='Inactive'}),'surname'),charts=[];
 (DB.LeaveTypes||[]).forEach(function(t,ti){charts.push({name:t.name,spec:{type:'bar',cat:'Staff',labels:S.map(function(s){return s.surname}),series:[{name:'Taken',values:S.map(function(s){return lvBalances(s.id,y)[ti].taken}),color:'#8fb3e8'},{name:'Balance',values:S.map(function(s){return Math.max(0,lvBalances(s.id,y)[ti].balance)})}]}})});
 var mo=ZMON.map(function(m,i){return aSum(DB.LeaveRequests.filter(function(r){return r.status==='Approved'&&zD(r.from).slice(0,4)===y&&Number(zD(r.from).slice(5,7))-1===i}),'days')});charts.push({name:'Leave days taken by month',spec:{type:'bar',cat:'Month',labels:ZMON.map(function(m){return m.slice(0,3)}),series:[{name:'Days',values:mo}]}});
 return{title:'Leave '+y,charts:charts}}
XGRAPH['Leave Balance Summary']=lbGraph;XGRAPH['LeaveRequests']=lbGraph;
xReg('Leave Balance Summary',lbPage,function(){return xCan('LeaveRequests',false)});

/* =====================================================================
   CHANGE REPORT
   ===================================================================== */
async function crPage(){
 await xLoadAll(['Changes','Schools']);
 $('#main').innerHTML='<h2>Change Report</h2><div class="bar"><label>Year<input id="cr1" type="number" value="'+xYear()+'" style="width:90px"></label><button class="s noprint" onclick="window.print()">Print</button><button class="s noprint" onclick="zCSVOut(\'crx\',\'change-report\')">Export to Excel (CSV)</button></div><div id="crx"></div>';
 $('#cr1').onchange=crDraw;crDraw()}
function crSet(){var y=$('#cr1')?$('#cr1').value:xYear();return scoped('Changes').filter(function(c){return String(c.plannedStart||c.requestedAt).slice(0,4)===String(y)})}
function crDraw(){
 var C=crSet(),cnt=function(f){return C.filter(f).length},done=C.filter(function(c){return c.status==='Implemented'||c.status==='Rolled back'}),ok=C.filter(function(c){return c.status==='Implemented'&&/^Successful/.test(c.outcome)}).length;
 var hrs=C.filter(function(c){return c.approvedAt&&c.requestedAt}).map(function(c){return(sdDate(c.approvedAt)-sdDate(c.requestedAt))/36e5}).filter(function(x){return x>=0}),up=C.filter(function(c){return zD(c.plannedStart)>=today()&&(c.status==='Approved'||c.status==='Submitted')});
 var by=function(k){var o={};C.forEach(function(c){var v=c[k]||'Not set';o[v]=(o[v]||0)+1});return o};
 var bars=function(o,t){var m=Math.max.apply(null,Object.keys(o).map(function(k){return o[k]}).concat([1]));return'<div class="card"><b>'+t+'</b>'+Object.keys(o).map(function(k){return xBar(k,100*o[k]/m,String(o[k]))}).join('')+'</div>'};
 $('#crx').innerHTML=zHead('Change Report','Year '+$('#cr1').value)+'<div class="stats"><div class="stat"><b>'+C.length+'</b>Changes</div><div class="stat"><b>'+(done.length?Math.round(100*ok/done.length):0)+'%</b>Implemented successfully</div><div class="stat"><b>'+cnt(function(c){return c.status==='Rolled back'})+'</b>Rolled back</div><div class="stat"><b>'+(C.length?Math.round(100*cnt(function(c){return c.type==='Emergency'})/C.length):0)+'%</b>Emergency changes</div><div class="stat"><b>'+(hrs.length?xAvg(hrs).toFixed(1)+' h':'-')+'</b>Average approval time</div><div class="stat"><b>'+cnt(function(c){return c.status==='Submitted'})+'</b>Waiting for approval</div></div>'+bars(by('status'),'By status')+bars(by('type'),'By type')+bars(by('risk'),'By risk')+
  '<h4>Coming up</h4>'+(up.length?'<div class="tw"><table class="nopad"><thead><tr><th>Change</th><th>Title</th><th>Planned</th><th>Risk</th><th>Status</th></tr></thead><tbody>'+up.map(function(c){return'<tr><td>'+esc(c.number)+'</td><td>'+esc(c.title)+'</td><td>'+esc(String(c.plannedStart).slice(0,16))+'</td><td>'+esc(c.risk)+'</td><td>'+esc(c.status)+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="note">Nothing planned.</div>')+
  '<h4>All changes</h4><div class="tw"><table class="nopad"><thead><tr><th>Change</th><th>Title</th><th>Type</th><th>Risk</th><th>Requested</th><th>Approved by</th><th>Status</th><th>Outcome</th></tr></thead><tbody>'+C.map(function(c){return'<tr><td>'+esc(c.number)+'</td><td style="white-space:normal">'+esc(c.title)+'</td><td>'+esc(c.type)+'</td><td>'+esc(c.risk)+'</td><td>'+esc(String(c.requestedAt).slice(0,10))+'</td><td>'+esc(c.approver)+'</td><td>'+esc(c.status)+'</td><td>'+esc(c.outcome)+'</td></tr>'}).join('')+'</tbody></table></div>'}
XGRAPH['Change Report']=async function(){await xLoadAll(['Changes']);var C=crSet(),cnt=function(k){var o={};C.forEach(function(c){var v=c[k]||'Not set';o[v]=(o[v]||0)+1});return o},sp=function(o,t,type){return{name:t,spec:{type:type||'bar',cat:t,labels:Object.keys(o),series:[{name:'Changes',values:Object.keys(o).map(function(k){return o[k]})}]}}},mo=ZMON.map(function(m,i){return C.filter(function(c){return Number(String(c.plannedStart).slice(5,7))-1===i}).length});return{title:'Changes',charts:[sp(cnt('status'),'Status','donut'),sp(cnt('type'),'Type'),sp(cnt('risk'),'Risk'),{name:'Planned changes by month',spec:{type:'bar',cat:'Month',labels:ZMON.map(function(m){return m.slice(0,3)}),series:[{name:'Changes',values:mo}]}}]}};
xReg('Change Report',crPage,function(){return xCan('Changes',true)});

/* =====================================================================
   GRASS CUTTING: rotation plan with four local providers
   ===================================================================== */
var _grid10=grid;
grid=async function(t){
 await _grid10(t);
 if(t==='GrassSchedule'){var bar=document.querySelector('#main .bar');if(bar&&!bar.querySelector('.gpb'))bar.insertAdjacentHTML('beforeend','<button class="p gpb noprint" onclick="grassPlan()">Plan 6-month rotation</button>')}};
function grassPlan(){
 var ex=scoped('GrassSchedule'),cn={},ar={};ex.forEach(function(g){if(g.contractor)cn[g.contractor]=1;if(g.area)ar[g.area]=1});
 var prov=Object.keys(cn).slice(0,4);while(prov.length<4)prov.push('Local provider '+'ABCD'.charAt(prov.length));
 var areas=Object.keys(ar).length?Object.keys(ar):['Main field','Front lawn and gate','Courts and perimeter'],cost=ex.length?Math.round(aSum(ex,'cost')/ex.length):3000;
 $('#mbox').innerHTML='<h3>Grass cutting rotation</h3><div class="note">Recommended: appoint four local service providers and let them work one after the other for six months. Every provider gets a fair share, prices stay competitive, and a weak performer is easy to replace. Review their work at the end of the period.</div>'+[0,1,2,3].map(function(i){return'<label>Provider '+(i+1)+'<input id="gp'+i+'" value="'+esc(prov[i])+'"></label>'}).join('')+'<label>Areas (separate with ;)<input id="gpa" value="'+esc(areas.join('; '))+'"></label><label>Cut every (weeks)<input id="gpf" type="number" min="1" value="3"></label><label>Plan for (months)<input id="gpm" type="number" min="1" value="6"></label><label>Start date<input id="gps" type="date" value="'+today()+'"></label><label>Estimated cost of one cut (R)<input id="gpc" type="number" value="'+cost+'"></label><label>Rotation<select id="gpr">'+opts([['cut','Take turns on every cut'],['block','Each provider for a block of weeks']],'cut')+'</select></label><div class="bar" style="margin-top:10px"><button class="s" onclick="grassPreview()">Preview</button><button class="s" onclick="closeM()">Close</button></div><div id="gpx"></div>';
 $('#modal').style.display='flex'}
function grassRows(){
 var P2=[0,1,2,3].map(function(i){return $('#gp'+i).value.trim()||'Provider '+(i+1)}),A=$('#gpa').value.split(';').map(function(x){return x.trim()}).filter(Boolean),f=Math.max(1,Number($('#gpf').value)||3),m=Math.max(1,Number($('#gpm').value)||6),c=Number($('#gpc').value)||0,st=new Date($('#gps').value+'T00:00:00'),end=new Date(st);end.setMonth(end.getMonth()+m);
 var n=0,d=new Date(st),dates=[];while(d<end){dates.push(new Date(d));d.setDate(d.getDate()+f*7)}
 var bl=(DB.BudgetLines||[]).filter(function(l){return/grass|ground/i.test(l.category)})[0],out=[];
 dates.forEach(function(x,i){var pi=$('#gpr').value==='block'?Math.min(3,Math.floor(4*i/dates.length)):i%4;A.forEach(function(a,k){if(A.length>1&&k!==i%A.length)return;out.push({area:a,date:x.toISOString().slice(0,10),frequency:'Every '+f+' weeks',contractor:P2[pi],cost:c,budgetLineId:bl?bl.id:'',status:'Scheduled',schoolId:xSch()})})});
 return{rows:out,bl:bl}}
async function grassPreview(){
 await xLoadAll(['BudgetLines','Budgets']);var g=grassRows(),tot=aSum(g.rows,'cost'),al=g.bl?Number(g.bl.allocated)||0:0;
 $('#gpx').innerHTML='<div class="note">'+g.rows.length+' cuts, estimated '+zR(tot)+(g.bl?' against a '+zR(al)+' budget line ('+(al?Math.round(100*tot/al):0)+'% of it)':'. No grounds budget line found.')+'</div><div class="tw"><table class="nopad"><thead><tr><th>Date</th><th>Area</th><th>Provider</th><th>Cost</th></tr></thead><tbody>'+g.rows.slice(0,40).map(function(r){return'<tr><td>'+r.date+'</td><td>'+esc(r.area)+'</td><td>'+esc(r.contractor)+'</td><td>'+zR(r.cost)+'</td></tr>'}).join('')+'</tbody></table></div><div class="bar"><button class="p" onclick="grassSave()">Create this schedule</button></div>'}
async function grassSave(){var g=grassRows();try{await api('bulk',{table:'GrassSchedule',records:g.rows});closeM();toast(g.rows.length+' cuts scheduled');grid('GrassSchedule')}catch(e){toast(e.message)}}

/* =====================================================================
   REPORT CARDS: Term 4 only, and the Final report with all four terms
   ===================================================================== */
var _cardsPage10=cardsPage;
cardsPage=async function(){
 await _cardsPage10();var s=document.getElementById('rt');if(!s)return;
 var mo=new Date().getMonth(),ct=mo<3?'1':mo<6?'2':mo<9?'3':'4';
 s.innerHTML=opts([['1','Term 1 report'],['2','Mid-year report (Term 2)'],['3','Term 3 report'],['4','Term 4 report (Term 4 results only)'],['F','Final report (all four terms)']],ct);
 if(typeof cardsDraw==='function')cardsDraw()};
var _cd10=cardData;
cardData=function(l,term){return _cd10(l,term==='F'?4:term)};
drawCard=function(doc,l,term,first){
 if(!first)doc.addPage();
 var fin=term==='F',single=term==='4',n=fin?4:Number(term),d=cardData(l,term),yr=new Date().getFullYear();
 var sc=DB.Schools.find(function(s){return s.id===l.schoolId})||DB.Schools[0]||{name:'School'},teacher=d.cls?lab('Staff',d.cls.teacherId):'';
 var r0=function(v){return v===null||v===undefined?'-':String(Math.round(v))},rl=function(v){return v===null||v===undefined?'-':Math.round(v)+' ('+lvl(Math.round(v))+')'};
 doc.setFillColor(22,35,59);doc.rect(0,0,210,28,'F');doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text(String(sc.name||'School'),14,13);
 doc.setFont('helvetica','normal');doc.setFontSize(10);doc.text((fin?'Final Report - Year End':['Term 1 Report','Mid-Year Report (Term 2)','Term 3 Report','Term 4 Report'][n-1])+' - '+yr,14,21);
 doc.setTextColor(30,30,30);doc.setDrawColor(190,198,212);doc.rect(14,33,182,29);doc.setFont('helvetica','bold');doc.setFontSize(12);doc.text(l.surname+', '+l.firstName,18,41);
 doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text('Learner no: '+l.learnerNo+'     Grade: '+l.grade+'     Class: '+(d.cls?d.cls.name:''),18,48);doc.text('Class teacher: '+teacher,18,55);
 doc.text('Class position: '+(d.pos===null?'-':d.pos+' of '+d.of),128,41);doc.text('Days absent: term '+d.absT+'  |  year to date '+d.absY,128,48);doc.text('Late arrivals this term: '+d.lateT,128,55);
 var cols=single?[3]:[0,1,2,3].slice(0,n),sw=single?142:140-n*20,cx=14+sw+cols.length*20,y=72;
 doc.setFillColor(22,35,59);doc.rect(14,y-6,182,8,'F');doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(9);
 doc.text('Subject',16,y);cols.forEach(function(k,i){doc.text('Term '+(k+1),14+sw+i*20+2,y)});doc.text('Class avg',cx+2,y);if(!single)doc.text('Year %',cx+22,y);
 doc.setTextColor(30,30,30);doc.setFont('helvetica','normal');
 d.rows.forEach(function(r,i){y+=8.5;if(i%2===0){doc.setFillColor(238,242,249);doc.rect(14,y-6,182,8.5,'F')}doc.text(String(r.name),16,y);cols.forEach(function(k,j){doc.text(rl(r.t[k]),14+sw+j*20+2,y)});doc.text(r0(r.ca),cx+2,y);if(!single)doc.text(rl(r.yr),cx+22,y)});
 y+=9;doc.setFillColor(214,226,247);doc.rect(14,y-6,182,8.5,'F');doc.setFont('helvetica','bold');doc.text('Overall average',16,y);cols.forEach(function(k,j){doc.text(rl(d.ov[k]),14+sw+j*20+2,y)});doc.text(r0(d.cav[n-1]),cx+2,y);if(!single)doc.text(rl(d.yov),cx+22,y);
 y+=8.5;doc.setFont('helvetica','normal');doc.text('Class average (all learners)',16,y);cols.forEach(function(k,j){doc.text(r0(d.cav[k]),14+sw+j*20+2,y)});
 y+=16;doc.setFont('helvetica','bold');doc.setFontSize(10);doc.text('Teacher comment',14,y);doc.setFont('helvetica','normal');doc.setFontSize(9);
 var trend=d.prev!==null&&d.avg!==null&&n>1?(d.avg>=d.prev?' Up '+Math.round(d.avg-d.prev)+' points on last term.':' Down '+Math.round(d.prev-d.avg)+' points on last term.'):'';
 y+=6;doc.text(doc.splitTextToSize(cmt(d.avg)+trend,182),14,y);
 if(fin&&d.promo){var pt={P:'Promoted to Grade '+(Number(l.grade)+1),NP:'Not promoted',PG:'Promoted (changed decision)',RT:'Retained in Grade '+l.grade}[d.promo]||d.promo;y+=12;doc.setFont('helvetica','bold');doc.setFontSize(10);doc.text('Progression: '+pt,14,y)}
 doc.setDrawColor(120,120,120);doc.line(14,255,70,255);doc.line(80,255,136,255);doc.line(146,255,196,255);doc.setFontSize(8);doc.setFont('helvetica','normal');doc.text('Class teacher',14,260);doc.text('Principal',80,260);doc.text('Parent / guardian',146,260);
 doc.setTextColor(110,110,110);doc.text('Levels: 7 = 80-100, 6 = 70-79, 5 = 60-69, 4 = 50-59, 3 = 40-49, 2 = 30-39, 1 = 0-29.'+(single?'':'  Year % is the average of the terms so far.'),14,285)};

/* =====================================================================
   GRAPHS FOR MORE SCREENS
   ===================================================================== */
XGRAPH['Timetable Check']=async function(){
 await xLoadAll(['Classes','ClassSubjects','Staff','Timetable','Subjects']);var sid=xSch(),ci={};DB.Classes.filter(function(c){return c.schoolId===sid}).forEach(function(c){ci[c.id]=c});
 var tt=DB.Timetable.filter(function(r){return ci[r.classId]}),per=tt.reduce(function(m,r){return Math.max(m,Number(r.period)||0)},0)||7,load={};tt.forEach(function(r){if(r.teacherId)load[r.teacherId]=(load[r.teacherId]||0)+1});
 var ids=Object.keys(load).sort(function(a,b){return load[b]-load[a]}),days=['Mon','Tue','Wed','Thu','Fri'];
 return{title:'Timetable',charts:[{name:'Lessons per teacher',spec:{type:'bar',cat:'Teacher',labels:ids.map(function(i){return lab('Staff',i).split(' ').pop()}),series:[{name:'Lessons a week',values:ids.map(function(i){return load[i]})}]}},{name:'Free periods per teacher',spec:{type:'bar',cat:'Teacher',labels:ids.map(function(i){return lab('Staff',i).split(' ').pop()}),series:[{name:'Free periods',values:ids.map(function(i){return Math.max(0,per*5-load[i])})}]}},{name:'Lessons per day',spec:{type:'bar',cat:'Day',labels:days,series:[{name:'Lessons',values:days.map(function(d){return tt.filter(function(r){return r.day===d}).length})}]}},{name:'Lessons per class',spec:{type:'bar',cat:'Class',labels:Object.keys(ci).map(function(i){return ci[i].name}),series:[{name:'Lessons placed',values:Object.keys(ci).map(function(i){return tt.filter(function(r){return r.classId===i}).length})}]}}]}};
var bgGraph=async function(){
 await xLoadAll(['Budgets','BudgetLines','Expenses']);var D=hrExp(),ids=Object.keys(D.li),sp={};D.ex.forEach(function(e){if(zD(e.date).slice(0,4)===xYear())sp[e.budgetLineId]=(sp[e.budgetLineId]||0)+(Number(e.amount)||0)});
 var y=Number(xYear()),m1=[],m2=[];for(var i=0;i<12;i++){m1.push(aSum(D.ex.filter(function(e){return Number(zD(e.date).slice(0,4))===y&&Number(zD(e.date).slice(5,7))-1===i}),'amount'));m2.push(aSum(D.ex.filter(function(e){return Number(zD(e.date).slice(0,4))===y-1&&Number(zD(e.date).slice(5,7))-1===i}),'amount'))}
 return{title:'Budget and spending',charts:[{name:'Budget and spending by line',spec:{type:'bar',unit:'R',cat:'Line',labels:ids.map(function(i){return D.li[i].category}),series:[{name:'Budget',values:ids.map(function(i){return Number(D.li[i].allocated)||0})},{name:'Spent',values:ids.map(function(i){return sp[i]||0})}]}},{name:'Percentage used',spec:{type:'bar',unit:'%',cat:'Line',labels:ids.map(function(i){return D.li[i].category}),series:[{name:'Used',values:ids.map(function(i){var a=Number(D.li[i].allocated)||0;return a?100*(sp[i]||0)/a:0})}]}},{name:'This year and last year',spec:{type:'line',unit:'R',cat:'Month',labels:ZMON.map(function(m){return m.slice(0,3)}),series:[{name:String(y),values:m1},{name:String(y-1),values:m2}]}}]}};
XGRAPH['Budgets']=bgGraph;XGRAPH['BudgetLines']=bgGraph;XGRAPH['Expenses']=bgGraph;
XGRAPH['Service Desk']=async function(){
 await xLoadAll(['Tickets','SlaPolicies']);var T2=scoped('Tickets'),st={},tier={Gold:[0,0],Silver:[0,0],Bronze:[0,0]},now=Date.now();
 T2.forEach(function(t){st[t.status]=(st[t.status]||0)+1;var s=sdSla(t,now);if(s&&s.reso.done&&tier[t.tier]){tier[t.tier][0]++;if(s.reso.met)tier[t.tier][1]++}});
 var mo={};T2.forEach(function(t){var k=String(t.raisedAt).slice(0,7);mo[k]=(mo[k]||0)+1});var ks=Object.keys(mo).sort();
 return{title:'Service desk',charts:[{name:'Calls by status',spec:{type:'donut',cat:'Status',labels:Object.keys(st),series:[{name:'Calls',values:Object.keys(st).map(function(k){return st[k]})}]}},{name:'Fixed on time by tier',spec:{type:'bar',unit:'%',cat:'Tier',labels:['Gold','Silver','Bronze'],series:[{name:'Fixed within target',values:['Gold','Silver','Bronze'].map(function(k){return tier[k][0]?100*tier[k][1]/tier[k][0]:0})}],max:100}},{name:'Calls per month',spec:{type:'bar',cat:'Month',labels:ks,series:[{name:'Calls',values:ks.map(function(k){return mo[k]})}]}}]}};
XGRAPH['FeedingStock']=async function(){await xLoadAll(['FeedingStock']);var S=scoped('FeedingStock');return{title:'Feeding scheme stock',charts:[{name:'Stock against minimum',spec:{type:'bar',cat:'Item',labels:S.map(function(s){return s.item}),series:[{name:'In stock',values:S.map(function(s){return Number(s.quantity)||0})},{name:'Minimum level',values:S.map(function(s){return Number(s.minLevel)||0}),color:'#c0392b'}]}}]}};
XGRAPH['SickBay']=async function(){await xLoadAll(['SickBay']);var S=scoped('SickBay'),c={},m={};S.forEach(function(s){c[s.category]=(c[s.category]||0)+1;var k=zD(s.date).slice(0,7);m[k]=(m[k]||0)+1});var ks=Object.keys(m).sort();return{title:'Sick bay',charts:[{name:'By illness',spec:{type:'bar',cat:'Illness',labels:Object.keys(c),series:[{name:'Visits',values:Object.keys(c).map(function(k){return c[k]})}]}},{name:'Visits per month',spec:{type:'bar',cat:'Month',labels:ks,series:[{name:'Visits',values:ks.map(function(k){return m[k]})}]}}]}};
XGRAPH['Training']=async function(){await xLoadAll(['Training']);var S=scoped('Training'),c={},p={Planned:0,Completed:0};S.forEach(function(s){c[s.category]=(c[s.category]||0)+(Number(s.hours)||0);p[s.status==='Planned'?'Planned':'Completed']++});return{title:'Training',charts:[{name:'Hours by category',spec:{type:'bar',cat:'Category',labels:Object.keys(c),series:[{name:'Hours',values:Object.keys(c).map(function(k){return c[k]})}]}},{name:'Planned and completed',spec:{type:'donut',cat:'Status',labels:['Planned','Completed'],series:[{name:'Sessions',values:[p.Planned,p.Completed]}]}}]}};
XGRAPH['Overtime']=async function(){await xLoadAll(['Overtime','Staff']);var S=scoped('Overtime'),o={};S.forEach(function(s){o[s.staffId]=(o[s.staffId]||0)+(Number(s.hours)||0)});var ks=Object.keys(o);return{title:'Overtime',charts:[{name:'Overtime hours by staff member',spec:{type:'bar',cat:'Staff',labels:ks.map(function(k){return lab('Staff',k).split(' ').pop()}),series:[{name:'Hours',values:ks.map(function(k){return o[k]})}]}}]}};

/* =====================================================================
   PATCH A: class register opens on the first class (e.g. 7A)
   ===================================================================== */
var _attend10=attend;
attend=async function(){
 await _attend10();
 try{
  var sel=$('#ac');if(!sel)return;
  var cl=scoped('Classes').slice().sort(function(a,b){var g=(parseInt(a.grade,10)||0)-(parseInt(b.grade,10)||0);return g||String(a.name).localeCompare(String(b.name))});
  if(cl.length){sel.value=cl[0].id;regDraw()}
 }catch(e){}
};

/* =====================================================================
   PATCH B: service desk shows which group/department a call goes to,
   and offers that group's technicians (those who support the school) first
   ===================================================================== */
function sdTeam(cat){return({Hardware:'IT Support',Software:'IT Support',Network:'IT Support',Electrical:'Electrical',Plumbing:'Facilities',Facilities:'Facilities',Furniture:'Facilities',Security:'Security'})[cat]||'IT Support'}
function sdSupports(tech,schoolId){
 var list=String(tech.schoolsSupported||'').split(/[,;]/).map(function(x){return x.trim().toLowerCase()}).filter(Boolean);
 if(!list.length)return true;
 var s=(DB.Schools||[]).find(function(x){return x.id===schoolId}),nm=s?String(s.name).toLowerCase():'';
 return list.indexOf(String(schoolId).toLowerCase())>-1||(nm&&list.indexOf(nm)>-1)}
function sdRouteInfo(cat,schoolId){
 var team=sdTeam(cat),T=(DB.Technicians||[]).filter(function(x){return x.active!=='No'&&x.team===team}),
  mine=T.filter(function(x){return sdSupports(x,schoolId)}),dep=(T[0]&&T[0].department)||team+' team',off=(T[0]&&T[0].office)||'';
 return{team:team,dept:dep,office:off,mine:mine,others:T.filter(function(x){return mine.indexOf(x)<0})}}
function sdRouteHtml(cat,schoolId){
 var r=sdRouteInfo(cat,schoolId);
 return'<div class="sec"><b>Assign to: '+esc(r.team)+'</b><div class="note">Department: '+esc(r.dept)+(r.office?' | Office: '+esc(r.office):'')+'</div>'+
  (r.mine.length?'<div class="note">Technicians who support this school: '+esc(r.mine.map(function(x){return x.name}).join(', '))+'</div>':'<div class="note">No technician in this team is allocated to this school yet.</div>')+'</div>'}
var _sdOpen10=sdOpen;
sdOpen=async function(id){
 await _sdOpen10(id);
 try{
  var t=DB.Tickets.filter(function(x){return x.id===id})[0],box=$('#mbox');if(!t||!box)return;
  var first=box.querySelector('div');if(first)first.insertAdjacentHTML('afterend',sdRouteHtml(t.category,t.schoolId));
  var sel=$('#a1');
  if(sel){var r=sdRouteInfo(t.category,t.schoolId),cur=sel.value,mk=function(a,lbl){return a.map(function(x){return[x.id,x.name+(lbl?' ('+lbl+')':'')]})};
   sel.innerHTML=opts([['','(choose)']].concat(mk(r.mine,r.team+', supports this school'),mk(r.others,r.team),mk((DB.Technicians||[]).filter(function(x){return x.active!=='No'&&x.team!==r.team}),'other team')),cur)}
 }catch(e){}
};
var _sdNew10=sdNew;
sdNew=function(){
 _sdNew10();
 try{
  var c=$('#n3');if(!c)return;
  var lab2=c.closest('label')||c.parentNode;
  lab2.insertAdjacentHTML('afterend','<div id="rt" class="note"></div>');
  var upd=function(){var r=sdRouteInfo(c.value,xSch());$('#rt').innerHTML='This call goes to <b>'+esc(r.team)+'</b> ('+esc(r.dept)+(r.office?', '+esc(r.office):'')+')'+(r.mine.length?'. Technicians for your school: '+esc(r.mine.map(function(x){return x.name}).join(', ')):'')};
  c.addEventListener('change',upd);upd();
 }catch(e){}
};

if(typeof buildNav==='function'&&document.getElementById('app')&&document.getElementById('app').style.display==='block')buildNav();
loadScript('features11.js').catch(function(){toast('Could not load features11.js')});
