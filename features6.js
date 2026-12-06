/* SM App features, build B.
   Faster loading (only the selected school's rows), Service Desk with SLA tiers and technicians,
   Change Control with backout plans, System Logs and System Health. */

/* =====================================================================
   SPEED PASS: ask the server for one school's rows at a time
   ===================================================================== */
var ZNOFILTER=false,ZLASTS=null,ZKEEP={Schools:1,Subjects:1,LeaveTypes:1,SlaPolicies:1,Users:1};
var _apiSpeed=api;
api=function(action,o){
 if(action==='list'&&SCHOOL&&!ZNOFILTER&&o&&o.table&&!o.schoolId)o=Object.assign({},o,{schoolId:SCHOOL});
 return _apiSpeed(action,o)};
var _goSpeed=go;
go=function(n){
 if(ZLASTS!==SCHOOL){Object.keys(DB).forEach(function(k){if(!ZKEEP[k])delete DB[k]});ZLASTS=SCHOOL}
 return _goSpeed(n)};
(function(){var f=XFE['DDD Dashboard'];if(f)XFE['DDD Dashboard']=async function(){ZNOFILTER=true;try{return await f()}finally{ZNOFILTER=false;ZLASTS=null}}})();

/* ---------- tables and menu ---------- */
T.Technicians='name,email,skills,active:sel(Yes|No),schoolId:ref(Schools)';
T.SlaPolicies='tier:sel(Gold|Silver|Bronze),responseMins:number,resolutionMins:number,description';
xAddMenu('Service Desk',['Service Desk','Technicians','SlaPolicies','Change Control','System Logs','System Health']);

/* =====================================================================
   SERVICE DESK
   ===================================================================== */
var SDEF={Gold:{r:15,s:240},Silver:{r:60,s:480},Bronze:{r:240,s:1440}};
function sdPol(tier){var p=(DB.SlaPolicies||[]).filter(function(x){return x.tier===tier})[0];return p?{r:Number(p.responseMins),s:Number(p.resolutionMins)}:(SDEF[tier]||SDEF.Bronze)}
function sdDate(s){return s?new Date(String(s).replace(' ','T')):null}
function sdMins(m){m=Math.abs(Math.round(m));var d=Math.floor(m/1440),h=Math.floor((m%1440)/60);return d?d+'d '+h+'h':h?h+'h '+(m%60)+'m':m+'m'}
function sdSla(t,now){
 var p=sdPol(t.tier),rs=sdDate(t.raisedAt);if(!rs||isNaN(rs))return null;
 var rd=rs.getTime()+p.r*60000,sd=rs.getTime()+p.s*60000,ac=sdDate(t.acceptedAt),re=sdDate(t.resolvedAt);
 return{resp:ac?{done:true,met:ac.getTime()<=rd,mins:(ac-rs)/60000}:{done:false,left:(rd-now)/60000},
        reso:re?{done:true,met:re.getTime()<=sd,mins:(re-rs)/60000}:{done:false,left:(sd-now)/60000}}}
function sdTxt(x,word){return x.done?word+' in '+sdMins(x.mins)+(x.met?' (met)':' (breached)'):(x.left>=0?word+' due in '+sdMins(x.left):word+' overdue by '+sdMins(x.left))}
function sdBad(x){return x.done?!x.met:x.left<0}
function sdOpenT(t){return['Resolved','Closed'].indexOf(t.status)<0}
function sdTier(t){return'<span class="pill '+(t==='Gold'?'':t==='Silver'?'g':'r')+'">'+esc(t)+'</span>'}
var SD={f:'open',t:''};
async function sdPage(){
 await xLoadAll(['Tickets','SlaPolicies','Technicians','TicketUpdates']);
 $('#main').innerHTML='<h2>Service Desk</h2><div id="sds"></div><div class="bar"><button class="p" onclick="sdNew()">Log a call</button><label>Show<select id="sdf">'+opts([['open','Open calls'],['all','All calls'],['done','Resolved and closed']],SD.f)+'</select></label><label>Tier<select id="sdt">'+opts([['','All tiers'],['Gold','Gold'],['Silver','Silver'],['Bronze','Bronze']],SD.t)+'</select></label><button class="s noprint" onclick="window.print()">Print</button></div><div class="tw"><table><thead><tr><th>Call</th><th>Title</th><th>Tier</th><th>Priority</th><th>Status</th><th>Technician</th><th>Response</th><th>Resolution</th></tr></thead><tbody id="sdb"></tbody></table></div>';
 $('#sdf').onchange=$('#sdt').onchange=function(){SD.f=$('#sdf').value;SD.t=$('#sdt').value;sdDraw()};sdDraw()}
