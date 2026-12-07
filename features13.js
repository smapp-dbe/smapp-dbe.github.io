/* SM App: School Profile ratios (learners per teacher and per class, by grade and for the school),
   district context from the master list, and graphs. */

var SPD={};
function spRatio(a,b){return b?Math.round(a/b*10)/10:null}
var _spd13=schProfDraw;
schProfDraw=async function(){
 await _spd13();
 try{
  var sel=document.getElementById('sp1'),box=document.getElementById('spx');if(!sel||!box)return;
  var id=sel.value,s=DB.Schools.filter(function(x){return x.id===id})[0];if(!s)return;
  var L=[],St=[],C=[],CSub=[];
  try{L=await api('list',{table:'Learners',schoolId:id});St=await api('list',{table:'Staff',schoolId:id});C=await api('list',{table:'Classes',schoolId:id});CSub=await api('list',{table:'ClassSubjects'})}catch(e){}
  var act=L.filter(function(l){return l.status!=='Left'}),yr=Math.max.apply(null,C.map(function(c){return Number(c.year)||0}).concat([0])),
   cl=C.filter(function(c){return(Number(c.year)||yr)>=yr}),cid={};cl.forEach(function(c){cid[c.id]=c});
  var teach=St.filter(function(x){return x.status!=='Inactive'&&/teacher|hod|deputy|principal/i.test(x.post)});
  var grades=Object.keys(cl.reduce(function(m,c){m[c.grade]=1;return m},{})).sort(function(a,b){return a-b});
  var rows=grades.map(function(g){
   var cs=cl.filter(function(c){return String(c.grade)===g}),ids={};cs.forEach(function(c){ids[c.id]=1});
   var n=act.filter(function(l){return ids[l.classId]}).length,t={};
   cs.forEach(function(c){if(c.teacherId)t[c.teacherId]=1});CSub.forEach(function(x){if(ids[x.classId]&&x.teacherId)t[x.teacherId]=1});
   var tn=Object.keys(t).length;
   return{grade:g,classes:cs.length,learners:n,teachers:tn,perClass:spRatio(n,cs.length),perTeacher:spRatio(n,tn)}});
  var sch={learners:act.length,teachers:teach.length,classes:cl.length,perTeacher:spRatio(act.length,teach.length),perClass:spRatio(act.length,cl.length)};
  SPD={id:id,s:s,rows:rows,sch:sch,boys:act.filter(function(l){return l.gender!=='Female'}).length};
  var f=function(v){return v===null?'-':String(v)},warn=function(v,max){return v!==null&&v>max?' style="border-left:3px solid #c0392b"':''};
  box.insertAdjacentHTML('beforeend',
   '<div class="sec"><h4>Ratios</h4><div class="stats">'+
   '<div class="stat"'+warn(sch.perTeacher,35)+'><b>'+f(sch.perTeacher)+'</b>Learners per teacher</div>'+
   '<div class="stat"'+warn(sch.perClass,40)+'><b>'+f(sch.perClass)+'</b>Learners per class</div>'+
   '<div class="stat"><b>'+sch.teachers+'</b>Teachers (including HODs and management)</div>'+
   '<div class="stat"><b>'+sch.classes+'</b>Classes</div></div>'+
   (rows.length?'<div class="tw" style="margin-top:10px"><table><thead><tr><th>Grade</th><th>Classes</th><th>Learners</th><th>Per class</th><th>Teachers</th><th>Per teacher</th></tr></thead><tbody>'+
    rows.map(function(r){return'<tr><td>Grade '+esc(r.grade)+'</td><td>'+r.classes+'</td><td>'+r.learners+'</td><td><b>'+f(r.perClass)+'</b></td><td>'+r.teachers+'</td><td><b>'+f(r.perTeacher)+'</b></td></tr>'}).join('')+
    '<tr><td><b>School</b></td><td>'+sch.classes+'</td><td>'+sch.learners+'</td><td><b>'+f(sch.perClass)+'</b></td><td>'+sch.teachers+'</td><td><b>'+f(sch.perTeacher)+'</b></td></tr></tbody></table></div>':'<div class="note">No classes set up yet.</div>')+
   '<div class="note">Teachers for a grade are the class teachers plus everyone who teaches a subject to that grade. A red edge means above 35 learners per teacher or 40 per class.</div></div>'+
   '<div class="sec" id="spdc"><h4>District</h4><div class="note">Looking up the master list...</div></div>');
  var d=null;
  try{d=s.district?await api('dirStats',{filters:{province:s.province||'',district:s.district}}):null}catch(e){}
  var host=document.getElementById('spdc');if(!host||document.getElementById('sp1').value!==id)return;
  if(!d||!d.total){host.innerHTML='<h4>District</h4><div class="note">No schools found for '+esc(s.district||'this district')+' in the master list yet.</div>';return}
  SPD.d=d;
  var top=function(m){return Object.keys(m).sort(function(a,b){return m[b].schools-m[a].schools}).slice(0,4).map(function(k){return esc(k)+' '+m[k].schools}).join(', ')},
   dr=spRatio(d.learners,d.educators),sr=spRatio(Number(s.learners)||0,Number(s.educators)||0);
  host.innerHTML='<h4>District: '+esc(s.district)+'</h4><div class="stats"><div class="stat"><b>'+d.total.toLocaleString()+'</b>Schools in the district</div><div class="stat"><b>'+d.learners.toLocaleString()+'</b>Learners in the district</div>'+
   '<div class="stat"><b>'+f(dr)+'</b>District learners per educator</div><div class="stat"><b>'+f(sr)+'</b>This school (department list)</div></div>'+
   '<div class="note" style="margin-top:8px">By phase: '+top(d.byPhase)+'<br>By sector: '+top(d.bySector)+'<br>Tap Graphs for the district charts.</div>'
 }catch(e){}};

