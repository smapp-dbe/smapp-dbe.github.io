/* SM App: Workshops and Team Building, and more Calendar types.
   Plan a workshop or team-building day, choose who goes, and it appears on the Calendar and
   in each person's Training record as Planned. When it is done, mark it Completed. */

T.Workshops='title,type:sel(Workshop|Team building|Staff development|Parent workshop|Learner workshop),category:sel(INSET|Subject content|Leadership|Safety and first aid|ICT|Team building|Other),organiser,facilitator,venue,date:date,endDate:date,startTime,endTime,hours:number,audience:sel(All staff|Teachers|Management team|Support staff|Department|Learners|Parents),cost:number,fundedBy:sel(Department|School|Self|Sponsor),status:sel(Planned|Confirmed|Completed|Cancelled),objectives,notes,'+SCH_;
T.WorkshopAttendees='workshopId,staffId:ref(Staff),attended:sel(Yes|No),notes,'+SCH_;
T.Training=T.Training.replace('status:sel(Planned|Completed)','status:sel(Planned|Completed|Absent|Cancelled)');
(function(){
 var types='Event|Holiday|Exam|Assessment|Meeting|Staff meeting|SGB meeting|Parents meeting|Sport|Sports day|Cultural event|Prize giving|Open day|Fundraiser|Excursion|Team building|Workshop|Staff development|School closure|Awareness day';
 ['Calendar','YearPlan'].forEach(function(t){if(T[t])T[t]=T[t].replace(/type:sel\([^)]*\)/,'type:sel('+types+')')})})();
xAddMenu('Staff & Leave',['Workshops']);

var WK={tab:'upcoming'};
function wkDay(v){return String(v||'').slice(0,10)}
var WKC={Planned:'#dbe9ff',Confirmed:'#fff4cc',Completed:'#d7f0dc',Cancelled:'#f8d7da'};
function wkPill(s){return'<span class="pill" style="background:'+(WKC[s]||'#e4e4e4')+';color:#16233b">'+esc(s)+'</span>'}
async function wkPage(){
 await xLoadAll(['Workshops','WorkshopAttendees','Staff']);
 $('#main').innerHTML='<h2>Workshops and Team Building</h2><div class="note">Plan a workshop or team-building day and choose who goes. It shows on the Calendar and in each person\'s Training record as Planned. When it is done, mark it Completed and tick who attended.</div>'+
  '<div class="bar noprint">'+(xCan('Workshops',true)?'<button class="p" onclick="wkEdit()">Plan new</button>':'')+'<label>Show<select id="wkf"><option value="upcoming">Upcoming</option><option value="">All</option><option>Planned</option><option>Confirmed</option><option>Completed</option><option>Cancelled</option></select></label></div><div id="wkl"></div>';
 $('#wkf').onchange=function(){WK.tab=this.value;wkDraw()};$('#wkf').value=WK.tab;wkDraw()}
function wkDraw(){
 var today=new Date().toISOString().slice(0,10),f=WK.tab,R=scoped('Workshops').filter(function(w){return f==='upcoming'?(w.status!=='Cancelled'&&w.status!=='Completed'&&wkDay(w.date)>=today):!f||w.status===f}).sort(function(a,b){return wkDay(a.date).localeCompare(wkDay(b.date))});
 $('#wkl').innerHTML=R.length?R.map(function(w){var n=DB.WorkshopAttendees.filter(function(a){return a.workshopId===w.id}).length;return'<div class="sec" style="cursor:pointer" onclick="wkOpen(\''+w.id+'\')"><b>'+esc(w.title)+'</b> '+wkPill(w.status)+'<div class="note">'+esc(w.type)+' | '+esc(wkDay(w.date))+' | '+esc(w.venue||'')+' | '+n+' people</div></div>'}).join(''):'<div class="card">Nothing to show.</div>'}
