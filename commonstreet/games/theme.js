(()=>{
 document.body.insertAdjacentHTML('beforeend',`<footer id="support" aria-label="Send feedback"><button id="identity" popovertarget="account" aria-label="Account" class="plain"><span id="initial">G</span><span id="username">Guest</span></button>
<div popover id="account">
 <strong>Account</strong><p id="emailText">Guest</p>
 <div id="themes" role="group" aria-label="Theme">
 <button data-mode="system"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="white" stroke="#222"/><path d="M12 3a9 9 0 0 0 0 18Z" fill="#222" stroke="none"/></svg>System</button>
 <button data-mode="light"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>Light</button>
 <button data-mode="dark"><svg viewBox="0 0 24 24"><path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/></svg>Dark</button>
 </div>
 <button class="plain" id="switchEmail">Change email</button>
</div>
<a class="support-button" target="_blank" rel="noopener noreferrer" href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=harelifield%40gmail.com&amp;su=Commonstreet%20Playground%20-%20Bug%20report&amp;body=Hi%20Hareli%2C%0A%0AI%20found%20a%20bug%3A%0A%0AWhat%20I%20expected%3A%0A%0ASteps%20to%20reproduce%20(if%20known)%3A%0A%0ABrowser%20or%20device%3A%0A">Report a bug</a><a class="support-button" target="_blank" rel="noopener noreferrer" href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=harelifield%40gmail.com&amp;su=Commonstreet%20question">Ask a question</a></footer>`);
 const byId=id=>document.getElementById(id);
 const choices=[...byId('themes').querySelectorAll('[data-mode]')];
 const game=location.pathname.includes('/chomp/')?'Chomp':location.pathname.includes('hilltop')?'Hill Battle':'Commonstreet';
 for(const link of document.querySelectorAll('.support-button')){
   const url=new URL(link.href);
   url.searchParams.set('su',game+(link.textContent==='Report a bug'?' - Bug report':' question'));
   link.href=url.href;
 }
 function identity(){
   let email='';
   try{email=localStorage.getItem('street-email')||''}catch{}
   const name=email.split('@')[0]||'Guest';
   byId('initial').textContent=name[0].toUpperCase();
   byId('username').textContent=name;
   byId('emailText').textContent=email||'Guest';
   byId('switchEmail').textContent=email?'Change email':'Set email';
 }
 byId('switchEmail').onclick=()=>{
   const address=prompt('Email for this browser',byId('emailText').textContent==='Guest'?'':byId('emailText').textContent);
   if(address===null)return;
   if(address.trim()&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address.trim())){alert('Enter a complete email address.');return}
   if(address.trim())localStorage.setItem('street-email',address.trim());
   else localStorage.removeItem('street-email');
   identity();
 };
 identity();
 for(const choice of choices)choice.onclick=()=>{mode=choice.dataset.mode;localStorage.setItem('street-theme',mode);paint()};
 const system=matchMedia('(prefers-color-scheme:dark)');
 let mode='system';
 try{mode=localStorage.getItem('street-theme')||mode}catch{}
 function paint(){
   const dark=mode==='dark'||mode==='system'&&system.matches;
   document.documentElement.classList.toggle('dark',dark);
   choices.forEach(choice=>choice.setAttribute('aria-pressed',String(mode===choice.dataset.mode)));
 }
 system.addEventListener('change',paint);
 window.addEventListener('pageshow',()=>{identity();try{mode=localStorage.getItem('street-theme')||mode}catch{}paint()});
 paint();
})();
