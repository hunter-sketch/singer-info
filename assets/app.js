const finderRecordIds=new WeakMap();
// Keep login exit controls responsive even if later admin initialization encounters an error.
document.addEventListener('click',event=>{const control=event.target.closest('#adminBack,#adminClose');if(!control)return;event.preventDefault();document.getElementById('adminModal')?.classList.add('hidden');});
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let DB={},DQM={},view='dashboard',rows=[],page=0,filtered=[],chosen=null,dqmPage=0,dqmFiltered=[],DQM_CACHE=null,dqmStaticPromise=null;
const cfg={models:['Model Finder',['Model']],warranty:['Warranty Finder',['Model & Warranty']],centers:['Service Centers',['17 Service Center']],all:['All Information',null],dqm:['DQM Message',null],knowledge:['Knowledge Bank',null],'shop-address':['Shop Address',null],'service-charge':['Service Charge',null],'shop-codes':['Shop Codes',null],'inbound-workspace':['Inbound Workspace',null],'dqm-workspace':['DQM Workspace',null]};
const maintenanceViews=new Set(['inbound-workspace','dqm-workspace']);
const clean=x=>x==null?'':String(x).trim(), modelCodeForCopy=x=>clean(x).split('|')[0].trim(), normalizeSearch=x=>clean(x).toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/g,''), esc=x=>clean(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nonempty=r=>r?.some(x=>clean(x));

let rosterWeek=null;
let agentAccessToken=sessionStorage.getItem('singerAgentAccessToken')||'';
const AGENT_ACCESS_URL='https://kyzfmsvrbioamtyydxeb.supabase.co/functions/v1/agent-access';
async function agentApi(action,payload={}){
 const response=await fetch(AGENT_ACCESS_URL,{method:'POST',headers:{'Content-Type':'application/json',...(agentAccessToken?{Authorization:'Bearer '+agentAccessToken}:{})},body:JSON.stringify({action,...payload})});
 const result=await response.json().catch(()=>({error:'Unexpected server response.'}));
 if(!response.ok)throw new Error(result.error||'Request failed.');
 return result;
}

// Agent ID sign-in and roster re-verification.
(function bindAgentIdLogin(){
 const form=$('#agentRosterLoginForm');
 if(!form || form.dataset.secureLoginBound==='1')return;
 form.dataset.secureLoginBound='1';
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  const field=$('#agentRosterIdInput'),message=$('#agentRosterLoginMessage');
  const button=form.querySelector('button[type="submit"]');
  const agentId=String(field?.value||'').trim();
  if(!agentId){if(message)message.textContent='Enter your Agent ID.';return;}
  if(button){button.disabled=true;button.dataset.originalText=button.innerHTML;button.textContent='Checking…';}
  if(message)message.textContent='';
  try{
   const existingId=String(sessionStorage.getItem('singerPortalAgentId')||'').trim();
   if(agentAccessToken && existingId){
    if(agentId!==existingId)throw new Error('Agent ID does not match the active session.');
    const verified=await agentApi('verify');
    if(verified.agentId!==agentId)throw new Error('Session identity could not be verified.');
    sessionStorage.setItem('singerRosterAgentId',agentId);
    setView('agent-roster');
   }else{
    const result=await agentApi('login',{agentId});
    if(!result?.ok||!result.token||result.agentId!==agentId)throw new Error('Login could not be completed. Please try again.');
    agentAccessToken=result.token;
    sessionStorage.setItem('singerAgentAccessToken',result.token);
    sessionStorage.setItem('singerPortalAgentId',agentId);
    sessionStorage.removeItem('singerRosterAgentId');
    setView('dashboard');
   }
  }catch(error){
   if(message)message.textContent=error?.message||'Login failed. Please try again.';
   if(/session|expired|identity/i.test(error?.message||'')){
    agentAccessToken='';
    sessionStorage.removeItem('singerAgentAccessToken');
    sessionStorage.removeItem('singerPortalAgentId');
    sessionStorage.removeItem('singerRosterAgentId');
   }
  }finally{
   if(button){button.disabled=false;button.innerHTML=button.dataset.originalText||'Login →';delete button.dataset.originalText;}
  }
 });
})();
async function renderAgentRoster(){
 const root=$('#agentRosterContent');if(!root)return;
 root.innerHTML='<p class="roster-update-note">Loading secure roster…</p>';
 try{
  const response=await agentApi('current-roster');const rawRoster=response.roster;rosterWeek=Array.isArray(rawRoster)?(rawRoster[0]?.roster||rawRoster[0]):(rawRoster?.roster||rawRoster);if(!rosterWeek||!Array.isArray(rosterWeek.agents)||!Array.isArray(rosterWeek.dates)||!Array.isArray(rosterWeek.summary))throw new Error('Roster data format is invalid. Please contact Admin.');
  const id=response.agentId||sessionStorage.getItem('singerRosterAgentId')||'';
  const summary=rosterWeek.summary.map(([label,values])=>'<tr><th>'+esc(label)+'</th>'+values.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('');
  const header='<tr><th>SL</th><th>ID</th><th>Name</th><th>TL Name</th><th>Gender</th><th>LOB</th><th>Process</th>'+rosterWeek.dates.map(d=>'<th>'+d+'</th>').join('')+'</tr>';
  const body=rosterWeek.agents.map((a,i)=>'<tr><td>'+(i+1)+'</td>'+a.slice(0,6).map(v=>'<td>'+esc(v)+'</td>').join('')+a[6].map(v=>{const shiftTime=String(v).trim().replace(/\s+/g,' ').replace(/\./g,'');const late=/^11(?::00)?\s*PM$/i.test(shiftTime);return '<td class="'+(String(v).trim().toUpperCase()==='OFF'?'roster-off':late?'roster-late':'')+'">'+esc(v)+'</td>'}).join('')+'</tr>').join('');
  root.innerHTML='<div class="roster-toolbar"><div><span class="agent-roster-status">WEEKLY SHIFT ROSTER</span><h2>'+esc(rosterWeek.dates[0])+' – '+esc(rosterWeek.dates[6])+'</h2><p>Signed in Agent ID: <b>'+esc(id)+'</b> · '+rosterWeek.agents.length+' agents</p></div></div><div class="roster-summary-scroll"><table class="roster-summary"><thead><tr><th>Shift</th>'+rosterWeek.dates.map(d=>'<th>'+d+'</th>').join('')+'</tr></thead><tbody>'+summary+'</tbody></table></div><div class="roster-table-heading"><div><b>Agent Shift Details</b><small>Weekly roster · Excel-style view</small></div><span>Scroll horizontally to view all days →</span></div><div class="roster-table-scroll"><table class="roster-grid"><thead><tr><th colspan="7" class="roster-fixed-head">AGENT INFORMATION</th><th colspan="7" class="roster-week-head">WEEKLY SHIFT SCHEDULE</th></tr>'+header+'<tr><th colspan="6"></th><th>Process</th>'+rosterWeek.days.map(d=>'<th>'+d+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div><p class="roster-update-note">Weekly roster is securely loaded from the server.</p>';
 }catch(error){
  root.innerHTML='<p class="roster-update-note">'+esc(error.message)+'</p>';
  if(/session|sign in|expired/i.test(error.message)){agentAccessToken='';sessionStorage.removeItem('singerAgentAccessToken');sessionStorage.removeItem('singerPortalAgentId');sessionStorage.removeItem('singerRosterAgentId');setView('agent-roster-login');}
 }
}
function sheetRows(name){let a=DB.sheets?.[name]?.rows||[],start=(name==='Model & Warranty'||name==='Service Charge')?2:1;return a.slice(start).filter(nonempty).map(r=>({sheet:name,values:r,search:r.map(clean).join(' ')}))}
function getRows(v){let names=cfg[v]?.[1]||Object.keys(DB.sheets||{});if(v==='all'){names=names.filter(n=>!['17 Service Center','Area Maps & Shop Address','Shop Code','Service Charge'].includes(n));return [...names.flatMap(sheetRows),...getServiceCenters().map(center=>({sheet:'17 Service Center',center,search:[center.code,center.fullCode,center.name,center.address,center.locality,center.area,center.phone,center.phone2,center.email,...center.bn].join(' ')}))]}return names?names.flatMap(sheetRows):[]}
function clearWorkspace(){
 $('#sectionSearch').value='';$('#modelPanel')?.classList.add('hidden');$('#results').innerHTML='';$('#filters').innerHTML='';$('#count').textContent='';$('#dqmSearch').value='';$('#dqmCategory').value='';$('#dqmResults').innerHTML='';$('#dqmCount').textContent='';$('#dqmPagination').innerHTML='';$('#pagination').innerHTML='';if($('#globalSearch'))$('#globalSearch').value='';$('#suggestions')?.classList.add('hidden');
}
function updateAgentSessionBar(){
 const id=String(sessionStorage.getItem('singerPortalAgentId')||'').trim();
 let bar=$('#agentSessionBar');
 document.body.classList.toggle('agent-session-active',!!id);
 if(!id){bar?.remove();return}
 if(!bar){
  bar=document.createElement('div');bar.id='agentSessionBar';bar.setAttribute('role','group');bar.setAttribute('aria-label','Agent session');
  document.body.appendChild(bar);
 }
 bar.innerHTML='<span class="agent-session-status"><i aria-hidden="true"></i><span>Agent Logged In:</span> <b>'+esc(id)+'</b></span><button type="button" id="agentGlobalSignOut">Sign Out</button>';
 $('#agentGlobalSignOut').onclick=async()=>{try{await agentApi('logout')}catch(_){}agentAccessToken='';sessionStorage.removeItem('singerAgentAccessToken');sessionStorage.removeItem('singerPortalAgentId');sessionStorage.removeItem('singerRosterAgentId');setView('agent-roster-login')};
}
function setView(v){
 // On phones, always close the drawer when restoring or changing workspace views.
 if(window.matchMedia&&window.matchMedia('(max-width: 900px)').matches)window.closeMobileNav?.();
 // Every page requires a valid Agent ID session; login is the only public view.
 const activeAgentId=String(sessionStorage.getItem('singerPortalAgentId')||'').trim();
 const isAuthorized=!!agentAccessToken&&!!activeAgentId;
 if(v!=='agent-roster-login'&&!isAuthorized)v='agent-roster-login';
 document.body.classList.toggle('agent-id-locked',!isAuthorized);
 document.body.classList.toggle('agent-roster-auth-view',v==='agent-roster-login'&&isAuthorized);
 updateAgentSessionBar();
 // Root landing page does not mount Knowledge Bank or maintenance workspaces.
 // Guard deep links so missing optional sections never trigger a null.classList crash.
 if((v==='knowledge'&&!$('#knowledgeWorkspace'))||(maintenanceViews.has(v)&&!$('#maintenanceWorkspace')))v='dashboard';
 view=v;
 document.body.classList.toggle('centers-view',v==='centers');
 // Keep the clean root URL on the Dashboard; add a hash only after opening a section.
 if(v==='dashboard'||v==='agent-roster-login'){if(location.hash)history.replaceState(null,'',location.pathname+location.search)}
 else if(location.hash!=='#'+v)history.replaceState(null,'',location.pathname+location.search+'#'+v);
 page=0;dqmPage=0;chosen=null;clearWorkspace();
 $('#home')?.classList.toggle('hidden',v!=='dashboard');$('#agentChoiceWorkspace')?.classList.toggle('hidden',v!=='agent-choice');$('#agentRosterLoginWorkspace')?.classList.toggle('hidden',v!=='agent-roster-login'||maintenanceViews.has(v));$('#agentRosterWorkspace')?.classList.toggle('hidden',v!=='agent-roster'||maintenanceViews.has(v));$('#agentLoginWorkspace')?.classList.toggle('hidden',true);$('#agentDeskWorkspace')?.classList.toggle('hidden',v!=='agent-desk');$('#workspace')?.classList.toggle('hidden',v==='dashboard'||v==='agent-choice'||v==='agent-roster-login'||v==='agent-roster'||v==='agent-login'||v==='agent-desk'||v==='dqm'||v==='knowledge'||maintenanceViews.has(v));$('#dqmWorkspace')?.classList.toggle('hidden',v!=='dqm'||maintenanceViews.has(v));$('#knowledgeWorkspace')?.classList.toggle('hidden',v!=='knowledge'||maintenanceViews.has(v));$('#maintenanceWorkspace')?.classList.toggle('hidden',!maintenanceViews.has(v));
 $$('[data-nav]').forEach(b=>b.classList.toggle('active',b.dataset.nav===v));closeMobileNav();
 // Start every newly opened workspace at its heading instead of retaining the dashboard scroll offset.
 window.scrollTo(0,0);
 if(v==='dashboard')return;
 if(v==='agent-choice')return;
 if(v==='agent-roster-login'&&!maintenanceViews.has(v)){const field=$('#agentRosterIdInput');if(field){field.value='';field.focus()}$('#agentRosterLoginMessage').textContent='';const portalSignedIn=!!String(sessionStorage.getItem('singerPortalAgentId')||'').trim();$('#agentRosterLoginWorkspace h1').textContent=portalSignedIn?'Agent Roster Verification':'Welcome';$('#agentRosterLoginWorkspace p').textContent=portalSignedIn?'Enter your Agent ID again to open the Agent Roster.':'Enter your Agent ID to continue to the dashboard.';return}
 if(v==='agent-roster'){const id=sessionStorage.getItem('singerRosterAgentId')||'';if(!id){setView('agent-roster-login');return}renderAgentRoster();return}
 if(v==='agent-desk')return;
 if(v==='dqm'&&!maintenanceViews.has(v)){renderDqm();return}
 if(v==='knowledge'&&!maintenanceViews.has(v)){window.renderKnowledgeBank?.();return}
 if(maintenanceViews.has(v)){
  const labels={
   'warranty':['Warranty Finder','Warranty information'],
   'inbound-workspace':['Inbound','Inbound workspace'],
   'dqm-workspace':['DQM','DQM workspace'],'models':['Model Finder','Model finder'],'centers':['Service Centers','Service center information'],'all':['All Information','All information'],'dqm':['DQM Messages','DQM messages'],'knowledge':['Knowledge Bank','Knowledge Bank'],'agent-roster-login':['Agent Roster','Agent roster access'],'agent-roster':['Agent Roster','Agent roster information'],
   'service-charge':['Service Charge','Service charge information'],
   'shop-address':['Shop Address','Shop address information'],
   'shop-codes':['Shop Codes','Shop code information']
  };
  const [name,description]=labels[v]||['Singer Info','Information'];
  // The first render replaces this section's original markup; do not reference its removed crumb on later visits.
  $('#maintenanceWorkspace').innerHTML=`<div class="si-underdev-page">
   <button class="maintenance-back" type="button" aria-label="Back to Dashboard">← <span>Back to Dashboard</span></button>
   <div class="si-underdev-top"><div class="si-underdev-brand"><span class="si-underdev-brandmark">S</span><span><b>SINGER</b><i>Info Portal</i></span></div><span class="si-underdev-live"><i></i> Maintenance Mode</span></div>
   <div class="si-underdev-main">
    <div class="si-underdev-art" aria-hidden="true"><div class="si-underdev-orbit"></div><div class="si-underdev-gear">⚙</div><div class="si-underdev-sign">WORK<br>IN PROGRESS</div><div class="si-underdev-cone"></div><div class="si-underdev-laptop"><span>⚙</span><i></i></div><div class="si-underdev-robot">🤖</div></div>
    <div class="si-underdev-copy"><div class="si-underdev-kicker">SINGER INFO PORTAL</div><h1>Under <span>Development</span></h1><p>আমরা বর্তমানে <b>${name}</b> বিভাগে কিছু গুরুত্বপূর্ণ আপডেট ও উন্নয়নের কাজ করছি। তাই বিভাগটি সাময়িকভাবে বন্ধ রয়েছে।</p><p class="si-underdev-sub">কাজ সম্পন্ন হলে আরও সুন্দর ও হালনাগাদ অভিজ্ঞতা নিয়ে ফিরে আসব।</p>
     <div class="si-underdev-status"><div>◷ <span>আনুমানিক সময়:<b>শীঘ্রই জানানো হবে</b></span></div><div>♡ <span>আপনাদের সহযোগিতার জন্য<b>ধন্যবাদ!</b></span></div></div>
    </div>
   </div>
   <div class="si-underdev-footer"><div>TOGETHER FOR A BETTER SINGER EXPERIENCE</div><span>Designed and Developed by <b>Team Hunter</b></span></div>
  </div>`;
  $('#maintenanceWorkspace .maintenance-back').onclick=()=>setView('dashboard');
  return;
}
$('#sectionName').textContent=cfg[v][0];$('#sectionTitle').textContent=cfg[v][0];rows=getRows(v);render();if(v==='models'||v==='warranty')window.dispatchEvent(new Event('finder-view-ready'));
}
function searchableModels(){
 const records=(DB.models||[]).map(m=>({...m,__dbRecordId:finderRecordIds.get(m)?.id||null,modelNameMatches:[...(m.modelNameMatches||[])]}));
 const byCode=new Map(),byMaterial=new Map();
 records.forEach(m=>{
  const code=clean(m.marketingCode).toLowerCase();if(code&&!byCode.has(code))byCode.set(code,m);
  (m.modelNameMatches||[]).forEach(x=>{const material=clean(x.material).toLowerCase();if(material&&!byMaterial.has(material))byMaterial.set(material,m)});
 });
 (DB.modelNameSource||[]).forEach(source=>{
  const code=clean(source.marketingCode).toLowerCase(),material=clean(source.material).toLowerCase();
  let match=(code&&byCode.get(code))||(material&&byMaterial.get(material));
  const item={material:source.material,marketingCode:source.marketingCode,materialDescription:source.materialDescription};
  if(match){
   const exists=match.modelNameMatches.some(x=>clean(x.material).toLowerCase()===material&&clean(x.marketingCode).toLowerCase()===code);
   if(!exists)match.modelNameMatches.push(item);
  }else{
   const virtual={sku:'',material:source.material,marketingCode:source.marketingCode,searchKeyword:source.marketingCode,warranty:null,product:null,brand:'',modelNameMatches:[item],modelNameMatchCount:1,sourceOnly:true};
   records.push(virtual);if(code)byCode.set(code,virtual);if(material)byMaterial.set(material,virtual);
  }
 });
 return records;
}
function modelCards(){
 let q=normalizeSearch($('#sectionSearch').value);
 let records=searchableModels().filter(m=>normalizeSearch([m.sku,m.material,m.marketingCode,m.searchKeyword,m.warranty,m.product,m.brand,...(m.modelNameMatches||[]).flatMap(x=>[x.material,x.marketingCode,x.materialDescription])].map(clean).join(' ')).includes(q));
 const brand=$('#brandFilter')?.value||'',product=$('#productFilter')?.value||'';
 if(brand)records=records.filter(m=>clean(m.brand).toLowerCase()===brand.toLowerCase());
 if(product)records=records.filter(m=>clean(m.product).toLowerCase()===product.toLowerCase());
 filtered=records.map(m=>({sheet:'Model',model:m,search:[m.sku,m.marketingCode,m.searchKeyword,m.warranty,m.product,m.brand].join(' ')}));
}

const serviceCenterBn={"BLSP":["বরিশাল সার্ভিস সেন্টার","ছায়ান, নতুল্লাবাদ বাসস্ট্যান্ডের কাছে; ১৯৯, সি অ্যান্ড বি রোড, বরিশাল"],"BSCP":["বগুড়া সার্ভিস সেন্টার","জয়পুরপাড়া, রংপুর রোড, বিসিকের কাছে, বগুড়া"],"CLSP":["কুমিল্লা সার্ভিস সেন্টার","রঘুপুর চৌমুহনী, সদর দক্ষিণ, কুমিল্লা"],"CSCP":["চট্টগ্রাম সার্ভিস সেন্টার","৪৮৩/৫০০, আনোয়ার খান টাওয়ার, শেখ মুজিব রোড, আগ্রাবাদ, চট্টগ্রাম"],"CXSP":["কক্সবাজার সার্ভিস সেন্টার","রহমান কমপ্লেক্স, ২য় তলা, বাইপাস মোড়, বাস টার্মিনালের কাছে, কক্সবাজার"],"DSCP":["ঢাকা সার্ভিস সেন্টার","৫০, কুমিল্লা গার্ডেন, নিউ ইস্কাটন, ঢাকা"],"FRSP":["ফরিদপুর সার্ভিস সেন্টার","মিয়াপাড়া সড়ক (রিয়াজউদ্দিন স্কুলের পাশে), পশ্চিম খাবাসপুর, সদর, ফরিদপুর"],"FSCP":["ফেনী সার্ভিস সেন্টার","মাইশা এম, আহমেদ টাওয়ার, ১ম তলা, শহীদ শহীদুল্লাহ কায়সার সড়ক, ফেনী"],"GSCP":["গাজীপুর সার্ভিস সেন্টার","এমএস টাওয়ার (১ম তলা), নলজানি, জয়দেবপুর রোড, চান্দনা-চৌরাস্তা, গাজীপুর"],"JSCP":["যশোর সার্ভিস সেন্টার","প্যারাডাইস টাওয়ার, ১ম তলা, মূর্তির মোড়, পালবাড়ি, যশোর"],"KSCP":["খুলনা সার্ভিস সেন্টার","কেআইসিএস বিল্ডিং, ১৭, পুরাতন যশোর রোড, পোর্ট স্কুলের বিপরীতে, বন্দর গেট, খুলনা"],"MSCP":["ময়মনসিংহ সার্ভিস সেন্টার","রহমত মঞ্জিল, হোল্ডিং #১৯৫, রোড: আকুয়া দক্ষিণপাড়া, ওয়্যারলেস রোড ইস্ট (শেষ মোড়), ওয়ার্ড নং ২৮, সদর, ময়মনসিংহ"],"NSCP":["নারায়ণগঞ্জ সার্ভিস সেন্টার","সামাদ বানু কমপ্লেক্স, ২য় তলা, ঢাকা-নারায়ণগঞ্জ লিংক রোড, সাইনবোর্ড, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ"],"RPSP":["রংপুর সার্ভিস সেন্টার","বাড়ি-৬১/১, রোড-১, নিরালা কুটির, নিউ সেনপাড়া জামে মসজিদের কাছে, এরশাদ মোড় রোড, রংপুর"],"RSCP":["রাজশাহী সার্ভিস সেন্টার","৫৮১, গুলবাগ, কাজলা, মতিহার, রাজশাহী"],"SSCP":["সিলেট সার্ভিস সেন্টার","বাড়ি-২৫৪, রোড-০২, ব্লক-এইচ, উপশহর, সিলেট"],"VRSP":["ভৈরব সার্ভিস সেন্টার","বাসস্ট্যান্ড, ভৈরব, কিশোরগঞ্জ"]};
const serviceCenterFullCode={"BLSP":"BLSP-09000","BSCP":"BSCP-10000","CLSP":"CLSP-03000","CSCP":"CSCP-05000","CXSP":"CXSP-06000","DSCP":"DSCP-01000","FRSP":"FRSP-16000","FSCP":"FSCP-04000","GSCP":"GSCP-15000","JSCP":"JSCP","KSCP":"KSCP-12000","MSCP":"MSCP-08000","NSCP":"NSCP-02000","RPSP":"RPSP-13000","RSCP":"RSCP-14000","SSCP":"SSCP-07000","VRSP":"VRSP-17000"};
const serviceHours={en:'Saturday – Wednesday: 9:00 AM – 5:30 PM | Thursday: 9:00 AM – 2:00 PM | Friday: Closed',bn:'শনিবার – বুধবার: সকাল ৯:০০টা – বিকেল ৫:৩০টা | বৃহস্পতিবার: সকাল ৯:০০টা – দুপুর ২:০০টা | শুক্রবার: বন্ধ'};
function formatServicePhone(value){const n=clean(value);return /^\d{10}$/.test(n)?'0'+n:n}
function getServiceCenters(){const data=DB.sheets?.['17 Service Center']?.rows||[];return data.slice(1).filter(r=>clean(r[0])&&clean(r[1])).map(r=>({code:clean(r[0]),fullCode:serviceCenterFullCode[clean(r[0])]||clean(r[0]),name:clean(r[1]),address:clean(r[2]),locality:clean(r[3]),area:clean(r[4]),phone:formatServicePhone(r[5]),phone2:formatServicePhone(r[6]),email:clean(r[7]),bn:serviceCenterBn[clean(r[0])]||[clean(r[1]),clean(r[2])]}))}
function serviceCenterCard(c){
 const field=(label,value)=>value?'<div class="sc-field"><b>'+label+'</b><span>'+esc(value)+'</span></div>':'';
 const locationEn=c.locality+(c.area&&c.area!==c.locality?', '+c.area:'');
 const locationBn=c.bn[0].replace(' সার্ভিস সেন্টার','');
 const contactEn=(c.phone?'Primary Contact: '+c.phone:'')+(c.phone2?' | Secondary Contact: '+c.phone2:'')+(c.email?' | Email: '+c.email:'');
 const contactBn=(c.phone?'প্রধান নম্বর: '+c.phone:'')+(c.phone2?' | বিকল্প নম্বর: '+c.phone2:'')+(c.email?' | ইমেইল: '+c.email:'');
 return '<article class="sc-card"><div class="sc-card-head"><h3>'+esc(c.name)+' <span class="sc-head-bn">/ '+esc(c.bn[0])+'</span></h3><span class="sc-code">Short Code: '+esc(c.code)+'  |  Service Center Code: '+esc(c.fullCode)+'</span></div><div class="sc-languages"><section class="sc-language"><div class="sc-language-title"><span>EN</span><h4>English Information</h4></div>'+field('Service Center Name',c.name)+field('Address',c.address)+field('Location',locationEn)+field('Contact Information',contactEn)+field('Opening Hours',serviceHours.en)+'</section><section class="sc-language sc-language-bn"><div class="sc-language-title"><span>বাং</span><h4>বাংলা তথ্য</h4></div>'+field('সার্ভিস সেন্টারের নাম',c.bn[0])+field('ঠিকানা',c.bn[1])+field('অবস্থান',locationBn)+field('যোগাযোগ',contactBn)+field('খোলার সময়',serviceHours.bn)+'</section></div></article>';
}

function render(){
 if(view==='models'){
  const oldBrand=$('#brandFilter')?.value||'',oldProduct=$('#productFilter')?.value||'';modelCards();$('#count').textContent=filtered.length.toLocaleString()+' models';
  let brands=[...new Set(searchableModels().map(m=>clean(m.brand)).filter(Boolean))].sort(),products=[...new Set(searchableModels().map(m=>clean(m.product)).filter(Boolean))].sort();
  $('#filters').innerHTML=`<select id="brandFilter"><option value="">All brands</option>${brands.map(x=>`<option>${esc(x)}</option>`).join('')}</select><select id="productFilter"><option value="">All products</option>${products.map(x=>`<option>${esc(x)}</option>`).join('')}</select>`;
  $('#brandFilter').value=oldBrand;$('#productFilter').value=oldProduct;
  $('#brandFilter').onchange=()=>{page=0;render()};$('#productFilter').onchange=()=>{page=0;render()};
 }else if(view==='warranty'){
  const q=clean($('#sectionSearch').value).toLowerCase();
  let recs=(DB.warrantyRecords||[]).filter(x=>[x.category,x.product,x.model,x.warranty].map(clean).join(' ').toLowerCase().includes(q));
  filtered=recs.map(x=>({sheet:'Model & Warranty',warrantyRecord:x,search:[x.category,x.product,x.model,x.warranty].join(' ')}));
  $('#count').textContent=filtered.length.toLocaleString()+' warranty records';$('#filters').innerHTML='';
 }else if(view==='centers'){
  const q=clean($('#sectionSearch').value).toLowerCase();
  filtered=getServiceCenters().filter(c=>[c.code,c.name,c.address,c.locality,c.area,c.phone,c.phone2,c.email,c.bn[0],c.bn[1]].join(' ').toLowerCase().includes(q)).map(center=>({center,search:''}));
  $('#count').textContent=filtered.length.toLocaleString()+' service centers';$('#filters').innerHTML='';
 }else{
  let q=clean($('#sectionSearch').value).toLowerCase();filtered=rows.filter(r=>r.search.toLowerCase().includes(q));$('#count').textContent=filtered.length.toLocaleString()+' records';$('#filters').innerHTML='';
 }
 
 if(view==='service-charge'){
  const source=DB.sheets?.['Service Charge']?.rows||[];
  const q=clean($('#sectionSearch').value).toLowerCase();
  const amount=value=>{
   const raw=clean(value).replace(/[৳,\s]/g,'');
   if(!raw||!/^\d+(?:\.\d+)?$/.test(raw))return null;
   const n=Number(raw);return Number.isFinite(n)?n:null;
  };
  const money=value=>{const n=amount(value);return n===null?'—':n.toLocaleString('en-BD')};
  let category=clean(source[0]?.[0])||'Service Charge',items=[];
  const groups=[];
  source.forEach((r,index)=>{
   if(index<2||!nonempty(r))return;
   if(r.length<=1||(!r[2]&&r[0]&&!Number.isFinite(Number(r[0])))){
    if(items.length)groups.push({category,items});
    category=clean(r.find(Boolean))||'Service Charge';items=[];return;
   }
   const customer=amount(r[3]),paid=amount(r[4]);
   // Hide rows that contain no usable charge values instead of displaying ৳ NaN.
   if(customer===null&&paid===null)return;
   const row={serial:r[0],product:r[1]||category,job:r[2]||'',customer,paid,note:r[5]||'',category};
   if([row.serial,row.product,row.job,r[3],r[4],row.note,category].join(' ').toLowerCase().includes(q))items.push(row);
  });
  if(items.length)groups.push({category,items});
  const total=groups.reduce((n,g)=>n+g.items.length,0);
  $('#count').textContent=total.toLocaleString()+' service rates';
  $('#filters').innerHTML='<span class="service-rate-note">Management Approved Service Rates · 2025</span>';
  $('#results').innerHTML=groups.map(g=>'<section class="service-rate-group"><div class="service-rate-heading"><h3>'+esc(g.category)+'</h3><span>'+g.items.length+' rates</span></div><div class="service-rate-scroll"><table class="service-rate-table"><thead><tr><th>Job description</th><th>Customer rate (with VAT)</th><th>Paid job</th></tr></thead><tbody>'+g.items.map(x=>'<tr><td><b>'+esc(x.job)+'</b>'+(x.note?'<small>'+esc(x.note)+'</small>':'')+'</td><td><span class="rate-value">'+(x.customer===null?'—':'৳ '+money(x.customer))+'</span></td><td><span class="rate-paid">'+(x.paid===null?'—':'৳ '+money(x.paid))+'</span></td></tr>').join('')+'</tbody></table></div></section>').join('')||'<div class="empty">No matching service rate found.</div>';
  $('#pagination').innerHTML='';return;
 }
 if(view==='shop-address'||view==='shop-codes'){
  const isAddress=view==='shop-address';
  if(isAddress){
   // Search every useful Shop Address field, including district, police station,
   // English/Bangla address, shop code and assigned service center.
   const q=normalizeSearch($('#sectionSearch').value);
   filtered=rows.filter(r=>{
    if(r.sheet!=='Area Maps & Shop Address')return false;
    const v=r.values||[];
    if(!clean(v[5])||!clean(v[4])||/^SHOP ADDRESS/i.test(clean(v[4])))return false;
    return !q||normalizeSearch(v.slice(1,7).map(clean).join(' ')).includes(q);
   });
  }
  $('#count').textContent=filtered.length.toLocaleString()+(isAddress?' shop addresses':' shop codes');
  $('#filters').innerHTML='<span class="service-rate-note">'+(isAddress?'Shop Address Directory':'Shop Code Directory')+'</span>';
  $('#results').innerHTML=filtered.slice(page*30,(page+1)*30).map(r=>{
   const v=r.values||[];
   if(isAddress)return '<article class="directory-card shop-address-card"><div class="shop-address-head"><div class="shop-address-icon">⌖</div><div class="shop-address-title"><span>SHOP LOCATION</span><h3>'+esc([v[2],v[3]].filter(Boolean).join(' · ')||'Shop location')+'</h3></div><span class="directory-code">'+esc(v[5])+'</span></div><div class="shop-address-meta"><div class="shop-meta-item"><small>DISTRICT</small><b>'+esc(v[2]||'Not listed')+'</b></div><div class="shop-meta-item"><small>POLICE STATION</small><b>'+esc(v[3]||'Not listed')+'</b></div></div><div class="shop-address-detail"><div class="shop-detail-label"><span>⌖</span><b>Shop Address (English)</b></div><p>'+esc(v[4])+'</p></div>'+(v[6]?'<div class="shop-address-detail bangla"><div class="shop-detail-label"><span>আ</span><b>দোকানের ঠিকানা (বাংলা)</b></div><p>'+esc(v[6])+'</p></div>':'')+'<div class="shop-address-assigned"><small>ASSIGNED SERVICE CENTER</small><b>'+esc(v[1]||v[0]||'Not listed')+'</b></div></article>';
   return '<article class="directory-card shop-code-card"><div class="directory-card-top"><span>SHOP CODE</span><span class="directory-code">'+esc(v[0]||'')+'</span></div><h3>'+esc(v[1]||'Address not available')+'</h3>'+(v[2]?'<p class="directory-bangla">'+esc(v[2])+'</p>':'')+'</article>';
  }).join('')||'<div class="empty">No matching shop address found.</div>';
  const pages=Math.ceil(filtered.length/30);$('#pagination').innerHTML=pages>1?'<button id="prev" '+(page===0?'disabled':'')+'>← Previous</button><span>Page '+(page+1)+' of '+pages+'</span><button id="next" '+(page>=pages-1?'disabled':'')+'>Next →</button>':'';
  $('#prev')?.addEventListener('click',()=>{page--;render()});$('#next')?.addEventListener('click',()=>{page++;render()});return;
 }
 const shown=filtered.slice(page*30,(page+1)*30);
 $('#results').innerHTML=view==='centers'?shown.map(r=>serviceCenterCard(r.center)).join(''):shown.map((r,i)=>{
  if(view==='models'){let m=r.model,name=[...new Set((m.modelNameMatches||[]).map(x=>clean(x.materialDescription)).filter(Boolean))].slice(0,2).join(' / '),copyName=name||m.marketingCode||m.sku||'Model record';return `<article class="resultcard"><div class="resulthead"><b class="model-name">${esc(name||m.marketingCode||m.sku||'Model record')}</b><span>${esc(m.brand||'Brand not listed')}</span></div><p>${esc([m.product,m.sku].filter(Boolean).join(' · '))}</p>${modelCodeForCopy(m.marketingCode)?`<div class="model-code-highlight"><small>EXACT MODEL CODE</small><strong>${esc(modelCodeForCopy(m.marketingCode))}</strong></div>`:''}<div class="model-meta"><span>SKU: ${esc(m.sku||'Not Available')}</span><span>Material: ${esc(m.material||m.modelNameMatches?.[0]?.material||'Not Available')}</span><span>Warranty: ${esc(m.warranty||'Not Available')}</span></div><div class="model-card-actions">${modelCodeForCopy(m.marketingCode)?`<button class="textbtn" data-copy-model="${page*30+i}" title="Copy model code only">Copy Model Code</button>`:''}<button class="textbtn" data-detail="${page*30+i}">View model & warranty details ↗</button></div></article>`}
  if(view==='warranty'){let w=r.warrantyRecord;return `<article class="resultcard"><div class="resulthead"><b class="model-name">${esc(w.model||'Model not listed')}</b><span>${esc(w.category||'')}</span></div><p>${esc(w.product||'Product details not available')}</p><div class="model-meta"><span>Warranty: ${esc(w.warranty||'Not Available')}</span></div><button class="textbtn" data-detail="${page*30+i}">View product & check warranty ↗</button></article>`}
  if(r.center)return serviceCenterCard(r.center);let vals=r.values.filter(x=>clean(x));return `<article class="resultcard"><div class="resulthead"><b>${esc(vals[1]||vals[0]||r.sheet)}</b><span>${esc(r.sheet)}</span></div><p>${esc(vals.slice(2).join(' · '))}</p><button class="textbtn" data-detail="${page*30+i}">View details ↗</button></article>`;
 }).join('')||'<div class="empty">No matching information found. Try another keyword.</div>';
 const pages=Math.ceil(filtered.length/30);$('#pagination').innerHTML=pages>1?`<button id="prev" ${page===0?'disabled':''}>← Previous</button><span>Page ${page+1} of ${pages}</span><button id="next" ${page>=pages-1?'disabled':''}>Next →</button>`:'';
 $('#prev')?.addEventListener('click',()=>{page--;render()});$('#next')?.addEventListener('click',()=>{page++;render()});
 $$('[data-copy-model]').forEach(b=>b.onclick=()=>{const m=filtered[Number(b.dataset.copyModel)]?.model,code=modelCodeForCopy(m?.marketingCode);if(!code){toast('Marketing Code not available');return}copyText(code);toast('Model code copied — paste it in Sirius');});
 $$('[data-detail]').forEach(b=>b.onclick=()=>showDetail(filtered[Number(b.dataset.detail)]));
}
function parseWarranty(text){
 let s=clean(text),out=[],re=/(\d+(?:\.\d+)?)\s*(years?|yrs?|months?|mos?)\s*([^,&;\n]*)/ig,m,lastEnd=0;
 while((m=re.exec(s))!==null){
  const before=s.slice(lastEnd,m.index).replace(/\b(warranty|guarantee)\b/ig,' ').replace(/[,&:;\-]+/g,' ').replace(/\s+/g,' ').trim();
  const after=clean(m[3]).replace(/\b(warranty|guarantee)\b/ig,' ').replace(/[,&:;\-]+/g,' ').replace(/\s+/g,' ').trim();
  let label=after||before||'Full Warranty';
  if(!label||/^(and|or)$/i.test(label))label='Full Warranty';
  if(label!=='Full Warranty'&&!/warranty$/i.test(label))label+=' Warranty';
  out.push({amount:Number(m[1]),unit:/month|mo/i.test(m[2])?'month':'year',label});
  lastEnd=re.lastIndex;
 }
 if(!out.length){let one=s.match(/(\d+(?:\.\d+)?)\s*(years?|yrs?|months?|mos?)/i);if(one)out.push({amount:Number(one[1]),unit:/month|mo/i.test(one[2])?'month':'year',label:'Full Warranty'})}
 return out;
}
function addDuration(date,p){let d=new Date(date+'T12:00:00'),day=d.getDate();if(p.unit==='month')d.setMonth(d.getMonth()+p.amount);else d.setFullYear(d.getFullYear()+p.amount);if(d.getDate()!==day)d.setDate(0);return d}
function dateLabel(d){return d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}
function warrantyHTML(text,purchaseDate){
 let periods=parseWarranty(text);if(!periods.length)return '<div class="no-warranty">Warranty duration is not available in the current database. No expiry date can be calculated.</div>';
 if(!purchaseDate)return `<div class="warranty-periods">${periods.map(p=>`<span>${esc(p.label)}: <b>${p.amount} ${p.unit}${p.amount===1?'':'s'}</b></span>`).join('')}</div><p class="muted">Enter purchase date to calculate each coverage expiry and remaining days.</p>`;
 let now=new Date();now.setHours(12,0,0,0);
 return `<div class="warranty-periods">${periods.map(p=>{let exp=addDuration(purchaseDate,p),days=Math.ceil((exp-now)/86400000),active=days>=0;let remaining='';if(active){let cursor=new Date(now),target=new Date(exp);let years=target.getFullYear()-cursor.getFullYear();cursor.setFullYear(cursor.getFullYear()+years);if(cursor>target){years--;cursor.setFullYear(cursor.getFullYear()-1)}let months=(target.getFullYear()-cursor.getFullYear())*12+target.getMonth()-cursor.getMonth();cursor.setMonth(cursor.getMonth()+months);if(cursor>target){months--;cursor.setMonth(cursor.getMonth()-1)}let leftDays=Math.max(0,Math.round((target-cursor)/86400000));let parts=[];if(years)parts.push(years+' year'+(years===1?'':'s'));if(months)parts.push(months+' month'+(months===1?'':'s'));if(leftDays||!parts.length)parts.push(leftDays+' day'+(leftDays===1?'':'s'));remaining=parts.join(' ')+' left'}return `<div class="warranty-status"><div><b>${esc(p.label||'Warranty')}</b><small>${p.amount} ${p.unit}${p.amount===1?'':'s'} coverage · Expires ${dateLabel(exp)}</small></div><span class="status ${active?'active':'expired'}">${active?'Active · '+remaining:'Expired'}</span></div>`}).join('')}</div>`;
}
function datePanel(text){return `<div class="datebox"><label for="purchaseDate">Purchase date (DD-MM-YYYY)</label><div class="purchase-date-control"><input id="purchaseDate" type="text" inputmode="numeric" autocomplete="off" maxlength="10" placeholder="dd-mm-yyyy" aria-label="Purchase date in day-month-year format"><button type="button" id="clearPurchaseDate" class="clear-date-btn" aria-label="Clear purchase date" title="Clear date">✕ Clear</button></div><div id="expiry">${warrantyHTML(text,'')}</div><div class="warranty-physical-note"><b>IMPORTANT WARRANTY NOTE | গুরুত্বপূর্ণ ওয়ারেন্টি নোট</b><p><strong>English:</strong> Warranty does not cover physical damage. Damage caused by accidental drops, impact, cracks, or breakage is not eligible for a warranty claim.</p><p><strong>বাংলা:</strong> পণ্যে কোনো ধরনের শারীরিক ক্ষতি—যেমন পড়ে গিয়ে ভেঙে যাওয়া, আঘাতের কারণে ক্ষতি, ফাটল বা ভাঙন—ঘটলে সেই ক্ষতির জন্য ওয়ারেন্টি সুবিধা প্রযোজ্য হবে না। এ ধরনের ক্ষতির ক্ষেত্রে ওয়ারেন্টি ক্লেইম গ্রহণযোগ্য নয়।</p></div></div>`}
function parsePurchaseDate(value){let m=clean(value).match(/^(\d{2})-(\d{2})-(\d{4})$/);if(!m)return null;let day=Number(m[1]),month=Number(m[2]),year=Number(m[3]),d=new Date(year,month-1,day);if(d.getFullYear()!==year||d.getMonth()!==month-1||d.getDate()!==day)return null;return `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`}
function wireDate(text){
 const input=$('#purchaseDate');
 if(!input)return;
 const renderDate=()=>{
  const digits=input.value.replace(/\D/g,'').slice(0,8);
  const formatted=digits.length>4
   ?digits.slice(0,2)+'-'+digits.slice(2,4)+'-'+digits.slice(4)
   :digits.length>2?digits.slice(0,2)+'-'+digits.slice(2):digits;
  input.value=formatted;
  const iso=parsePurchaseDate(formatted);
  if(!digits){$('#expiry').innerHTML=warrantyHTML(text,'');return}
  $('#expiry').innerHTML=iso?warrantyHTML(text,iso):digits.length===8
   ?'<div class="no-warranty">Please enter a valid date in DD-MM-YYYY format (example: 18-12-2026).</div>'
   :'<div class="no-warranty">Continue typing: DD-MM-YYYY (example: 18-12-2026).</div>';
 };
 input.addEventListener('input',()=>{
  const position=input.selectionStart||0;
  const digitsBefore=input.value.slice(0,position).replace(/\D/g,'').length;
  renderDate();
  let caret=digitsBefore+(digitsBefore>4?2:digitsBefore>2?1:0);
  caret=Math.min(caret,input.value.length);
  input.setSelectionRange(caret,caret);
 });
 input.addEventListener('keydown',e=>{
  if(e.key!=='Backspace'&&e.key!=='Delete')return;
  const a=input.selectionStart??0,b=input.selectionEnd??0;
  if(a!==b)return;
  if(e.key==='Backspace'&&(a===3||a===6)){
   e.preventDefault();
   const digits=input.value.replace(/\D/g,'').split('');
   digits.splice(a===3?1:3,1);
   input.value=digits.join('');
   renderDate();
   const caret=a===3?1:4;
   input.setSelectionRange(caret,caret);
  }else if(e.key==='Delete'&&(a===2||a===5)){
   e.preventDefault();
   const digits=input.value.replace(/\D/g,'').split('');
   digits.splice(a===2?2:4,1);
   input.value=digits.join('');
   renderDate();
   input.setSelectionRange(a,a);
  }
 });
 $('#clearPurchaseDate')?.addEventListener('click',()=>{
  input.value='';
  $('#expiry').innerHTML=warrantyHTML(text,'');
  input.focus();
 });
}
 let finderAdminSession=false;
 function inlineEditorEscape(value){return String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}
 const inlineEditorEl=id=>document.getElementById(id);
async function addInlineAdminEdit(model,warranty,linkedWarranty){
  const panel=inlineEditorEl('modelPanel');if(!panel)return;
  const client=window.__singerInfoSupabase;if(!client){console.warn('Admin editor: Supabase client is not available on window.');return}
  const modelRef=model?.__dbRecordId?{id:model.__dbRecordId,type:'model'}:(finderRecordIds.get(model)||null);
  const warrantyRef=finderRecordIds.get(warranty)||finderRecordIds.get(linkedWarranty)||null;
  try{
   const {data:{user},error:userError}=await client.auth.getUser();if(userError||!user)return;
   const {data:allowed,error}=await client.rpc('is_current_user_admin');
   if(error||allowed!==true)return;
   const actions=panel.querySelector('.paneltop-actions');if(!actions)return;
   if(panel.querySelector('#inlineAdminEdit'))return;
   const button=document.createElement('button');button.type='button';button.id='inlineAdminEdit';button.className='copybtn inline-admin-edit';button.textContent='✎ Edit';button.title='Edit this model and its warranty';
   actions.insertBefore(button,actions.querySelector('#closePanel'));
   const warrantyObject=warrantyRef&&warrantyRef.type==='warranty'?(finderRecordIds.get(warranty)?.id===warrantyRef.id?warranty:linkedWarranty):null;
   button.addEventListener('click',()=>openInlineRecordEditor(model,warrantyObject,modelRef,warrantyRef));
  }catch(error){console.warn('Inline admin permission check failed.',error)}
 }

 function inlineEditorLabel(key){return String(key).replace(/([A-Z])/g,' $1').replace(/[_-]/g,' ').replace(/^./,c=>c.toUpperCase())}
 function renderInlineFieldGroup(groupId,title,payload){
  const entries=Object.entries(payload||{});
  const fields=entries.map(([key,value])=>{
   const complex=value!==null&&typeof value==='object';
   const bool=typeof value==='boolean';
   const type=bool?'boolean':complex?'json':typeof value==='number'?'number':'text';
   const shown=complex?JSON.stringify(value,null,2):String(value??'');
   return '<div class="inline-visual-field" data-field-row data-key="'+inlineEditorEscape(key)+'" data-kind="'+type+'"><label>'+inlineEditorEscape(inlineEditorLabel(key))+(complex?'<small>Structured value (JSON)</small>':'')+'</label>'+(bool?'<input data-value type="checkbox" '+(value?'checked':'')+'>':complex?'<textarea data-value rows="3" spellcheck="false">'+inlineEditorEscape(shown)+'</textarea>':'<input data-value type="'+type+'" value="'+inlineEditorEscape(shown)+'">')+'<button type="button" class="inline-remove-field" data-remove-field aria-label="Remove '+inlineEditorEscape(key)+'">Remove</button></div>';
  }).join('');
  return '<section class="inline-field-section"><div class="inline-field-section-head"><h4>'+title+'</h4><button type="button" data-add-field="'+groupId+'">＋ Add field</button></div><div class="inline-visual-fields" id="'+groupId+'">'+fields+'</div></section>';
 }
 function collectInlineFieldGroup(groupId){
  const result={};inlineEditorEl(groupId).querySelectorAll('[data-field-row]').forEach(row=>{
   const key=row.dataset.key,kind=row.dataset.kind,input=row.querySelector('[data-value]');if(!key||!input)return;
   if(kind==='boolean')result[key]=input.checked;
   else if(kind==='number')result[key]=input.value===''?null:Number(input.value);
   else if(kind==='json'){try{result[key]=JSON.parse(input.value)}catch(error){throw new Error('Invalid structured value in "'+key+'".')}}
   else result[key]=input.value;
  });return result;
 }
 function addInlineVisualField(groupId){
  const key=prompt('New field name:');if(!key||!key.trim())return;
  const fields=inlineEditorEl(groupId),existing=collectInlineFieldGroup(groupId);
  if(Object.prototype.hasOwnProperty.call(existing,key.trim())){alert('This field already exists.');return}
  existing[key.trim()]='';
  fields.innerHTML=Object.entries(existing).map(([k,v])=>{
   const type=typeof v==='boolean'?'boolean':v!==null&&typeof v==='object'?'json':typeof v==='number'?'number':'text';
   return '<div class="inline-visual-field" data-field-row data-key="'+inlineEditorEscape(k)+'" data-kind="'+type+'"><label>'+inlineEditorEscape(inlineEditorLabel(k))+'</label>'+(type==='boolean'?'<input data-value type="checkbox" '+(v?'checked':'')+'>':type==='json'?'<textarea data-value rows="3">'+inlineEditorEscape(JSON.stringify(v,null,2))+'</textarea>':'<input data-value type="'+type+'" value="'+inlineEditorEscape(v)+'">')+'<button type="button" class="inline-remove-field" data-remove-field>Remove</button></div>';
  }).join('');
 }
 async function fetchFinderRecords(client,type){
 const rows=[];let from=0;const batchSize=1000;
 while(true){
  const {data,error}=await client.from('app_records').select('id,payload').eq('record_type',type).order('id').range(from,from+batchSize-1);
  if(error)throw error;
  const batch=data||[];rows.push(...batch);
  if(batch.length<batchSize)break;
  from+=batchSize;
 }
 return rows;
}
function openInlineRecordEditor(model,warranty,modelRef,warrantyRef){
  let modal=inlineEditorEl('inlineRecordEditor');
  if(!modal){modal=document.createElement('div');modal.id='inlineRecordEditor';modal.className='admin-modal inline-editor-modal';modal.innerHTML='<section class="admin-dialog inline-record-editor"><div class="modal-head"><h3>Edit model & warranty</h3><button type="button" id="inlineEditorClose" aria-label="Close">×</button></div><p class="inline-editor-note">প্রতিটি তথ্য আলাদা বক্সে পরিবর্তন করুন। নতুন Field যোগ বা অপ্রয়োজনীয় Field Remove করতে পারবেন।</p><form id="inlineRecordEditorForm"><div id="inlineModelFields"></div><div id="inlineWarrantyFields"></div><p id="inlineEditorMessage" role="status"></p><div class="modal-actions"><button type="button" id="inlineEditorCancel">Cancel</button><button type="submit" id="inlineEditorSave">Save changes</button></div></form></section>';document.body.appendChild(modal)}
  const modelPayload={...(model||{})};delete modelPayload.__dbRecordId;
  const warrantyPayload=warranty||{model:model?.marketingCode||model?.searchKeyword||model?.sku||'',product:model?.product||'',category:'',warranty:''};
  inlineEditorEl('inlineModelFields').innerHTML=renderInlineFieldGroup('inlineModelFieldRows','Model Information',modelPayload);
  inlineEditorEl('inlineWarrantyFields').innerHTML=renderInlineFieldGroup('inlineWarrantyFieldRows','Warranty Information',warrantyPayload);
  inlineEditorEl('inlineEditorMessage').textContent='';modal?.classList.remove('hidden');
  const close=()=>modal?.classList.add('hidden');inlineEditorEl('inlineEditorClose').onclick=close;inlineEditorEl('inlineEditorCancel').onclick=close;
  inlineEditorEl('inlineRecordEditorForm').onclick=event=>{
   const add=event.target.closest('[data-add-field]');if(add){addInlineVisualField(add.dataset.addField);return}
   const remove=event.target.closest('[data-remove-field]');if(remove)remove.closest('[data-field-row]')?.remove();
  };
  inlineEditorEl('inlineRecordEditorForm').onsubmit=async event=>{
   event.preventDefault();const save=inlineEditorEl('inlineEditorSave'),message=inlineEditorEl('inlineEditorMessage');save.disabled=true;message.textContent='Checking Admin permission…';
   try{
    const client=window.__singerInfoSupabase;if(!client)throw new Error('Supabase client is unavailable. Refresh the page and sign in again.');
    const {data:{user}}=await client.auth.getUser();const {data:allowed,error:authError}=await client.rpc('is_current_user_admin');
    if(!user||authError||allowed!==true)throw new Error('Admin permission is required. Please sign in again.');
    const modelData=collectInlineFieldGroup('inlineModelFieldRows'),warrantyData=collectInlineFieldGroup('inlineWarrantyFieldRows');
    if(!modelData||!Object.keys(modelData).length)throw new Error('Model information cannot be empty.');
    if(!warrantyData||!Object.keys(warrantyData).length)throw new Error('Warranty information cannot be empty.');
    const modelKey=String(modelData.marketingCode||modelData.searchKeyword||modelData.sku||warrantyData.model||'').trim();
    if(!modelKey)throw new Error('A Marketing Code, Search Keyword, SKU or Model identifier is required to save warranty information.');
    const normalizeKey=value=>String(value??'').toLowerCase().replace(/[^a-z0-9]/g,'');
    const key=normalizeKey(modelKey);
    modelData.marketingCode=modelData.marketingCode||modelKey;
    warrantyData.model=modelKey;
    warrantyData.product=warrantyData.product||modelData.product||'';

    // Resolve records by their stable model identifiers when the in-memory row
    // reference is missing (for example, a static/source-only finder result).
    let resolvedModelId=modelRef?.id||null;
    if(!resolvedModelId){
     const existingModels=await fetchFinderRecords(client,'model');
     const match=existingModels.find(row=>{
      const p=row.payload||{};
      return [p.marketingCode,p.searchKeyword,p.sku,p.material,...(p.modelNameMatches||[]).flatMap(x=>[x.marketingCode,x.material])]
       .some(value=>normalizeKey(value)===key);
     });
     resolvedModelId=match?.id||null;
    }
    if(resolvedModelId){
     const {data,error}=await client.from('app_records').update({payload:modelData,updated_at:new Date().toISOString()}).eq('id',resolvedModelId).eq('record_type','model').select('id').maybeSingle();
     if(error)throw error;
     if(!data)throw new Error('The matching model record could not be updated. Check Admin permissions.');
    }else{
     const {data,error}=await client.from('app_records').insert({
      record_type:'model',
      source_id:'inline-model-'+key,
      payload:modelData
     }).select('id').single();
     if(error)throw error;
     resolvedModelId=data.id;
    }

    let resolvedWarrantyId=warrantyRef?.type==='warranty'?warrantyRef.id:null;
    if(!resolvedWarrantyId){
     const existingWarranties=await fetchFinderRecords(client,'warranty');
     const match=existingWarranties.find(row=>normalizeKey(row.payload?.model)===key);
     resolvedWarrantyId=match?.id||null;
    }
    if(resolvedWarrantyId){
     const {data,error}=await client.from('app_records').update({payload:warrantyData,updated_at:new Date().toISOString()}).eq('id',resolvedWarrantyId).eq('record_type','warranty').select('id').maybeSingle();
     if(error)throw error;
     if(!data)throw new Error('The matching warranty record could not be updated. Check Admin permissions.');
    }else{
     const {error}=await client.from('app_records').insert({
      record_type:'warranty',
      source_id:'inline-warranty-'+key,
      payload:warrantyData
     });
     if(error)throw error;
    }
    close();await loadLiveFinderData(true);toast('Model and warranty saved');
   }catch(error){message.textContent=error.message||'Save failed.'}
   finally{save.disabled=false}
  };
 }

function showDetail(r){
 chosen=r;$('#modelPanel')?.classList.remove('hidden');
 if(r.model||r.warrantyRecord){
  let m=r.model||{},w=r.warrantyRecord||{},matches=m.modelNameMatches||[];
  let title=m.materialDescription||matches[0]?.materialDescription||w.model||m.marketingCode||m.sku||'Product details';
  let linkedModel=(DB.models||[]).find(x=>w.model&&(clean(x.marketingCode).toLowerCase()===clean(w.model).toLowerCase()||clean(x.searchKeyword).toLowerCase()===clean(w.model).toLowerCase()));
  if(!m.sku&&!m.marketingCode&&!m.searchKeyword&&linkedModel)m=linkedModel;
  const warrantyKeys=[m.marketingCode,m.searchKeyword,m.sku,m.material,...matches.flatMap(x=>[x.material,x.marketingCode])].map(v=>clean(v).toLowerCase().replace(/[^a-z0-9]/g,'')).filter(Boolean);
  let linkedWarranty=(DB.warrantyRecords||[]).find(x=>warrantyKeys.includes(clean(x.model).toLowerCase().replace(/[^a-z0-9]/g,'')));
  let warrantyText=w.warranty||m.warranty||linkedWarranty?.warranty||'';
  let modelDescriptions=[...new Set(matches.map(x=>clean(x.materialDescription)).filter(Boolean))];
  let details=[['SKU',m.sku],['Marketing Code',m.marketingCode],...(clean(m.searchKeyword)!==clean(m.marketingCode)?[['Search Keyword',m.searchKeyword]]:[]),['Brand',m.brand],['Product',m.product],['Category',w.category],['Model',w.model],['Material',[...new Set(matches.map(x=>clean(x.material)).filter(Boolean))].join(', ')],['Model Description',modelDescriptions.join(' / ')]].filter(x=>clean(x[1]));
  $('#modelPanel').innerHTML=`<div class="paneltop"><div><small class="detail-eyebrow">WARRANTY DETAILS</small><h3>${esc(title)}</h3><p>${esc([m.brand||'',m.product||w.product||'',w.category||''].filter(Boolean).join(' · '))}</p></div><div class="paneltop-actions"><button id="closePanel" aria-label="Close warranty details" title="Close">×</button></div></div><div class="detailgrid">${details.map(x=>`<div class="detailrow ${['Marketing Code','Model'].includes(x[0])?'model-code-detail':''}"><b>${esc(x[0])}</b><span>${esc(x[0]==='Marketing Code'?modelCodeForCopy(x[1])||x[1]:x[1])}</span></div>`).join('')}${!details.length?`<div class="detailrow"><b>Model</b><span>${esc(w.model||'Not Available')}</span></div>`:''}<div class="detailrow warranty-detailrow"><b>Warranty Coverage</b><span>${esc(warrantyText||'Not Available')}</span></div></div>${datePanel(warrantyText)}<div class="detail-actions">${modelCodeForCopy(m.marketingCode)?'<button class="copybtn" id="copyModelCode">Copy Model Code</button>':''}<button class="copybtn" id="copyModel">Copy product information</button></div>`;
  wireDate(warrantyText);
  addInlineAdminEdit(m,w,linkedWarranty);
  $('#copyModelCode')?.addEventListener('click',()=>{const code=modelCodeForCopy(m.marketingCode);if(code)copyText(code);else toast('Marketing Code not available')});
  $('#copyModel').onclick=()=>copyText([...details.map(x=>x.join(': ')),`Warranty: ${warrantyText}`].join('\n'));
 }else{
  let vals=r.values.map(clean).filter(Boolean);$('#modelPanel').innerHTML=`<div class="paneltop"><div><small>${esc(r.sheet)} · DATABASE RECORD</small><h3>${esc(vals[1]||vals[0]||r.sheet)}</h3><p>${esc(vals.join(' · '))}</p></div><button id="closePanel">×</button></div><button class="copybtn" id="copyRecord">Copy record</button>`;$('#copyRecord').onclick=()=>copyText(vals.join('\n'));
 }
 $('#closePanel').onclick=()=>$('#modelPanel')?.classList.add('hidden');
 // Bring Product Details / Warranty Details into view after opening a related product.
 requestAnimationFrame(()=>$('#modelPanel')?.scrollIntoView({behavior:'smooth',block:'start'}));
}
function copyText(text){if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>toast('Copied to clipboard')).catch(()=>fallbackCopy(text));else fallbackCopy(text)}
function fallbackCopy(text){let t=document.createElement('textarea');t.value=text;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();toast('Copied to clipboard')}
function toast(t){let n=$('#toast');if(!n){n=document.createElement('div');n.id='toast';n.className='toast';document.body.appendChild(n)}n.textContent=t;n.classList.add('show');setTimeout(()=>n.classList.remove('show'),1500)}
function suggestions(){
 let q=normalizeSearch($('#globalSearch').value),box=$('#suggestions');if(!q){box.classList.add('hidden');return}
 let matches=searchableModels().filter(m=>normalizeSearch([m.sku,m.material,m.marketingCode,m.searchKeyword,m.product,m.brand,...(m.modelNameMatches||[]).flatMap(x=>[x.material,x.marketingCode,x.materialDescription])].map(clean).join(' ')).includes(q)).slice(0,10);
 box.innerHTML=matches.map((m,i)=>`<button class="suggestion" data-suggest="${i}"><b>${esc(m.modelNameMatches?.[0]?.materialDescription||m.marketingCode||m.sku)}</b><small>${esc([...new Set([m.brand,m.product,m.marketingCode,m.sku].filter(Boolean))].join(' · '))}</small></button>`).join('')||'<div class="empty">No matching models</div>';box.classList.remove('hidden');
 $$('[data-suggest]').forEach(b=>b.onclick=()=>{let m=matches[+b.dataset.suggest];setView('models');$('#sectionSearch').value=m.marketingCode||m.sku;render();let r=filtered.find(x=>clean(x.model?.marketingCode).toLowerCase()===clean(m.marketingCode).toLowerCase()&&clean(x.model?.material||x.model?.modelNameMatches?.[0]?.material).toLowerCase()===clean(m.material||m.modelNameMatches?.[0]?.material).toLowerCase());if(r)showDetail(r)});
}
function dqmEntries(){
 if(DQM_CACHE)return DQM_CACHE;
 let out=[];
 for(const [sheet,obj] of Object.entries(DQM.sheets||{})){const arr=obj.rows||[];
  if(sheet==='Message Template'){arr.slice(1).filter(nonempty).forEach(r=>out.push({sheet,title:r[0],bn:r[1],en:r[2],enAlt:r[3]}))}
  else if(sheet==='Raw Deta'){arr.slice(1).filter(nonempty).forEach(r=>out.push({sheet,title:r[0],bn:r[1],en:null}))}
  else if(sheet==='AC'){arr.slice(1).filter(nonempty).forEach(r=>out.push({sheet,title:r[0],bn:r[1],en:r[2]}))}
  else if(sheet==='Wrap-up'){arr.slice(1).filter(nonempty).forEach(r=>out.push({sheet,title:[r[0],r[1],r[2],r[3]].filter(Boolean).join(' · '),bn:r.slice(4).filter(Boolean).join('\n'),en:null,meta:r.slice(0,4)}))}
 }DQM_CACHE=out;return out;
}
function renderDqm(){
 if(!DQM?.sheets){
  $('#dqmResults').innerHTML='<div class="empty">Loading DQM messages…</div>';
  if(!dqmStaticPromise){dqmStaticPromise=fetch('data/dqm.json?v=20261230-lazy-dqm-v1').then(r=>{if(!r.ok)throw Error('DQM database could not load');return r.json()}).then(data=>{DQM=data;DQM_CACHE=null;window.loadLiveDqmData?.();renderDqm()}).catch(error=>{dqmStaticPromise=null;$('#dqmResults').innerHTML='<div class="empty">'+esc(error.message||'DQM data could not load.')+'</div>'})}
  return;
 }
 const q=clean($('#dqmSearch').value).toLowerCase(),cat=$('#dqmCategory').value||'';
 const allEntries=dqmEntries();
 const entries=allEntries.filter(x=>(!cat||x.sheet===cat)&&[x.title,x.bn,x.en,x.enAlt,...(x.meta||[])].map(clean).join(' ').toLowerCase().includes(q));
 dqmFiltered=entries;$('#dqmCount').textContent=entries.length.toLocaleString()+' messages / records';
 const activeName=cat==='Raw Deta'?'Raw Data':cat==='AC'?'Messages':cat||'All DQM Sections';
 $('#dqmActiveHeading')&&($('#dqmActiveHeading').textContent=activeName);
 document.querySelectorAll('[data-dqm-section]').forEach(b=>{const active=(b.dataset.dqmSection||'')===cat;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
 document.querySelectorAll('[data-dqm-count]').forEach(el=>{const key=el.dataset.dqmCount;const n=key==='all'?allEntries.length:allEntries.filter(x=>x.sheet===key).length;el.textContent=n.toLocaleString()});
 const shown=entries.slice(dqmPage*20,(dqmPage+1)*20);
 $('#dqmResults').innerHTML=shown.map((x,i)=>{const label=x.sheet==='Raw Deta'?'Raw Data':x.sheet==='AC'?'Messages':x.sheet;return `<article class="dqm-card"><div class="dqm-card-head"><b>${esc(x.title||'Untitled message')}</b><span class="dqm-tag">${esc(label)}</span></div>${x.bn?`<div class="dqm-lang"><small>Bangla / Message</small><p class="dqm-message">${esc(x.bn)}</p><button class="copybtn" data-copy-bn="${dqmPage*20+i}">Copy Bangla / Message</button></div>`:''}${x.en?`<div class="dqm-lang"><small>English</small><p class="dqm-message">${esc(x.en)}</p><button class="copybtn" data-copy-en="${dqmPage*20+i}">Copy English</button></div>`:''}${x.enAlt?`<div class="dqm-lang"><small>English (Alternative)</small><p class="dqm-message">${esc(x.enAlt)}</p><button class="copybtn" data-copy-alt="${dqmPage*20+i}">Copy alternative</button></div>`:''}</article>`}).join('')||'<div class="empty">No DQM message found. Try another keyword.</div>';
 const pages=Math.ceil(entries.length/20);$('#dqmPagination').innerHTML=pages>1?`<button id="dqmPrev" ${dqmPage===0?'disabled':''}>← Previous</button><span>Page ${dqmPage+1} of ${pages}</span><button id="dqmNext" ${dqmPage>=pages-1?'disabled':''}>Next →</button>`:'';
 $('#dqmPrev')?.addEventListener('click',()=>{dqmPage--;renderDqm()});$('#dqmNext')?.addEventListener('click',()=>{dqmPage++;renderDqm()});
 $$('[data-copy-bn]').forEach(b=>b.onclick=()=>copyText(dqmFiltered[+b.dataset.copyBn]?.bn||''));$$('[data-copy-en]').forEach(b=>b.onclick=()=>copyText(dqmFiltered[+b.dataset.copyEn]?.en||''));$$('[data-copy-alt]').forEach(b=>b.onclick=()=>copyText(dqmFiltered[+b.dataset.copyAlt]?.enAlt||''));
}
function init(){
 // Keep the initial screen covered until saved session + intended view are fully restored.
 document.body.classList.add('portal-booting','agent-id-locked');
 setView('agent-roster-login');
 fetch('data/database.json?v=20261230-performance-v1').then(r=>{if(!r.ok)throw Error('Database could not load');return r.json()}).then(async(db)=>{
  DB=db;
  const savedView=location.hash.slice(1),activeAgentId=String(sessionStorage.getItem('singerPortalAgentId')||'').trim(),rosterAgentId=String(sessionStorage.getItem('singerRosterAgentId')||'').trim();
  const knownViews=new Set([...Object.keys(cfg),'dashboard','agent-choice','agent-roster-login','agent-roster','agent-desk','dqm','knowledge']);
  let initialView='agent-roster-login';
  if(agentAccessToken&&activeAgentId){
   try{
    const verified=await agentApi('verify');
    if(verified.agentId!==activeAgentId)throw new Error('Session identity mismatch');
    initialView=knownViews.has(savedView)&&savedView!=='agent-roster-login'?savedView:'dashboard';
    if(initialView==='agent-roster'&&rosterAgentId!==activeAgentId)initialView='agent-roster-login';
   }catch(_){
    agentAccessToken='';sessionStorage.removeItem('singerAgentAccessToken');sessionStorage.removeItem('singerPortalAgentId');sessionStorage.removeItem('singerRosterAgentId');
   }
  }
  setView(initialView);
  $('#modelCount').textContent=(DB.models||[]).length.toLocaleString()+' records';$('#warrantyCount').textContent=(DB.warrantyRecords||[]).length.toLocaleString()+' records';
  document.body.classList.remove('portal-booting');
  if(window.__singerInfoSupabase){window.loadLiveFinderData?.();}
 }).catch(error=>{
  console.error(error);document.body.classList.add('agent-id-locked');setView('agent-roster-login');
  document.body.classList.remove('portal-booting');
 });
}
// Portal initialization runs after the Supabase client is created.

// --- Supabase-powered Admin and live model/warranty data ---
(()=>{
 const SUPABASE_URL='https://kyzfmsvrbioamtyydxeb.supabase.co';
 const SUPABASE_KEY='sb_publishable_Vi_JKaOXUVYkW55arv0DtQ_A55HiO1U';
 window.__singerInfoSupabase=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY);
 const sb=window.__singerInfoSupabase;
 if(!sb){console.error('Supabase client did not load');return}
 const el=id=>document.getElementById(id);
 let adminPage=0,adminRows=[],adminTotal=0;
 const pageSize=25;
 const msg=(s,bad=false)=>{el('adminMessage').textContent=s;el('adminMessage').className=bad?'error':''};
 async function fetchAllFinderRecords(type){
  const rows=[];let from=0,batchSize=1000;
  while(true){
   const {data,error}=await sb.from('app_records').select('id,payload').eq('record_type',type).order('id').range(from,from+batchSize-1);
   if(error)throw error;
   const batch=data||[];rows.push(...batch);
   if(batch.length<batchSize)break;
   from+=batchSize;
  }
  return rows;
 }
 let finderLiveDataLoaded=false,finderLiveDataPromise=null;
 let liveDqmLoaded=false,liveDqmPromise=null;
 async function loadLiveFinderData(force=false){
  if(finderLiveDataPromise)return finderLiveDataPromise;
  if(finderLiveDataLoaded&&!force)return;
  finderLiveDataPromise=(async()=>{
   try{
    const [models,warranties]=await Promise.all([fetchAllFinderRecords('model'),fetchAllFinderRecords('warranty')]);
    if(typeof DB!=='undefined'){
     DB.models=models.map(x=>{const p=x.payload||{};finderRecordIds.set(p,{id:x.id,type:'model'});return p});
     DB.warrantyRecords=warranties.map(x=>{const p=x.payload||{};finderRecordIds.set(p,{id:x.id,type:'warranty'});return p});
     el('modelCount').textContent=DB.models.length.toLocaleString()+' records';
     el('warrantyCount').textContent=DB.warrantyRecords.length.toLocaleString()+' records';
     finderLiveDataLoaded=true;
     if(view==='models'||view==='warranty')render();
    }
   }catch(e){console.warn('Live finder data unavailable; static database remains active.',e)}
   finally{finderLiveDataPromise=null}
  })();
  return finderLiveDataPromise;
 }
 async function loadLiveDqmData(force=false){
  if(liveDqmPromise)return liveDqmPromise;
  if(liveDqmLoaded&&!force)return;
  liveDqmPromise=(async()=>{
   try{
    const rows=[];let from=0,batchSize=1000;
    while(true){
     const {data,error}=await sb.from('app_records').select('id,payload').eq('record_type','dqm').order('id',{ascending:true}).range(from,from+batchSize-1);
     if(error)throw error;
     const batch=data||[];rows.push(...batch);
     if(batch.length<batchSize)break;
     from+=batchSize;
    }
    const sheets={};
    rows.forEach(record=>{
     const payload=record.payload||{},name=String(payload.sheet||payload.sheetName||payload.sheet_name||'').trim();
     if(!name||!Array.isArray(payload.row))return;
     (sheets[name]||(sheets[name]={rows:[]})).rows.push(payload.row);
    });
    if(Object.keys(sheets).length){
     DQM={sheets};DQM_CACHE=null;liveDqmLoaded=true;
     if(view==='dqm')renderDqm();
    }
   }catch(e){console.warn('Live DQM data unavailable; static DQM data remains active.',e)}
   finally{liveDqmPromise=null}
  })();
  return liveDqmPromise;
 }
 // Expose data loaders to the outer portal initializer.
 window.loadLiveFinderData=loadLiveFinderData;
 window.loadLiveDqmData=loadLiveDqmData;
 // Keep the dashboard DQM statistic independent of the lazily loaded DQM workspace.
 async function loadDashboardDqmCount(){
  const target=el('dqmCountTile');
  if(!target)return;
  try{
   const {count,error}=await sb.from('app_records').select('id',{count:'exact',head:true}).eq('record_type','dqm');
   if(error)throw error;
   target.textContent=Number(count||0).toLocaleString()+' records';
  }catch(error){
   console.warn('Dashboard DQM count unavailable.',error);
   target.textContent='Unavailable';
  }
 }
 loadDashboardDqmCount();
 async function showAdmin(){
  el('adminModal')?.classList.remove('hidden');el('adminEmail').value='';el('adminPassword').value='';msg('');
  const {data:{session}}=await sb.auth.getSession();
  if(session)await checkAdmin();
  else {el('adminLogin')?.classList.remove('hidden');el('adminPanel')?.classList.add('hidden')}
 }
 async function checkAdmin(){
  const {data,error}=await sb.rpc('is_current_user_admin');
  if(error||data!==true){await sb.auth.signOut();el('adminLogin')?.classList.remove('hidden');el('adminPanel')?.classList.add('hidden');msg('This account does not have Admin permission.',true);return}
  el('adminLogin')?.classList.add('hidden');el('adminPanel')?.classList.remove('hidden');
  finderAdminSession=true;
  const currentUser=(await sb.auth.getUser()).data.user;el('adminWelcome').textContent='Logged in as '+(currentUser.email||'Admin');el('adminDisplayName').value=currentUser.user_metadata?.display_name||'Admin';
  adminPage=0;await Promise.all([loadAdminRecords(),loadAdminDashboard(),loadRosterPictures()]);
 }
 async function signIn(){
  const email=el('adminEmail').value.trim(),password=el('adminPassword').value;
  if(!email||!password){msg('Enter your email and password.',true);return}
  el('adminSignIn').disabled=true;msg('Signing in…');
  const {error}=await sb.auth.signInWithPassword({email,password});
  el('adminSignIn').disabled=false;
  if(error){msg(error.message,true);return}
  await checkAdmin();
 }
 async function loadRosterPictures(){
  const host=el('adminRosterList');if(!host)return;host.innerHTML='<p>Loading private pictures…</p>';
  const {data,error}=await sb.storage.from('agent-roster-private').list('roster',{limit:100,sortBy:{column:'created_at',order:'desc'}});
  if(error){host.innerHTML='<p class="admin-roster-error">'+escapeHtml(error.message)+'</p>';return}
  const files=(data||[]).filter(f=>f.name&&!f.name.endsWith('/'));
  if(!files.length){host.innerHTML='<div class="admin-roster-empty"><b>No roster pictures uploaded yet</b><small>Your uploaded images will appear here.</small></div>';return}
  host.innerHTML='';
  for(const file of files){
   const path='roster/'+file.name,{data:signed,error:signError}=await sb.storage.from('agent-roster-private').createSignedUrl(path,120);
   const url=signError?'':signed.signedUrl,card=document.createElement('article');card.className='admin-roster-item';
   card.innerHTML='<div class="admin-roster-thumb">'+(url?'<img alt="Roster picture preview" src="'+escapeHtml(url)+'">':'▧')+'</div><div class="admin-roster-file"><b>'+escapeHtml(file.name)+'</b><small>'+ (file.created_at?new Date(file.created_at).toLocaleString():'Date unavailable')+'</small></div><div class="admin-roster-actions">'+(url?'<a href="'+escapeHtml(url)+'" target="_blank" rel="noopener noreferrer">Preview</a>':'')+'<button type="button" class="admin-delete" data-roster-delete="'+escapeHtml(file.name)+'">Delete</button></div>';
   host.append(card);
  }
  host.querySelectorAll('[data-roster-delete]').forEach(button=>button.addEventListener('click',async()=>{
   if(!confirm('Delete this roster picture? This cannot be undone.'))return;
   button.disabled=true;const {error}=await sb.storage.from('agent-roster-private').remove(['roster/'+button.dataset.rosterDelete]);
   if(error){rosterMessage(error.message,true);button.disabled=false;return}rosterMessage('Picture deleted.');await loadRosterPictures();
  }));
 }
 function rosterMessage(text,bad=false){const node=el('adminRosterMessage');if(node){node.textContent=text;node.classList.toggle('error',bad)}}
 let selectedRosterFile=null;
 el('adminRosterFile')?.addEventListener('change',event=>{
  selectedRosterFile=event.target.files?.[0]||null;el('adminRosterSelected').textContent=selectedRosterFile?selectedRosterFile.name+' · '+(selectedRosterFile.size/1048576).toFixed(2)+' MB':'No image selected';
  el('adminRosterUpload').disabled=!selectedRosterFile;rosterMessage(selectedRosterFile?'Image selected. Ready to upload.':'Choose an image.');
 });
 el('adminRosterUpload')?.addEventListener('click',async()=>{
  const file=selectedRosterFile;if(!file)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)){rosterMessage('Only JPG, PNG and WebP images are allowed.',true);return}
  if(file.size>8*1048576){rosterMessage('Image exceeds the 8 MB limit.',true);return}
  const button=el('adminRosterUpload');button.disabled=true;button.textContent='Uploading…';
  const ext=file.type==='image/jpeg'?'jpg':file.type==='image/png'?'png':'webp',path='roster/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+ext;
  const {error}=await sb.storage.from('agent-roster-private').upload(path,file,{contentType:file.type,upsert:false});
  button.textContent='Upload picture';button.disabled=false;
  if(error){rosterMessage('Upload failed: '+error.message,true);return}
  selectedRosterFile=null;el('adminRosterFile').value='';el('adminRosterSelected').textContent='No image selected';rosterMessage('Upload successful. Previous versions are preserved.');await loadRosterPictures();
 });
 el('adminRosterRefresh')?.addEventListener('click',loadRosterPictures);
 async function loadAdminDashboard(){
    const status=el('adminDbStatus'),refresh=el('adminRefresh');
    if(status)status.textContent='Refreshing live data…';
    if(refresh)refresh.disabled=true;
    const jobs=[
     ['adminCountModels','app_records','model'],
     ['adminCountWarranty','app_records','warranty'],
     ['adminCountKnowledge','app_records','knowledge_row'],
     ['adminCountOther','app_records','sheet_row'],
     ['adminCountDqm','app_records','dqm'],
     ['adminCountProducts','singerbd_products',null]
    ];
    const results=await Promise.all(jobs.map(async([target,table,type])=>{
     let query=sb.from(table).select('id',{count:'exact',head:true});
     if(type)query=query.eq('record_type',type);
     const {count,error}=await query;
     return {target,count,error};
    }));
    const failed=results.filter(x=>x.error);
    results.forEach(({target,count,error})=>{const node=el(target);if(node)node.textContent=error?'—':Number(count||0).toLocaleString()});
    const total=results.reduce((sum,x)=>sum+(x.error?0:Number(x.count||0)),0);
    if(status)status.textContent=failed.length?'Some database counts unavailable':'Database connected · '+total.toLocaleString()+' records';
    if(el('adminLastRefresh'))el('adminLastRefresh').textContent='Last refreshed: '+new Date().toLocaleString();
    if(refresh)refresh.disabled=false;
   }
   async function loadAdminRecords(){
   const type=el('adminType').value,q=el('adminSearch').value.trim().toLowerCase();
   let data,error;
   if(type==='singerbd_product'){
    data=[];error=null;let from=0;
    while(true){
     const result=await sb.from('singerbd_products').select('id,singerbd_sku,model_name,material_name,warranty,category,brand,product_url,source_payload,updated_at').order('id',{ascending:true}).range(from,from+999);
     if(result.error){error=result.error;break}
     const batch=result.data||[];data.push(...batch);if(batch.length<1000)break;from+=1000;
    }
    data=(data||[]).map(r=>({id:r.id,record_type:type,source_id:r.singerbd_sku,payload:{singerbd_sku:r.singerbd_sku,model_name:r.model_name,material_name:r.material_name,warranty:r.warranty,category:r.category,brand:r.brand,product_url:r.product_url,source_payload:r.source_payload||{}},updated_at:r.updated_at}));
    const imp=el('adminImport')?.closest('.admin-import');if(imp)imp.style.display='none';
   }else{
    data=[];error=null;let from=0;
    while(true){
     const result=await sb.from('app_records').select('id,record_type,source_id,payload,updated_at').eq('record_type',type).order('id',{ascending:true}).range(from,from+999);
     if(result.error){error=result.error;break}
     const batch=result.data||[];data.push(...batch);if(batch.length<1000)break;from+=1000;
    }
    const imp=el('adminImport')?.closest('.admin-import');if(imp)imp.style.display='';
   }
   if(error){el('adminRecords').textContent=error.message;return}
   const matches=(data||[]).filter(r=>!q||String(r.source_id||'').toLowerCase().includes(q)||JSON.stringify(r.payload||{}).toLowerCase().includes(q));
   adminTotal=matches.length;adminRows=matches.slice(adminPage*pageSize,(adminPage+1)*pageSize);
   el('adminRecords').innerHTML=adminRows.map(r=>{const p=r.payload||{};const title=r.record_type==='singerbd_product'?(p.model_name||p.singerbd_sku):(r.record_type==='model'?(p.marketingCode||p.sku||p.searchKeyword):(r.record_type==='warranty'?(p.model||p.product):(p.title||p.model||p.name||p.product||p.message||p.subject)));const detail=r.record_type==='singerbd_product'?[p.singerbd_sku,p.material_name,p.warranty].filter(Boolean).join(' · '):(r.record_type==='model'?[p.sku,p.product,p.brand].filter(Boolean).join(' · '):(r.record_type==='warranty'?[p.product,p.category].filter(Boolean).join(' · '):(r.record_type==='dqm'?(p.message||p.description||p.query||'DQM entry'):'Database row')));return '<article class="admin-record"><div><b>#'+r.id+' · '+escapeHtml(title||('Record '+r.source_id))+'</b><small>'+escapeHtml(detail||('Source ID: '+r.source_id))+' · Updated '+new Date(r.updated_at).toLocaleString()+'</small></div><div class="admin-record-actions"><button data-edit="'+r.id+'">Edit</button><button class="admin-delete" data-delete="'+r.id+'">Delete</button></div></article>'}).join('')||'<p>No records found.</p>';
   el('adminPage').textContent=(adminPage+1)+' / '+Math.max(1,Math.ceil(adminTotal/pageSize))+' · '+adminTotal+' records';
   el('adminPrev').disabled=adminPage===0;el('adminNext').disabled=(adminPage+1)*pageSize>=adminTotal;
   el('adminRecords').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editRecord(Number(b.dataset.edit)));
   el('adminRecords').querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>deleteRecord(Number(b.dataset.delete)));
  }
  function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
 let editingRecord=null;
 function closeEdit(){el('adminEditModal')?.classList.add('hidden');editingRecord=null}
 async function editRecord(id){
  const row=adminRows.find(x=>x.id===id);if(!row)return;editingRecord=row;
  const payload=row.payload||{};el('adminEditTitle').textContent='Edit '+row.record_type+' · #'+row.id;
  el('adminEditFields').innerHTML=Object.entries(payload).map(([key,value],i)=>{
   const label=escapeHtml(key.replace(/([A-Z])/g,' $1').replace(/[_-]/g,' ').replace(/^./,c=>c.toUpperCase()));
   if(value!==null&&typeof value==='object')return '<label class="admin-edit-field admin-edit-wide">'+label+'<textarea data-field="'+i+'" rows="4">'+escapeHtml(JSON.stringify(value,null,2))+'</textarea><small>JSON array/object</small></label>';
   if(typeof value==='boolean')return '<label class="admin-edit-check"><input data-field="'+i+'" type="checkbox" '+(value?'checked':'')+'> '+label+'</label>';
   return '<label class="admin-edit-field">'+label+'<input data-field="'+i+'" type="'+(typeof value==='number'?'number':'text')+'" value="'+escapeHtml(value??'')+'"></label>';
  }).join('')||'<p>No fields found.</p>';
  el('adminEditMessage').textContent='';el('adminEditModal')?.classList.remove('hidden');
 }
 el('adminEditForm').onsubmit=async e=>{
   e.preventDefault();if(!editingRecord)return;const original=editingRecord.payload||{},payload={};let invalid='';
   Object.entries(original).forEach(([key,value],i)=>{const input=el('adminEditFields').querySelector('[data-field="'+i+'"]');if(!input)return;
    if(typeof value==='boolean')payload[key]=input.checked;
    else if(value!==null&&typeof value==='object'){try{payload[key]=JSON.parse(input.value)}catch(err){invalid='Invalid JSON in '+key}}
    else if(typeof value==='number')payload[key]=input.value===''?null:Number(input.value);
    else payload[key]=input.value;
   });
   if(invalid){el('adminEditMessage').textContent=invalid;return}
   const editedType=editingRecord.record_type;
   if(editedType==='singerbd_product'&&(!payload.singerbd_sku||!payload.model_name||!payload.category||!payload.product_url)){el('adminEditMessage').textContent='SKU, Model Name, Category and Product URL are required.';return}
   const submit=e.submitter;if(submit)submit.disabled=true;
   let error;
   if(editedType==='singerbd_product'){
    const row={singerbd_sku:payload.singerbd_sku,model_name:payload.model_name,material_name:payload.material_name||null,warranty:payload.warranty||null,category:payload.category,brand:payload.brand||null,product_url:payload.product_url,source_payload:payload.source_payload||{},updated_at:new Date().toISOString()};
    const result=editingRecord.id?await sb.from('singerbd_products').update(row).eq('id',editingRecord.id):await sb.from('singerbd_products').insert(row);
    error=result.error;
   }else{
    const result=await sb.from('app_records').update({payload,updated_at:new Date().toISOString()}).eq('id',editingRecord.id);error=result.error;
   }
   if(submit)submit.disabled=false;if(error){el('adminEditMessage').textContent=error.message;return}
   closeEdit();await loadAdminRecords();if(editedType==='dqm')await loadLiveDqmData(true);else if(editedType==='model'||editedType==='warranty')await loadLiveFinderData(true);
  };
  async function addRecord(){
   const type=el('adminType').value;
   if(type==='singerbd_product'){
    editingRecord={id:null,record_type:type,payload:{singerbd_sku:'',model_name:'',material_name:'',warranty:'',category:'',brand:'Singer',product_url:'',source_payload:{}}};
    el('adminEditTitle').textContent='Add SingerBD product';
    el('adminEditFields').innerHTML=Object.entries(editingRecord.payload).map(([key,value],i)=>{const label=escapeHtml(key.replace(/([A-Z])/g,' $1').replace(/[_-]/g,' ').replace(/^./,c=>c.toUpperCase()));if(value!==null&&typeof value==='object')return '<label class="admin-edit-field admin-edit-wide">'+label+'<textarea data-field="'+i+'" rows="4">'+escapeHtml(JSON.stringify(value,null,2))+'</textarea><small>JSON object</small></label>';return '<label class="admin-edit-field">'+label+'<input data-field="'+i+'" type="text" value="'+escapeHtml(value)+'" '+(['singerbd_sku','model_name','category','product_url'].includes(key)?'required':'')+'></label>'}).join('');
    el('adminEditMessage').textContent='';el('adminEditModal')?.classList.remove('hidden');return;
   }
   const source=prompt('New source ID (unique label):','new-'+Date.now());if(source===null)return;
   const raw=prompt('Enter record payload as JSON:',type==='model'?'{"sku":"","marketingCode":"","searchKeyword":"","brand":"","product":"","warranty":"","modelNameMatches":[]}':type==='warranty'?'{"model":"","product":"","category":"","warranty":""}':'{}');
   if(raw===null)return;let payload;try{payload=JSON.parse(raw)}catch(e){alert('Invalid JSON.');return}
   const {error}=await sb.from('app_records').insert({record_type:type,source_id:source,payload});
   if(error){alert(error.message);return}adminPage=0;await loadAdminRecords();await loadLiveFinderData(true);
  }
  async function deleteRecord(id){
   if(!confirm('Delete record #'+id+'? This cannot be undone.'))return;
   const type=el('adminType').value;
   const result=type==='singerbd_product'?await sb.from('singerbd_products').delete().eq('id',id):await sb.from('app_records').delete().eq('id',id);
   if(result.error){alert(result.error.message);return}
   await loadAdminRecords();if(type==='dqm')await loadLiveDqmData(true);else if(type==='model'||type==='warranty')await loadLiveFinderData(true);
  }
  function csvCell(v){return '"'+String(v??'').replace(/"/g,'""')+'"'}
 async function exportCsv(){
   const type=el('adminType').value;let data=[],error=null,headers,rows,from=0;
   const table=type==='singerbd_product'?'singerbd_products':'app_records';
   const columns=type==='singerbd_product'?'id,singerbd_sku,model_name,material_name,warranty,category,brand,product_url,source_payload':'id,record_type,source_id,payload';
   while(true){
    let query=sb.from(table).select(columns).order('id',{ascending:true});
    if(type!=='singerbd_product')query=query.eq('record_type',type);
    const result=await query.range(from,from+999);
    if(result.error){error=result.error;break}
    const batch=result.data||[];data.push(...batch);if(batch.length<1000)break;from+=1000;
   }
   if(error){alert(error.message);return}
   headers=type==='singerbd_product'?['id','singerbd_sku','model_name','material_name','warranty','category','brand','product_url','source_payload']:['id','record_type','source_id','payload'];
   rows=data.map(r=>headers.map(k=>r[k]));
   const csv=[headers.join(','),...rows.map(r=>r.map(csvCell).join(','))].join('\r\n');
   const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));link.download='singer-info-'+type+'.csv';link.click();URL.revokeObjectURL(link.href);
  }
  async function importCsv(file){
  const text=await file.text(),lines=text.split(/\r?\n/).filter(Boolean);if(lines.length<2)return alert('CSV is empty.');
  const parseLine=line=>{let out=[],v='',q=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'&&q&&line[i+1]==='"'){v+='"';i++}else if(c==='"')q=!q;else if(c===','&&!q){out.push(v);v=''}else v+=c}out.push(v);return out};
  const headers=parseLine(lines[0]),idx=Object.fromEntries(headers.map((h,i)=>[h,i]));
  if(!['record_type','source_id','payload'].every(k=>idx[k]!==undefined))return alert('CSV must contain record_type, source_id and payload columns.');
  let records;
  try{records=lines.slice(1).map(line=>{const a=parseLine(line);return {record_type:a[idx.record_type],source_id:a[idx.source_id],payload:JSON.parse(a[idx.payload])}}).filter(r=>r.record_type===el('adminType').value)}
  catch(e){return alert('CSV parse error: '+e.message)}
  if(!records.length)return alert('No matching records in this CSV.');
  const unique=new Map();records.forEach(r=>unique.set(r.source_id,r));records=[...unique.values()];
  if(!confirm('Process '+records.length+' '+el('adminType').value+' records in safe batches? Existing Knowledge Bank rows will be skipped; other data will not be overwritten.'))return;
  let skipped=0,inserted=0;
  if(el('adminType').value==='knowledge_row'){
   const ids=records.map(r=>r.source_id),existing=new Set();
   for(let i=0;i<ids.length;i+=400){
    const {data,error}=await sb.from('app_records').select('source_id').eq('record_type','knowledge_row').in('source_id',ids.slice(i,i+400));
    if(error){alert('Import check stopped before writing data: '+error.message);return}
    (data||[]).forEach(r=>existing.add(r.source_id));
   }
   const fresh=records.filter(r=>!existing.has(r.source_id));skipped=records.length-fresh.length;records=fresh;
  }
  for(let i=0;i<records.length;i+=100){
   const {error}=await sb.from('app_records').insert(records.slice(i,i+100));
   if(error){alert('Import paused safely after '+inserted+' new rows. '+skipped+' existing rows were skipped. Fix the reported issue and run the same CSV again; already imported source IDs will be skipped. Error: '+error.message);return}
   inserted+=Math.min(100,records.length-i);
  }
  alert('Import complete. Added '+inserted+' rows; skipped '+skipped+' already imported rows.');await loadAdminRecords();if(el('adminType').value==='dqm')await loadLiveDqmData(true);else if(['model','warranty'].includes(el('adminType').value))await loadLiveFinderData(true);
 }
 el('adminEditClose').onclick=closeEdit;el('adminEditCancel').onclick=closeEdit;
 el('adminAccountToggle').onclick=()=>el('adminAccountMenu')?.classList.toggle('hidden');
 el('adminProfileOpen').onclick=()=>{el('adminAccountMenu')?.classList.add('hidden');el('adminProfileModal')?.classList.remove('hidden');el('adminProfileMessage').textContent=''};
 el('adminProfileClose').onclick=()=>el('adminProfileModal')?.classList.add('hidden');el('adminProfileCancel').onclick=()=>el('adminProfileModal')?.classList.add('hidden');
 el('adminProfileForm').onsubmit=async e=>{e.preventDefault();const display_name=el('adminDisplayName').value.trim()||'Admin',password=el('adminNewPassword').value,update={data:{display_name}};if(password){if(password.length<8){el('adminProfileMessage').textContent='Password must be at least 8 characters.';return}update.password=password}const {error}=await sb.auth.updateUser(update);if(error){el('adminProfileMessage').textContent=error.message;return}el('adminProfileMessage').textContent='Profile updated successfully.';el('adminNewPassword').value='';el('adminWelcome').textContent='Logged in as '+display_name};
 el('adminSignIn').onclick=signIn;el('adminPassword').onkeydown=e=>{if(e.key==='Enter')signIn()};
 const closeAdminLogin=()=>{el('adminModal')?.classList.add('hidden');};el('adminClose').onclick=closeAdminLogin;el('adminBack')?.addEventListener('click',closeAdminLogin);
 el('adminSignOut').onclick=async()=>{await sb.auth.signOut();el('adminPanel')?.classList.add('hidden');el('adminLogin')?.classList.remove('hidden');msg('Signed out.')};
 el('adminType').onchange=()=>{adminPage=0;loadAdminRecords()};
  el('adminSearch').oninput=()=>{adminPage=0;loadAdminRecords()};
  el('adminRefresh').onclick=async()=>{await Promise.all([loadAdminDashboard(),loadAdminRecords()])};
  document.querySelectorAll('[data-admin-type]').forEach(button=>button.onclick=()=>{el('adminType').value=button.dataset.adminType;adminPage=0;el('adminSearch').value='';loadAdminRecords();document.querySelector('.admin-controls')?.scrollIntoView({behavior:'smooth',block:'start'})});
 el('adminAdd').onclick=addRecord;el('adminExport').onclick=exportCsv;
 el('adminImport').onchange=e=>{if(e.target.files[0])importCsv(e.target.files[0]);e.target.value=''};
 el('adminPrev').onclick=()=>{if(adminPage>0){adminPage--;loadAdminRecords()}};
 el('adminNext').onclick=()=>{adminPage++;loadAdminRecords()};
 const sidebarAdminBtn=el('sidebarAdminAccess');if(sidebarAdminBtn)sidebarAdminBtn.onclick=showAdmin;
 const adminBtn=document.querySelector('.footer-admin');
 if(adminBtn){adminBtn.removeAttribute('aria-disabled');adminBtn.style.cursor='pointer';adminBtn.innerHTML='<span>♙</span><b>Admin Login</b><small>Secure access</small>';adminBtn.setAttribute('role','button');adminBtn.tabIndex=0;adminBtn.onclick=showAdmin;adminBtn.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showAdmin()}}}
 sb.auth.onAuthStateChange((_event,session)=>{if(!session&& !el('adminModal')?.classList.contains('hidden')){el('adminPanel')?.classList.add('hidden')}});
 window.addEventListener('finder-db-ready',()=>{if(view==='models'||view==='warranty')loadLiveFinderData()});
 window.addEventListener('finder-view-ready',()=>loadLiveFinderData());
})();