function wkEdit(id){
 var r=id?DB.Workshops.filter(function(x){return x.id===id})[0]:{type:'Workshop',status:'Planned',audience:'Teachers',fundedBy:'School'};
 var g=function(k,l,t){return'<label>'+l+'<input id="w_'+k+'" type="'+(t||'text')+'" value="'+esc(t==='date'?wkDay(r[k]):r[k]||'')+'"></label>'},
  s=function(k,l,list){return'<label>'+l+'<select id="w_'+k+'">'+opts(list.map(function(x){return[x,x]}),r[k]||list[0])+'</select></label>'};
 $('#mbox').innerHTML='<h3>'+(id?'Edit':'Plan')+' workshop or team building</h3>'+g('title','Title')+s('type','What is it',['Workshop','Team building','Staff development','Parent workshop','Learner workshop'])+s('category','Training category',['INSET','Subject content','Leadership','Safety and first aid','ICT','Team building','Other'])+
  g('organiser','Organised by')+g('facilitator','Facilitator')+g('venue','Venue')+g('date','Date','date')+g('endDate','Last day (if more than one)','date')+g('startTime','Starts','time')+g('endTime','Ends','time')+g('hours','Hours (for the training record)','number')+
  s('audience','Who is it for',['All staff','Teachers','Management team','Support staff','Department','Learners','Parents'])+g('cost','Cost (R)','number')+s('fundedBy','Paid by',['School','Department','Self','Sponsor'])+s('status','Status',['Planned','Confirmed','Completed','Cancelled'])+
  g('objectives','What we want from it')+g('notes','Notes')+'<div class="bar"><button class="p" onclick="wkSave(\''+(id||'')+'\')">Save</button><button class="s" onclick="closeM()">Cancel</button></div>';
 $('#modal').style.display='flex'}
async function wkSave(id){
 var rec={};['title','type','category','organiser','facilitator','venue','date','endDate','startTime','endTime','hours','audience','cost','fundedBy','status','objectives','notes'].forEach(function(k){var e=$('#w_'+k);if(e)rec[k]=e.value});
 if(id)rec.id=id;if(!rec.title||!rec.date)return toast('Add a title and a date');
 try{await api('save',{table:'Workshops',record:rec});await load('Workshops',true);closeM();
  var w=id?{id:id}:DB.Workshops.filter(function(x){return x.title===rec.title&&wkDay(x.date)===rec.date}).pop();
  if(id)await wkSync(id,true);toast('Saved');wkOpen(w.id)}catch(e){toast(e.message)}}
async function wkSync(id,quiet){
 try{var r=await api('workshopSync',{id:id});await xLoadAll(['Workshops','WorkshopAttendees','Training','Calendar']);if(!quiet)toast('Training and Calendar updated ('+r.training+' people)');return r}catch(e){toast(e.message)}}
function wkOpen(id){
 var w=DB.Workshops.filter(function(x){return x.id===id})[0];if(!w)return;
 var A=DB.WorkshopAttendees.filter(function(a){return a.workshopId===id}),staff=xSort(scoped('Staff').filter(function(s){return s.status!=='Inactive'}),'surname'),has={};A.forEach(function(a){has[a.staffId]=a});
 var done=w.status==='Completed',ed=xCan('Workshops',true);
 $('#main').innerHTML='<h2>'+esc(w.title)+'</h2><div class="bar noprint"><button class="s" onclick="go(\'Workshops\')">Back to the list</button>'+(ed?'<button class="s" onclick="wkEdit(\''+id+'\')">Edit</button>':'')+'</div>'+
  '<div class="sec">'+wkPill(w.status)+' <b>'+esc(w.type)+'</b><br>'+esc(wkDay(w.date))+(w.endDate?' to '+esc(wkDay(w.endDate)):'')+(w.startTime?', '+esc(w.startTime)+' to '+esc(w.endTime||''):'')+'<br>Venue: '+esc(w.venue||'-')+'<br>Organised by: '+esc(w.organiser||'-')+' | Facilitator: '+esc(w.facilitator||'-')+'<br>For: '+esc(w.audience)+' | Hours: '+esc(w.hours||'-')+' | Cost: '+zR(Number(w.cost)||0)+' ('+esc(w.fundedBy||'-')+')'+(w.objectives?'<br>Aim: '+esc(w.objectives):'')+(w.notes?'<br>Notes: '+esc(w.notes):'')+'</div>'+
  (ed?'<div class="bar noprint"><button class="s" onclick="wkStatus(\''+id+'\',\'Confirmed\')">Confirm</button><button class="p" onclick="wkStatus(\''+id+'\',\'Completed\')">Mark completed</button><button class="s" onclick="wkStatus(\''+id+'\',\'Cancelled\')">Cancel it</button></div>':'')+
  '<div class="sec"><h4>Who is going ('+A.length+')</h4>'+(ed?'<div class="bar noprint"><button class="s" onclick="wkAddAll(\''+id+'\')">Add all staff</button><button class="s" onclick="wkAddPost(\''+id+'\',\'teacher\')">Add all teachers</button></div>':'')+
  '<div class="tw"><table><thead><tr><th>Name</th><th>Post</th><th>'+(done?'Attended':'Going')+'</th></tr></thead><tbody>'+staff.map(function(s){var a=has[s.id];return'<tr><td>'+esc(xName(s))+'</td><td>'+esc(s.post||'')+'</td><td>'+(ed?(done&&a?'<select onchange="wkAtt(\''+id+'\',\''+a.id+'\',this.value)">'+opts([['Yes','Yes'],['No','No']],a.attended||'Yes')+'</select>':'<input type="checkbox" '+(a?'checked':'')+' onchange="wkTick(\''+id+'\',\''+s.id+'\',this.checked)">'):(a?'Yes':'-'))+'</td></tr>'}).join('')+'</tbody></table></div></div>'}