function sdDraw(){
 var now=Date.now(),all=scoped('Tickets'),st={New:0,Assigned:0,'In Progress':0,Resolved:0,Closed:0},br=0,tiers={},rm=0,rt=0,sm=0,sn=0;
 all.forEach(function(t){st[t.status]=(st[t.status]||0)+1;var s=sdSla(t,now);if(!s)return;
  var o=tiers[t.tier]||(tiers[t.tier]={n:0,done:0,met:0});o.n++;
  if(sdOpenT(t)&&(sdBad(s.resp)||sdBad(s.reso)))br++;
  if(s.resp.done){rt++;if(s.resp.met)rm++}if(s.reso.done){sn++;if(s.reso.met){sm++;o.met++}o.done++}});
 var open=all.filter(sdOpenT).length,pc=function(a,b){return b?Math.round(100*a/b)+'%':'-'};
 $('#sds').innerHTML='<div class="stats"><div class="stat"><b>'+open+'</b>Open calls</div><div class="stat"'+(br?' style="border-left-color:var(--er)"':'')+'><b>'+br+'</b>Breaching SLA</div><div class="stat"><b>'+pc(rm,rt)+'</b>Response SLA met</div><div class="stat"><b>'+pc(sm,sn)+'</b>Resolution SLA met</div></div>'+
  '<div class="note">By tier: '+['Gold','Silver','Bronze'].map(function(k){var o=tiers[k]||{n:0,done:0,met:0};return sdTier(k)+' '+o.n+' calls, resolved on time '+pc(o.met,o.done)}).join(' &nbsp; ')+'</div>';
 var f=$('#sdf').value,tr=$('#sdt').value;
 var rows=all.filter(function(t){return(f==='all'||(f==='open'?sdOpenT(t):!sdOpenT(t)))&&(!tr||t.tier===tr)}).sort(function(a,b){return String(b.raisedAt)<String(a.raisedAt)?-1:1});
 $('#sdb').innerHTML=rows.map(function(t){var s=sdSla(t,now),tech=(DB.Technicians||[]).filter(function(x){return x.id===t.assignedTo})[0];
  return'<tr onclick="sdOpen(\''+t.id+'\')" style="cursor:pointer"><td>'+esc(t.number)+'</td><td style="white-space:normal">'+esc(t.title)+'</td><td>'+sdTier(t.tier)+'</td><td>'+esc(t.priority)+'</td><td>'+esc(t.status)+'</td><td>'+esc(tech?tech.name:t.assignedEmail||'')+'</td><td style="white-space:normal;color:'+(s&&sdBad(s.resp)?'var(--er)':'inherit')+'">'+(s?esc(sdTxt(s.resp,'Response')):'')+'</td><td style="white-space:normal;color:'+(s&&sdBad(s.reso)?'var(--er)':'inherit')+'">'+(s?esc(sdTxt(s.reso,'Fix')):'')+'</td></tr>'}).join('')||'<tr><td colspan="8">No calls</td></tr>'}
function sdNew(){
 var cat=['Hardware','Software','Network','Electrical','Plumbing','Facilities','Security','Furniture','Other'].map(function(x){return[x,x]});
 $('#mbox').innerHTML='<h3>Log a call</h3><label>What is the problem?<input id="n1"></label><label>Details<textarea id="n2" rows="4" style="width:100%"></textarea></label><label>Category<select id="n3">'+opts(cat,'Hardware')+'</select></label><label>Priority<select id="n4">'+opts([['Low','Low'],['Normal','Normal'],['High','High: affects a class'],['Critical','Critical: school cannot operate']],'Normal')+'</select></label><label>SLA tier<select id="n5">'+opts([['','Automatic from priority'],['Gold','Gold'],['Silver','Silver'],['Bronze','Bronze']],'')+'</select></label><div class="bar" style="margin-top:12px"><button class="p" onclick="sdSave()">Log call</button><button class="s" onclick="closeM()">Cancel</button></div>';
 $('#modal').style.display='flex'}
