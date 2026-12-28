"use strict";
(()=>{
const sheets=[
[1,"Keyword for model SKU","Product Search Reference","SKU, marketing code, search keyword and product name lookup.",["SKU","MarketingCode","Search Key Word","Product Name"]],
[2,"Keyword for model SKU List","Product Search Reference","Material, marketing code and material description lookup.",["Material","Marketing Code","Material description"]],
[3,"Model sequence","Technical Support","Visual reference for model sequence and serial number guidance.",["Visual reference image"]],
[4,"Greetings","Customer Communication","Customer opening, holding and service conversation scripts.",["INDEX","Inbound Greetings"]],
[5,"Service Center Search Box","Service Center","Police station, district, service center and zone lookup.",["POLICE STATION","DISTRICT","Service Center Name","Zonal Name","Search BOX"]],
[6,"Service map","Service Center","Shop code, address, police station, district and zone mapping.",["SHOP CODE","SHOP ADDRESS","POLICE STATION","DISTRICT","Service Center Name","Zonal Name"]],
[7,"About Singer","About & General","Company background and visual reference information.",["Visual reference images"]],
[8,"Service Charges","Service Charges","Management Approved New Service Rate-2025 source reference. Confirm validity before treating as current.",["INDEX","Management Approved New Service Rate-2025"]],
[9,"Refrigerator & Freezer","Product Knowledge","Refrigerator and freezer FAQs and troubleshooting.",["INDEX","Category","Customer Question","Answer"]],
[10,"Air Conditioner","Product Knowledge","Air conditioner visual product information.",["Visual reference images"]],
[11,"AC Cleaning Charges","Service Charges","AC service calling script and cleaning-charge reference.",["AC service calling script","Campaign and cleaning reference fields"]],
[12,"AC Remote Function","Technical Support","Air conditioner remote button functions and visual guidance.",["Visual reference images"]],
[13,"AC - Frequently Asked Questions","Technical Support","Air conditioner FAQ visual reference.",["Visual reference images"]],
[14,"Washing Machine","Product Knowledge","Washing machine FAQs and troubleshooting.",["INDEX","Category","Customer Question","Answer"]],
[15,"Dishwasher","Product Knowledge","Dishwasher keywords, questions and answers.",["INDEX","KW","Question / Revised vers","Answer"]],
[16,"Water Heater","Product Knowledge","Water heater visual reference information.",["Visual reference images"]],
[17,"Oven","Product Knowledge","Oven product FAQs and troubleshooting.",["INDEX","Product","Category","Customer QUESTION","ANSWER"]],
[18,"Application Types","Technical Support","Application type, issue type and translation reference.",["INDEX","ID","Application Types","Issue Type","Application Type - Translation"]],
[19,"Service Center","Service Center","Own and authorised service center directory.",["INDEX","SERVICE Center List","Service center names and address/contact fields"]],
[20,"17 service center list","Service Center","Service center addresses, contacts and weekly hours.",["INDEX","Service Center Code","Service Center Name","Address line 1","Locality","Administrative area","Primary phone","Secondary phone","Email","Weekly hours"]],
[21,"FLS","Technical Support","First Line Support instructions and troubleshooting.",["INDEX","First Line Support (FLS) Instructions","Product troubleshooting fields"]],
[22,"Service Center Map","Service Center","Separate original service map sheet, retained independently.",["INDEX","SHOP CODE","SHOP ADDRESS","POLICE STATION","DISTRICT","Service Center Name","Zonal Name"]],
[23,"Service Center - POC Tags","Service Center","Regional point-of-contact names and responsibilities.",["Region Code","Region","Name","Contact Number","Remarks"]]
].map(x=>({no:x[0],name:x[1],group:x[2],desc:x[3],columns:x[4]}));
const groups=[
["Product Knowledge","Product FAQs, usage information and troubleshooting.",[9,10,14,15,16,17]],
["Technical Support","Model reference, AC remote help, application types and FLS.",[3,12,13,18,21]],
["Service Center","Service center directory, area mapping and POC contacts.",[5,6,19,20,22,23]],
["Service Charges","Service rates and AC cleaning charge references.",[8,11]],
["Customer Communication","Customer greetings and conversation scripts.",[4]],
["Product Search Reference","SKU, material and marketing-code keyword references.",[1,2]],
["About & General","General SINGER background and company information.",[7]]
];
const imageSheets={
 "Model sequence":["model-sequence-1.png"],
 "About Singer":["about-singer-1.png","about-singer-2.png","about-singer-3.png","about-singer-4.png"],
 "Air Conditioner":["air-conditioner-1.png","air-conditioner-2.png"],
 "AC Remote Function":["ac-remote-function-1.png","ac-remote-function-2.png","ac-remote-function-3.png","ac-remote-function-4.png","ac-remote-function-5.png","ac-remote-function-6.png"],
 "AC - Frequently Asked Questions":["ac-frequently-asked-questions-1.jpeg","ac-frequently-asked-questions-2.jpeg"],
 "Water Heater":["water-heater-1.png","water-heater-2.png"],
 "Oven":["oven-1.png","oven-2.png","oven-3.png"]
};
const imageBase="https://kyzfmsvrbioamtyydxeb.supabase.co/storage/v1/object/public/knowledge-bank/";
function imageGallery(sheetName){
 const files=imageSheets[sheetName]||[];if(!files.length)return "";
 return '<section class="kb-image-gallery" aria-label="'+esc(sheetName)+' images">'+files.map((file,i)=>'<figure class="kb-image-card"><a href="'+imageBase+encodeURIComponent(file)+'" target="_blank" rel="noopener noreferrer"><img src="'+imageBase+encodeURIComponent(file)+'" alt="'+esc(sheetName)+' reference '+(i+1)+'" loading="lazy"></a><figcaption>'+esc(sheetName)+' — '+(i+1)+'</figcaption></figure>').join("")+'</section>';
};
const kbImageStyle=document.createElement("style");
kbImageStyle.textContent=".kb-image-gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px;margin:8px 0 20px}.kb-image-card{margin:0;padding:10px;border:1px solid var(--kb-border,#d8dde5);border-radius:12px;background:var(--kb-card,#fff);min-width:0}.kb-image-card a{display:block}.kb-image-card img{display:block;width:100%;height:auto;max-height:560px;object-fit:contain;border-radius:7px;background:#f5f6f8}.kb-image-card figcaption{font-size:12px;color:var(--kb-muted,#687385);margin-top:8px}";
document.head.appendChild(kbImageStyle);
const $=id=>document.getElementById(id),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let selected=null,search="",quickFilter="all";
const quickFilterSheets={all:sheets.map(s=>s.no),faqs:[9,13,14,15,17],troubleshooting:[9,14,15,17,21],guides:[3,10,12,16,18,21]};
function applyQuickFilter(filter){quickFilter=quickFilterSheets[filter]?filter:"all";search="";const input=$("kbSearch");if(input)input.value="";selected=null;$("kbSheetView").classList.add("hidden");$("kbWelcome").classList.remove("hidden");renderNav();}
window.filterKnowledgeBank=applyQuickFilter;
function renderNav(){
 const matches=sheets.filter(s=>quickFilterSheets[quickFilter].includes(s.no)&&(!search||(s.name+" "+s.group+" "+s.desc+" "+s.columns.join(" ")).toLowerCase().includes(search)));
 $("kbNavigation").innerHTML=search?'<div class="kb-search-results">'+matches.map(s=>sheetButton(s)).join("")+'</div>':groups.filter(g=>g[2].some(n=>quickFilterSheets[quickFilter].includes(n))).map(g=>{
 const list=g[2].filter(n=>quickFilterSheets[quickFilter].includes(n)).map(n=>sheets.find(s=>s.no===n)).filter(Boolean);
 return '<section class="kb-group"><button class="kb-group-title" type="button"><span>▦</span>'+esc(g[0])+'<span class="kb-chevron">⌄</span></button><div class="kb-group-items">'+list.map(sheetButton).join("")+'</div></section>';
 }).filter(Boolean).join("")||'<div class="kb-empty">No sheets are available in this category.</div>';
 document.querySelectorAll("#kbNavigation .kb-group-title").forEach(b=>b.onclick=()=>b.parentElement.classList.toggle("collapsed"));
 document.querySelectorAll("#kbNavigation [data-kb-sheet]").forEach(b=>b.onclick=()=>openSheet(+b.dataset.kbSheet));
}
function sheetButton(s){return '<button class="kb-sheet-link '+(selected===s.no?"active":"")+'" type="button" data-kb-sheet="'+s.no+'"><span>'+String(s.no).padStart(2,"0")+'</span><span>'+esc(s.name)+'</span></button>'}
async function openSheet(no){
 selected=no;const s=sheets.find(x=>x.no===no);if(!s)return;renderNav();
 $("kbWelcome").classList.add("hidden");$("kbSheetView").classList.remove("hidden");
 $("kbSerial").textContent=String(s.no).padStart(2,"0");$("kbGroup").textContent=s.group;$("kbSheetTitle").textContent=s.name;$("kbSheetDesc").textContent=s.desc;
 $("kbColumns").innerHTML=s.columns.filter(c=>!/^visual reference images?$/i.test(c.trim())).map(c=>'<span>'+esc(c)+'</span>').join("");
 $("kbRows").innerHTML='<div class="kb-empty">Loading source records…</div>';$("kbRecordCount").textContent="Loading…";
 const sb=window.__singerInfoSupabase;
 if(!sb){$("kbRows").innerHTML='<div class="kb-empty">The source database is not available right now. Please reload and try again.</div>';$("kbRecordCount").textContent="Unavailable";return}
 try{
  const dataRows=[];let offset=0;
  while(true){
   const {data,error}=await sb.from("app_records").select("payload").eq("record_type","knowledge_row").filter("payload->>sheet","eq",s.name).order("id",{ascending:true}).range(offset,offset+999);
   if(error)throw error;
   const batch=data||[];dataRows.push(...batch);
   if(batch.length<1000)break;
   offset+=1000;
  }
  const records=dataRows.map(x=>x.payload?.row||x.payload?.values||[]);
  $("kbRecordCount").textContent=records.length.toLocaleString()+" source rows";
  const gallery=imageGallery(s.name);
  if(!records.length){
   $("kbRows").innerHTML=gallery||'<div class="kb-empty"><b>এই Sheet-এর সম্পূর্ণ তথ্য এখনো মূল ডাটাবেজে Import করা হয়নি।</b><br>Admin Login → Knowledge Bank rows → Import CSV থেকে প্রস্তুত করা workbook CSV import করলে এখানে আসল row দেখা যাবে।<br>এখানে কোনো placeholder-কে আসল তথ্য হিসেবে দেখানো হচ্ছে না।</div>';
   return;
  }
  const headers=records[0]||s.columns;
  const bodyRows=records.length>1?records.slice(1):records;
  if(String(s.name).toLowerCase()==="fls"){
   const ti=Math.max(2,headers.findIndex((h,i)=>i>=2&&/topic/i.test(String(h||""))));
   const ci=Math.max(3,headers.findIndex((h,i)=>i>=3&&/(check|checkpoint|instruction|troubleshoot)/i.test(String(h||""))));
   const cards=bodyRows.filter(r=>r.some(v=>v!==null&&String(v??"").trim()!==""));
   $("kbRows").innerHTML=gallery+'<div class="fls-intro"><span class="fls-intro-icon">✦</span><div><b>First Line Support (FLS)</b><p>সমস্যা অনুযায়ী বিষয় ও করণীয় চেক পয়েন্ট দেখুন।</p></div><span class="fls-total">'+cards.length+' Topics</span></div><div class="fls-card-list">'+cards.map((r,i)=>{
    const serial=r[1]||i+1,topic=r[4]||r[ti]||r[2]||"বিষয় উল্লেখ নেই",instruction=r[5]||r[ci]||"চেক পয়েন্ট উল্লেখ নেই";
    const steps=String(instruction).split(/\n|(?=\d+[।.)])/).map(x=>x.trim()).filter(Boolean);
    return '<article class="fls-topic-card"><div class="fls-card-top"><span class="fls-number">FLS · '+esc(serial)+'</span><span class="fls-card-label">TROUBLESHOOTING</span></div><h3>'+esc(topic)+'</h3><div class="fls-check-area"><div class="fls-check-title"><span class="fls-check-icon">✓</span><b>চেক পয়েন্ট</b></div><ol>'+steps.map(step=>'<li>'+esc(step.replace(/^\d+[।.)]\s*/,""))+'</li>').join("")+'</ol></div></article>';
   }).join("")+'</div>';
  }else{
   $("kbRows").innerHTML=gallery+bodyRows.map((r,i)=>'<article class="kb-record"><div class="kb-record-grid">'+r.map((v,j)=>v==null||v===""?"":'<div class="kb-record-field"><b>'+esc(headers[j]||("Column "+(j+1)))+'</b><span>'+esc(v)+'</span></div>').join("")+'</div></article>').join("");
  }
 }catch(e){$("kbRows").innerHTML='<div class="kb-empty">Source records could not be loaded: '+esc(e.message||e)+'</div>';$("kbRecordCount").textContent="Load error"}
}

