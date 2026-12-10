/* SM App: chart modals, "More info" detail modals and the extra fields they show. */

/* ---------- new fields on existing tables ---------- */
var SCH_='schoolId:ref(Schools)';
T.Tasks='classId:ref(Classes),subjectId:ref(Subjects),term:sel(1|2|3|4),title,taskType:sel(Test|Assignment|Project|Exam|Practical),date:date,totalMark:number,termWeight:number,inSBA:sel(true|false),sbaWeight:number,topics,study,venue,duration,instructions,resources';
T.YearPlan='grade,term:sel(1|2|3|4),date:date,title,type:sel(Assessment|Exam|Event|Meeting|Sport|Holiday|Team building|Workshop),notes,details,venue,organiser,audience,'+SCH_;
T.Calendar='date:date,endDate:date,title,type:sel(Event|Holiday|Exam|Meeting|Sport|Team building|Workshop|Staff meeting),notes,audience:sel(All|Staff|Learners|Parents),venue,details,'+SCH_;
T.Interviews='learnerId:ref(Learners),date:date,type:sel(Learner|Parent|Counselling|Disciplinary),conductedBy,incident,location,attendees,witnesses,remarks,outcome,actions,duration,followUp,followUpDate:date,status:sel(Open|Closed),confidential:sel(No|Yes),'+SCH_;
T.TimetableExclusions='staffId:ref(Staff),classId:ref(Classes),day:sel(Mon|Tue|Wed|Thu|Fri),period:number,reasonType,reason,fromDate:date,toDate:date,returnDate:date,coverStaffId:ref(Staff),nextLesson,notes,'+SCH_;
T.FeedingMenu='day:sel(Mon|Tue|Wed|Thu|Fri),dish,diet:sel(Standard|Vegetarian|Halal|Allergy-friendly),ingredients,frequency,brand,supplier,preparation,servingSize,calories:number,totalFat,satFat,totalSugar,protein,carbs,fibre,sodium,allergens,costPerServing,'+SCH_;
T.Assets='name,category,serialNo,location,purchaseDate:date,cost:number,condition:sel(Good|Fair|Poor|Written off),make,model,year,vehicleType,engineCc,fuelType,tyres,registration,odometer:number,serviceInterval,lastServiceKm:number,'+SCH_;
T.Budgets='year,name,total:number,approvedBy,status:sel(Draft|Requested|Approved|Rejected),requestedBy,requestedDate:date,approvedDate:date,fundingSource,notes,'+SCH_;
T.BudgetLines='budgetId:ref(Budgets),category,allocated:number,owner:ref(Staff),priority:sel(Essential|Important|Nice to have),description,justification';
T.Technicians='name,email,phone,team:sel(IT Support|Electrical|Facilities|Security),department,office,skills,schoolsSupported,active:sel(Yes|No),'+SCH_;
T.SlaPolicies='tier:sel(Gold|Silver|Bronze),responseMins:number,resolutionMins:number,description,hours,penalty,creditPercent,escalation,notes';
T.Training='staffId:ref(Staff),course,provider,category:sel(INSET|Subject content|Leadership|Safety and first aid|ICT|Team building|Other),date:date,hours:number,fundedBy:sel(Department|School|Self|Sponsor),status:sel(Planned|Completed),venue,facilitator,'+SCH_;