async function sdSave(){
 var t=$('#n1').value.trim();if(!t)return toast('Describe the problem');
 try{await api('save',{table:'Tickets',record:{schoolId:xSch(),title:t,description:$('#n2').value,category:$('#n3').value,priority:$('#n4').value,tier:$('#n5').value}});closeM();toast('Call logged');sdPage()}catch(e){toast(e.message)}}
async function sdOpen(id){
 await xLoadAll(['TicketUpdates','Technicians']);
 var t=DB.Tickets.filter(function(x){return x.id===id})[0];if(!t)return;
 var s=sdSla(t,Date.now()),ups=DB.TicketUpdates.filter(function(u){return u.ticketId===id}).sort(function(a,b){return String(a.time)<String(b.time)?-1:1}),can=xCan('Tickets',true)&&['admin','principal','deputy','hod'].indexOf(USER.role)>-1;
 var tech=DB.Technicians.filter(function(x){return x.active!=='No'&&(x.schoolId===t.schoolId||!x.schoolId)});
 var act='';
 if(can){
  if(t.status==='New'||t.status==='Assigned')act+='<div class="sec"><b>'+(t.status==='New'?'Assign':'Reassign')+'</b><label>Technician<select id="a1">'+opts([['','(choose)']].concat(tech.map(function(x){return[x.id,x.name]})),'')+'</select></label><label>Or type an email address<input id="a2" type="email" placeholder="technician@example.com"></label><button class="p" onclick="sdAssign(\''+id+'\')">Assign and email</button><div class="note">The technician gets an email with Accept and Decline links.</div></div>';
  if(t.status==='Assigned')act+='<button class="s" onclick="sdAct(\''+id+'\',\'progress\')">Mark in progress</button> ';
  if(t.status==='In Progress'||t.status==='Assigned'||t.status==='New')act+='<div class="sec"><b>Resolve</b><label>What was done?<textarea id="a3" rows="3" style="width:100%"></textarea></label><button class="p" onclick="sdResolve(\''+id+'\')">Mark resolved</button></div>';
  if(t.status==='Resolved')act+='<button class="p" onclick="sdAct(\''+id+'\',\'close\')">Close call</button> ';
  if(t.status==='Resolved'||t.status==='Closed')act+='<button class="s" onclick="sdAct(\''+id+'\',\'reopen\')">Reopen</button>'}
 $('#mbox').innerHTML='<h3>'+esc(t.number)+': '+esc(t.title)+'</h3><div>'+sdTier(t.tier)+' <span class="pill">'+esc(t.priority)+'</span> <span class="pill">'+esc(t.status)+'</span> <span class="pill">'+esc(t.category)+'</span></div>'+
  (s?'<div class="note" style="margin:8px 0">'+esc(sdTxt(s.resp,'Response'))+'<br>'+esc(sdTxt(s.reso,'Fix'))+'</div>':'')+'<p>'+esc(t.description)+'</p>'+(t.assignedEmail?'<div class="note">Assigned to '+esc(t.assignedEmail)+'</div>':'')+(t.resolution?'<div class="sec"><b>Resolution</b><br>'+esc(t.resolution)+'</div>':'')+act+
  '<div class="sec"><b>History</b>'+(ups.map(function(u){return'<div class="note">'+esc(String(u.time).slice(0,16))+' | '+esc(u.by)+' | '+esc(u.type)+': '+esc(u.note)+'</div>'}).join('')||'<div class="note">None</div>')+'<label>Add a note<input id="a4"></label><button class="s" onclick="sdNote(\''+id+'\')">Add note</button></div><div class="bar"><button class="s" onclick="closeM()">Close</button></div>';
 $('#modal').style.display='flex'}
async function sdAssign(id){
 try{var r=await api('assignTicket',{table:'Tickets',id:id,technicianId:$('#a1').value,email:$('#a2').value});await load('Tickets',true);closeM();toast('Email sent to '+r.email);sdPage()}catch(e){toast(e.message)}}
async function sdAct(id,kind){try{await api('ticketAction',{table:'Tickets',id:id,kind:kind});await load('Tickets',true);closeM();sdPage()}catch(e){toast(e.message)}}
async function sdResolve(id){try{await api('ticketAction',{table:'Tickets',id:id,kind:'resolve',note:$('#a3').value});await load('Tickets',true);closeM();toast('Marked resolved');sdPage()}catch(e){toast(e.message)}}
async function sdNote(id){var n=$('#a4').value.trim();if(!n)return;try{await api('ticketAction',{table:'Tickets',id:id,kind:'note',note:n});await load('TicketUpdates',true);sdOpen(id)}catch(e){toast(e.message)}}
xReg('Service Desk',sdPage,function(){return xCan('Tickets',false)});