let allKnowledgeRows=null;
async function loadAllKnowledgeRows(){
 if(allKnowledgeRows)return allKnowledgeRows;
 const sb=window.__singerInfoSupabase;if(!sb)throw new Error("Source database is unavailable.");
 const rows=[];let offset=0;
 while(true){
  const {data,error}=await sb.from("app_records").select("source_id,payload").eq("record_type","knowledge_row").order("id",{ascending:true}).range(offset,offset+999);
  if(error)throw error;const batch=data||[];rows.push(...batch);if(batch.length<1000)break;offset+=1000;
 }
 allKnowledgeRows=rows;return rows;
}
function payloadText(v){if(v==null)return "";if(Array.isArray(v))return v.map(payloadText).join(" ");if(typeof v==="object")return Object.entries(v).map(([k,x])=>k+" "+payloadText(x)).join(" ");return String(v)}
function sheetForPayload(p){const name=p?.sheet||p?.sheetName||p?.sheet_name||p?.worksheet||"";return sheets.find(s=>s.name.toLowerCase()===String(name).toLowerCase())}
function resultMarkup(record){
 const p=record.payload||{},s=sheetForPayload(p),raw=p.row??p.values??p.data??p;
 let fields=Array.isArray(raw)?raw.map((v,i)=>({key:s?.columns?.[i]||("Column "+(i+1)),value:v})):raw&&typeof raw==="object"?Object.entries(raw).filter(([k])=>!["sheet","sheetName","sheet_name","worksheet"].includes(k)).map(([key,value])=>({key,value:Array.isArray(value)?value.join(", "):typeof value==="object"?JSON.stringify(value):value})):[{key:"Details",value:raw}];
 fields=fields.filter(x=>x.value!==null&&x.value!==undefined&&String(x.value).trim()!=="");
 return '<article class="kb-global-result"><div class="kb-result-meta"><span>'+esc(s?.group||"Knowledge Bank")+'</span><span>Sheet '+esc(s?String(s.no).padStart(2,"0"):"")+'</span></div><h4>'+esc(s?.name||p.sheet||"Knowledge Bank record")+'</h4><div class="kb-result-fields">'+fields.slice(0,12).map(x=>'<div><b>'+esc(x.key)+'</b><span>'+esc(x.value)+'</span></div>').join("")+'</div></article>';
}
async function runGlobalSearch(){
 const q=$("kbGlobalSearch").value.trim().toLowerCase(),out=$("kbGlobalResults");
 if(!q){out.innerHTML='<div class="kb-empty">Search across all Knowledge Bank sheets. Model Finder and Warranty Finder data are excluded.</div>';$("kbGlobalCount").textContent="";return}
 const terms=q.split(/\s+/).filter(Boolean);out.innerHTML='<div class="kb-empty">Searching Knowledge Bank sheets…</div>';$("kbGlobalCount").textContent="Searching…";
 try{const rows=await loadAllKnowledgeRows();const found=rows.filter(r=>{const t=payloadText(r.payload||{}).toLowerCase();return terms.every(term=>t.includes(term))});
 $("kbGlobalCount").textContent=found.length.toLocaleString()+" matching Knowledge Bank records";
 out.innerHTML=found.length?found.slice(0,200).map(resultMarkup).join(""):'<div class="kb-empty">No matching details found in Knowledge Bank. Try another keyword.</div>';
 if(found.length>200)out.insertAdjacentHTML("beforeend",'<div class="kb-empty">Showing first 200 results. Add more specific keywords to narrow the results.</div>');
 }catch(e){out.innerHTML='<div class="kb-empty">Search could not be completed: '+esc(e.message||e)+'</div>';$("kbGlobalCount").textContent="Search error"}
}

