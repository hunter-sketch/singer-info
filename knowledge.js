"use strict";
const sheets=[
[1,"Keyword for model SKU","Product Search Reference","SKU, Marketing Code, Search Keyword, Product Name","⌕"],
[2,"Keyword for model SKU List","Product Search Reference","Material, Marketing Code and Material Description","⌕"],
[3,"Model sequence","Technical Support","Model serial and SKU reference guide","▤"],
[4,"Greetings","Customer Communication","Customer opening, holding and service conversation scripts","✉"],
[5,"Service Center Search Box","Service Center","Area, district, police station and service center lookup","⌖"],
[6,"Service map","Service Center","Shop code, address, police station, district and zone","⌖"],
[7,"About Singer","About & General","Singer background and company information","✦"],
[8,"Service Charges","Service Charges","Management-approved service rate reference (2025 source)","৳"],
[9,"Refrigerator & Freezer","Product Knowledge","Product FAQ and troubleshooting","▣"],
[10,"Air Conditioner","Product Knowledge","AC product information and embedded reference images","❄"],
[11,"AC Cleaning Charges","Service Charges","AC cleaning/service calling and charge reference","৳"],
[12,"AC Remote Function","Technical Support","Remote button functions and usage reference images","⌘"],
[13,"AC - Frequently Asked Questions","Technical Support","Air conditioner FAQ reference","?"],
[14,"Washing Machine","Product Knowledge","Washing machine FAQ and troubleshooting","◉"],
[15,"Dishwasher","Product Knowledge","Dishwasher questions and answers","▤"],
[16,"Water Heater","Product Knowledge","Water heater information and reference images","♨"],
[17,"Oven","Product Knowledge","Oven product FAQ and troubleshooting","▣"],
[18,"Application Types","Technical Support","Application type, issue type and translation reference","▦"],
[19,"Service Center","Service Center","Own and authorised service center directory","⌖"],
[20,"17 service center list","Service Center","Service center addresses, contacts and weekly hours","⌖"],
[21,"FLS","Technical Support","First Line Support instructions and troubleshooting","⚙"],
[22,"Service Center Map","Service Center","Shop code and service area mapping","⌖"],
[23,"Service Center - POC Tags","Service Center","Regional point-of-contact names and responsibilities","♙"]
].map(([no,name,group,desc,icon])=>({no,name,group,desc,icon}));
const groups=[
{name:"Product Knowledge",icon:"▣",desc:"Product FAQs, usage information and troubleshooting by appliance.",items:[9,10,14,15,16,17]},
{name:"Technical Support",icon:"⚙",desc:"Model reference, AC remote help, FAQ, application types and FLS.",items:[3,12,13,18,21]},
{name:"Service Center",icon:"⌖",desc:"Find service centers, shop mappings, locations and POC contacts.",items:[5,6,19,20,22,23]},
{name:"Service Charges",icon:"৳",desc:"Service rates and AC cleaning charge references.",items:[8,11]},
{name:"Customer Communication",icon:"✉",desc:"Greetings and customer conversation scripts.",items:[4]},
{name:"Product Search Reference",icon:"⌕",desc:"SKU, material and marketing-code keyword references.",items:[1,2]},
{name:"About & General",icon:"✦",desc:"General information about SINGER.",items:[7]}
];
const $=s=>document.querySelector(s),grid=$("#groupGrid"),list=$("#sheetList");
function openSheet(no){const s=sheets.find(x=>x.no===no);if(!s)return;$("#groupGrid").classList.add("hidden");$("#allSheets").classList.add("hidden");$("#sheetPanel").classList.remove("hidden");$("#sheetSerial").textContent=String(s.no).padStart(2,"0");$("#sheetTitle").textContent=s.name;$("#sheetGroup").textContent=s.group;window.scrollTo({top:0,behavior:"smooth"});}
function renderGroups(query=""){grid.innerHTML=groups.map(g=>{const items=g.items.map(n=>sheets.find(s=>s.no===n)).filter(s=>!query||(s.name+" "+s.desc+" "+s.group).toLowerCase().includes(query));if(!items.length)return"";return '<button class="group-card" data-group="'+g.name+'"><div class="group-top"><span class="group-icon">'+g.icon+'</span><span class="group-count">'+items.length+' SHEETS</span></div><h3>'+g.name+'</h3><p>'+g.desc+'</p><div class="group-sheets">'+items.map(s=>String(s.no).padStart(2,"0")).join(" · ")+'</div></button>'}).join("");grid.querySelectorAll(".group-card").forEach(b=>b.onclick=()=>{const g=groups.find(x=>x.name===b.dataset.group);renderList(g.items);$("#groupGrid").classList.add("hidden");$("#allSheets").classList.remove("hidden");$("#allSheets .list-head h2").textContent=g.name;$("#sheetCount").textContent=g.items.length+" sheets";});}
function renderList(numbers,query=""){const items=sheets.filter(s=>numbers.includes(s.no)&&(!query||(s.name+" "+s.desc+" "+s.group).toLowerCase().includes(query)));list.innerHTML=items.map(s=>'<button class="sheet-row" data-no="'+s.no+'"><span class="sheet-no">'+String(s.no).padStart(2,"0")+'</span><span class="sheet-name">'+s.name+'</span><span class="sheet-group-tag">'+s.group+'</span><span class="sheet-arrow">→</span></button>').join("")||'<p class="pending">No matching sheet found.</p>';list.querySelectorAll("[data-no]").forEach(b=>b.onclick=()=>openSheet(Number(b.dataset.no)));}
$("#groupView").onclick=()=>{$("#groupView").classList.add("selected");$("#allView").classList.remove("selected");$("#allSheets").classList.add("hidden");$("#sheetPanel").classList.add("hidden");grid.classList.remove("hidden");};
$("#allView").onclick=()=>{$("#allView").classList.add("selected");$("#groupView").classList.remove("selected");grid.classList.add("hidden");$("#sheetPanel").classList.add("hidden");$("#allSheets").classList.remove("hidden");$("#allSheets .list-head h2").textContent="All 23 Sheets";$("#sheetCount").textContent="23 sheets";renderList(sheets.map(s=>s.no));};
$("#backToSheets").onclick=()=>{$("#sheetPanel").classList.add("hidden");$("#allSheets").classList.remove("hidden");};
$("#globalSearch").oninput=e=>{const q=e.target.value.trim().toLowerCase();$("#clearSearch").style.visibility=q?"visible":"hidden";if(!q){renderGroups();if(!$("#allSheets").classList.contains("hidden"))renderList(sheets.map(s=>s.no));return;}grid.classList.remove("hidden");$("#allSheets").classList.add("hidden");$("#sheetPanel").classList.add("hidden");$("#groupView").classList.add("selected");$("#allView").classList.remove("selected");renderGroups(q);};
$("#clearSearch").onclick=()=>{$("#globalSearch").value="";$("#globalSearch").dispatchEvent(new Event("input"));$("#globalSearch").focus();};
$("#mobileMenu").onclick=()=>document.querySelector(".kh-top nav").classList.toggle("open");
renderGroups();renderList(sheets.map(s=>s.no));$("#clearSearch").style.visibility="hidden";
