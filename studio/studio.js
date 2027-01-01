const $ = id => document.getElementById(id);
const {catalog, studies, lighting, backdrops, master, separator, starter, workflow} = JSON.parse($("data").textContent);
const storageKey = "forge.batch.v4";
let saved;
try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
const chosen = new Set(Array.isArray(saved) ? saved.filter(id=>catalog.some(m=>m.id===id)) : starter);
let previous = null;
let revision = 0;
const get = id => catalog.find(m => m.id === id);
let filter = "All";
function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function button(label, action, cls) {
  const b = el("button",label,cls);
  b.onclick = action;
  return b;
}
function icon(type) {
  const paths = {
    add: "M3 8H13 M8 3V13",
    check: "M2.5 8L6.5 12L13.5 4",
    remove: "M3 3L13 13 M3 13L13 3",
    expand: "M3 13L13 3 M4 3H13V12"
  };
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 16 16");
  svg.setAttribute("aria-hidden","true");
  const path = document.createElementNS(ns,"path");
  path.setAttribute("d",paths[type]);
  path.setAttribute("fill","none");
  path.setAttribute("stroke","currentColor");
  path.setAttribute("stroke-width",type==="add"?"2.4":"2");
  path.setAttribute("stroke-linecap","round");
  path.setAttribute("stroke-linejoin","round");
  svg.append(path);
  return svg;
}
function img(m) {
  const i = el("img");
  i.src = m.image;
  i.alt = "";
  return i;
}
let scrollPosition=0;
const mobile = button("",()=>{
  scrollPosition=window.scrollY;
  $("studio").classList.add("review");
  $("batch").focus();
  window.scrollTo(0,0);
},"primary");
$("return").onclick=()=>{
  $("studio").classList.remove("review");
  mobile.focus({preventScroll:true});
  window.scrollTo(0,scrollPosition);
};
window.matchMedia("(min-width:741px)").addEventListener("change",()=> $("studio").classList.remove("review"));
mobile.id = "mobile";
$("studio").append(mobile);
$("total").textContent = catalog.length;
$("open").href = workflow || "https://weave.figma.com/";
if (!workflow) $("open").textContent = "Open Weave home ↗";
const filters = {
  All:()=>true, Metal:m=>m.tags.includes("metal") || m.id==="chrome-balloon",
  Glass:m=>m.tags.some(t=>["glass","translucent","fragile"].includes(t)),
  Textile:m=>m.tags.includes("fabric"), Heritage:m=>m.tags.includes("pattern"),
  Natural:m=>m.tags.some(t=>["organic","stone","mineral"].includes(t)),
  Selected:m=>chosen.has(m.id)
};
for (const key of Object.keys(filters)) {
  const b = button(key,()=>{filter=key;gallery()});
  $("filters").append(b);
}
function gallery(){
  for(const b of $("filters").children) b.setAttribute("aria-pressed",String(filter===b.textContent));
  const q = $("search").value.trim().toLowerCase();
  const matches = catalog.filter(m=>filters[filter](m) && [m.name,m.id,m.kind,...m.tags].join(" ").toLowerCase().includes(q));
  $("results").textContent=matches.length+" of "+catalog.length+" materials";
  $("reset").hidden=filter==="All" && !q;
  $("empty").textContent=filter==="Selected" && !chosen.size?"Your batch is empty. Reset filters to browse all materials.":"No matches. Try a different term or reset the filters.";
  $("empty").hidden = !!matches.length;
  $("gallery").replaceChildren(...matches.map(m=>{
    const item=el("article");
    const tile=button("",()=>toggle(m),"tile");
    tile.dataset.id=m.id;
    tile.setAttribute("aria-label",m.name+" · "+m.kind);
    tile.append(img(m),el("span",m.name),el("span",m.kind,"tag"),el("span","","mark"));
    const zoom=button("",()=>detail(m),"zoom");
    zoom.append(icon("expand"));
    zoom.setAttribute("aria-label","Inspect "+m.name);
    item.append(tile,zoom);
    return item;
  }));
  mark();
}
function mark(){
  for(const b of document.querySelectorAll(".tile")){
    const yes=chosen.has(b.dataset.id);
    b.setAttribute("aria-pressed",String(yes));
    b.lastChild.replaceChildren(icon(yes?"check":"add"));
  }
}
function detail(m){
  const action=button(chosen.has(m.id)?"Remove from batch":"Add to batch",()=>{
    $("dialog").close();
    toggle(m);
  },"primary detailAction");
  const info=el("details");
  info.append(el("summary","Read recipe"),el("p",m.finish,"note"));
  show(m.name,img(m),action,info);
}
function toggle(m){
  previous=[...chosen];
  if(chosen.has(m.id)) chosen.delete(m.id); else chosen.add(m.id);
  refresh();
}
function refresh(){
  revision++;
  try { localStorage.setItem(storageKey, JSON.stringify([...chosen])); } catch {}
  $("undo").hidden=previous===null;
  if(filter==="Selected") gallery(); else mark();
  const n=chosen.size;
  const items=Array.from(chosen,get);
  $("count").textContent="("+n+")";
  mobile.textContent="Review batch ("+n+") →";
  $("compare").hidden=n<2;
  $("open").hidden=!n;
  $("open").removeAttribute("data-ready");
  const scroll=$("selected").scrollTop;
  $("selected").replaceChildren(...items.map(m=>{
    const cell=el("div",null,"sample");
    const zoom=button("",()=>detail(m));
    zoom.setAttribute("aria-label","Enlarge "+m.name);
    zoom.title=m.name;
    zoom.append(img(m));
    const remove=button("",()=>toggle(m),"remove");
    remove.append(icon("remove"));
    remove.setAttribute("aria-label","Remove "+m.name);
    cell.append(zoom,remove,el("span",m.name,"caption"));
    return cell;
  }));
  $("selected").scrollTop=scroll;
  if(!n) $("selected").append(button("Restore starter set",()=>{previous=[];starter.forEach(id=>chosen.add(id));refresh()},"under"));
  $("copy").textContent=n ? "Copy "+n+" recipe"+(n===1?"":"s") : "Choose a material";
  $("copy").disabled=$("inspect").disabled=$("clear").disabled=!n;
  const notices = {Badge:"Badge presets place your artwork on a new disc.",Sculpt:"Sculpt presets may change the outline.",ASCII:"ASCII uses its own black background and lighting."};
  $("advice").textContent=Object.keys(notices).filter(k=>items.some(m=>m.kind===k)).map(k=>notices[k]).join(" ");
  $("status").textContent=n?"Check for "+n+" "+(n===1?"item":"items")+" in node 02 before running.":"Select finishes to build a batch.";
}
$("search").oninput=gallery;
$("reset").onclick=()=>{filter="All";$("search").value="";gallery()};
$("clear").onclick=()=>{previous=[...chosen];chosen.clear();refresh()};
$("undo").onclick=()=>{
  if(!previous)return;
  chosen.clear();
  previous.forEach(id=>chosen.add(id));
  previous=null;
  refresh();
};
function plate(src,label){
  const fig=el("figure");
  fig.append(img({image:src}),el("figcaption",label));
  return fig;
}
$("compare").onclick=()=>{
  const grid=el("div",null,"plates");
  for(const id of chosen)grid.append(plate(get(id).image,get(id).name));
  show("Selected finishes",grid);
};
$("studies").onclick=()=>{
  const grid=el("div",null,"plates studies");
  for(const key of ["chrome","clay"]){
    grid.append(el("h3",key==="chrome"?"Liquid chrome":"Sculpted clay"));
    studies[key].forEach((src,i)=>grid.append(plate(src,["Icon · Cream","Hero · Cream","Hero · Charcoal"][i])));
  }
  show("Lighting examples",el("p","Original Forge renders. Compare the light in the first two columns and the backdrop in the last two.","note"),grid);
};
function show(title,...children){
  $("dialog").classList.toggle("wide",children.some(c=>c.classList.contains("plates")));
  $("title").textContent=title;
  $("content").replaceChildren(...children);
  $("dialog").showModal();
  $("dialog").scrollTop=0;
}
$("close").replaceChildren(icon("remove"));
$("close").onclick=()=>$("dialog").close();
function area(label,text){
  const l=el("label",label);
  const a=el("textarea");
  a.readOnly=true;
  a.value=text;
  a.onclick=()=>a.select();
  l.append(a);
  return l;
}
const values=()=>Array.from(chosen,id=>get(id).finish);
$("copy").onclick=async()=>{
  const version=revision;
  const text=values().join(separator);
  try {
    await navigator.clipboard.writeText(text);
    if(version!==revision)return;
    $("open").dataset.ready="true";
    $("status").textContent="Copied. Paste into 01 and check that 02 shows "+chosen.size+" "+(chosen.size===1?"item.":"items.");
  } catch {
    if(version!==revision)return;
    show("Copy recipes",area("Copy the selected text, then paste it into node 01.",text));
    $("content").querySelector("textarea").select();
  }
};
$("inspect").onclick=()=>{
  const parts=values();
  show("Prompt preview",area("Batch for node 01",parts.join(separator)),el("p","Standalone prompts · Icon / Cream"),...Array.from(chosen,(id,i)=>area(get(id).name,master.replace("{{variable1}}",()=>parts[i]).replace("{{variable2}}",lighting[0].value).replace("{{variable3}}",backdrops[0].value))));
};
$("help").onclick=()=>show("From Forge to Weave",
  el("p","1. Select one or more finishes. Samples show the original Forge gallery. Your illustration goes directly into Weave."),
  el("p","2. Copy the recipes. "+(workflow?"Open the linked workflow.":"Open your Forge workflow in Weave.")+" Replace all text in node 01. Node 02 splits the list at "+separator+". Pick lighting in 02A and backdrop in 02B. Node 03 applies the same shape instructions to each item."),
  el("p","3. Replace the sample in node 04 with your image. Confirm the iterator count matches your selection and review credits before running. Inspect the results in the editor."),
  el("p","If the list does not split, use View prompts to copy a complete individual prompt into a separate image edit node with your original image."),
  el("p","Forge does not upload files, call a model or spend credits.","note"));
gallery();
refresh();
