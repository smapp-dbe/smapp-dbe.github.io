/* SM App: School Registry (national administrator). Shows every school, whether it is live,
   and whether its own sheet has been created. Sync and update buttons run the same upkeep as the daily job. */

var RG={limit:40};
xAddMenu('Admin',['School Registry']);
async function regPage(){
 $('#main').innerHTML='<h2>School Registry</h2><div class="note">Loading...</div>';
 try{
  var s=await api('regStats',{});RG.stats=s;
  var pv=Object.keys(s.byProvince).sort();
  $('#main').innerHTML='<h2>School Registry</h2><div class="note">Every school in the master list is live. A school\'s own sheet is created automatically the first time it is needed.</div>'+
   '<div class="stats"><div class="stat"><b>'+s.total.toLocaleString()+'</b>Schools in the registry</div><div class="stat"><b>'+s.live.toLocaleString()+'</b>Live</div>'+
   '<div class="stat"><b>'+s.sheets.toLocaleString()+'</b>School sheets created</div><div class="stat"><b>'+s.outdated+'</b>Sheets needing an update</div></div>'+
   '<div class="note">'+(s.closed?s.closed.toLocaleString()+' closed schools are not live. ':'')+(s.lastSync?'Last sync: '+esc(s.lastSync)+'. ':'')+(s.lastUpgrade?'Last update: '+esc(s.lastUpgrade)+'. ':'')+(s.lastError?'<b>Last problem: '+esc(s.lastError)+'</b>':'')+'</div>'+
   '<div class="bar noprint"><button class="p" onclick="regSync()">Sync registry now</button><button class="s" onclick="regUpgrade()">Update school sheets</button></div><div id="rgmsg" class="note"></div>'+
   '<div class="sec"><h4>By province</h4><div class="tw"><table><thead><tr><th>Province</th><th>Schools</th><th>Live</th><th>Sheets created</th></tr></thead><tbody>'+
   pv.map(function(p){var o=s.byProvince[p];return'<tr><td>'+esc(p)+'</td><td>'+o.schools.toLocaleString()+'</td><td>'+o.live.toLocaleString()+'</td><td>'+o.sheets.toLocaleString()+'</td></tr>'}).join('')+'</tbody></table></div></div>'+
   '<div class="sec"><h4>Find a school</h4><div class="bar"><input id="rgq" placeholder="School name or EMIS number"><label>Province<select id="rgp">'+opts([['','All']].concat(pv.map(function(p){return[p,p]})),'')+'</select></label>'+
   '<label>Sheet<select id="rgs">'+opts([['','All'],['created','Created'],['waiting','Not created yet']],'')+'</select></label></div><div id="rgl"></div></div>';
  var t=null,go1=function(){RG.limit=40;clearTimeout(t);t=setTimeout(regList,250)};
  $('#rgq').oninput=go1;$('#rgp').onchange=go1;$('#rgs').onchange=go1;regList()
 }catch(e){$('#main').innerHTML='<h2>School Registry</h2><div class="card">'+esc(e.message)+'</div>'}}
async function regList(more){
 if(more===true)RG.limit+=60;
 try{
  var d=await api('regList',{text:$('#rgq').value,filters:{province:$('#rgp').value,sheet:$('#rgs').value},limit:RG.limit});
  $('#rgl').innerHTML=(d.rows.length?'<div class="tw"><table><thead><tr><th>School</th><th>EMIS</th><th>District</th><th>Status</th><th>Sheet</th><th>Last active</th><th></th></tr></thead><tbody>'+
   d.rows.map(function(r,i){RG.rows=d.rows;return'<tr><td>'+esc(r.name)+'</td><td>'+esc(r.emisNo)+'</td><td>'+esc(r.district)+'</td><td>'+esc(r.status)+'</td><td>'+(r.sheetCreated?esc(String(r.sheetCreated).slice(0,10)):'Not yet')+'</td><td>'+esc(String(r.lastActive||'-').slice(0,10))+'</td><td>'+(r.status==='Live'?'<button class="s" onclick="openSchool(RG.rows['+i+'].id,RG.rows['+i+'].name)">Open</button>':'')+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="note">No schools match.</div>')+
   '<div class="note">Showing '+d.rows.length+' of '+d.total.toLocaleString()+'</div>'+(d.total>d.rows.length?'<div class="bar"><button class="s" onclick="regList(true)">Show 60 more</button></div>':'')
 }catch(e){$('#rgl').innerHTML='<div class="note">'+esc(e.message)+'</div>'}}
async function regSync(){
 $('#rgmsg').textContent='Syncing with the master list...';
 try{var r=await api('regSync',{});$('#rgmsg').textContent=r.added+' new schools added, '+r.updated+' updated. '+r.live.toLocaleString()+' live.';regPage()}catch(e){$('#rgmsg').textContent=e.message}}
async function regUpgrade(){
 $('#rgmsg').textContent='Updating school sheets (this can take a few minutes)...';
 try{var r=await api('regUpgrade',{});$('#rgmsg').textContent=r.upgraded+' sheets updated'+(r.done?'. All school sheets are up to date.':'. '+r.remaining+' still to do. Tap again, or leave it: the daily job carries on.')}catch(e){$('#rgmsg').textContent=e.message}}
xReg('School Registry',regPage,function(){return!!USER&&USER.role==='admin'});
XGRAPH['School Registry']=async function(){
 var s=RG.stats||await api('regStats',{}),pv=Object.keys(s.byProvince).sort();
 return{title:'School registry',charts:[
  {name:'Live schools and school sheets created, by province',spec:{type:'bar',cat:'Province',labels:pv,series:[{name:'Live',values:pv.map(function(p){return s.byProvince[p].live})},{name:'Sheets created',values:pv.map(function(p){return s.byProvince[p].sheets})}]}},
  {name:'Schools by status',spec:{type:'donut',cat:'Status',labels:['Live','Closed','Suspended'],series:[{name:'Schools',values:[s.live,s.closed,s.suspended]}]}}]}};
if(typeof buildNav==='function'&&document.getElementById('app')&&document.getElementById('app').style.display==='block')buildNav();
loadScript('features15.js').catch(function(){toast('Could not load features15.js')});
