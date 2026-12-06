/* SM App features, SA-SAMS parity pack 1.
   Theme switch, Results Reports (12.9.16), Fees and Debtors (11.5), Financial Statements (11.11). */

/* ---------- theme: Auto (follows the device), Light, Mild, Dark ---------- */
(function(){
 var KEY='sm_theme',OPT=[['auto','Auto'],['light','Light'],['mild','Mild'],['dark','Dark']];
 var get=function(){try{return localStorage.getItem(KEY)||'auto'}catch(e){return'auto'}};
 var st=document.createElement('style');
 st.textContent=[
 'html[data-theme="light"]{--bg:#f3f5f9;--card:#fff;--tx:#1b2433;--mu:#5d6b82;--ac:#1f5fbf;--hd:#16233b;--bd:#d5dbe6;color-scheme:light}',
 'html[data-theme="dark"]{--bg:#10151f;--card:#18202e;--tx:#e6ebf4;--mu:#93a1b8;--ac:#5b9bff;--hd:#0b1019;--bd:#2c3748;color-scheme:dark}',
 /* mild: the report card look, blue with fading lines */
 'html[data-theme="mild"]{--bg:#e8eef8;--card:#fff;--tx:#17233a;--mu:#51617d;--ac:#1f5fbf;--hd:#16233b;--bd:#bccbe4;color-scheme:light}',
 'html[data-theme="mild"] body{background:repeating-linear-gradient(0deg,#e8eef8 0,#e8eef8 27px,#d3e0f4 28px)}',
 'html[data-theme="mild"] header{background:linear-gradient(90deg,#16233b 0%,#1f4f9a 100%);border-bottom:3px solid #5b9bff;border-image:linear-gradient(90deg,#5b9bff,#5b9bff00) 1}',
 'html[data-theme="mild"] nav{background:linear-gradient(180deg,#f7faff,#e9f0fb)}',
 'html[data-theme="mild"] nav h4{padding-bottom:3px;border-bottom:1px solid transparent;border-image:linear-gradient(90deg,#1f5fbf,#1f5fbf00) 1;color:#1f4f9a}',
 'html[data-theme="mild"] nav a.on,html[data-theme="mild"] nav a:hover{background:linear-gradient(90deg,#1f5fbf,#3b7ddb)}',
 'html[data-theme="mild"] h2,html[data-theme="mild"] h3{padding-bottom:5px;border-bottom:2px solid transparent;border-image:linear-gradient(90deg,#1f5fbf,#1f5fbf00) 1}',
 'html[data-theme="mild"] .card,html[data-theme="mild"] .sec,html[data-theme="mild"] .stat{border:1px solid #bccbe4;border-top:3px solid #1f5fbf;box-shadow:0 1px 3px #1f4f9a22}',
 'html[data-theme="mild"] th{background:linear-gradient(180deg,#2b6fd0,#1f5fbf);border-color:#174a96}',
 'html[data-theme="mild"] td{border-color:#c9d6ec}',
 'html[data-theme="mild"] tbody tr:nth-child(even) td{background:#eef3fb}',
 'html[data-theme="mild"] button.p{background:linear-gradient(180deg,#2b6fd0,#1f5fbf);border:1px solid #174a96}',
 'html[data-theme="mild"] button.s{background:linear-gradient(180deg,#fff,#e3ebf7);border:1px solid #a9bfdf;color:#17233a}',
 'html[data-theme="mild"] input,html[data-theme="mild"] select,html[data-theme="mild"] textarea{background:#fff;border-color:#a9bfdf}',
 '.thm{background:#ffffff1f;color:#fff;border:1px solid #ffffff55;border-radius:6px;padding:4px;max-width:90px}.thm option{color:#000}',
 '#login .thm{width:100%;max-width:none;margin-top:8px;color:var(--tx);background:var(--card);border:1px solid var(--bd);padding:8px}#login .thm option{color:var(--tx)}'].join('');
 document.head.appendChild(st);
 var apply=function(m){if(m==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',m);document.querySelectorAll('select.thm').forEach(function(s){s.value=m})};
 window.xTheme=function(m){try{localStorage.setItem(KEY,m)}catch(e){}apply(m)};
 var mk=function(pre){var s=document.createElement('select');s.className='thm';s.title='Theme';s.innerHTML=OPT.map(function(o){return'<option value="'+o[0]+'">'+(pre?'Theme: ':'')+o[1]+'</option>'}).join('');s.onchange=function(){window.xTheme(s.value)};return s};
 var hd=document.querySelector('header');if(hd)hd.insertBefore(mk(false),hd.lastElementChild);
 var lg=document.getElementById('login');if(lg)lg.appendChild(mk(true));
 apply(get())})();

/* ---------- menu and tables ---------- */
xAddMenu('Assessment',['Results Reports']);
xAddMenu('Finance',['Fee Billing','Fee Exemptions','Fee Collections','Debtors Age Analysis','Learner Statements','Financial Statements','Accounts']);
T.Invoices='learnerId:ref(Learners),feeId:ref(FeeStructures),description,date:date,dueDate:date,amount:number,status:sel(Unpaid|Part paid|Paid),schoolId:ref(Schools)';
T.FeeExemptions='learnerId:ref(Learners),date:date,type:sel(Total exemption|Partial exemption|Conditional exemption),applied:number,amount:number,comment,schoolId:ref(Schools)';
T.Accounts='code,name,type:sel(Income|Expenditure|Asset|Liability),parentCode,schoolId:ref(Schools)';
function zR(v){return'R'+(Math.round((Number(v)||0)*100)/100).toLocaleString('en-ZA',{minimumFractionDigits:2,maximumFractionDigits:2})}
function zD(v){return String(v||'').slice(0,10)}
var ZMON=['January','February','March','April','May','June','July','August','September','October','November','December'];
function zCSVOut(id,name){
 var out=[];document.querySelectorAll('#'+id+' table').forEach(function(t){t.querySelectorAll('tr:not(.pad)').forEach(function(tr){out.push([].map.call(tr.children,function(c){var v=c.textContent.replace(/\s+/g,' ').trim();return/[",]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(','))});out.push('')});
 var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out.join('\n')],{type:'text/csv'}));a.download=name+'.csv';a.click()}
function zHead(title,sub){var s=DB.Schools.filter(function(x){return x.id===xSch()})[0]||{};return'<div class="card"><b>'+esc(s.district?'DEPARTMENT OF EDUCATION':'REPORT')+'</b><br>'+esc(s.name||'')+'<br>EMIS no: '+esc(s.emisNo||'-')+'<br><b>'+esc(title)+'</b><br>'+esc(sub||'')+' | '+today()+'</div>'}

/* =====================================================================
   RESULTS REPORTS (SA-SAMS 12.9.16)
   ===================================================================== */
var ZBAND=['Level 1<br>0-29.99','Level 2<br>30-39.99','Level 3<br>40-49.99','Level 4<br>50-59.99','Level 5<br>60-69.99','Level 6<br>70-79.99','Level 7<br>80-100'];
function zLv(v){return v>=80?7:v>=70?6:v>=60?5:v>=50?4:v>=40?3:v>=30?2:1}
function zGradeOK(g,f){g=Number(g);return f==='all'||(f==='r9'&&g<=9)||(f==='1012'&&g>=10)||Number(f)===g}
function zRows(term,gf,gender){
 var rows=[];
 scoped('Classes').forEach(function(c){if(!zGradeOK(c.grade,gf))return;
  classStats(c.id).forEach(function(d){if(gender&&d.l.gender!==gender)return;
   d.v.subs.forEach(function(sb){var v=term==='Y'?xAvg(d.v.tp[sb].filter(function(x){return x!==null})):d.v.tp[sb][Number(term)-1];if(v!==null&&v!==undefined)rows.push({g:Number(c.grade),sb:lab('Subjects',sb),l:d.l.id,m:v})})})});
 return rows}
function zGroup(rows,key){var o={};rows.forEach(function(r){var k=key(r),x=o[k]||(o[k]={n:0,s:0,lv:[0,0,0,0,0,0,0]});x.n++;x.s+=r.m;x.lv[zLv(r.m)-1]++});return o}
function zLvTable(o,pct,first){return'<div class="tw"><table><thead><tr><th>'+first+'</th><th>Learners</th><th>% Average Mark</th>'+ZBAND.map(function(b){return'<th>'+b+'</th>'}).join('')+'</tr></thead><tbody>'+Object.keys(o).sort().map(function(k){var x=o[k];return'<tr><td style="white-space:normal">'+esc(k)+'</td><td>'+x.n+'</td><td><b>'+(x.s/x.n).toFixed(2)+'</b></td>'+x.lv.map(function(c){return'<td>'+(pct?(100*c/x.n).toFixed(1)+'%':c)+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>'}
function zCycle(gf,gender){
 var grades={};scoped('Classes').forEach(function(c){if(zGradeOK(c.grade,gf))grades[c.grade]=1});
 var gs=Object.keys(grades).sort(function(a,b){return a-b}),h='';
 [1,2,3,4].forEach(function(t){
  var st={};gs.forEach(function(g){st[g]={n:0,ok:0,s:[]}});
  scoped('Classes').forEach(function(c){if(!zGradeOK(c.grade,gf))return;
   classStats(c.id).forEach(function(d){if(gender&&d.l.gender!==gender)return;
    var subs=d.v.subs.map(function(sb){var v=d.v.tp[sb][t-1],nm=lab('Subjects',sb);return{name:nm,role:xRole(nm),mark:v===null?null:Math.round(v)}});
    if(!subs.some(function(s){return s.mark!==null}))return;
    var x=st[c.grade];x.n++;if(xPromoEval(Number(c.grade),subs,1).code==='P')x.ok++;x.s.push(d.avg[t-1])})});
  var row=function(l,f){return'<tr><td>'+l+'</td>'+gs.map(function(g){return'<td>'+f(st[g])+'</td>'}).join('')+'</tr>'};
  h+='<div class="tw"><table><thead><tr><th>Quarter '+t+'</th>'+gs.map(function(g){return'<th>Gr '+g+'</th>'}).join('')+'</tr></thead><tbody>'+
   row('Number of learners',function(x){return x.n||''})+row('Learners achieved',function(x){return x.n?x.ok:''})+row('Learners not achieved',function(x){return x.n?x.n-x.ok:''})+
   row('% of learners achieved',function(x){return x.n?(100*x.ok/x.n).toFixed(2):''})+row('Grade average %',function(x){var a=xAvg(x.s.filter(function(v){return v!==null}));return a===null?'':a.toFixed(2)})+'</tbody></table></div>'});
 return h}
async function zResults(){
 await xLoadAll(['Classes','Learners','Subjects','Tasks','Marks','Schools']);xBuildMI();
 var gr={};scoped('Classes').forEach(function(c){gr[c.grade]=1});
 var gl=[['all','All grades'],['r9','Grades R-9'],['1012','Grades 10-12']].concat(Object.keys(gr).sort(function(a,b){return a-b}).map(function(g){return[g,'Grade '+g]}));
 var mo=new Date().getMonth(),ct=mo<3?1:mo<6?2:mo<9?3:4;
 $('#main').innerHTML='<h2>Results Reports</h2><div class="bar"><label>Report<select id="zr1">'+opts([['subj','Results per Grade/Subject'],['dist','Distribution Results per Grade per Subject'],['avg','Averages per Subject per Grade'],['grade','Results per Grade'],['lvlsub','Summary of Results per Level per Subject'],['cycle','Summary of Results per Grade (cycle)']],'subj')+'</select></label><label>Period<select id="zr2">'+opts([['Y','Whole year'],['1','Term 1'],['2','Term 2'],['3','Term 3'],['4','Term 4']],String(ct))+'</select></label><label>Grade<select id="zr3">'+opts(gl,'all')+'</select></label><label>Gender<select id="zr4">'+opts([['','All'],['Male','Male'],['Female','Female']],'')+'</select></label></div><div class="bar noprint"><button class="s" onclick="window.print()">Print</button><button class="s" onclick="zCSVOut(\'zrx\',\'results-report\')">Export to Excel (CSV)</button></div><div id="zrx"></div>';
 ['zr1','zr2','zr3','zr4'].forEach(function(i){$('#'+i).onchange=zResDraw});zResDraw()}
function zResDraw(){
 var rep=$('#zr1').value,term=$('#zr2').value,gf=$('#zr3').value,gen=$('#zr4').value,rows=zRows(term,gf,gen),h='';
 var sub=(term==='Y'?'Whole year':'Term '+term)+', '+xYear()+', Grade: '+$('#zr3').selectedOptions[0].text+', Gender: '+(gen||'All');
 var names={subj:'Results per Grade/Subject',dist:'Distribution Results per Grade per Subject',avg:'Averages per Subject per Grade',grade:'Results per Grade',lvlsub:'Summary of Results per Level per Subject',cycle:'Summary of Results per Grade'};
 h+=zHead(names[rep],sub);
 if(rep==='cycle')h+=zCycle(gf,gen);
 else if(!rows.length)h+='<div class="card">No marks found for this selection.</div>';
 else if(rep==='subj'||rep==='dist'){var gs={};rows.forEach(function(r){gs[r.g]=1});Object.keys(gs).sort(function(a,b){return a-b}).forEach(function(g){h+='<h4>Grade '+g+'</h4>'+zLvTable(zGroup(rows.filter(function(r){return r.g==Number(g)}),function(r){return r.sb}),rep==='dist','Subject')})}
 else if(rep==='lvlsub')h+=zLvTable(zGroup(rows,function(r){return r.sb}),false,'Subject');
 else if(rep==='avg'){var gset={},sset={},o={};rows.forEach(function(r){gset[r.g]=1;sset[r.sb]=1;var k=r.sb+'|'+r.g,x=o[k]||(o[k]={n:0,s:0});x.n++;x.s+=r.m});var gl2=Object.keys(gset).sort(function(a,b){return a-b});
  h+='<div class="tw"><table><thead><tr><th>Subject</th>'+gl2.map(function(g){return'<th>Gr '+g+'</th>'}).join('')+'</tr></thead><tbody>'+Object.keys(sset).sort().map(function(s){return'<tr><td>'+esc(s)+'</td>'+gl2.map(function(g){var x=o[s+'|'+g];return'<td>'+(x?(x.s/x.n).toFixed(2):'')+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>'}
 else if(rep==='grade'){var per={};rows.forEach(function(r){var k=r.g+'|'+r.l;(per[k]=per[k]||[]).push(r.m)});var lr=[];Object.keys(per).forEach(function(k){lr.push({g:Number(k.split('|')[0]),sb:'Learner',l:k,m:xAvg(per[k])})});
  var gg=zGroup(lr,function(r){return'Grade '+r.g});h+=zLvTable(gg,false,'Grade')}
 $('#zrx').innerHTML=h}
xReg('Results Reports',zResults,function(){return xCan('Marks',false)});

/* =====================================================================
   FEES AND DEBTORS (SA-SAMS 11.5)
   ===================================================================== */
var ZF=['Learners','Classes','Parents','Invoices','Payments','FeeExemptions','FeeStructures','Schools'];
function zLearners(){return scoped('Learners').filter(function(l){return l.status!=='Left'})}
function zPayer(lid){var p=DB.Parents.filter(function(x){return x.learnerId===lid});return p.filter(function(x){return String(x.isPrimary)==='true'})[0]||p[0]||null}
function zLedger(lid){
 var L=[];
 DB.Invoices.filter(function(i){return i.learnerId===lid}).forEach(function(i){L.push({d:zD(i.date),t:i.description||'School fees',db:Number(i.amount)||0,cr:0})});
 DB.Payments.filter(function(p){return p.learnerId===lid}).forEach(function(p){L.push({d:zD(p.date),t:'Payment received'+(p.method?' ('+p.method+')':'')+(p.reference?' '+p.reference:''),db:0,cr:Number(p.amount)||0})});
 DB.FeeExemptions.filter(function(e){return e.learnerId===lid}).forEach(function(e){L.push({d:zD(e.date),t:e.type+(e.comment?': '+e.comment:''),db:0,cr:Number(e.amount)||0})});
 L.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0});var bal=0;L.forEach(function(x){bal+=x.db-x.cr;x.bal=bal});return L}
function zBuckets(lid,asAt){
 var cr=DB.Payments.filter(function(p){return p.learnerId===lid&&zD(p.date)<=asAt}).reduce(function(s,p){return s+(Number(p.amount)||0)},0)+DB.FeeExemptions.filter(function(e){return e.learnerId===lid&&zD(e.date)<=asAt}).reduce(function(s,e){return s+(Number(e.amount)||0)},0);
 var b=[0,0,0,0,0],at=new Date(asAt);
 DB.Invoices.filter(function(i){return i.learnerId===lid&&zD(i.date)<=asAt}).sort(function(a,c){return zD(a.date)<zD(c.date)?-1:1}).forEach(function(i){var a=Number(i.amount)||0,use=Math.min(a,cr);cr-=use;var rem=a-use;if(rem<=0)return;var days=Math.floor((at-new Date(zD(i.date)))/864e5);b[days<=30?0:days<=60?1:days<=90?2:days<=120?3:4]+=rem});
 if(cr>0)b[0]-=cr;return b}
function zGradeOpts(){var g={};scoped('Classes').forEach(function(c){g[c.grade]=1});return Object.keys(g).sort(function(a,b){return a-b}).map(function(x){return[x,'Grade '+x]})}

/* 11.5.3 Learner Billing */
async function zBilling(){
 await xLoadAll(ZF);var gl=zGradeOpts();if(!gl.length)throw new Error('No classes found for this school');
 $('#main').innerHTML='<h2>Fee Billing</h2><div class="note">Raises an invoice on each selected learner\'s account. A learner who already has the same invoice description is skipped, so you cannot bill twice by accident.</div><div class="bar"><label>Grade<select id="bg">'+opts(gl,gl[0][0])+'</select></label><label>Fee<select id="bf"></select></label><label>Billing type<select id="bt">'+opts([['Annual school fees','Annual school fees'],['Monthly school fees','Monthly school fees'],['Other','Other']],'Annual school fees')+'</select></label></div><div class="bar"><label>Description<input id="bd"></label><label>Amount (R)<input id="ba" type="number" min="0" step="0.01"></label><label>Due date<input id="bu" type="date" value="'+today()+'"></label></div><div class="bar"><button class="p" onclick="zBill()">Process billing</button><label style="flex-direction:row;align-items:center"><input id="bs" type="checkbox" checked> Select all</label></div><div class="tw"><table><thead><tr><th></th><th>Acc no</th><th>Surname</th><th>Name</th><th>Class</th></tr></thead><tbody id="bl"></tbody></table></div>';
 $('#bg').onchange=zBillGrade;$('#bf').onchange=zBillFee;$('#bt').onchange=zBillFee;$('#bs').onchange=function(){document.querySelectorAll('#bl input').forEach(function(c){c.checked=$('#bs').checked})};zBillGrade()}
function zBillGrade(){
 var g=$('#bg').value,fs=DB.FeeStructures.filter(function(f){return String(f.grade)===String(g)});
 $('#bf').innerHTML=opts([['','Custom amount']].concat(fs.map(function(f){return[f.id,f.name+' ('+zR(f.amount)+')']})),fs[0]?fs[0].id:'');
 window.ZBL=xSort(zLearners().filter(function(l){return String(l.grade)===String(g)}),'surname');
 $('#bl').innerHTML=ZBL.map(function(l,i){return'<tr><td><input type="checkbox" id="bc'+i+'" checked></td><td>'+esc(l.learnerNo)+'</td><td>'+esc(l.surname)+'</td><td>'+esc(l.firstName)+'</td><td>'+esc(lab('Classes',l.classId))+'</td></tr>'}).join('');zBillFee()}
function zBillFee(){var f=DB.FeeStructures.filter(function(x){return x.id===$('#bf').value})[0],t=$('#bt').value;
 $('#bd').value=(f?f.name+' ':'')+(t==='Monthly school fees'?ZMON[new Date().getMonth()]+' '+xYear():t==='Annual school fees'?xYear():'');if(f){$('#ba').value=t==='Monthly school fees'?Math.round(100*Number(f.amount)/10)/100:f.amount}}
async function zBill(){
 var desc=$('#bd').value.trim(),amt=Number($('#ba').value),fee=$('#bf').value;
 if(!desc||!(amt>0))return toast('Enter a description and an amount');
 var recs=[],skip=0;
 ZBL.forEach(function(l,i){if(!$('#bc'+i).checked)return;
  if(DB.Invoices.some(function(x){return x.learnerId===l.id&&x.description===desc})){skip++;return}
  recs.push({learnerId:l.id,feeId:fee,date:today(),amount:amt,status:'Unpaid',description:desc,dueDate:$('#bu').value,schoolId:l.schoolId})});
 if(!recs.length)return toast(skip?'All selected learners were already billed':'Select at least one learner');
 if(!confirm('Raise '+recs.length+' invoices of '+zR(amt)+' ('+zR(amt*recs.length)+' in total)?'))return;
 try{await api('bulk',{table:'Invoices',records:recs});await load('Invoices',true);toast(recs.length+' invoices raised'+(skip?', '+skip+' skipped':''))}catch(e){toast(e.message)}}
xReg('Fee Billing',zBilling,function(){return xCan('Invoices',true)});

/* 11.5.4 Exemptions */
async function zExempt(){
 await xLoadAll(ZF);
 $('#main').innerHTML='<h2>Fee Exemptions</h2><div class="card"><div class="bar"><label>Learner<select id="xl">'+opts(xLearnerOpts(function(l){return l.status!=='Left'}),'')+'</select></label><label>Application date<input id="xd" type="date" value="'+today()+'"></label><label>Type<select id="xt">'+opts(['Total exemption','Partial exemption','Conditional exemption'].map(function(x){return[x,x]}),'')+'</select></label></div><div class="bar"><label>Applied for (R)<input id="xa" type="number" min="0" step="0.01"></label><label>Granted (R)<input id="xg" type="number" min="0" step="0.01"></label><label>Reason<input id="xc" style="min-width:220px"></label><button class="p" onclick="zExSave()">Save exemption</button></div></div><div id="xh"></div>';
 $('#xl').onchange=zExHist;zExHist()}
function zExHist(){var l=$('#xl').value,r=DB.FeeExemptions.filter(function(e){return e.learnerId===l});$('#xh').innerHTML='<h4>Exemption history</h4><div class="tw"><table><thead><tr><th>Date</th><th>Type</th><th>Applied</th><th>Granted</th><th>Comment</th></tr></thead><tbody>'+(r.length?r.map(function(e){return'<tr><td>'+zD(e.date)+'</td><td>'+esc(e.type)+'</td><td>'+zR(e.applied)+'</td><td>'+zR(e.amount)+'</td><td>'+esc(e.comment)+'</td></tr>'}).join(''):'<tr><td colspan="5">None</td></tr>')+'</tbody></table></div>'}
async function zExSave(){
 var l=DB.Learners.filter(function(x){return x.id===$('#xl').value})[0];if(!l)return toast('Choose a learner');
 if(!(Number($('#xg').value)>=0)||$('#xg').value==='')return toast('Enter the amount granted');
 try{await api('save',{table:'FeeExemptions',record:{learnerId:l.id,date:$('#xd').value,type:$('#xt').value,applied:$('#xa').value,amount:$('#xg').value,comment:$('#xc').value,schoolId:l.schoolId}});await load('FeeExemptions',true);toast('Saved');zExHist()}catch(e){toast(e.message)}}
xReg('Fee Exemptions',zExempt,function(){return xCan('FeeExemptions',true)});

/* 11.5.6 Collections and receiving payments */
async function zCollect(){
 await xLoadAll(ZF);var d=new Date(),from=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-01';
 $('#main').innerHTML='<h2>Fee Collections</h2><div class="card"><b>Receive a payment</b><div class="bar"><label>Learner<select id="cl">'+opts(xLearnerOpts(function(l){return l.status!=='Left'}),'')+'</select></label><label>Date<input id="cd" type="date" value="'+today()+'"></label><label>Amount (R)<input id="ca" type="number" min="0" step="0.01"></label><label>Method<select id="cm">'+opts(['Cash','EFT','Card'].map(function(x){return[x,x]}),'EFT')+'</select></label><label>Reference<input id="cr"></label><button class="p" onclick="zPay()">Save payment</button></div></div><div class="bar"><label>From<input id="cf" type="date" value="'+from+'"></label><label>To<input id="ct" type="date" value="'+today()+'"></label><button class="s" onclick="window.print()">Print</button></div><div id="cx"></div>';
 $('#cf').onchange=$('#ct').onchange=zColDraw;zColDraw()}
function zColDraw(){
 var f=$('#cf').value,t=$('#ct').value,ids={};zLearners().forEach(function(l){ids[l.id]=l});DB.Learners.forEach(function(l){ids[l.id]=ids[l.id]||l});
 var r=scoped('Payments').filter(function(p){var s=ids[p.learnerId];return s&&(!SCHOOL||s.schoolId===SCHOOL)&&zD(p.date)>=f&&zD(p.date)<=t}).sort(function(a,b){return zD(a.date)<zD(b.date)?-1:1}),m={},tot=0;
 r.forEach(function(p){m[p.method]=(m[p.method]||0)+(Number(p.amount)||0);tot+=Number(p.amount)||0});
 $('#cx').innerHTML='<div class="stats"><div class="stat"><b>'+zR(tot)+'</b>Total collected</div>'+Object.keys(m).map(function(k){return'<div class="stat"><b>'+zR(m[k])+'</b>'+esc(k)+'</div>'}).join('')+'</div><div class="tw"><table><thead><tr><th>Date</th><th>Learner</th><th>Method</th><th>Reference</th><th>Amount</th></tr></thead><tbody>'+r.map(function(p){return'<tr><td>'+zD(p.date)+'</td><td>'+esc(xName(ids[p.learnerId]))+'</td><td>'+esc(p.method)+'</td><td>'+esc(p.reference)+'</td><td>'+zR(p.amount)+'</td></tr>'}).join('')+'</tbody></table></div>'}
async function zPay(){
 var l=DB.Learners.filter(function(x){return x.id===$('#cl').value})[0],a=Number($('#ca').value);if(!l||!(a>0))return toast('Choose a learner and enter an amount');
 try{await api('save',{table:'Payments',record:{invoiceId:'',learnerId:l.id,date:$('#cd').value,amount:a,method:$('#cm').value,reference:$('#cr').value}});await load('Payments',true);toast('Payment saved');$('#ca').value='';$('#cr').value='';zColDraw()}catch(e){toast(e.message)}}
xReg('Fee Collections',zCollect,function(){return xCan('Payments',true)});

/* 11.5.5 Debtors Age Analysis */
async function zAge(){
 await xLoadAll(ZF);var gl=[['','All grades']].concat(zGradeOpts());
 $('#main').innerHTML='<h2>Debtors Age Analysis</h2><div class="note">Payments and exemptions are applied to the oldest invoices first. A negative amount means the account is overpaid.</div><div class="bar"><label>Grade<select id="ag">'+opts(gl,'')+'</select></label><label>Month end to view<input id="am" type="date" value="'+today()+'"></label><button class="s" onclick="window.print()">Print</button><button class="s" onclick="zCSVOut(\'axx\',\'debtors-age-analysis\')">Export to Excel (CSV)</button></div><div id="axx"></div>';
 $('#ag').onchange=$('#am').onchange=zAgeDraw;zAgeDraw()}
function zAgeDraw(){
 var g=$('#ag').value,at=$('#am').value,tot=[0,0,0,0,0],rows=[];
 xSort(zLearners().filter(function(l){return!g||String(l.grade)===g}),'surname').forEach(function(l){var b=zBuckets(l.id,at),t=b.reduce(function(s,x){return s+x},0);if(Math.abs(t)<0.005&&b.every(function(x){return Math.abs(x)<0.005}))return;b.forEach(function(x,i){tot[i]+=x});var p=zPayer(l.id);rows.push('<tr><td>'+esc(l.learnerNo)+'</td><td>'+esc(xName(l))+'</td><td>'+esc(p?p.phone:'')+'</td><td>'+esc(p?p.name:'No payer')+'</td>'+b.map(function(x){return'<td>'+zR(x)+'</td>'}).join('')+'<td><b>'+zR(t)+'</b></td></tr>')});
 var np=zLearners().filter(function(l){return!zPayer(l.id)});
 $('#axx').innerHTML=zHead('Debtors Age Analysis','At '+at+(g?', Grade '+g:''))+'<div class="tw"><table><thead><tr><th>Acc no</th><th>Learner</th><th>Tel</th><th>Account payer</th><th>Current</th><th>30 days</th><th>60 days</th><th>90 days</th><th>90+</th><th>Total</th></tr></thead><tbody>'+rows.join('')+'<tr><td colspan="4"><b>Totals ('+rows.length+' accounts)</b></td>'+tot.map(function(x){return'<td><b>'+zR(x)+'</b></td>'}).join('')+'<td><b>'+zR(tot.reduce(function(s,x){return s+x},0))+'</b></td></tr></tbody></table></div><div class="note">Learners with no account payer: '+np.length+(np.length?' ('+np.slice(0,8).map(function(l){return esc(xName(l))}).join('; ')+(np.length>8?'...':'')+'). Add a guardian under Parents.':'')+'</div>'}
xReg('Debtors Age Analysis',zAge,function(){return xCan('Invoices',false)});

/* 11.5.12 Learner statements (one learner or a whole class, as PDF) */
async function zStmt(){
 await xLoadAll(ZF);
 $('#main').innerHTML='<h2>Learner Statements</h2><div class="bar"><label>Class<select id="sc">'+opts([['','All classes']].concat(xSort(scoped('Classes'),'name').map(function(c){return[c.id,c.name]})),'')+'</select></label><button class="p" onclick="zStmtAll()">Bulk PDF (whole class)</button></div><div class="tw"><table><thead><tr><th>Learner</th><th>Class</th><th>Balance</th><th></th></tr></thead><tbody id="sl"></tbody></table></div>';
 $('#sc').onchange=zStmtDraw;zStmtDraw()}
function zStmtList(){var c=$('#sc').value;return xSort(zLearners().filter(function(l){return!c||l.classId===c}),'surname')}
function zStmtDraw(){$('#sl').innerHTML=zStmtList().slice(0,80).map(function(l){var L=zLedger(l.id),b=L.length?L[L.length-1].bal:0;return'<tr><td>'+esc(xName(l))+'</td><td>'+esc(lab('Classes',l.classId))+'</td><td>'+zR(b)+'</td><td><button class="s" onclick="zStmtOne(\''+l.id+'\')">Statement PDF</button></td></tr>'}).join('')}
function zStmtOne(id){zStmtPDF([id]).catch(function(e){toast(e.message)})}
function zStmtAll(){var l=zStmtList();if(!l.length)return toast('No learners');zStmtPDF(l.map(function(x){return x.id})).catch(function(e){toast(e.message)})}
async function zStmtPDF(ids){
 await loadScript(LIB.jspdf);var doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'});
 ids.forEach(function(id,k){if(k)doc.addPage();
  var l=DB.Learners.filter(function(x){return x.id===id})[0],s=DB.Schools.filter(function(x){return x.id===l.schoolId})[0]||{name:'School'},p=zPayer(id),L=zLedger(id),y=0;
  doc.setFillColor(22,35,59);doc.rect(0,0,210,24,'F');doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(15);doc.text(String(s.name),14,11);doc.setFontSize(10);doc.setFont('helvetica','normal');doc.text('Statement of account - '+today(),14,18);
  doc.setTextColor(30,30,30);doc.setFontSize(11);doc.setFont('helvetica','bold');doc.text(xName(l),14,34);doc.setFont('helvetica','normal');doc.setFontSize(9);
  doc.text('Account no: '+l.learnerNo+'   Grade '+l.grade+'   Class '+lab('Classes',l.classId),14,40);doc.text('Account payer: '+(p?p.name+' ('+p.phone+')':'Not set'),14,46);
  y=58;doc.setFillColor(31,95,191);doc.rect(14,y-6,182,8,'F');doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.text('Date',16,y);doc.text('Description',40,y);doc.text('Debit',130,y);doc.text('Credit',150,y);doc.text('Balance',174,y);
  doc.setTextColor(30,30,30);doc.setFont('helvetica','normal');
  L.slice(-24).forEach(function(x,i){y+=7;if(i%2===0){doc.setFillColor(238,242,249);doc.rect(14,y-5,182,7,'F')}doc.text(x.d,16,y);doc.text(String(x.t).slice(0,48),40,y);doc.text(x.db?zR(x.db):'',130,y);doc.text(x.cr?zR(x.cr):'',150,y);doc.text(zR(x.bal),174,y)});
  y+=12;doc.setFont('helvetica','bold');doc.setFontSize(11);doc.text('Amount due: '+zR(L.length?L[L.length-1].bal:0),14,y);
  doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(110,110,110);doc.text('A negative balance means the account is overpaid. Please use the learner account number as the payment reference.',14,285)});
 await viewPdf(doc.output('blob'),ids.length>1?'Statements.pdf':'Statement.pdf')}
xReg('Learner Statements',zStmt,function(){return xCan('Invoices',false)});

/* =====================================================================
   FINANCIAL STATEMENTS (SA-SAMS 11.11)
   ===================================================================== */
async function zFin(){
 await xLoadAll(ZF.concat(['Expenses','BudgetLines','Budgets']));
 $('#main').innerHTML='<h2>Financial Statements</h2><div class="bar"><label>Statement<select id="fs">'+opts([['rp','Actual Receipts and Payments'],['mi','Monthly Income Statement'],['ytd','Detailed Year to Date Statement'],['an','Annual Statement'],['fr','Total Fees Raised to Debtor Accounts'],['cb','Cash Book']],'rp')+'</select></label><label>Year<input id="fy" type="number" value="'+xYear()+'" style="width:90px"></label><label>Month<select id="fm">'+opts(ZMON.map(function(m,i){return[String(i),m]}),String(new Date().getMonth()))+'</select></label></div><div class="bar noprint"><button class="s" onclick="window.print()">Print</button><button class="s" onclick="zCSVOut(\'fx2\',\'financial-statement\')">Export to Excel (CSV)</button></div><div id="fx2"></div>';
 ['fs','fy','fm'].forEach(function(i){$('#'+i).onchange=zFinDraw});zFinDraw()}
function zFinData(y){
 var L={};zLearners().forEach(function(l){L[l.id]=l});DB.Learners.forEach(function(l){if(!SCHOOL||l.schoolId===SCHOOL)L[l.id]=L[l.id]||l});
 var bu={};scoped('Budgets').forEach(function(b){bu[b.id]=1});var li={};scoped('BudgetLines').filter(function(l){return bu[l.budgetId]}).forEach(function(l){li[l.id]=l});
 var rec=DB.Payments.filter(function(p){return L[p.learnerId]&&zD(p.date).slice(0,4)===String(y)}).map(function(p){return{d:zD(p.date),t:'School fees: '+(L[p.learnerId]?xName(L[p.learnerId]):''),a:Number(p.amount)||0,cat:'School fees'}});
 var pay=DB.Expenses.filter(function(e){return li[e.budgetLineId]&&zD(e.date).slice(0,4)===String(y)}).map(function(e){return{d:zD(e.date),t:e.description+(e.supplier?' ('+e.supplier+')':''),a:Number(e.amount)||0,cat:li[e.budgetLineId].category,line:e.budgetLineId}});
 return{L:L,li:li,rec:rec,pay:pay}}
function zSum(a){return a.reduce(function(s,x){return s+x.a},0)}
function zCat(a){var o={};a.forEach(function(x){o[x.cat]=(o[x.cat]||0)+x.a});return o}
function zFinDraw(){
 var k=$('#fs').value,y=$('#fy').value,mo=Number($('#fm').value),D=zFinData(y),h='';
 var tbl=function(head,rows){return'<div class="tw"><table><thead><tr>'+head.map(function(x){return'<th>'+x+'</th>'}).join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>'};
 var row=function(c,b){return'<tr>'+c.map(function(x,i){return'<td'+(b?' style="font-weight:bold"':'')+'>'+x+'</td>'}).join('')+'</tr>'};
 if(k==='rp'){var rc=zCat(D.rec),pc=zCat(D.pay);h=zHead('Actual Receipts and Payments','Year '+y)+tbl(['Receipts','Amount'],Object.keys(rc).map(function(c){return row([esc(c),zR(rc[c])])}).concat([row(['Total receipts',zR(zSum(D.rec))],1)]))+tbl(['Payments','Amount'],Object.keys(pc).map(function(c){return row([esc(c),zR(pc[c])])}).concat([row(['Total payments',zR(zSum(D.pay))],1),row(['Surplus / (deficit)',zR(zSum(D.rec)-zSum(D.pay))],1)]))}
 else if(k==='mi'){var m=function(a){return a.filter(function(x){return Number(x.d.slice(5,7))-1===mo})},rc2=zCat(m(D.rec)),pc2=zCat(m(D.pay));h=zHead('Monthly Income Statement',ZMON[mo]+' '+y)+tbl(['Income','Amount'],Object.keys(rc2).map(function(c){return row([esc(c),zR(rc2[c])])}).concat([row(['Total income',zR(zSum(m(D.rec)))],1)]))+tbl(['Expenditure','Amount'],Object.keys(pc2).map(function(c){return row([esc(c),zR(pc2[c])])}).concat([row(['Total expenditure',zR(zSum(m(D.pay)))],1),row(['Surplus / (deficit) for the month',zR(zSum(m(D.rec))-zSum(m(D.pay)))],1)]))}
 else if(k==='ytd'){var ids=Object.keys(D.li),act={};D.pay.forEach(function(p){act[p.line]=(act[p.line]||0)+p.a});var tb=0,ta=0;h=zHead('Detailed Year to Date Statement','Budget against actual, year '+y)+tbl(['Budget line','Budget','Actual','Variance','% used'],ids.map(function(i){var b=Number(D.li[i].allocated)||0,a=act[i]||0;tb+=b;ta+=a;return row([esc(D.li[i].category),zR(b),zR(a),zR(b-a),b?Math.round(100*a/b)+'%':'-'])}).concat([row(['Total',zR(tb),zR(ta),zR(tb-ta),tb?Math.round(100*ta/tb)+'%':'-'],1)]))}
 else if(k==='an'){var cats={};D.rec.concat(D.pay).forEach(function(x){cats[x.cat]=1});var mm=function(a,c,i){return a.filter(function(x){return x.cat===c&&Number(x.d.slice(5,7))-1===i}).reduce(function(s,x){return s+x.a},0)};
  var rowsA=function(a,c){var r=[];for(var i=0;i<12;i++)r.push(mm(a,c,i));return r};var hd=['Category'].concat(ZMON.map(function(x){return x.slice(0,3)})).concat(['Year']);
  var sec=function(a,t){var cs={};a.forEach(function(x){cs[x.cat]=1});return Object.keys(cs).map(function(c){var r=rowsA(a,c);return row([esc(c)].concat(r.map(function(v){return v?zR(v):''})).concat([zR(r.reduce(function(s,v){return s+v},0))]))}).concat([row([t].concat(ZMON.map(function(x,i){var v=a.filter(function(z){return Number(z.d.slice(5,7))-1===i}).reduce(function(s,z){return s+z.a},0);return v?zR(v):''})).concat([zR(zSum(a))]),1)])};
  h=zHead('Annual Statement','Year '+y)+tbl(hd,sec(D.rec,'Total income').concat(sec(D.pay,'Total expenditure')))}
 else if(k==='fr'){var gs={};zLearners().forEach(function(l){var g=gs[l.grade]||(gs[l.grade]={n:0,r:0,p:0,e:0});g.n++;DB.Invoices.filter(function(i){return i.learnerId===l.id&&zD(i.date).slice(0,4)===String(y)}).forEach(function(i){g.r+=Number(i.amount)||0});DB.Payments.filter(function(p){return p.learnerId===l.id&&zD(p.date).slice(0,4)===String(y)}).forEach(function(p){g.p+=Number(p.amount)||0});DB.FeeExemptions.filter(function(e){return e.learnerId===l.id&&zD(e.date).slice(0,4)===String(y)}).forEach(function(e){g.e+=Number(e.amount)||0})});
  var T2={n:0,r:0,p:0,e:0};h=zHead('Total Fees Raised to Debtor Accounts','Year '+y)+tbl(['Grade','Learners','Fees raised','Exemptions','Received','Outstanding'],Object.keys(gs).sort(function(a,b){return a-b}).map(function(g){var x=gs[g];['n','r','p','e'].forEach(function(f){T2[f]+=x[f]});return row(['Grade '+g,x.n,zR(x.r),zR(x.e),zR(x.p),zR(x.r-x.e-x.p)])}).concat([row(['Total',T2.n,zR(T2.r),zR(T2.e),zR(T2.p),zR(T2.r-T2.e-T2.p)],1)]))}
 else{var all=D.rec.map(function(x){return{d:x.d,t:x.t,i:x.a,o:0}}).concat(D.pay.map(function(x){return{d:x.d,t:x.t,i:0,o:x.a}})).sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0}),bal=0;
  h=zHead('Cash Book','Year '+y+', opening balance R0.00')+tbl(['Date','Description','Receipts','Payments','Balance'],all.map(function(x){bal+=x.i-x.o;return row([x.d,esc(x.t),x.i?zR(x.i):'',x.o?zR(x.o):'',zR(bal)])}))}
 $('#fx2').innerHTML=h}
xReg('Financial Statements',zFin,function(){return xCan('Payments',false)});
if(typeof buildNav==='function'&&document.getElementById('app')&&document.getElementById('app').style.display==='block')buildNav();

loadScript('features4.js').catch(function(){toast('Could not load features4.js')});