/* =====================================================================
   CHANGE CONTROL (planned maintenance and system changes, with backout plans)
   ===================================================================== */
var CH={};
async function chPage(){
 await xLoadAll(['Changes','Tickets']);
 $('#main').innerHTML='<h2>Change Control</h2><div class="note">Every planned change, such as maintenance, a system update or a new network setup, is recorded with its risk, a test plan and a backout plan. A different person must approve it: you cannot approve your own change.</div><div class="bar"><button class="p" onclick="chNew()">New change</button><button class="s noprint" onclick="window.print()">Print</button></div><div class="tw"><table><thead><tr><th>Change</th><th>Title</th><th>Type</th><th>Risk</th><th>Planned</th><th>Status</th></tr></thead><tbody>'+(scoped('Changes').sort(function(a,b){return String(b.number)<String(a.number)?-1:1}).map(function(c){return'<tr onclick="chOpen(\''+c.id+'\')" style="cursor:pointer"><td>'+esc(c.number)+'</td><td style="white-space:normal">'+esc(c.title)+'</td><td>'+esc(c.type)+'</td><td>'+esc(c.risk)+'</td><td>'+esc(String(c.plannedStart).slice(0,16))+'</td><td>'+esc(c.status)+'</td></tr>'}).join('')||'<tr><td colspan="6">No changes recorded</td></tr>')+'</tbody></table></div>'}
function chNew(){
 var tk=scoped('Tickets').filter(sdOpenT).map(function(t){return[t.number,t.number+': '+t.title]});
 $('#mbox').innerHTML='<h3>New change</h3><label>Title<input id="c1"></label><label>Type<select id="c2">'+opts([['Standard','Standard (routine, low risk)'],['Normal','Normal'],['Emergency','Emergency']],'Normal')+'</select></label><label>Risk<select id="c3">'+opts(['Low','Medium','High'].map(function(x){return[x,x]}),'Low')+'</select></label><label>What will change<textarea id="c4" rows="3" style="width:100%"></textarea></label><label>Who or what is affected<input id="c5"></label><label>Planned start<input id="c6" type="datetime-local"></label><label>Planned end<input id="c7" type="datetime-local"></label><label>Test plan: how will you check it worked?<textarea id="c8" rows="2" style="width:100%"></textarea></label><label>Backout plan: how do you undo it if it fails?<textarea id="c9" rows="3" style="width:100%"></textarea></label><label>Related call<select id="c10">'+opts([['','None']].concat(tk),'')+'</select></label><div class="bar" style="margin-top:12px"><button class="p" onclick="chSave(\'Submitted\')">Submit for approval</button><button class="s" onclick="chSave(\'Draft\')">Save as draft</button><button class="s" onclick="closeM()">Cancel</button></div>';
 $('#modal').style.display='flex'}
async function chSave(status){
 var g=function(i){return $('#'+i).value.trim()};
 if(!g('c1'))return toast('Enter a title');if(!g('c9'))return toast('A backout plan is required');if(!g('c8'))return toast('A test plan is required');
 var n=scoped('Changes').reduce(function(m,c){return Math.max(m,Number(String(c.number).replace(/\D/g,''))||0)},0)+1;
 try{await api('save',{table:'Changes',record:{schoolId:xSch(),number:'CHG'+('000000'+n).slice(-6),title:g('c1'),type:g('c2'),risk:g('c3'),description:g('c4'),impact:g('c5'),plannedStart:g('c6').replace('T',' '),plannedEnd:g('c7').replace('T',' '),testPlan:g('c8'),backoutPlan:g('c9'),requester:USER.id,status:status,relatedTicket:g('c10')}});closeM();toast('Saved');chPage()}catch(e){toast(e.message)}}
