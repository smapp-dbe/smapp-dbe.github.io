/* SM App: parent email and SMS.
   Write a message, choose who it is for, and send it by email, SMS or both. Messages go into a queue and are sent
   as the daily email limit allows; the rest goes out automatically later. Automatic messages (absent today, late,
   detention tomorrow, fee reminder) can be switched on. Parents can be opted out of email or SMS on the Parents screen. */

if(T.Parents&&T.Parents.indexOf('emailOptOut')<0)T.Parents+=',emailOptOut:sel(No|Yes),smsOptOut:sel(No|Yes)';
xAddMenu('Daily',['Messages']);
var MS={tab:'send',st:null,aud:'all'};
var MSTPL={
 general:['Notice from {school}','Dear {parent},\n\n\n\nKind regards\n{school}'],
 meeting:['Parents meeting at {school}','Dear {parent},\n\nThere will be a parents meeting at the school. Please come if you can.\n\nDate and time: \nPlace: \n\nKind regards\n{school}'],
 closed:['School closure: {school}','Dear {parent},\n\nPlease note that the school will be closed on: \nReason: \nSchool reopens on: \n\n{school}'],
 reports:['Reports are ready: {learner}','Dear {parent},\n\nThe school report for {learner} ({class}) is ready. Please collect it at the school office.\n\n{school}'],
 excursion:['Excursion reminder: {learner}','Dear {parent},\n\nA reminder about the excursion on: \nLeaving at: \nBack at: \nPlease bring: \n\n{school}'],
 fees:['School fees: {learner}','Dear {parent},\n\nOur records show an outstanding school fee balance of {owed} for {learner} ({class}). Please contact the school office if you have a question.\n\n{school}'],
 absent:['{learner} was absent on {date}','Dear {parent},\n\n{learner} ({class}) was marked absent from school on {date}. Please let the school know the reason.\n\n{school}']};
function msGrades(){var m={};scoped('Learners').forEach(function(l){if(l.status!=='Left')m[l.grade]=1});return Object.keys(m).sort(function(a,b){return a-b})}
async function msPage(){
 await xLoadAll(['Learners','Classes','Parents','Excursions']);
 try{MS.st=await api('msgStatus',{})}catch(e){MS.st={emailQuota:0,smsReady:false,queued:0,failed:0,rules:{}}}
 var st=MS.st,tabs=[['send','Write a message'],['log','Sent messages'],['auto','Automatic messages']];
 $('#main').innerHTML='<h2>Messages to parents</h2><div class="note">Send an email or an SMS to parents. Messages go out as the daily email limit allows ('+st.emailQuota+' emails left today). '+(st.demo?'<b>This is a demo school: nothing is really sent.</b> ':'')+(st.queued?st.queued+' waiting to be sent. ':'')+(st.failed?'<b>'+st.failed+' failed.</b>':'')+'</div>'+
  '<div class="bar noprint">'+tabs.map(function(t){return'<button class="'+(MS.tab===t[0]?'p':'s')+'" onclick="MS.tab=\''+t[0]+'\';msPage()">'+t[1]+'</button>'}).join('')+'</div><div id="msb"></div>';
 if(MS.tab==='send')msSend();else if(MS.tab==='log')msLog();else msAuto()}
function msAudRows(){
 var fin=USER.role==='finance',opt=[['all','All parents'],['grade','One grade'],['class','One class'],['absent','Learners absent today'],['late','Learners late today'],['debtors','Learners who owe fees'],['excursion','An excursion group']];
 return fin?opt.filter(function(o){return o[0]==='debtors'}):opt}
function msSend(){
 var st=MS.st,A=msAudRows();if(A.map(function(o){return o[0]}).indexOf(MS.aud)<0)MS.aud=A[0][0];
 $('#msb').innerHTML='<div class="sec"><label>Who is it for<select id="ma">'+opts(A,MS.aud)+'</select></label><div id="mx"></div>'+
  '<label>Template<select id="mt"><option value="">(none)</option><option value="general">General notice</option><option value="meeting">Parents meeting</option><option value="closed">School closure</option><option value="reports">Reports are ready</option><option value="excursion">Excursion reminder</option><option value="fees">Fee reminder</option><option value="absent">Absent today</option></select></label>'+
  '<div style="margin:8px 0"><label style="display:inline-flex;gap:6px;align-items:center;margin-right:16px"><input id="mce" type="checkbox" checked style="width:auto"> Email</label><label style="display:inline-flex;gap:6px;align-items:center"><input id="mcs" type="checkbox" style="width:auto" '+(st.smsReady?'':'disabled')+'> SMS'+(st.smsReady?'':' (not set up yet)')+'</label></div>'+
  '<label>Subject (email)<input id="ms" placeholder="Notice from {school}"></label><label>Message<textarea id="mb" rows="8" style="width:100%" placeholder="Dear {parent}, ..."></textarea></label><div class="note" id="mn"></div>'+
  '<div class="note">You can use: {parent} {learner} {class} {school} {date} {owed}. Each parent gets their own words filled in.</div>'+
  '<div class="bar noprint"><button class="s" onclick="msPreview()">Check who gets it</button><button class="p" onclick="msGo()">Send</button></div><div id="mp"></div></div>';
 $('#ma').onchange=function(){MS.aud=this.value;msExtra()};$('#mt').onchange=function(){var t=MSTPL[this.value];if(t){$('#ms').value=t[0];$('#mb').value=t[1];msCount()}};$('#mb').oninput=msCount;msExtra();msCount()}