XGRAPH['School Profile']=async function(){
 var D=SPD;if(!D.s)return{title:'School profile',charts:[]};
 var s=D.s,ch=[],ttl='School profile: '+s.name;
 if(D.rows.length){
  var gl=D.rows.map(function(r){return'Grade '+r.grade});
  ch.push({name:'Learners per class, by grade',note:'School average: '+(D.sch.perClass===null?'-':D.sch.perClass),spec:{type:'bar',cat:'Grade',labels:gl,series:[{name:'Learners per class',values:D.rows.map(function(r){return r.perClass||0})}]}});
  ch.push({name:'Learners per teacher, by grade',note:'School average: '+(D.sch.perTeacher===null?'-':D.sch.perTeacher),spec:{type:'bar',cat:'Grade',labels:gl,series:[{name:'Learners per teacher',values:D.rows.map(function(r){return r.perTeacher||0})}]}});
  ch.push({name:'Learners and classes by grade',spec:{type:'bar',cat:'Grade',labels:gl,series:[{name:'Learners',values:D.rows.map(function(r){return r.learners})},{name:'Classes',values:D.rows.map(function(r){return r.classes})}]}})}
 var d=D.d,p=null;
 try{p=s.province?await api('dirStats',{filters:{province:s.province}}):null}catch(e){}
 var r=function(a,b){return b?Math.round(a/b*10)/10:0},bars=[['This school (SM App)',D.sch.perTeacher||0]];
 if(Number(s.learners)&&Number(s.educators))bars.push(['This school (department list)',r(Number(s.learners),Number(s.educators))]);
 if(d&&d.total)bars.push(['District average',r(d.learners,d.educators)]);
 if(p&&p.total)bars.push(['Province average',r(p.learners,p.educators)]);
 if(bars.length>1)ch.push({name:'Learners per teacher: this school, district and province',spec:{type:'bar',cat:'Level',labels:bars.map(function(x){return x[0]}),series:[{name:'Learners per teacher',values:bars.map(function(x){return x[1]})}]}});
 var mk=function(name,map,o){o=o||{};var ks=o.order?o.order.filter(function(k){return map[k]}):Object.keys(map).sort(function(a,b){return map[b].schools-map[a].schools}).slice(0,o.top||10);return{name:name,spec:{type:o.type||'bar',cat:o.cat||'Group',labels:ks,series:[{name:'Schools',values:ks.map(function(k){return map[k].schools})}]}}};
 if(d&&d.total){
  ch.push(mk('Schools in '+s.district+' by phase',d.byPhase,{type:'donut',cat:'Phase'}));
  ch.push(mk('Schools in '+s.district+' by sector',d.bySector,{type:'donut',cat:'Sector'}));
  ch.push(mk('Schools in '+s.district+' by quintile',d.byQuintile,{cat:'Quintile',order:['Quintile 1','Quintile 2','Quintile 3','Quintile 4','Quintile 5','Not recorded']}));
  ch.push(mk('Schools in '+s.district+' by size (learners)',d.bySize,{cat:'Size',order:['Under 200','200 to 499','500 to 999','1000 and more','Not recorded']}))}
 if(p&&p.total)ch.push(mk('Districts in '+s.province+' by number of schools',p.byDistrict,{cat:'District',top:12}));
 return{title:ttl,charts:ch}};
loadScript('features14.js').catch(function(){toast('Could not load features14.js')});