async function wkTick(id,staffId,on){
 try{var a=DB.WorkshopAttendees.filter(function(x){return x.workshopId===id&&x.staffId===staffId})[0];
  if(on&&!a)await api('save',{table:'WorkshopAttendees',record:{workshopId:id,staffId:staffId,attended:'Yes',schoolId:SCHOOL}});
  if(!on&&a)await api('remove',{table:'WorkshopAttendees',id:a.id});
  await load('WorkshopAttendees',true);await wkSync(id,true);wkOpen(id)}catch(e){toast(e.message)}}
async function wkAddAll(id,post){
 var have={};DB.WorkshopAttendees.forEach(function(a){if(a.workshopId===id)have[a.staffId]=1});
 var recs=scoped('Staff').filter(function(s){return s.status!=='Inactive'&&!have[s.id]&&(!post||new RegExp(post,'i').test(s.post))}).map(function(s){return{workshopId:id,staffId:s.id,attended:'Yes',schoolId:SCHOOL}});
 if(!recs.length)return toast('Everyone is already on the list');
 try{await api('bulk',{table:'WorkshopAttendees',records:recs});await load('WorkshopAttendees',true);await wkSync(id,true);toast(recs.length+' added');wkOpen(id)}catch(e){toast(e.message)}}
function wkAddPost(id,post){return wkAddAll(id,post)}
async function wkAtt(id,rid,v){try{await api('save',{table:'WorkshopAttendees',record:{id:rid,attended:v}});await load('WorkshopAttendees',true);await wkSync(id,true)}catch(e){toast(e.message)}}
async function wkStatus(id,s){
 try{await api('save',{table:'Workshops',record:{id:id,status:s}});await load('Workshops',true);await wkSync(id,true);toast('Marked '+s+'. Training and Calendar updated.');wkOpen(id)}catch(e){toast(e.message)}}
xReg('Workshops',wkPage,function(){return xCan('Workshops',false)});
XGRAPH['Workshops']=async function(){
 await xLoadAll(['Workshops','WorkshopAttendees']);var R=scoped('Workshops'),t={},s={},m={};
 R.forEach(function(w){t[w.type]=(t[w.type]||0)+1;s[w.status]=(s[w.status]||0)+1;var k=wkDay(w.date).slice(0,7);if(k.length===7)m[k]=(m[k]||0)+1});
 var tk=Object.keys(t),sk=Object.keys(s),mk=Object.keys(m).sort(),A=DB.WorkshopAttendees,done=R.filter(function(w){return w.status==='Completed'});
 var ch=[{name:'Workshops and team-building by type',spec:{type:'donut',cat:'Type',labels:tk,series:[{name:'Events',values:tk.map(function(k){return t[k]})}]}},{name:'By status',spec:{type:'bar',cat:'Status',labels:sk,series:[{name:'Events',values:sk.map(function(k){return s[k]})}]}},{name:'Events per month',spec:{type:'bar',cat:'Month',labels:mk.map(function(x){return XMON[Number(x.slice(5))-1]+' '+x.slice(2,4)}),series:[{name:'Events',values:mk.map(function(k){return m[k]})}]}}];
 if(done.length)ch.push({name:'Attendance at completed events',spec:{type:'bar',cat:'Event',unit:'%',max:100,labels:done.map(function(w){return w.title}),series:[{name:'Attended',values:done.map(function(w){var a=A.filter(function(x){return x.workshopId===w.id});return a.length?Math.round(100*a.filter(function(x){return x.attended!=='No'}).length/a.length):0})}]}});
 return{title:'Workshops and team building',charts:ch}};
if(typeof buildNav==='function'&&document.getElementById('app')&&document.getElementById('app').style.display==='block')buildNav();
loadScript('features18.js').catch(function(){toast('Could not load features18.js')});