function msExtra(){
 var a=$('#ma').value,h='';
 if(a==='grade')h='<label>Grade<select id="mg">'+opts(msGrades().map(function(g){return[g,'Grade '+g]}),'')+'</select></label>';
 if(a==='class')h='<label>Class<select id="mc">'+opts(xSort(scoped('Classes'),'name').map(function(c){return[c.id,c.name]}),'')+'</select></label>';
 if(a==='debtors')h='<label>Owing at least (R)<input id="mo" type="number" value="100"></label><label>Grade (optional)<select id="mg">'+opts(msGrades().map(function(g){return[g,'Grade '+g]}),'',true)+'</select></label>';
 if(a==='excursion')h='<label>Excursion<select id="me">'+opts(scoped('Excursions').filter(function(e){return['Draft','Cancelled'].indexOf(e.status)<0}).map(function(e){return[e.id,e.title+' ('+String(e.date).slice(0,10)+')']}),'')+'</select></label>';
 if(a==='absent'||a==='late')h='<label>Date<input id="md" type="date" value="'+new Date().toISOString().slice(0,10)+'"></label>';
 $('#mx').innerHTML=h}
function msCount(){var n=($('#mb').value||'').length;$('#mn').textContent=n+' characters'+($('#mcs')&&$('#mcs').checked?(n>160?' | about '+Math.ceil(n/153)+' SMS per parent (over 640 will not send)':' | one SMS'):'')}
function msSpec(){
 var a=$('#ma').value,s={type:a};
 if($('#mg'))s.grade=$('#mg').value;if($('#mc'))s.classId=$('#mc').value;if($('#mo'))s.minOwed=Number($('#mo').value)||0;if($('#me'))s.excursionId=$('#me').value;if($('#md'))s.date=$('#md').value;
 return s}
function msChan(){var c=[];if($('#mce').checked)c.push('Email');if($('#mcs')&&$('#mcs').checked)c.push('SMS');return c}
async function msPreview(){
 try{var p=await api('msgPreview',{audience:msSpec(),channels:msChan(),subject:$('#ms').value,body:$('#mb').value});
  $('#mp').innerHTML='<div class="sec"><b>'+p.learners+' learners</b><br>'+p.emails+' emails and '+p.sms+' SMS will be sent.<br>'+p.noContact+' parents have no email or phone number on file'+(p.optedOut?'; '+p.optedOut+' have opted out':'')+'.'+(p.emails&&p.emailDays>1?'<br><b>Today\'s email limit is '+p.emailQuota+', so this will take about '+p.emailDays+' days. The rest goes out automatically.</b>':'')+
   (p.sample?'<div class="note" style="margin-top:8px">Example:<br><b>'+esc(p.sample.subject||'')+'</b><br>'+esc(p.sample.body).replace(/\n/g,'<br>')+'</div>':'')+'</div>'}catch(e){toast(e.message)}}
async function msGo(){
 if(!msChan().length)return toast('Choose email, SMS or both');
 try{var p=await api('msgPreview',{audience:msSpec(),channels:msChan(),subject:$('#ms').value,body:$('#mb').value});
  if(!(p.emails+p.sms))return toast('Nobody in this group has an email address or phone number that can receive it');
  if(!confirm('Send '+p.emails+' emails and '+p.sms+' SMS to '+p.learners+' learners\' parents?'))return;
  var r=await api('msgSend',{audience:msSpec(),channels:msChan(),subject:$('#ms').value,body:$('#mb').value,kind:'Notice'});
  toast(r.sentNow+' sent now'+(r.waiting?', '+r.waiting+' will go out automatically':''));MS.tab='log';msPage()}catch(e){toast(e.message)}}
async function msLog(){
 await xLoadAll(['Messages']);
 var R=scoped('Messages').slice().sort(function(a,b){return String(b.time).localeCompare(String(a.time))}),c={};R.forEach(function(m){c[m.status]=(c[m.status]||0)+1});
 $('#msb').innerHTML='<div class="bar noprint"><label>Show<select id="mf"><option value="">All</option>'+Object.keys(c).map(function(k){return'<option>'+esc(k)+'</option>'}).join('')+'</select></label>'+(c.Failed?'<button class="s" onclick="msRetry()">Try the failed ones again</button>':'')+'</div><div id="mlt"></div>';
 $('#mf').onchange=function(){msLogDraw(R)};msLogDraw(R)}
