/* SM App: School Emblem. The principal or deputy uploads the school's emblem or logo once.
   It then appears in the header and on report cards, statements, profiles, excursion forms and other printed pages.
   Until one is uploaded, a placeholder with the school's initials is used. */

xAddMenu('Admin',['School Emblem']);
var EM={data:''};
function emFit(img,size,q){
 var c=document.createElement('canvas');c.width=c.height=size;var g=c.getContext('2d'),r=Math.min(size/img.width,size/img.height),w=img.width*r,h=img.height*r;
 g.drawImage(img,(size-w)/2,(size-h)/2,w,h);return c.toDataURL('image/png')}
async function emPage(){
 var may=xCan('SchoolLogo',true);
 $('#main').innerHTML='<h2>School Emblem</h2><div class="note">Upload your school\'s emblem or logo once. It then appears in the header and on report cards, statements, learner profiles, excursion forms and other printed pages. Use a clear, square-ish picture on a plain or transparent background.</div>'+
  '<div class="sec"><div style="display:flex;gap:16px;align-items:center"><img id="emc" alt="" width="120" height="120" style="object-fit:contain;border:1px solid var(--bd);border-radius:10px;background:#fff" src="'+LOGO.url+'"><div><b>'+(LOGO.real?'Your emblem':'Placeholder (no emblem uploaded yet)')+'</b><div class="note">'+esc(xSchoolName())+'</div></div></div></div>'+
  (may?'<div class="sec"><label>Choose a picture (PNG, JPEG or WebP)<input id="emf" type="file" accept="image/png,image/jpeg,image/webp"></label><div id="emm" class="note"></div><div class="bar"><button class="p" id="emsv" onclick="emSave()" disabled>Save emblem</button>'+(LOGO.real?'<button class="s" onclick="emRemove()">Remove emblem</button>':'')+'</div></div>':'<div class="note">Only the principal or deputy can change the emblem.</div>');
 if(may)$('#emf').onchange=emPick}
function emPick(){
 var f=this.files[0];if(!f)return;
 if(f.size>8e6)return toast('That picture is too large. Choose one under 8 MB.');
 var fr=new FileReader();fr.onload=function(){
  var img=new Image();img.onload=function(){
   var sz=[256,200,160,128,96],out='';for(var i=0;i<sz.length;i++){out=emFit(img,sz[i]);if(out.length<=44000)break}
   if(out.length>44000)return toast('Could not make that picture small enough. Try a simpler picture.');
   EM.data=out;$('#emc').src=out;$('#emm').textContent='Ready to save ('+Math.round(out.length/1000)+' KB). This is how it will look.';$('#emsv').disabled=false};
  img.onerror=function(){toast('That file is not a picture we can read')};img.src=fr.result};
 fr.readAsDataURL(f)}
async function emSave(){
 try{await api('logoSave',{data:EM.data});await xLogoLoad();toast('Emblem saved');emPage()}catch(e){toast(e.message)}}
async function emRemove(){
 if(!confirm('Remove the emblem? The placeholder will be used instead.'))return;
 try{await api('logoSave',{data:''});await xLogoLoad();toast('Emblem removed');emPage()}catch(e){toast(e.message)}}
xReg('School Emblem',emPage,function(){return xCan('SchoolLogo',false)});
if(typeof buildNav==='function'&&document.getElementById('app')&&document.getElementById('app').style.display==='block')buildNav();