function chOpen(id){
 var c=DB.Changes.filter(function(x){return x.id===id})[0];if(!c)return;
 var prin=xPrin(),own=c.requester===USER.id,a='';
 if(c.status==='Draft'&&(own||prin))a+='<button class="p" onclick="chSet(\''+id+'\',\'Submitted\')">Submit for approval</button> ';
 if(c.status==='Submitted'&&prin&&!own)a+='<div class="sec"><b>Decision</b><button class="p" onclick="chSet(\''+id+'\',\'Approved\')">Approve</button> <button class="s" onclick="chSet(\''+id+'\',\'Rejected\')">Reject</button></div>';
 if(c.status==='Submitted'&&own)a+='<div class="note">Waiting for someone else to approve. You cannot approve your own change.</div>';
 if(c.status==='Approved'){a+='<div class="sec"><b>After the change</b><label>Outcome<select id="o1">'+opts([['Successful','Successful'],['Partly successful','Partly successful'],['Rolled back','Failed: rolled back using the backout plan']],'Successful')+'</select></label><label>Notes<textarea id="o2" rows="2" style="width:100%"></textarea></label><button class="p" onclick="chDone(\''+id+'\')">Record outcome</button></div>'}
 $('#mbox').innerHTML='<h3>'+esc(c.number)+': '+esc(c.title)+'</h3><div><span class="pill">'+esc(c.type)+'</span> <span class="pill '+(c.risk==='High'?'r':c.risk==='Low'?'g':'')+'">Risk '+esc(c.risk)+'</span> <span class="pill">'+esc(c.status)+'</span></div><p>'+esc(c.description)+'</p><div class="note">Affects: '+esc(c.impact)+'<br>Planned: '+esc(String(c.plannedStart).slice(0,16))+' to '+esc(String(c.plannedEnd).slice(0,16))+(c.relatedTicket?'<br>Related call: '+esc(c.relatedTicket):'')+'</div><div class="sec"><b>Test plan</b><br>'+esc(c.testPlan)+'</div><div class="sec"><b>Backout plan</b><br>'+esc(c.backoutPlan)+'</div>'+(c.approver?'<div class="note">'+(c.status==='Rejected'?'Rejected':'Approved')+' by '+esc(c.approver)+' on '+esc(String(c.approvedAt).slice(0,16))+'</div>':'')+(c.outcome?'<div class="sec"><b>Outcome</b><br>'+esc(c.outcome)+'</div>':'')+a+'<div class="bar"><button class="s" onclick="closeM()">Close</button></div>';
 $('#modal').style.display='flex'}
async function chSet(id,st){try{await api('save',{table:'Changes',record:{id:id,status:st}});await load('Changes',true);closeM();toast(st);chPage()}catch(e){toast(e.message)}}
async function chDone(id){var o=$('#o1').value;try{await api('save',{table:'Changes',record:{id:id,status:o==='Rolled back'?'Rolled back':'Implemented',outcome:o+(($('#o2').value.trim())?': '+$('#o2').value.trim():'')}});await load('Changes',true);closeM();toast('Recorded');chPage()}catch(e){toast(e.message)}}
xReg('Change Control',chPage,function(){return xCan('Changes',true)});

/* =====================================================================
   SYSTEM LOGS (audit, security, application) and SYSTEM HEALTH
   ===================================================================== */
async function logPage(){
 $('#main').innerHTML='<h2>System Logs</h2><div class="bar"><label>Log<select id="lk">'+opts([['audit','Audit: who changed what'],['security','Security: logins and failures'],['app','Application: errors']],'audit')+'</select></label><label>Search<input id="lq" placeholder="User, table, action"></label><button class="s noprint" onclick="zCSVOut(\'lx\',\'system-log\')">Export to Excel (CSV)</button></div><div class="note">Shows the newest 200 matching entries from the last 5,000 records.</div><div id="lx">Loading...</div>';
 var t=null;$('#lk').onchange=logDraw;$('#lq').oninput=function(){clearTimeout(t);t=setTimeout(logDraw,400)};logDraw()}
async function logDraw(){
 try{var k=$('#lk').value,d=await api('logQuery',{table:k==='app'?'AppLog':'AuditLog',kind:k,text:$('#lq').value});
  var diff=function(x){if(!x)return'';try{var o=JSON.parse(x),a=[];Object.keys(o.after||{}).forEach(function(f){a.push(f+': '+(o.before[f]===''||o.before[f]==null?'(empty)':o.before[f])+' to '+o.after[f])});return a.join('; ')}catch(e){return x}};
  $('#lx').innerHTML=k==='app'?'<div class="tw"><table><thead><tr><th>Time</th><th>Level</th><th>User</th><th>Action</th><th>Message</th></tr></thead><tbody>'+d.rows.map(function(r){return'<tr><td>'+esc(r.time)+'</td><td>'+esc(r.level)+'</td><td>'+esc(r.userName)+'</td><td>'+esc(r.action)+'</td><td style="white-space:normal">'+esc(r.message)+'</td></tr>'}).join('')+'</tbody></table></div>':
   '<div class="tw"><table><thead><tr><th>Time</th><th>User</th><th>Action</th><th>Table</th><th>What changed (before to after)</th></tr></thead><tbody>'+d.rows.map(function(r){return'<tr><td>'+esc(r.time)+'</td><td>'+esc(r.userName)+'</td><td>'+esc(r.action)+'</td><td>'+esc(r.table)+'</td><td style="white-space:normal">'+esc(diff(r.detail))+'</td></tr>'}).join('')+'</tbody></table></div>';
  if(!d.rows.length)$('#lx').innerHTML='<div class="note">No entries.</div>'}catch(e){$('#lx').innerHTML='<div class="card err">'+esc(e.message)+'</div>'}}