function msLogDraw(R){
 var f=$('#mf').value,L=R.filter(function(m){return!f||m.status===f}).slice(0,200);
 $('#mlt').innerHTML=L.length?'<div class="tw"><table><thead><tr><th>When</th><th>Channel</th><th>To</th><th>Message</th><th>Status</th></tr></thead><tbody>'+L.map(function(m){return'<tr><td>'+esc(String(m.time).slice(0,16))+'</td><td>'+esc(m.channel)+'</td><td>'+esc(m.toName)+'<br><span class="note">'+esc(m.toAddress)+'</span></td><td>'+esc(String(m.body).slice(0,70))+'</td><td>'+esc(m.status)+(m.error?'<br><span class="note">'+esc(m.error)+'</span>':'')+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="card">No messages yet.</div>'}
async function msRetry(){try{var r=await api('msgRetry',{});await load('Messages',true);toast(r.requeued+' tried again, '+r.sentNow+' sent');msPage()}catch(e){toast(e.message)}}
async function msAuto(){
 await xLoadAll(['MessageRules']);var st=MS.st,R=DB.MessageRules||[],may=USER.role==='principal'||USER.role==='deputy';
 $('#msb').innerHTML='<div class="note">Automatic messages are made each afternoon. A parent never gets the same automatic message twice for the same day.</div>'+Object.keys(st.rules).map(function(k){var d=st.rules[k],r=R.filter(function(x){return x.id===k})[0]||{enabled:'No',channel:'Email',minAmount:100,dayOfMonth:25};
  return'<div class="sec"><b>'+esc(d.name)+'</b> '+(r.enabled==='Yes'?'<span class="pill" style="background:#d7f0dc;color:#16233b">On</span>':'<span class="pill">Off</span>')+'<div class="note">'+esc(d.text)+'</div>'+
   (may?'<label>Switched<select id="ar_e_'+k+'">'+opts([['No','Off'],['Yes','On']],r.enabled)+'</select></label><label>Send by<select id="ar_c_'+k+'">'+opts([['Email','Email'],['SMS','SMS'],['Email and SMS','Email and SMS']],r.channel)+'</select></label>'+(k==='fees'?'<label>Only if they owe at least (R)<input id="ar_m_'+k+'" type="number" value="'+(Number(r.minAmount)||100)+'"></label><label>Send on day of the month<input id="ar_d_'+k+'" type="number" min="1" max="28" value="'+(Number(r.dayOfMonth)||25)+'"></label>':'')+'<label>Your own wording (optional)<textarea id="ar_t_'+k+'" rows="3" style="width:100%">'+esc(r.text||'')+'</textarea></label><div class="bar"><button class="p" onclick="msRule(\''+k+'\')">Save</button></div>':'')+'</div>'}).join('')}
async function msRule(k){
 try{await api('msgRuleSet',{rule:k,enabled:$('#ar_e_'+k).value,channel:$('#ar_c_'+k).value,minAmount:$('#ar_m_'+k)?$('#ar_m_'+k).value:0,dayOfMonth:$('#ar_d_'+k)?$('#ar_d_'+k).value:25,text:$('#ar_t_'+k).value});await load('MessageRules',true);toast('Saved');msPage()}catch(e){toast(e.message)}}
xReg('Messages',msPage,function(){return xCan('Messages',false)});
XGRAPH['Messages']=async function(){
 await xLoadAll(['Messages']);var R=scoped('Messages'),s={},c={},d={};
 R.forEach(function(m){s[m.status]=(s[m.status]||0)+1;c[m.channel]=(c[m.channel]||0)+1;var k=String(m.time).slice(0,10);d[k]=(d[k]||0)+1});
 var sk=Object.keys(s),ck=Object.keys(c),dk=Object.keys(d).sort().slice(-14);
 return{title:'Messages to parents',charts:[{name:'By status',spec:{type:'donut',cat:'Status',labels:sk,series:[{name:'Messages',values:sk.map(function(k){return s[k]})}]}},{name:'Email and SMS',spec:{type:'donut',cat:'Channel',labels:ck,series:[{name:'Messages',values:ck.map(function(k){return c[k]})}]}},{name:'Messages per day',spec:{type:'bar',cat:'Day',labels:dk.map(function(x){return x.slice(5)}),series:[{name:'Messages',values:dk.map(function(k){return d[k]})}]}}]}};
loadScript('features19.js').catch(function(){toast('Could not load features19.js')});
