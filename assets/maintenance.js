/* Singer Info temporary maintenance gate.
   Set MAINTENANCE_MODE = true to show the under-development screen site-wide.
   Set it back to false to publish the normal website again. */
(() => {
  const MAINTENANCE_MODE = false;
  if (!MAINTENANCE_MODE) return;

  const css = `
    :root{color-scheme:dark}
    html,body{margin:0!important;min-height:100%;background:#06101f!important}
    body{overflow:hidden!important}
    #si-maintenance{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;overflow:auto;padding:26px 18px;box-sizing:border-box;color:#edf6ff;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;background:radial-gradient(ellipse at 50% 5%,rgba(24,104,145,.25),transparent 42%),radial-gradient(ellipse at 90% 90%,rgba(22,67,111,.22),transparent 38%),linear-gradient(145deg,#050d1a,#0a1a2e 55%,#071323)}
    #si-maintenance *{box-sizing:border-box}
    .si-m-card{position:relative;width:min(100%,650px);padding:clamp(26px,5vw,48px);text-align:center;border:1px solid rgba(111,204,235,.2);border-radius:30px;background:linear-gradient(145deg,rgba(16,38,61,.94),rgba(8,23,41,.96));box-shadow:0 28px 90px rgba(0,0,0,.42),inset 0 1px rgba(255,255,255,.05);overflow:hidden}
    .si-m-card:before{content:"";position:absolute;inset:-1px auto auto 12%;width:76%;height:1px;background:linear-gradient(90deg,transparent,#55d8ef,transparent);box-shadow:0 0 24px #38c9e8}
    .si-m-brand{display:inline-flex;align-items:center;gap:10px;margin-bottom:30px;color:#dff8ff;font-weight:750;letter-spacing:.12em;font-size:12px;text-transform:uppercase}
    .si-m-brand-mark{display:grid;place-items:center;width:34px;height:34px;border:1px solid rgba(89,218,240,.45);border-radius:11px;color:#6ce4f2;background:rgba(47,190,220,.1);font-size:18px}
    .si-m-visual{position:relative;width:148px;height:148px;margin:0 auto 27px;display:grid;place-items:center}
    .si-m-ring{position:absolute;inset:4px;border:1px solid rgba(88,207,234,.23);border-radius:50%;animation:si-m-spin 13s linear infinite}
    .si-m-ring:before,.si-m-ring:after{content:"";position:absolute;width:9px;height:9px;border-radius:50%;background:#6be5f3;box-shadow:0 0 17px #54d8ee}
    .si-m-ring:before{top:15px;left:25px}.si-m-ring:after{right:7px;bottom:38px;width:6px;height:6px}
    .si-m-ring2{position:absolute;inset:19px;border:1px dashed rgba(91,184,220,.35);border-radius:50%;animation:si-m-spin 18s linear infinite reverse}
    .si-m-core{width:83px;height:83px;display:grid;place-items:center;border-radius:26px;border:1px solid rgba(101,222,241,.36);background:linear-gradient(145deg,rgba(54,184,215,.22),rgba(31,79,118,.28));box-shadow:0 0 42px rgba(47,190,220,.13),inset 0 1px rgba(255,255,255,.1);color:#83eafa;font-size:37px}
    .si-m-status{display:inline-flex;align-items:center;gap:9px;padding:8px 13px;border:1px solid rgba(91,207,228,.22);border-radius:999px;background:rgba(36,159,190,.1);color:#8ce8f4;font-size:11px;font-weight:750;letter-spacing:.13em;text-transform:uppercase}
    .si-m-dot{width:7px;height:7px;border-radius:50%;background:#55d9e9;box-shadow:0 0 12px #55d9e9;animation:si-m-pulse 1.6s ease-in-out infinite}
    .si-m-title{margin:20px 0 12px;font-size:clamp(27px,5vw,40px);line-height:1.14;letter-spacing:-.035em;font-weight:760}
    .si-m-title span{background:linear-gradient(90deg,#f3fbff,#77e2f0);background-clip:text;-webkit-background-clip:text;color:transparent}
    .si-m-copy{max-width:480px;margin:0 auto;color:#a9bed1;font-size:15px;line-height:1.85}
    .si-m-divider{height:1px;margin:30px 0 22px;background:linear-gradient(90deg,transparent,rgba(114,179,207,.25),transparent)}
    .si-m-note{color:#7793aa;font-size:12px;line-height:1.7}
    .si-m-refresh{margin-top:25px;min-height:45px;padding:0 22px;border:1px solid rgba(104,221,239,.35);border-radius:13px;background:linear-gradient(135deg,#147b9a,#155477);color:#effcff;font-weight:700;font-size:13px;cursor:pointer;box-shadow:0 8px 25px rgba(10,126,157,.18);transition:transform .2s,filter .2s}
    .si-m-refresh:hover{transform:translateY(-2px);filter:brightness(1.12)}
    .si-m-footer{margin-top:23px;color:#617e96;font-size:11px;letter-spacing:.04em}
    @keyframes si-m-spin{to{transform:rotate(360deg)}}@keyframes si-m-pulse{50%{opacity:.45;transform:scale(.78)}}
    @media(max-width:480px){#si-maintenance{padding:16px 12px}.si-m-card{border-radius:24px;padding:28px 20px}.si-m-visual{width:126px;height:126px}.si-m-core{width:72px;height:72px;border-radius:22px;font-size:32px}.si-m-copy{font-size:14px}}
    @media(prefers-reduced-motion:reduce){.si-m-ring,.si-m-ring2,.si-m-dot{animation:none}}
  `;
  const style=document.createElement("style");style.textContent=css;document.head.appendChild(style);
  const screen=document.createElement("main");screen.id="si-maintenance";screen.setAttribute("role","main");
  screen.innerHTML=`
    <section class="si-m-card" aria-labelledby="si-m-title">
      <div class="si-m-brand"><span class="si-m-brand-mark">S</span> SINGER INFO PORTAL</div>
      <div class="si-m-visual" aria-hidden="true"><div class="si-m-ring"></div><div class="si-m-ring2"></div><div class="si-m-core">✦</div></div>
      <div class="si-m-status"><span class="si-m-dot"></span> UNDER DEVELOPMENT</div>
      <h1 class="si-m-title" id="si-m-title">We’re making things<br><span>better for you.</span></h1>
      <p class="si-m-copy">Singer Info Portal is currently being upgraded with new improvements. We’re working behind the scenes to make your experience smoother, faster, and more reliable.</p>
      <div class="si-m-divider"></div>
      <p class="si-m-note">আমরা ওয়েবসাইটে কিছু উন্নয়নমূলক কাজ করছি।<br>কাজ শেষ হলে আবার সবার জন্য চালু করা হবে।</p>
      <button class="si-m-refresh" type="button" onclick="location.reload()">Check Again ↻</button>
      <div class="si-m-footer">Thank you for your patience · Singer Info</div>
    </section>`;
  document.body.appendChild(screen);
})();