xReg('System Logs',logPage,function(){return xPrin()});
async function healthPage(){
 $('#main').innerHTML='<h2>System Health</h2><div id="hx">Checking...</div>';
 var ms=[];for(var i=0;i<3;i++){var t0=Date.now();await api('ping',{table:'AuditLog'});ms.push(Date.now()-t0)}
 var h=await api('health',{table:'AuditLog'}),lat=Math.round(xAvg(ms)),pct=Math.round(100*h.cells/h.cellLimit),warn=[];
 if(lat>3000)warn.push('Slow responses ('+lat+' ms).');if(pct>80)warn.push('The spreadsheet is '+pct+'% full.');if(h.errors24h>=20)warn.push(h.errors24h+' errors in 24 hours.');if(h.failedLogins24h>=10)warn.push(h.failedLogins24h+' failed logins in 24 hours.');if(h.mailQuota<0)warn.push('Email permission has not been granted yet. In Apps Script run authorizeAll once, then deploy a New version.');else if(h.mailQuota<10)warn.push('Email quota nearly used up.');
 var tr=function(n){return h.triggers.indexOf(n)>-1};
 $('#hx').innerHTML='<div class="card" style="border-left:4px solid var(--'+(warn.length?'er':'ac')+')"><b>'+(warn.length?'Needs attention':'Healthy')+'</b><br>'+(warn.length?esc(warn.join(' ')):'Everything is within normal limits.')+'<div class="note">Checked '+esc(h.serverTime)+'</div></div>'+
 '<div class="stats"><div class="stat"><b>'+lat+' ms</b>Response time</div><div class="stat"><b>'+pct+'%</b>Spreadsheet capacity used</div><div class="stat"><b>'+h.errors24h+'</b>Errors (24h)</div><div class="stat"><b>'+h.failedLogins24h+'</b>Failed logins (24h)</div><div class="stat"><b>'+h.logins24h+'</b>Logins (24h)</div><div class="stat"><b>'+(h.mailQuota<0?'n/a':h.mailQuota)+'</b>Emails left today</div><div class="stat"><b>'+h.openTickets+'</b>Open service calls</div></div>'+
 '<div class="card"><b>Biggest tables</b>'+h.sheets.map(function(s){return xBar(s.name,100*s.rows/Math.max(1,h.sheets[0].rows),s.rows.toLocaleString()+' rows')}).join('')+'</div>'+
 '<div class="card"><b>Scheduled jobs</b><div class="note">Daily master list sync (2am): '+(tr('mlAutoCheck')?'on':'off')+(h.masterList?' | last run '+esc(h.masterList):'')+'<br>Daily health check (6am): '+(tr('healthDaily')?'on':'off')+(h.healthDaily?' | last run '+esc(h.healthDaily):'')+'</div><div class="bar noprint"><button class="s" onclick="healthTrig('+(tr('healthDaily')?'false':'true')+')">'+(tr('healthDaily')?'Turn off daily health check':'Turn on daily health check (emails admins if something is wrong)')+'</button><button class="s" onclick="healthPage()">Check again</button></div></div>'}
async function healthTrig(on){try{await api('healthTrigger',{table:'AuditLog',on:on});toast(on?'Daily health check on':'Daily health check off');healthPage()}catch(e){toast(e.message)}}
xReg('System Health',healthPage,function(){return xPrin()});
if(typeof buildNav==='function'&&document.getElementById('app')&&document.getElementById('app').style.display==='block')buildNav();
loadScript('features7.js').catch(function(){toast('Could not load features7.js')});
loadScript('features8.js').catch(function(){toast('Could not load features8.js')});
