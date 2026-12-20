'use strict';
const versionDialog=document.querySelector('#versionDialog');
const app=document.querySelector('#app'),dialog=document.querySelector('dialog');
const notice=document.querySelector('#notice'),confirmAction=document.querySelector('#confirm');
const base={name:'Hill Battle',rules:HillRules.defaults};
const localKey='hill-battle:workspaces',ownerKey='hill-battle:build-owners';
const mount=location.href.split('#')[0];
const art='<img class="mascot" src="../../games/aviator.png" width="180" alt="Hill Battle aviator">';
const icons={
 play:'M6 4 20 12 6 20Z',
 edit:'M4 15 16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1 1-6ZM14 5l5 5',
 layers:'M2 7 12 2 22 7 12 12ZM2 12l10 5 10-5M2 17l10 5 10-5',
 back:'M20 12H4m7 7-7-7 7-7',
 close:'M6 6l12 12M6 18 18 6',
 copy:'M11 8h8q2 0 2 2v9q0 2-2 2h-8q-2 0-2-2v-9q0-2 2-2ZM5 16q-2 0-2-2V5q0-2 2-2h9q2 0 2 2',
 share:'M3 18Q4 9 13 8V4L21 11 13 18V14Q6 14 3 18Z',
 publish:'M6 18C0 17 1 9 6 9C7 2 17 2 19 9C24 10 23 18 18 18M12 21V10M8 14L12 10 16 14',
 more:'M5 12h.1M12 12h.1M19 12h.1',
 add:'M5 12h14M12 5v14'
};
let timer;
function notify(text){
 clearTimeout(timer);notice.textContent=text;
 timer=setTimeout(()=>notice.textContent='',3600);
}
function el(parent,tag,text='',className=''){
 const node=document.createElement(tag);node.textContent=text;node.className=className;parent.append(node);return node;
}
function button(parent,text,action,cls='',icon){
 const node=el(parent,'button',text,cls);node.type='button';
 if(icon)node.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path stroke-width="'+(icon==='more'?4:1.7)+'" fill="'+(icon==='play'?'currentColor':'none')+'" d="'+icons[icon]+'"/></svg>');
 node.onclick=action;return node;
}
function modal(title,description,action,fn,url){
 dialog.querySelector('h2').textContent=title;dialog.querySelector('p').textContent=description;
 const input=dialog.querySelector('input');input.hidden=!url;input.value=url||'';
 input.onclick=()=>input.select();
 confirmAction.textContent=action;confirmAction.disabled=false;
 confirmAction.onclick=async()=>{
   confirmAction.disabled=true;
   try{await fn(input)}catch{
     if(url){input.select();dialog.querySelector('p').textContent='Copy the selected link manually.'}
     else dialog.querySelector('p').textContent='Could not update this version. Refresh the library and check your local server.';
   }finally{confirmAction.disabled=false}
 };
 if(!dialog.open)dialog.showModal();
}
function read(key,fallback){
 const value=localStorage.getItem(key);
 return value===null?fallback:JSON.parse(value);
}
function drafts(){
 const entries=read(localKey,[]);
 if(!Array.isArray(entries))throw Error('Library unavailable');
 return entries.filter(v=>v&&/^[a-f0-9]{20}$/.test(v.id)&&typeof v.name==='string');
}
function store(entries){
 try{localStorage.setItem(localKey,JSON.stringify(entries));return true}
 catch{notify('Could not save. Check available browser storage.');return false}
}
function go(view){location.hash=view}
let match;
function play(v){
 if(match)return;
 match=document.createElement('iframe');
 match.id='match';match.title=v.name+' game';
 if(v.id)match.setAttribute('sandbox','allow-scripts allow-pointer-lock');
 match.allow='fullscreen';
 match.src=(v.id?'../builds/'+v.id+'/index.html':'../index.html')+'#run='+HillRules.encode(v);
 match.onload=()=>match?.contentWindow.focus();
 document.body.append(match);
}
function leave(){
 if(!match)return;
 match.remove();match=null;pollBuilds();
}
window.addEventListener('message',e=>{
 if(!match||e.source!==match.contentWindow)return;
 if(e.data==='hill-battle:exit')leave();
 else if(e.data?.type==='hill-battle:viewport'){
   const ratio=e.data.width/match.clientWidth;
   // Some embedded browsers run sandboxed documents in device pixels.
   const scale=ratio>1.25&&ratio<=4&&Math.abs(e.data.height/match.clientHeight-ratio)<.02?1/ratio:1;
   match.contentWindow.postMessage({type:'hill-battle:scale',scale},'*');
 }
});
function share(title,url){
 modal(title,'Open this link in another browser on this computer while the preview is running.','Copy link',async()=>{
   await navigator.clipboard.writeText(url);dialog.close();notify('Link copied');
 },url);
}
async function api(endpoint,method='GET',data){
 const response=await fetch('../'+endpoint,{method,cache:'no-store',
   headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});
 if(!response.ok)throw Error('Cannot reach the local build');
 return response.json();
}
const lookup=id=>api('drafts/'+id);
function publish(v){
 const text='Publish build '+v.revision+' to the local preview? This includes the game files and settings. Future edits will stay in your draft.';
 modal('Publish “'+v.name+'”?',text,'Publish',async()=>{
   const owners=read(ownerKey,{});
   localStorage.setItem(ownerKey,JSON.stringify(owners));
   const result=await api('versions','POST',{id:v.id,key:v.key,revision:v.revision});
   owners[result.id]=result.key;localStorage.setItem(ownerKey,JSON.stringify(owners));
   dialog.close();go('v/'+result.id);
 });
}
function home(){
 app.className='landing';
 const section=el(app,'section'),brand=el(section,'div');
 brand.innerHTML=art;el(brand,'h1','Hill Battle');
 const stack=el(section,'div','','stack');
 button(stack,'Play',()=>play(base),'primary','play');
 button(stack,'Change it',()=>nameCopy(base),'','edit');
 button(stack,'My versions',()=>go('mine'),'plain','layers');
}
function back(label='Hill Battle',path=''){button(app,label,()=>go(path),'soft plain','back')}
function summary(v){
 const r=v.rules;
 return r.levels+' level'+(r.levels===1?'':'s')+' · '+r.seconds+'s each · '+r.pace+'% speed';
}
function versionModal(title){
 versionDialog.replaceChildren();
 const header=el(versionDialog,'header');
 el(header,'h3',title).id='versionTitle';
 button(header,'',()=>versionDialog.close(),'plain','close').setAttribute('aria-label','Close');
 const content=el(versionDialog,'form','','versionStack');
 content.onsubmit=e=>e.preventDefault();
 if(!versionDialog.open)versionDialog.showModal();
 return content;
}
function nameCopy(source){
 const form=versionModal('Change it');
 el(form,'p','Name your copy of '+source.name+'.');
 const name=el(form,'input');name.setAttribute('aria-label','Version name');name.maxLength=60;
 const prefix=source===base?'My Hill Battle':source.name+' copy';
 let i=2,suggestion=prefix.slice(0,55);
 const used=n=>drafts().some(v=>v.name===n);
 while(used(suggestion))suggestion=prefix.slice(0,52)+' '+i++;
 name.value=suggestion;
 const submit=el(form,'button','Create version','primary');submit.type='submit';
 const error=el(form,'small','','error');error.setAttribute('role','alert');
 form.onsubmit=async e=>{
   e.preventDefault();
   const title=name.value.trim();
   if(!title||used(title)){error.textContent='Choose a unique name.';return}
   if(submit.disabled)return;
   submit.disabled=true;
   try{
     if(!store(drafts()))throw Error();
     const copy=await api('drafts','POST',{name:title,source:source.id});
     if(!store([copy,...drafts()]))throw Error();
     if(!versionDialog.open||!form.isConnected)return;
     history.replaceState(null,'','#mine');app.className='';app.replaceChildren();
     library(false);agent(copy);
   }catch{
     error.textContent='Could not create a local copy. Check browser storage and the preview server.';
     submit.disabled=false;
   }
 };
}
function agent(v){
 const form=versionModal(v.name);
 el(form,'p','Paste this into your coding agent.');
 const text=el(form,'textarea');text.readOnly=true;text.rows=5;text.setAttribute('aria-label','Agent prompt');
 const folder='Hill Battle Versions/'+v.id+'/';
 const port=location.port||'8743';
 text.value=[
   'Edit my local Hill Battle version in the Commonstreet repository'+(v.root?' at '+v.root:'')+'.',
   'My copy is '+folder+' and its ID is '+v.id+'.',
   'Read AGENTS.md, commonstreet/hilltop/AGENTS.md and the copy’s AGENTS.md first. Ask what I want to change, then implement it in my copy only. You can change the game code, assets and settings. Keep existing work intact.',
   'Check the modified scripts, then run this from the repository root:',
   'python3 commonstreet/tools/hill_versions.py build '+v.id+' --port '+port,
   'Play and verify the local build with sound off in the Codex in-app browser at '+mount+'#draft/'+v.id+'. Rebuild after any further edits.',
   'Give me the tested link and build number. Leave publishing to me. Do not commit, push or deploy.'
 ].join('\n\n');
 const copy=button(form,'Copy prompt',async()=>{
   text.select();
   try{await navigator.clipboard.writeText(text.value);copy.lastChild.textContent='Copied'}
   catch{error.textContent='Select and copy the text above.'}
 },'primary','copy');
 const details=el(form,'details');el(details,'summary','Agent rules');
 el(details,'p','Your agent edits only this folder, builds the game locally and tests it with sound off. You decide when to publish.');
 el(details,'code',folder);el(details,'p','Repository rules in commonstreet/hilltop/AGENTS.md');
 button(form,'My versions',()=>{versionDialog.close();route()},'plain');
 const error=el(form,'small','','error');
}
function draftMenu(v){
 const menu=versionModal(v.name);
 el(menu,'p',v.revision?'Local build '+v.revision+' · '+summary(v):'Waiting for your agent to build this copy.');
 button(menu,'Change it',()=>agent(v),'plain','edit');
 button(menu,'Duplicate',()=>nameCopy(v),'plain','copy');
 button(menu,'Remove from library',()=>{
   versionDialog.close();
   modal('Remove '+v.name+'?','This removes the local preview and library entry. Your source folder and published versions stay intact.','Remove',async()=>{
     await api('drafts','DELETE',{id:v.id,key:v.key});
     if(store(drafts().filter(item=>item.id!==v.id))){dialog.close();route();notify('Removed from library')}
   });
 },'plain danger');
}
function row(parent,v,published){
 const item=el(parent,'article','','record'),info=el(item,'div','','info');
 el(info,'h2',v.name);el(info,'small',v.revision?'Build '+v.revision+' · '+summary(v):'Waiting for local build');
 const actions=el(item,'div','','actions');
 button(actions,'Play',()=>play(v),'primary','play');
 if(published){
   button(actions,'View',()=>go('v/'+v.id));
   button(actions,'Remix',()=>nameCopy(v));
 }else{
   button(actions,'Share',()=>share('Share '+v.name,mount+'#draft/'+v.id),'','share');
   const publishButton=button(actions,'Publish',()=>publish(v),'','publish');
   publishButton.disabled=!v.revision;
   if(!v.revision)publishButton.title='Your coding agent must build this copy first.';
   button(actions,'',()=>draftMenu(v),'more','more').setAttribute('aria-label','Version options for '+v.name);
 }
}
async function library(published){
 back();const heading=el(app,'div','','heading');
 el(heading,'h1',published?'Published':'My versions');
 button(heading,'New',()=>nameCopy(base),'primary','add');
 const tabs=el(app,'nav','','switch');
 button(tabs,'My versions',()=>go('mine'),published?'':'primary');
 button(tabs,'Published',()=>go('published'),published?'primary':'');
 const list=el(app,'div');
 if(published)el(list,'p','Published on this local preview only.');
 const entries=published?await api('versions'):await Promise.all(drafts().map(async d=>{
   try{return {...d,...await lookup(d.id)}}catch{return {...d,unavailable:true}}
 }));
 if(!entries.length){
   const empty=el(list,'div','','empty panel');
   el(empty,'p',published?'Publish a tested local build from My versions to make it playable here.':'Use New to create a local copy for your coding agent.');
   if(!published)button(empty,'Change it',()=>nameCopy(base),'primary');
 }
 for(const v of entries){
   if(v.unavailable){el(list,'p',v.name+' · Local build not available.');continue}
   row(list,v,published);
 }
}
async function snapshot(id,published){
 back(published?'Published':'Hill Battle',published?'published':'');
 const item=el(app,'article','','shared panel');
 let v;
 try{v=await lookup(id)}catch{}
 if(!v||v.published!==published){el(item,'p','This version is no longer available.');return}
 el(item,'small',published?'Published locally · Build '+v.revision:v.revision?'Local build '+v.revision:'Original copy · Waiting for local build');
 el(item,'h1',v.name);el(item,'p',summary(v));
 const actions=el(item,'div','','actions');
 button(actions,'Play',()=>play(v),'primary','play');
 button(actions,'Remix',()=>nameCopy(v),'','edit');
 button(actions,'Share',()=>share(v.name,mount+(published?'#v/':'#draft/')+id));
 const draft=drafts().find(d=>d.id===id);
 if(draft){
   button(actions,'Change it',()=>agent(draft));
   if(v.revision)button(actions,'Publish',()=>publish({...draft,...v}));
 }
 const owners=read(ownerKey,{});
 if(published&&owners[id])button(actions,'Unpublish',()=>modal('Unpublish this version?','This removes it from the local list and stops its published link working. Drafts are kept.','Unpublish',async()=>{
   await api('versions','DELETE',{id,key:owners[id]});
   delete owners[id];localStorage.setItem(ownerKey,JSON.stringify(owners));dialog.close();go('published');
 }),'plain danger');
}
async function route(){
 const path=location.hash.slice(1);
 leave();dialog.close();versionDialog.close();app.className='';app.replaceChildren();scrollTo(0,0);
 try{
   if(!path)return home();
   if(path==='mine'||path==='published')return await library(path==='published');
   if(path==='create'){home();return nameCopy(base)}
   if(/^(v|draft)\/[a-f0-9]{20}$/.test(path))return await snapshot(path.split('/')[1],path.startsWith('v/'));
   back();el(app,'p','That version could not be opened.');
 }catch{
   if(path!==location.hash.slice(1))return;
   app.replaceChildren();back();el(app,'p','Could not open this library. Check browser storage and the local preview server.');
 }
}
async function pollBuilds(){
 if(match||versionDialog.open||dialog.open||document.hidden||location.hash!=='#mine')return;
 const list=drafts();
 for(const entry of list){
   try{
     const v=await lookup(entry.id);
     if(entry.revision!==v.revision&&!match&&!dialog.open&&!versionDialog.open){
       const fresh=drafts(),same=fresh.find(d=>d.id===entry.id);
       if(same){same.revision=v.revision;store(fresh);refreshBuilds()}
     }
   }catch{}
 }
}
setInterval(pollBuilds,3500);
function refreshBuilds(){
 if(match||versionDialog.open||dialog.open||document.hidden)return;
 if(location.hash==='#mine'||location.hash.startsWith('#draft/'))route();
}
window.addEventListener('focus',pollBuilds);
window.addEventListener('hashchange',route);
window.addEventListener('pageshow',e=>{if(e.persisted)route()});
window.addEventListener('storage',e=>{if(e.key===localKey&&location.hash==='#mine')route()});
route();
