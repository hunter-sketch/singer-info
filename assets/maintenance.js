/* Singer Info temporary maintenance gate.
   Cloudflare/public domains show the under-development screen.
   GitHub Pages stays accessible for private development checks.
   Remove this hostname exception when the public site is ready. */
(() => {
  const hostname = window.location.hostname.toLowerCase();
  const IS_GITHUB_PAGES = hostname === "github.io" || hostname.endsWith(".github.io");
  const MAINTENANCE_MODE = true; // Keep the public site under development; Agent Portal links remain available.
  if (!MAINTENANCE_MODE) return;
  // Agent Portal is the only public workspace allowed through the maintenance gate.
  if (window.location.hash === "#agent-desk") {
    const returnToMaintenance = () => {
      if (window.location.hash !== "#agent-desk") window.location.replace(window.location.pathname + window.location.search);
    };
    window.addEventListener("hashchange", returnToMaintenance);
    document.addEventListener("click", event => {
      const nav = event.target.closest && event.target.closest("[data-nav]");
      if (nav && nav.dataset.nav !== "agent-desk") {
        window.setTimeout(() => window.location.replace(window.location.pathname + window.location.search), 0);
      }
    }, true);
    return;
  }

  const css = `
    :root{color-scheme:dark}
    html,body{width:100%!important;height:100%!important;min-height:100%!important;margin:0!important;padding:0!important;background:#06101f!important}
    body{overflow:hidden!important;overscroll-behavior:none!important}
    body>*:not(#si-maintenance){display:none!important;visibility:hidden!important}
    #si-maintenance{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;height:100dvh!important;min-height:100svh!important;z-index:2147483647;display:grid;place-items:center;overflow:auto;overscroll-behavior:contain;padding:clamp(14px,3vh,26px) 18px;box-sizing:border-box;color:#edf6ff;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;background:radial-gradient(ellipse at 50% 5%,rgba(24,104,145,.25),transparent 42%),radial-gradient(ellipse at 90% 90%,rgba(22,67,111,.22),transparent 38%),linear-gradient(145deg,#050d1a,#0a1a2e 55%,#071323)}
    #si-maintenance *{box-sizing:border-box}
    .si-m-card{position:relative;width:min(100%,650px);padding:clamp(26px,5vw,48px);text-align:center;border:1px solid rgba(111,204,235,.2);border-radius:30px;background:linear-gradient(145deg,rgba(16,38,61,.94),rgba(8,23,41,.96));box-shadow:0 28px 90px rgba(0,0,0,.42),inset 0 1px rgba(255,255,255,.05);overflow:hidden}
    .si-m-card:before{content:"";position:absolute;inset:-1px auto auto 12%;width:76%;height:1px;background:linear-gradient(90deg,transparent,#55d8ef,transparent);box-shadow:0 0 24px #38c9e8}
    .si-m-brand{display:inline-flex;align-items:center;gap:10px;margin-bottom:30px;color:#dff8ff;font-weight:750;letter-spacing:.12em;font-size:12px;text-transform:uppercase}
    .si-m-brand-mark{display:grid;place-items:center;width:34px;height:34px;border:1px solid rgba(89,218,240,.45);border-radius:11px;color:#6ce4f2;background:rgba(47,190,220,.1);font-size:18px}
    .si-m-visual{position:relative;width:220px;height:210px;margin:0 auto 20px;display:grid;place-items:center}
    .si-m-ring{position:absolute;inset:20px 13px;border:1px solid rgba(88,207,234,.23);border-radius:50%;animation:si-m-spin 18s linear infinite}
    .si-m-ring:before,.si-m-ring:after{content:"";position:absolute;width:9px;height:9px;border-radius:50%;background:#6be5f3;box-shadow:0 0 17px #54d8ee}
    .si-m-ring:before{top:15px;left:25px}.si-m-ring:after{right:7px;bottom:38px;width:6px;height:6px}
    .si-m-ring2{position:absolute;inset:34px 28px;border:1px dashed rgba(91,184,220,.35);border-radius:50%;animation:si-m-spin 24s linear infinite reverse}
    .si-m-robot{position:relative;z-index:1;width:190px;height:190px;overflow:visible;filter:drop-shadow(0 12px 24px rgba(0,190,230,.2));animation:si-m-float 4s ease-in-out infinite}
    @keyframes si-m-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
    .si-m-status{display:inline-flex;align-items:center;gap:9px;padding:8px 13px;border:1px solid rgba(91,207,228,.22);border-radius:999px;background:rgba(36,159,190,.1);color:#8ce8f4;font-size:11px;font-weight:750;letter-spacing:.13em;text-transform:uppercase}
    .si-m-dot{width:7px;height:7px;border-radius:50%;background:#55d9e9;box-shadow:0 0 12px #55d9e9;animation:si-m-pulse 1.6s ease-in-out infinite}
    .si-m-title{margin:20px 0 12px;font-size:clamp(27px,5vw,40px);line-height:1.14;letter-spacing:-.035em;font-weight:760}
    .si-m-title span{background:linear-gradient(90deg,#f3fbff,#77e2f0);background-clip:text;-webkit-background-clip:text;color:transparent}
    .si-m-copy{max-width:480px;margin:0 auto;color:#a9bed1;font-size:15px;line-height:1.85}
    .si-m-divider{height:1px;margin:30px 0 22px;background:linear-gradient(90deg,transparent,rgba(114,179,207,.25),transparent)}
    .si-m-note{color:#7793aa;font-size:12px;line-height:1.7}
    .si-m-agent-link{display:inline-flex;align-items:center;justify-content:center;min-height:46px;margin-top:22px;padding:0 22px;border:1px solid rgba(111,235,235,.48);border-radius:13px;background:linear-gradient(135deg,#138da0,#235e9d);color:#f2ffff;text-decoration:none;font-size:13px;font-weight:800;letter-spacing:.01em;box-shadow:0 9px 26px rgba(10,126,157,.22);transition:transform .2s,filter .2s}.si-m-agent-link:hover{transform:translateY(-2px);filter:brightness(1.12)}\n    .si-m-refresh{margin-top:25px;min-height:45px;padding:0 22px;border:1px solid rgba(104,221,239,.35);border-radius:13px;background:linear-gradient(135deg,#147b9a,#155477);color:#effcff;font-weight:700;font-size:13px;cursor:pointer;box-shadow:0 8px 25px rgba(10,126,157,.18);transition:transform .2s,filter .2s}
    .si-m-refresh:hover{transform:translateY(-2px);filter:brightness(1.12)}
    .si-m-footer{margin-top:23px;color:#617e96;font-size:11px;letter-spacing:.04em}
    .si-m-developer{display:flex;align-items:center;gap:11px;margin:22px auto 0;padding:11px 13px;width:min(100%,390px);text-align:left;border:1px solid rgba(105,191,220,.18);border-radius:14px;background:rgba(4,16,30,.48)}
    .si-m-dev-avatar{width:38px;height:38px;flex:0 0 38px;border-radius:11px;border:1px solid rgba(95,220,239,.45);object-fit:cover}
    .si-m-dev-info{display:flex;flex:1;min-width:0;flex-direction:column;gap:2px}
    .si-m-dev-label{font-size:8px;font-weight:800;letter-spacing:.13em;color:#77dce9}
    .si-m-dev-name{font-size:12px;font-weight:750;color:#e9f5ff}
    .si-m-dev-mail{font-size:10px;color:#83dce9;text-decoration:none;overflow-wrap:anywhere}
    .si-m-dev-link{flex:0 0 auto;padding:8px 10px;border:1px solid rgba(104,221,239,.25);border-radius:9px;background:rgba(40,160,190,.1);color:#dffaff;text-decoration:none;font-size:10px;font-weight:750}
    .si-m-dev-link:hover{background:rgba(40,160,190,.2)}

    @keyframes si-m-spin{to{transform:rotate(360deg)}}@keyframes si-m-pulse{50%{opacity:.45;transform:scale(.78)}}
    @media(max-width:480px){#si-maintenance{padding:16px 12px}.si-m-card{border-radius:24px;padding:28px 20px}.si-m-visual{width:190px;height:180px;margin-bottom:14px}.si-m-robot{width:166px;height:166px}.si-m-copy{font-size:14px}}
    @media(prefers-reduced-motion:reduce){.si-m-ring,.si-m-ring2,.si-m-dot{animation:none}}
    /* Refined bilingual maintenance experience */
    #si-maintenance{display:flex;align-items:center;justify-content:center;overflow-x:hidden;overflow-y:auto;padding:clamp(20px,4vh,42px) 16px;background:radial-gradient(ellipse at 50% 0%,rgba(33,157,190,.24),transparent 46%),radial-gradient(ellipse at 100% 100%,rgba(64,100,185,.18),transparent 42%),linear-gradient(145deg,#030b17 0%,#081a2d 52%,#071326 100%)}
    .si-m-card{flex:0 0 auto;width:min(100%,690px);margin:auto;padding:clamp(25px,5vw,50px);border:1px solid rgba(111,220,238,.24);border-radius:30px;background:linear-gradient(155deg,rgba(16,43,67,.97),rgba(7,22,40,.98));box-shadow:0 30px 100px rgba(0,0,0,.48),inset 0 1px rgba(255,255,255,.07)}
    .si-m-brand{margin-bottom:20px;letter-spacing:.16em}
    .si-m-visual{height:190px;margin-bottom:8px}
    .si-m-status{padding:9px 15px;letter-spacing:.1em;background:rgba(41,179,195,.12);border-color:rgba(91,226,235,.3)}
    .si-m-title{margin:20px 0 13px;font-size:clamp(29px,5.5vw,43px);line-height:1.22}
    .si-m-title span{background:linear-gradient(90deg,#80eff2,#9abaff);background-clip:text;-webkit-background-clip:text}
    .si-m-copy{max-width:520px;font-size:15px;line-height:1.9;color:#b7cadd}
    .si-m-bangla{max-width:530px;margin:13px auto 0;color:#e2f3ff;font-size:clamp(15px,2.5vw,17px);font-weight:650;line-height:1.9;letter-spacing:0}
    .si-m-note{max-width:500px;margin:0 auto;color:#8da9c0;font-size:13px;line-height:1.9}
    .si-m-divider{margin:25px 0 19px}
    .si-m-footer{margin-top:21px;font-size:11px}
    .si-m-developer{margin-top:20px}
    /* Final color-system refinement: deep ink, clear aqua, and restrained electric blue */
    #si-maintenance{background:radial-gradient(ellipse at 50% 8%,rgba(36,190,211,.20),transparent 42%),radial-gradient(ellipse at 8% 88%,rgba(49,104,204,.16),transparent 38%),linear-gradient(135deg,#050d1c 0%,#0a2037 52%,#07172b 100%)}
    .si-m-card{border-color:rgba(105,220,237,.32);background:linear-gradient(150deg,rgba(17,48,75,.98) 0%,rgba(9,28,51,.985) 58%,rgba(8,24,44,.99) 100%);box-shadow:0 30px 90px rgba(0,0,0,.46),0 0 48px rgba(25,174,205,.08),inset 0 1px rgba(226,250,255,.09)}
    .si-m-card:before{height:2px;background:linear-gradient(90deg,transparent,#72f0f0 25%,#78aaff 75%,transparent);box-shadow:0 0 22px rgba(77,220,238,.55)}
    .si-m-brand{color:#e9fbff}.si-m-brand-mark{color:#8af4f2;border-color:rgba(116,238,239,.58);background:linear-gradient(145deg,rgba(49,202,207,.2),rgba(57,125,220,.13));box-shadow:0 0 20px rgba(67,207,224,.1)}
    .si-m-ring{border-color:rgba(99,224,235,.3)}.si-m-ring2{border-color:rgba(117,164,244,.34)}
    .si-m-status{color:#a8fbf5;border-color:rgba(102,231,224,.38);background:linear-gradient(90deg,rgba(27,177,177,.16),rgba(41,123,205,.13));box-shadow:inset 0 1px rgba(255,255,255,.06)}
    .si-m-dot{background:#69f3d8;box-shadow:0 0 13px rgba(105,243,216,.9)}
    .si-m-title{color:#f3f8ff}.si-m-title span{background:linear-gradient(95deg,#80f2e7 0%,#8edbff 48%,#a9baff 100%);background-clip:text;-webkit-background-clip:text;color:transparent}
    .si-m-copy{color:#c0d2e5}.si-m-bangla{color:#effaff;text-shadow:0 1px 12px rgba(69,191,220,.08)}
    .si-m-divider{background:linear-gradient(90deg,transparent,rgba(117,204,225,.4),rgba(133,166,236,.28),transparent)}
    .si-m-note{color:#a5bbd0}.si-m-footer{color:#8ba8c1}
    .si-m-developer{border-color:rgba(110,204,232,.27);background:linear-gradient(110deg,rgba(7,23,42,.82),rgba(14,39,64,.72));box-shadow:inset 0 1px rgba(255,255,255,.045)}
    .si-m-dev-avatar{border-color:rgba(112,235,235,.58);box-shadow:0 0 16px rgba(60,199,220,.12)}.si-m-dev-label{color:#83e8e7}.si-m-dev-name{color:#f2f8ff}.si-m-dev-mail{color:#91e5f4}
    .si-m-dev-link{border-color:rgba(111,220,235,.38);background:linear-gradient(135deg,rgba(25,161,176,.2),rgba(54,113,197,.18));color:#e8fdff}
    @media(prefers-reduced-motion:reduce){.si-m-robot{animation:none}}
    @media(max-width:600px){#si-maintenance{align-items:flex-start;padding:18px 12px max(22px,env(safe-area-inset-bottom))}.si-m-card{width:min(100%,480px);margin:auto;padding:24px 18px;border-radius:24px}.si-m-visual{height:155px;width:180px;margin-bottom:8px}.si-m-robot{width:150px;height:150px}.si-m-title{font-size:clamp(26px,7vw,31px)}.si-m-copy{font-size:13px;line-height:1.8}.si-m-bangla{font-size:15px}.si-m-note{font-size:12px}.si-m-divider{margin:20px 0 15px}.si-m-developer{width:100%;margin-top:17px}}
  `;
  const style=document.createElement("style");style.textContent=css;document.head.appendChild(style);
  const screen=document.createElement("main");screen.id="si-maintenance";screen.setAttribute("role","main");
  screen.innerHTML=`
    <section class="si-m-card" aria-labelledby="si-m-title">
      <div class="si-m-brand"><span class="si-m-brand-mark">S</span> SINGER INFO PORTAL</div>
      <div class="si-m-visual" aria-hidden="true"><div class="si-m-ring"></div><div class="si-m-ring2"></div><svg class="si-m-robot" viewBox="0 0 220 220" role="img" aria-label="Friendly Singer Info helper robot">
        <defs><linearGradient id="siRobotShell" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".55" stop-color="#dcecff"/><stop offset="1" stop-color="#91b5d4"/></linearGradient><linearGradient id="siRobotBlue" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#7af5ff"/><stop offset="1" stop-color="#078bbd"/></linearGradient><linearGradient id="siRobotVisor" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#173653"/><stop offset="1" stop-color="#061426"/></linearGradient></defs>
        <path d="M109 31 119 12l7 2-5 25" fill="none" stroke="#b9d9ed" stroke-width="7" stroke-linecap="round"/><circle cx="128" cy="12" r="9" fill="#54e8fa" stroke="#bafaff" stroke-width="3"/>
        <path d="M48 81c-13-8-17 7-12 17l10 19c5 9 18 9 23 0l7-12M171 82c13-8 17 7 12 17l-10 19c-5 9-18 9-23 0l-7-12" fill="none" stroke="#a9c7df" stroke-width="12" stroke-linecap="round"/>
        <rect x="65" y="62" width="90" height="75" rx="27" fill="url(#siRobotShell)" stroke="#7da9ca" stroke-width="3"/><rect x="75" y="75" width="70" height="48" rx="17" fill="url(#siRobotVisor)" stroke="#4bd9ef" stroke-width="2"/>
        <path d="M91 97q7-12 14 0M115 97q7-12 14 0" fill="none" stroke="#6cf1ff" stroke-width="5" stroke-linecap="round"/><path d="M101 108q9 8 18 0" fill="none" stroke="#6cf1ff" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="65" cy="99" r="12" fill="#dcecff" stroke="#36c8e8" stroke-width="4"/><circle cx="155" cy="99" r="12" fill="#dcecff" stroke="#36c8e8" stroke-width="4"/>
        <path d="M83 139h54l13 42q-34 20-80 0z" fill="url(#siRobotShell)" stroke="#7da9ca" stroke-width="3"/><circle cx="110" cy="158" r="12" fill="#0b2b47" stroke="#39d9f2" stroke-width="4"/><circle cx="110" cy="158" r="4" fill="#8effff"/>
        <path d="M84 177 74 198q-2 8 7 9h24q8-3 5-11l-7-18M136 177l10 21q2 8-7 9h-24q-8-3-5-11l7-18" fill="url(#siRobotShell)" stroke="#7da9ca" stroke-width="3"/>
        <path d="m48 140-16 21q-5 8 4 13l10 4 18-25M172 140l16 21q5 8-4 13l-10 4-18-25" fill="url(#siRobotShell)" stroke="#7da9ca" stroke-width="5" stroke-linecap="round"/>
        <path d="m30 150 15-7 13 9-7 15-16 3z" fill="url(#siRobotBlue)" stroke="#8cf6ff" stroke-width="2"/><path d="m179 150 12-7 10 11-7 15-14 1z" fill="url(#siRobotBlue)" stroke="#8cf6ff" stroke-width="2"/>
        <path d="M20 184h24M176 184h24" stroke="#55e8fa" stroke-width="3" stroke-linecap="round" opacity=".8"/>
      </svg></div>
      <div class="si-m-status"><span class="si-m-dot"></span> WEBSITE UNDER DEVELOPMENT · ওয়েবসাইটে কাজ চলছে</div>
      <h1 class="si-m-title" id="si-m-title">আমরা তৈরি করছি<br><span>আরও উন্নত একটি অভিজ্ঞতা</span></h1>
      <p class="si-m-copy">Singer Info Portal is temporarily unavailable while we improve the website. Our team is working to make your experience smoother, faster and more reliable.</p>
      <p class="si-m-bangla" lang="bn">আমরা ওয়েবসাইটের তথ্য, ফিচার ও পারফরম্যান্স উন্নত করার কাজ করছি। কাজ সম্পন্ন হলে সবার জন্য আবার চালু করা হবে।</p>
      <a class="si-m-agent-link" href="#agent-desk" target="_blank" rel="noopener">↗ &nbsp; Open Agent Portal</a>\n      <div class="si-m-divider"></div>
      <p class="si-m-note" lang="bn">সাময়িক অসুবিধার জন্য আমরা আন্তরিকভাবে দুঃখিত।<br>আপনার ধৈর্য ও সহযোগিতার জন্য ধন্যবাদ।</p>
      <div class="si-m-footer">ধন্যবাদ আপনার সঙ্গে থাকার জন্য · SINGER INFO</div>
      <div class="si-m-developer" aria-label="Developer contact">
        <img class="si-m-dev-avatar" src="https://avatars.githubusercontent.com/u/186193147?v=4" alt="Developer profile">
        <div class="si-m-dev-info"><span class="si-m-dev-label">DESIGNED &amp; DEVELOPED WITH CARE</span><span class="si-m-dev-name">Mahfuzur Rahman</span><a class="si-m-dev-mail" href="mailto:rahmahmahfuzur636@gmail.com">rahmahmahfuzur636@gmail.com</a></div>
        <a class="si-m-dev-link" href="mailto:rahmahmahfuzur636@gmail.com">যোগাযোগ ↗</a>
      </div>
    </section>`;
  document.body.appendChild(screen);
})();