/* ---------- helpers ---------- */
function dKV(l,v){return v===''||v==null?'':'<div style="margin:4px 0"><span class="note">'+esc(l)+'</span><br>'+(typeof v==='object'?v.html:esc(v))+'</div>'}
function dSec(t,b){return b?'<div class="sec"><h4>'+esc(t)+'</h4>'+b+'</div>':''}
function dH(h){return{html:h}}
function dPill(t,c){return t?'<span class="pill '+(c||'')+'">'+esc(t)+'</span>':''}
function dDays(d){if(!d)return'';var n=Math.round((new Date(zD(d))-new Date(today()))/864e5);return n===0?'today':n>0?'in '+n+' day'+(n===1?'':'s'):Math.abs(n)+' day'+(n===-1?'':'s')+' ago'}
function dLines(t){return String(t||'').split('|').map(function(x){return x.trim()}).filter(Boolean)}
function dTimeline(t){var L=dLines(t);return L.length?'<div>'+L.map(function(x){var m=/^(\d{1,2}[:h]\d{2})\s+(.*)$/.exec(x);return'<div style="display:flex;gap:10px;margin:5px 0"><b style="min-width:52px;color:var(--ac)">'+(m?esc(m[1]):'')+'</b><span>'+esc(m?m[2]:x)+'</span></div>'}).join('')+'</div>':''}
function dList(t){var L=String(t||'').split(/[;|]|\.\s+/).map(function(x){return x.trim()}).filter(Boolean);return L.length?'<ul style="margin:4px 0 4px 18px;padding:0">'+L.map(function(x){return'<li>'+esc(x)+'</li>'}).join('')+'</ul>':''}
function dWeekday(d){return['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date(zD(d)+'T00:00:00').getDay()]}
function dTbl(head,rows){return rows.length?'<div class="tw"><table class="nopad"><thead><tr>'+head.map(function(h){return'<th>'+h+'</th>'}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return'<tr>'+r.map(function(c){return'<td style="white-space:normal">'+c+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>':''}

/* =====================================================================
   CHART ENGINE (SVG) and CHART MODAL
   ===================================================================== */
var XPAL=['#1f5fbf','#5b9bff','#16233b','#8fb3e8','#c0392b','#3b7ddb','#6b7a99','#2a9d8f'];
function xNice(v){if(v<=0)return 1;var p=Math.pow(10,Math.floor(Math.log(v)/Math.LN10)),f=v/p,n=f<=1?1:f<=2?2:f<=5?5:10;return n*p}
function xFmt(v,u){v=Number(v)||0;if(u==='%')return(Math.round(v*10)/10)+'%';if(u==='R')return'R'+Math.round(v).toLocaleString();return(Math.round(v*10)/10).toLocaleString()}
function xLegend(sp){return sp.series.length>1||sp.type==='donut'?'<div style="display:flex;flex-wrap:wrap;gap:10px;font-size:12px;margin:4px 0">'+(sp.type==='donut'?sp.labels.map(function(l,i){return'<span><span style="display:inline-block;width:10px;height:10px;background:'+XPAL[i%XPAL.length]+';margin-right:4px"></span>'+esc(l)+'</span>'}):sp.series.map(function(s,i){return'<span><span style="display:inline-block;width:10px;height:10px;background:'+(s.color||XPAL[i%XPAL.length])+';margin-right:4px"></span>'+esc(s.name)+'</span>'})).join('')+'</div>':''}
function xSvg(sp){
 var n=sp.labels.length,u=sp.unit||'';
 if(!n)return'<div class="note">No data to draw.</div>';
 if(sp.type==='donut'){
  var vals=sp.series[0].values,tot=vals.reduce(function(a,b){return a+(Number(b)||0)},0),cx=110,cy=100,r=80,ir=48,a0=-Math.PI/2,p='';
  if(!tot)return'<div class="note">No data to draw.</div>';
  vals.forEach(function(v,i){v=Number(v)||0;if(!v)return;var a1=a0+2*Math.PI*v/tot,big=a1-a0>Math.PI?1:0,pt=function(a,rr){return(cx+rr*Math.cos(a)).toFixed(1)+' '+(cy+rr*Math.sin(a)).toFixed(1)};
   if(v===tot){p+='<circle cx="'+cx+'" cy="'+cy+'" r="'+((r+ir)/2)+'" fill="none" stroke="'+XPAL[i%XPAL.length]+'" stroke-width="'+(r-ir)+'"/>'}
   else p+='<path d="M'+pt(a0,r)+' A'+r+' '+r+' 0 '+big+' 1 '+pt(a1,r)+' L'+pt(a1,ir)+' A'+ir+' '+ir+' 0 '+big+' 0 '+pt(a0,ir)+' Z" fill="'+XPAL[i%XPAL.length]+'"/>';a0=a1});
  return'<div style="color:var(--tx)"><svg viewBox="0 0 220 200" width="100%" style="max-width:300px"><g>'+p+'</g><text x="'+cx+'" y="'+(cy+5)+'" text-anchor="middle" style="fill:currentColor;font-size:20px;font-weight:bold">'+esc(xFmt(tot,u))+'</text></svg></div>'+xLegend(sp)}
 var W=340,H=sp.height||230,L=44,R=8,T=16,B=n>6?62:34,pw=W-L-R,ph=H-T-B,stack=sp.type==='stack',ns=sp.series.length,mx=0;
 for(var i=0;i<n;i++){var s=0;sp.series.forEach(function(se){var v=Number(se.values[i])||0;if(stack)s+=v;else if(v>mx)mx=v});if(stack&&s>mx)mx=s}
 mx=sp.max||xNice(mx);var g='',y=function(v){return T+ph-ph*v/mx};
 for(var k=0;k<=4;k++){var gv=mx*k/4;g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y(gv)+'" y2="'+y(gv)+'" stroke="var(--bd)" stroke-width="0.6"/><text x="'+(L-4)+'" y="'+(y(gv)+3)+'" text-anchor="end" style="fill:currentColor;font-size:9px">'+esc(xFmt(gv,u).replace(/\.0+$/,''))+'</text>'}
 var gw=pw/n;
 if(sp.type==='line'){sp.series.forEach(function(se,si){var col=se.color||XPAL[si%XPAL.length],pts=se.values.map(function(v,i){return[L+gw*(i+.5),y(Number(v)||0)]});g+='<polyline fill="none" stroke="'+col+'" stroke-width="2" points="'+pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' ')+'"/>'+pts.map(function(p){return'<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="3" fill="'+col+'"/>'}).join('')})}
 else{for(var i2=0;i2<n;i2++){var base=0;sp.series.forEach(function(se,si){var v=Number(se.values[i2])||0,col=se.color||XPAL[si%XPAL.length],bw,x,h=ph*v/mx;
   if(stack){bw=gw*.62;x=L+gw*i2+(gw-bw)/2;g+='<rect x="'+x.toFixed(1)+'" y="'+(y(base+v)).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+h.toFixed(1)+'" fill="'+col+'"/>';base+=v}
   else{bw=gw*.78/ns;x=L+gw*i2+gw*.11+bw*si;g+='<rect x="'+x.toFixed(1)+'" y="'+(y(v)).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+h.toFixed(1)+'" fill="'+col+'"/>';if(n<=10&&ns===1&&v)g+='<text x="'+(x+bw/2).toFixed(1)+'" y="'+(y(v)-3).toFixed(1)+'" text-anchor="middle" style="fill:currentColor;font-size:8.5px">'+esc(xFmt(v,u))+'</text>'}})}}
 for(var i3=0;i3<n;i3++){var lx=L+gw*(i3+.5),lb=String(sp.labels[i3]);if(lb.length>12)lb=lb.slice(0,11)+'.';g+=n>6?'<text transform="translate('+lx.toFixed(1)+','+(T+ph+10)+') rotate(-40)" text-anchor="end" style="fill:currentColor;font-size:9px">'+esc(lb)+'</text>':'<text x="'+lx.toFixed(1)+'" y="'+(T+ph+14)+'" text-anchor="middle" style="fill:currentColor;font-size:9.5px">'+esc(lb)+'</text>'}
 return'<div style="color:var(--tx)"><svg viewBox="0 0 '+W+' '+H+'" width="100%" style="max-width:560px">'+g+'</svg></div>'+xLegend(sp)}
function xChartTable(sp){var u=sp.unit||'';return'<div class="tw"><table class="nopad"><thead><tr><th>'+esc(sp.cat||'')+'</th>'+sp.series.map(function(s){return'<th>'+esc(s.name)+'</th>'}).join('')+'</tr></thead><tbody>'+sp.labels.map(function(l,i){return'<tr><td>'+esc(l)+'</td>'+sp.series.map(function(s){return'<td>'+esc(xFmt(s.values[i],u))+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>'}
(function(){
 var st=document.createElement('style');
 st.textContent='.ovl{position:fixed;inset:0;background:var(--bg);display:none;flex-direction:column;z-index:17}.ovl .lph{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:8px;background:var(--hd);color:#fff}.ovl .lph b{flex:1;min-width:120px}.ovl .lph button{background:none;border:1px solid #ffffff66;color:#fff;border-radius:6px;padding:5px 9px}.ovl .ovb{flex:1;overflow:auto;padding:12px}@media print{.ovl{position:static!important;background:#fff!important;color:#000!important}.ovl .lph{display:none!important}body.ppo main{display:none!important}}';
 document.head.appendChild(st);
 var mk=function(id,prefix){var d=document.createElement('div');d.id=id;d.className='ovl';d.innerHTML='<div class="lph"><b id="'+prefix+'t"></b><span id="'+prefix+'x"></span><button onclick="xOvPrint(\''+id+'\')">Print</button><button onclick="xOvClose(\''+id+'\')">Close</button></div><div class="ovb" id="'+prefix+'b"></div>';document.body.appendChild(d)};
 mk('cm','cm');mk('dm','dm')})();
function xOvClose(id){document.getElementById(id).style.display='none'}
function xOvPrint(id){document.body.classList.add('ppo');window.print();setTimeout(function(){document.body.classList.remove('ppo')},800)}
var XCM={charts:[],i:0};
function xGraphModal(title,charts){
 XCM={charts:charts,i:0};document.getElementById('cmt').textContent=title;document.getElementById('cm').style.display='flex';xGraphDraw()}
function xGraphPick(i){XCM.i=i;xGraphDraw()}
function xGraphDraw(){
 var c=XCM.charts[XCM.i];if(!c)return;
 document.getElementById('cmx').innerHTML='';
 document.getElementById('cmb').innerHTML=(XCM.charts.length>1?'<div class="bar">'+XCM.charts.map(function(x,i){return'<button class="'+(i===XCM.i?'p':'s')+'" onclick="xGraphPick('+i+')">'+esc(x.name)+'</button>'}).join('')+'</div>':'')+'<h3 style="margin:6px 0">'+esc(c.name)+'</h3>'+(c.note?'<div class="note">'+esc(c.note)+'</div>':'')+xSvg(c.spec)+'<h4>Details</h4>'+xChartTable(c.spec)}

/* graph buttons on screens */
var XGRAPH={};
function xGraphBtn(name){
 var bar=document.querySelector('#main .bar');if(!XGRAPH[name]||document.querySelector('#main .xgb'))return;
 var b='<button class="s noprint xgb" onclick="xGraphOpen(\''+name.replace(/'/g,"\\'")+'\')">Graphs</button>';
 if(bar)bar.insertAdjacentHTML('beforeend',b);else{var h=document.querySelector('#main h2');if(h)h.insertAdjacentHTML('afterend','<div class="bar">'+b+'</div>')}}
async function xGraphOpen(name){
 try{toast('Preparing graphs...');var g=await XGRAPH[name]();if(!g||!g.charts.length)return toast('Nothing to graph yet');xGraphModal(g.title,g.charts)}catch(e){toast(e.message)}}
var _go9=go;
go=function(n){
 if(XGRAPH[n]&&XFE[n]&&!XFE[n].__g){var f=XFE[n],w=async function(){await f.apply(this,arguments);xGraphBtn(n)};w.__g=1;XFE[n]=w}
 return _go9(n)};

/* =====================================================================
   MORE INFO MODALS
   ===================================================================== */
var XDET={};
async function xDetail(t,id){
 var d=XDET[t];try{await xLoadAll(d.need||[]);var row=(DB[t]||[]).filter(function(r){return r.id===id})[0];if(!row)return toast('Record not found');
  var html=await d.body(row);document.getElementById('dmt').textContent=d.title(row);
  document.getElementById('dmx').innerHTML=d.graph?'<button onclick="xDetailGraph(\''+t+'\',\''+id+'\')">Graphs</button>':'';
  document.getElementById('dmb').innerHTML=html;document.getElementById('dm').style.display='flex'}catch(e){toast(e.message)}}
async function xDetailGraph(t,id){try{var row=DB[t].filter(function(r){return r.id===id})[0],g=await XDET[t].graph(row);xGraphModal(g.title,g.charts)}catch(e){toast(e.message)}}
var _grid9=grid;
grid=async function(t){
 await _grid9(t);
 if(XDET[t]){var tb=document.getElementById('tb');if(tb){
  var add=function(){[].forEach.call(tb.querySelectorAll('tr'),function(tr){if(tr.querySelector('.mbtn'))return;var b=tr.querySelector('button[onclick^="openForm("]');if(!b)return;var m=/openForm\('[^']+','([^']+)'\)/.exec(b.getAttribute('onclick'));if(m)b.insertAdjacentHTML('beforebegin','<button class="s mbtn" onclick="xDetail(\''+t+'\',\''+m[1]+'\')">More info</button> ')})};
  add();new MutationObserver(add).observe(tb,{childList:true})}}
 xGraphBtn(t)};

/* ----- events: year plan and calendar ----- */
function evBody(r,isPlan){
 var end=r.endDate&&zD(r.endDate)!==zD(r.date)?' to '+zD(r.endDate):'';
 return'<div>'+dPill(r.type)+(isPlan?dPill('Term '+r.term)+dPill('Grade '+r.grade):dPill(r.audience))+dPill(dDays(r.date))+'</div>'+
  dSec('When and where',dKV('Date',dWeekday(r.date)+' '+zD(r.date)+end)+dKV('Venue',r.venue)+dKV('Organiser',r.organiser)+dKV('Who attends',r.audience)+dKV('Notes',r.notes))+
  dSec('Programme for the day',dTimeline(r.details)||'<div class="note">No programme added yet. Edit the event and type the day\'s schedule in Details, with items separated by | for example: 07:45 School starts | 08:00 Assembly | 08:15 First period.</div>')}
XDET.YearPlan={need:['YearPlan'],title:function(r){return r.title},body:function(r){return evBody(r,true)}};
XDET.Calendar={need:['Calendar'],title:function(r){return r.title},body:function(r){return evBody(r,false)}};

/* ----- interviews ----- */
XDET.Interviews={need:['Interviews','Learners','Classes','Staff','Incidents','Detentions'],title:function(r){return(r.type||'Interview')+': '+lab('Learners',r.learnerId)},
 body:function(r){
  var l=DB.Learners.filter(function(x){return x.id===r.learnerId})[0],from=new Date(zD(r.date));from.setDate(from.getDate()-90);var f=from.toISOString().slice(0,10);
  var inc=DB.Incidents.filter(function(i){return i.learnerId===r.learnerId&&zD(i.date)>=f}),det=DB.Detentions.filter(function(i){return i.learnerId===r.learnerId&&zD(i.date)>=f});
  return'<div>'+dPill(r.type)+dPill(r.status||'Open',(r.status==='Closed'?'g':'r'))+(r.confidential==='Yes'?dPill('Confidential','r'):'')+'</div>'+
   dSec('Learner',dKV('Name',l?xName(l):lab('Learners',r.learnerId))+dKV('Class',l?lab('Classes',l.classId)+' (Grade '+l.grade+')':'')+(l?'<button class="s" onclick="xOvClose(\'dm\');yProf(\''+l.id+'\')">Open learner profile</button>':''))+
   dSec('The meeting',dKV('Date',dWeekday(r.date)+' '+zD(r.date))+dKV('Conducted by',lab('Staff',r.conductedBy)||r.conductedBy)+dKV('Where',r.location)+dKV('Who was there',r.attendees)+dKV('Witnesses',r.witnesses)+dKV('Duration',r.duration))+
   dSec('What happened',dKV('Incident or reason',r.incident)+dKV('What was said',r.remarks))+dSec('Outcome and actions',dKV('Outcome',r.outcome)+dKV('Actions agreed',r.actions)+dKV('Follow-up',(r.followUp||'')+(r.followUpDate?' (due '+zD(r.followUpDate)+', '+dDays(r.followUpDate)+')':'')))+
   dSec('Related records in the last 90 days',(inc.length||det.length)?dList(inc.map(function(i){return zD(i.date)+' incident: '+i.type+' ('+i.action+')'}).concat(det.map(function(d){return zD(d.date)+' detention: '+d.reason})).join('|')):'<div class="note">None</div>')}};

/* ----- timetable exclusions ----- */
XDET.TimetableExclusions={need:['TimetableExclusions','Staff','Classes','Subjects','Timetable','Learners','Homework','Substitutions'],title:function(r){return r.staffId?'Away: '+lab('Staff',r.staffId):'Class exclusion: '+lab('Classes',r.classId)},
 body:function(r){
  var tt=DB.Timetable.filter(function(x){return r.staffId&&x.teacherId===r.staffId&&x.day===r.day&&String(x.period)===String(r.period)})[0],cid=(tt&&tt.classId)||r.classId,cls=DB.Classes.filter(function(c){return c.id===cid})[0];
  var n=DB.Learners.filter(function(l){return l.classId===cid&&l.status!=='Left'}).length,td=today();
  var hw=DB.Homework.filter(function(h){return h.classId===cid&&zD(h.due)>=td}).sort(function(a,b){return zD(a.due)<zD(b.due)?-1:1});
  var subs=DB.Substitutions.filter(function(s){return(r.staffId?s.absentTeacherId===r.staffId:s.classId===cid)&&(!r.fromDate||zD(s.date)>=zD(r.fromDate))&&(!r.toDate||zD(s.date)<=zD(r.toDate))});
  return'<div>'+dPill(r.reasonType||'Exclusion')+dPill(r.day+(r.period?' period '+r.period:' all periods'))+'</div>'+
   dSec(r.staffId?'The teacher':'The class',dKV('Who',r.staffId?lab('Staff',r.staffId):lab('Classes',r.classId))+dKV('Reason',r.reason)+dKV('Leaving',r.fromDate?zD(r.fromDate)+' ('+dDays(r.fromDate)+')':'')+dKV('Until',r.toDate?zD(r.toDate):'')+dKV('Coming back',r.returnDate?zD(r.returnDate)+' ('+dDays(r.returnDate)+')':'Not set')+dKV('Notes',r.notes))+
   dSec('Who is filling in',dKV('Cover teacher',r.coverStaffId?lab('Staff',r.coverStaffId):'Not set')+(subs.length?dList(subs.slice(0,8).map(function(s){return zD(s.date)+' period '+s.period+': '+lab('Staff',s.substituteId)+' covers '+lab('Subjects',s.subjectId)}).join('|')):''))+
   dSec('The class affected',dKV('Class',cls?cls.name+' (Grade '+cls.grade+')':'')+dKV('Subject',tt?lab('Subjects',tt.subjectId):'')+dKV('Learners in the class',n)+dKV('What must be taught next',r.nextLesson))+
   dSec('Homework for this class',hw.length?dTbl(['Homework','Subject','Due'],hw.slice(0,6).map(function(h){return[esc(h.type+': '+h.title),esc(lab('Subjects',h.subjectId)),zD(h.due)]})):'<div class="note">No homework due.</div>')}};

/* ----- tasks, tests, assignments, projects ----- */
XDET.Tasks={need:['Tasks','Classes','Subjects','Learners','Marks'],title:function(r){return r.title+' ('+lab('Subjects',r.subjectId)+')'},
 body:function(r){
  var ms=DB.Marks.filter(function(m){return m.taskId===r.id&&m.mark!==''}),size=DB.Learners.filter(function(l){return l.classId===r.classId&&l.status!=='Left'}).length,tot=Number(r.totalMark)||0,avg=ms.length&&tot?xAvg(ms.map(function(m){return 100*Number(m.mark)/tot})):null;
  return'<div>'+dPill(r.taskType||'Task')+dPill('Term '+r.term)+dPill(lab('Classes',r.classId))+dPill(dDays(r.date))+(String(r.inSBA)==='true'?dPill('Counts for SBA','g'):'')+'</div>'+
   dSec('The assessment',dKV('Date',r.date?dWeekday(r.date)+' '+zD(r.date):'')+dKV('Venue',r.venue)+dKV('Duration',r.duration)+dKV('Total marks',r.totalMark)+dKV('Weight in the term',r.termWeight?r.termWeight+'%':'')+dKV('Weight in the SBA year mark',r.sbaWeight?r.sbaWeight+'%':''))+
   dSec('What is covered',dList(r.topics)||'<div class="note">No topics added yet.</div>')+dSec('What to study',dKV('Revise',r.study)+dKV('Resources',r.resources))+dSec('Instructions',dKV('Bring and rules',r.instructions))+
   dSec('Marks',ms.length?dKV('Captured',ms.length+' of '+size+' learners')+dKV('Class average',avg===null?'':xFmt(avg,'%')):'<div class="note">No marks captured yet.</div>')}};

/* ----- feeding menu with nutrition facts ----- */
XDET.FeedingMenu={need:['FeedingMenu','FeedingLog','Learners'],title:function(r){return r.day+': '+r.dish},
 body:function(r){
  var nf=[['Energy',r.calories?r.calories+' kcal':''],['Total fat',r.totalFat],['Saturated fat',r.satFat],['Total sugar',r.totalSugar],['Carbohydrates',r.carbs],['Dietary fibre',r.fibre],['Protein',r.protein],['Sodium',r.sodium]].filter(function(x){return x[1]}),
   fed=xAvg(DB.FeedingLog.map(function(x){return Number(x.learnersFed)||0}).filter(Boolean)),cost=Number(String(r.costPerServing).replace(/[^\d.]/g,''))||0;
  return'<div>'+dPill(r.diet)+dPill(r.frequency)+(r.allergens&&r.allergens!=='None'?dPill('Contains: '+r.allergens,'r'):dPill('No major allergens','g'))+'</div>'+
   dSec('The meal',dKV('Ingredients',r.ingredients)+dKV('Brand',r.brand)+dKV('Supplier',r.supplier)+dKV('Serving size',r.servingSize)+dKV('Cost per serving',r.costPerServing)+(fed&&cost?dKV('Estimated cost for a day',zR(cost*fed)+' for about '+Math.round(fed)+' learners'):''))+
   dSec('How it is prepared',dList(r.preparation)||'<div class="note">No preparation steps added.</div>')+
   dSec('Nutrition facts (per serving)',nf.length?'<table class="nopad" style="max-width:340px"><tbody>'+nf.map(function(x){return'<tr><td><b>'+x[0]+'</b></td><td>'+esc(x[1])+'</td></tr>'}).join('')+'</tbody></table>':'<div class="note">No nutrition values added.</div>')}};

/* ----- vehicles: logistics and assets ----- */
function vehBlock(a){
 if(!a)return'<div class="note">No asset is linked to this record.</div>';
 var odo=Number(a.odometer)||0,last=Number(a.lastServiceKm)||0,iv=Number(String(a.serviceInterval).replace(/\D/g,''))||0,next=iv&&/^\d+$/.test(String(a.serviceInterval).trim())?last+iv:null,left=next!==null?next-odo:null;
 return dKV('Asset',a.name+(a.registration?' ('+a.registration+')':''))+dKV('Make and model',[a.make,a.model].filter(Boolean).join(' '))+dKV('Year',a.year)+dKV('Type',a.vehicleType)+dKV('Engine capacity',a.engineCc?a.engineCc+' cc':'')+dKV('Fuel',a.fuelType)+dKV('Tyres',a.tyres)+dKV('Odometer',odo?odo.toLocaleString()+' km':'')+dKV('Last service at',last?last.toLocaleString()+' km':'')+dKV('Service interval',a.serviceInterval)+
  (left!==null?dKV('Next service',next.toLocaleString()+' km ('+(left>=0?left.toLocaleString()+' km to go':'overdue by '+Math.abs(left).toLocaleString()+' km')+')'):'')+dKV('Condition',a.condition)+dKV('Location',a.location)}
XDET.Logistics={need:['Logistics','Assets','Staff','BudgetLines'],title:function(r){return r.type+': '+lab('Assets',r.assetId)},
 body:function(r){
  var a=DB.Assets.filter(function(x){return x.id===r.assetId})[0],hist=DB.Logistics.filter(function(x){return x.assetId===r.assetId});
  return'<div>'+dPill(r.type)+dPill(dDays(r.date))+'</div>'+dSec('The job',dKV('Date',zD(r.date))+dKV('From',r.fromLocation)+dKV('To',r.toLocation)+dKV('Handled by',lab('Staff',r.handledBy))+dKV('Cost',r.cost?zR(r.cost):'')+dKV('Paid from',lab('BudgetLines',r.budgetLineId))+dKV('Notes',r.notes))+dSec('Vehicle or equipment',vehBlock(a))+dSec('History of this asset',dKV('Jobs recorded',hist.length)+dKV('Total cost',zR(aSum(hist,'cost'))))}};
XDET.Assets={need:['Assets','Logistics'],title:function(r){return r.name},body:function(r){var h=DB.Logistics.filter(function(x){return x.assetId===r.id});return dSec('Details',vehBlock(r)+dKV('Purchased',zD(r.purchaseDate))+dKV('Cost',r.cost?zR(r.cost):'')+dKV('Serial number',r.serialNo))+dSec('Jobs and trips',h.length?dTbl(['Date','Type','Route','Cost'],h.map(function(x){return[zD(x.date),esc(x.type),esc(x.fromLocation+' to '+x.toLocation),zR(x.cost)]})):'<div class="note">None recorded.</div>')}};

/* ----- SLA policies ----- */
XDET.SlaPolicies={need:['SlaPolicies','Tickets'],title:function(r){return r.tier+' service level'},
 body:function(r){
  var T2=DB.Tickets.filter(function(t){return t.tier===r.tier}),done=T2.filter(function(t){return t.resolvedAt}),met=done.filter(function(t){var a=sdDate(t.raisedAt),b=sdDate(t.resolvedAt);return a&&b&&(b-a)/60000<=Number(r.resolutionMins)}).length;
  return'<div>'+sdTier(r.tier)+dPill(r.hours)+'</div>'+dSec('Targets',dKV('First response within',sdMins(Number(r.responseMins)))+dKV('Fixed within',sdMins(Number(r.resolutionMins)))+dKV('Support hours',r.hours)+dKV('Escalation',r.escalation)+dKV('Used for',r.description)+dKV('Notes',r.notes))+
   dSec('Penalties and service credits',dKV('Summary',r.creditPercent)+(dList(r.penalty)||'<div class="note">No penalties recorded. Add them in the Penalty field, separated by |.</div>'))+
   dSec('How this tier is performing',dKV('Calls',T2.length)+dKV('Resolved',done.length)+dKV('Resolved within target',done.length?Math.round(100*met/done.length)+'%':''))}};

/* ----- budgets and budget lines ----- */
function bdSpent(){var o={};DB.Expenses.forEach(function(e){o[e.budgetLineId]=(o[e.budgetLineId]||0)+(Number(e.amount)||0)});return o}
XDET.Budgets={need:['Budgets','BudgetLines','Expenses','Staff'],title:function(r){return r.name+' '+r.year},
 body:function(r){
  var L=DB.BudgetLines.filter(function(l){return l.budgetId===r.id}),sp=bdSpent(),al=aSum(L,'allocated'),spt=L.reduce(function(s,l){return s+(sp[l.id]||0)},0);
  var spec={type:'bar',unit:'R',cat:'Budget line',labels:L.map(function(l){return l.category}),series:[{name:'Budget',values:L.map(function(l){return Number(l.allocated)||0})},{name:'Spent',values:L.map(function(l){return sp[l.id]||0})}]};
  return'<div>'+dPill(r.status||'Approved','g')+dPill(r.year)+'</div>'+dSec('The budget',dKV('Total budget',zR(r.total))+dKV('Allocated to lines',zR(al)+(Number(r.total)&&al!==Number(r.total)?' (unallocated '+zR(Number(r.total)-al)+')':''))+dKV('Spent so far',zR(spt)+' ('+(Number(r.total)?Math.round(100*spt/Number(r.total)):0)+'% of the total)')+dKV('Funding source',r.fundingSource)+dKV('Requested by',lab('Staff',r.requestedBy)+(r.requestedDate?' on '+zD(r.requestedDate):''))+dKV('Approved by',lab('Staff',r.approvedBy)+(r.approvedDate?' on '+zD(r.approvedDate):''))+dKV('Notes',r.notes))+
   dSec('Budget lines',dTbl(['Line','Owner','Budget','Spent','Left','Used'],L.map(function(l){var s=sp[l.id]||0,a=Number(l.allocated)||0;return[esc(l.category),esc(lab('Staff',l.owner)),zR(a),zR(s),zR(a-s),a?Math.round(100*s/a)+'%':'-']})))+dSec('Budget against spending',xSvg(spec))},
 graph:function(r){var L=DB.BudgetLines.filter(function(l){return l.budgetId===r.id}),sp=bdSpent();return{title:r.name+' '+r.year,charts:[{name:'Budget and spending',spec:{type:'bar',unit:'R',cat:'Line',labels:L.map(function(l){return l.category}),series:[{name:'Budget',values:L.map(function(l){return Number(l.allocated)||0})},{name:'Spent',values:L.map(function(l){return sp[l.id]||0})}]}},{name:'Percentage used',spec:{type:'bar',unit:'%',cat:'Line',labels:L.map(function(l){return l.category}),series:[{name:'Used',values:L.map(function(l){var a=Number(l.allocated)||0;return a?100*(sp[l.id]||0)/a:0})}]}}]}}};
XDET.BudgetLines={need:['BudgetLines','Budgets','Expenses','Staff'],title:function(r){return r.category},
 body:function(r){
  var b=DB.Budgets.filter(function(x){return x.id===r.budgetId})[0],y=Number(b&&b.year)||Number(xYear()),E=DB.Expenses.filter(function(e){return e.budgetLineId===r.id}),a=Number(r.allocated)||0,s=aSum(E,'amount'),m1=[],m2=[];
  for(var i=0;i<12;i++){m1.push(aSum(E.filter(function(e){return Number(zD(e.date).slice(0,4))===y&&Number(zD(e.date).slice(5,7))-1===i}),'amount'));m2.push(aSum(E.filter(function(e){return Number(zD(e.date).slice(0,4))===y-1&&Number(zD(e.date).slice(5,7))-1===i}),'amount'))}
  var spec={type:'line',unit:'R',cat:'Month',labels:ZMON.map(function(m){return m.slice(0,3)}),series:[{name:String(y),values:m1},{name:String(y-1),values:m2}]};
  return'<div>'+dPill(r.priority)+dPill(b?b.name+' '+b.year:'')+'</div>'+dSec('The line',dKV('Owner',lab('Staff',r.owner))+dKV('What it covers',r.description)+dKV('Why it is needed',r.justification))+dSec('Money',dKV('Budget',zR(a))+dKV('Spent',zR(s))+dKV('Left',zR(a-s))+dKV('Used',a?Math.round(100*s/a)+'%':''))+dSec('Spending by month',xSvg(spec))+dSec('Expenses',dTbl(['Date','Supplier','Description','Invoice','Amount'],E.sort(function(p,q){return zD(p.date)<zD(q.date)?-1:1}).map(function(e){return[zD(e.date),esc(e.supplier),esc(e.description),esc(e.invoiceNo),zR(e.amount)]})))},
 graph:function(r){var E=DB.Expenses.filter(function(e){return e.budgetLineId===r.id}),b=DB.Budgets.filter(function(x){return x.id===r.budgetId})[0],y=Number(b&&b.year)||Number(xYear()),m1=[],m2=[];for(var i=0;i<12;i++){m1.push(aSum(E.filter(function(e){return Number(zD(e.date).slice(0,4))===y&&Number(zD(e.date).slice(5,7))-1===i}),'amount'));m2.push(aSum(E.filter(function(e){return Number(zD(e.date).slice(0,4))===y-1&&Number(zD(e.date).slice(5,7))-1===i}),'amount'))}return{title:r.category,charts:[{name:'This year and last year',spec:{type:'bar',unit:'R',cat:'Month',labels:ZMON.map(function(m){return m.slice(0,3)}),series:[{name:String(y-1),values:m2},{name:String(y),values:m1}]}}]}}};

/* ----- leave: balances ----- */
function lvBalances(sid,year){
 return(DB.LeaveTypes||[]).map(function(t){
  var b=(DB.LeaveBalances||[]).filter(function(x){return x.staffId===sid&&x.typeId===t.id&&String(x.year)===String(year)})[0],ent=b&&b.entitled!==''&&b.entitled!=null?Number(b.entitled):(Number(t.daysPerYear)||0);
  var rq=(DB.LeaveRequests||[]).filter(function(r){return r.staffId===sid&&r.typeId===t.id&&zD(r.from).slice(0,4)===String(year)}),tk=aSum(rq.filter(function(r){return r.status==='Approved'}),'days'),pd=aSum(rq.filter(function(r){return r.status==='Pending'}),'days');
  return{type:t.name,entitled:ent,taken:tk,pending:pd,balance:ent-tk}})}
XDET.LeaveRequests={need:['LeaveRequests','LeaveTypes','LeaveBalances','Staff'],title:function(r){return lab('Staff',r.staffId)+': '+lab('LeaveTypes',r.typeId)},
 body:function(r){
  var y=zD(r.from).slice(0,4)||xYear(),B=lvBalances(r.staffId,y),spec={type:'bar',cat:'Leave type',labels:B.map(function(b){return b.type}),series:[{name:'Entitled',values:B.map(function(b){return b.entitled})},{name:'Taken',values:B.map(function(b){return b.taken})},{name:'Balance',values:B.map(function(b){return Math.max(0,b.balance)})}]};
  var mine=B.filter(function(b){return b.type===lab('LeaveTypes',r.typeId)})[0];
  return'<div>'+dPill(r.status,r.status==='Approved'?'g':r.status==='Declined'?'r':'')+'</div>'+dSec('The request',dKV('Staff member',lab('Staff',r.staffId))+dKV('Leave type',lab('LeaveTypes',r.typeId))+dKV('From',zD(r.from))+dKV('To',zD(r.to))+dKV('Days',r.days)+dKV('Reason',r.reason)+dKV('Decided by',lab('Staff',r.approvedBy)||r.approvedBy)+(mine?dKV('Balance after this request',(r.status==='Pending'?mine.balance-Number(r.days||0):mine.balance)+' days of '+mine.entitled):''))+
   dSec('Leave balances for '+y,dTbl(['Leave type','Entitled','Taken','Pending','Balance'],B.map(function(b){return[esc(b.type),b.entitled,b.taken,b.pending,'<b'+(b.balance<=2?' style="color:var(--er)"':'')+'>'+b.balance+'</b>']})))+dSec('Chart',xSvg(spec))}};

/* ----- technicians ----- */
XDET.Technicians={need:['Technicians','Tickets'],title:function(r){return r.name},
 body:function(r){var mine=DB.Tickets.filter(function(t){return t.assignedTo===r.id||(r.email&&t.assignedEmail===r.email)}),open=mine.filter(sdOpenT);
  return'<div>'+dPill(r.team)+dPill(r.active==='No'?'Inactive':'Active',r.active==='No'?'r':'g')+'</div>'+dSec('Team',dKV('Department',r.department)+dKV('Office',r.office)+dKV('Phone',r.phone)+dKV('Email',r.email)+dKV('Skills',r.skills))+dSec('Schools supported',dList(String(r.schoolsSupported||'').replace(/,/g,';'))||'<div class="note">All schools</div>')+dSec('Workload',dKV('Open calls',open.length)+dKV('All calls handled',mine.length)+(open.length?dList(open.map(function(t){return t.number+': '+t.title}).join('|')):''))}};
if(typeof buildNav==='function'&&document.getElementById('app')&&document.getElementById('app').style.display==='block')buildNav();
loadScript('features10.js').catch(function(){toast('Could not load features10.js')});