// Live search and filter controls for all finder and DQM workspaces.
document.addEventListener('input',event=>{
 if(event.target.matches('#sectionSearch')){
  page=0;render();
 }else if(event.target.matches('#dqmSearch')){
  dqmPage=0;renderDqm();
 }
});
document.addEventListener('change',event=>{
 if(event.target.matches('#dqmCategory')){
  dqmPage=0;renderDqm();
 }
});
document.addEventListener('click',event=>{
 const clear=event.target.closest('#clear');
 if(clear){event.preventDefault();const input=$('#sectionSearch');if(input){input.value='';page=0;render();input.focus()}return}
 const dqmClear=event.target.closest('#dqmClear');
 if(dqmClear){event.preventDefault();$('#dqmSearch').value='';$('#dqmCategory').value='';dqmPage=0;renderDqm();$('#dqmSearch').focus();return}
 const tile=event.target.closest('[data-dqm-section]');
 if(tile){event.preventDefault();const category=tile.dataset.dqmSection||'';$('#dqmCategory').value=category;dqmPage=0;renderDqm()}
});
// Dashboard Knowledge Bank shortcuts open the workspace and apply the requested category.
window.openKnowledgeBank=(filter='all')=>{
 setView('knowledge');
 window.filterKnowledgeBank?.(filter);
};
// Route dashboard navigation, the Service Directory picker and maintenance back controls
// through the same view controller so overlays never cover the destination workspace.
document.addEventListener('click',event=>{
 const clicked=event.target;
 const openDirectory=clicked.closest?.('[data-service-directory-open]');
 const closeDirectory=clicked.closest?.('[data-service-directory-close]');
 const directory=document.getElementById('serviceDirectoryModal');
 if(openDirectory){
  event.preventDefault();
  directory?.classList.remove('hidden');
  return;
 }
 if(closeDirectory||clicked===directory){
  event.preventDefault();
  directory?.classList.add('hidden');
  return;
 }
 const back=clicked.closest?.('#back,#maintenanceWorkspace .maintenance-back,.si-underdev-page .maintenance-back');
 if(back){
  event.preventDefault();
  event.stopImmediatePropagation();
  directory?.classList.add('hidden');
  setView('dashboard');
  return;
 }
 const control=clicked.closest?.('[data-nav]');
 if(!control)return;
 if(control.matches('a'))event.preventDefault();
 if(control.closest('#serviceDirectoryModal'))directory?.classList.add('hidden');
 const target=control.dataset.nav;
 if(target)setView(target);
});

// Start only after both static data loader and Supabase client setup are ready.
init();

// Dashboard DQM category shortcuts: open the correct source category directly.
document.querySelectorAll('[data-dqm-category]').forEach(button=>{
 button.addEventListener('click',()=>{
  setView('dqm');
  const category=document.getElementById('dqmCategory');
  if(category){
   category.value=button.dataset.dqmCategory;
   dqmPage=0;
   renderDqm();
   document.querySelector('#dqmWorkspace .dqm-content-heading')?.scrollIntoView({behavior:'smooth',block:'start'});
  }
 });
});