window.renderKnowledgeBank=()=>{renderNav();if(selected)openSheet(selected)};
$("kbSearch").addEventListener("input",e=>{search=e.target.value.trim().toLowerCase();renderNav()});
$("kbGlobalSearchForm").addEventListener("submit",e=>{e.preventDefault();runGlobalSearch()});
$("kbGlobalClear").onclick=()=>{$("kbGlobalSearch").value="";runGlobalSearch();$("kbGlobalSearch").focus()};
$("kbSearchClear").onclick=()=>{$("kbSearch").value="";search="";renderNav();$("kbSearch").focus()};
document.addEventListener("keydown",e=>{if(e.key==="/"&&!/input|textarea/i.test(document.activeElement.tagName)&&!$("knowledgeWorkspace").classList.contains("hidden")){e.preventDefault();$("kbGlobalSearch").focus()}});
renderNav();
document.addEventListener("click",e=>{const chip=e.target.closest("[data-kb-quick-filter]");if(chip){e.preventDefault();e.stopPropagation();document.querySelector("[data-nav=knowledge]")?.click();applyQuickFilter(chip.dataset.kbQuickFilter);return}const card=e.target.closest("[data-kb-card-open]");if(card&&!e.target.closest("button,a,input")){document.querySelector("[data-nav=knowledge]")?.click();applyQuickFilter("all");}});
document.addEventListener("keydown",e=>{const card=e.target.closest("[data-kb-card-open]");if(card&&(e.key==="Enter"||e.key===" ")){e.preventDefault();document.querySelector("[data-nav=knowledge]")?.click();applyQuickFilter("all");}});
})();