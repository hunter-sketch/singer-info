/* Independent, fail-safe header controls. Kept separate from the main dashboard app. */
(()=> {
 'use strict';
 const body=document.body;
 const theme=document.getElementById('themeToggle');
 const menu=document.getElementById('menu');
 const nav=document.getElementById('nav');
 const backdrop=document.getElementById('mobileNavBackdrop');
 const paintTheme=()=>{
  if(!theme)return;
  const dark=body.classList.contains('theme-dark');
  theme.innerHTML=dark
   ? '<span class="theme-toggle-icon">☀</span><span class="theme-toggle-label">Light mode</span>'
   : '<span class="theme-toggle-icon">☾</span><span class="theme-toggle-label">Dark mode</span>';
  theme.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');
  theme.title=dark?'Switch to light theme':'Switch to dark theme';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#0b1728':'#ffffff');
 };
 const closeMenu=()=>{
  nav?.classList.remove('open');
  body.classList.remove('nav-drawer-open');
  menu?.setAttribute('aria-expanded','false');
 };
 // Expose the close handler for app.js page navigation.
 window.closeMobileNav=closeMenu;
 try {
  const saved=window.localStorage.getItem('singer-info-theme');
  if(saved==='dark')body.classList.add('theme-dark');
 } catch(_error) {}
 paintTheme();
 if(theme&&!theme.dataset.siBound){
  theme.dataset.siBound='1';
  theme.addEventListener('click',()=>{
   const dark=body.classList.toggle('theme-dark');
   try{window.localStorage.setItem('singer-info-theme',dark?'dark':'light')}catch(_error){}
   paintTheme();
  });
 }
 if(menu&&!menu.dataset.siBound){
  menu.dataset.siBound='1';
  menu.addEventListener('click',()=>{
   const opening=!nav?.classList.contains('open');
   nav?.classList.toggle('open',opening);
   body.classList.toggle('nav-drawer-open',opening);
   menu.setAttribute('aria-expanded',String(opening));
  });
 }
 backdrop?.addEventListener('click',closeMenu);
 document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu()});
 nav?.querySelectorAll('[data-nav]').forEach(button=>button.addEventListener('click',closeMenu));
})();
