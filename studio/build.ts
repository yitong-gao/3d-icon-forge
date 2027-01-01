import { readFile, mkdir, writeFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { loadMaterials } from "../src/materials.ts";
import { master, recipe, separator, starter, treatment } from "../src/weave/recipes.ts";

const materials = await loadMaterials("materials");
const workflow = process.env.FORGE_WEAVE_URL || "";
if (workflow && !/^https:\/\/(app\.weavy\.ai|weave\.figma\.com)\//.test(workflow)) throw Error("Expected a Weave editor URL");
const portable = process.argv.includes("--portable");
const temp = portable ? await mkdtemp(join(tmpdir(), "forge-studio-")) : "";
const order = [...starter, "arabesque-glass", "royal-marble", "glitter-resin", "shaggy-fur", "steel-blue-satin", "pixel-confetti", "moss-grass", "liquid-gold", "chrome-rose-glass"];
function rank(name: string) { return order.includes(name) ? order.indexOf(name) : order.length; }
materials.sort((a,b) => rank(a.name)-rank(b.name));

const catalog = [];
try {
  for (const m of materials) {
    const path = "examples/" + m.name + ".png";
    let image = "";
    if (portable) {
      const dest = join(temp, m.name + ".jpg");
      execFileSync("sips", ["-Z","512","-s","format","jpeg","-s","formatOptions","89",path,"--out",dest]);
      image = "data:image/jpeg;base64," + (await readFile(dest)).toString("base64");
    }
    else image = "data:image/png;base64," + (await readFile(path)).toString("base64");
    const variants: Record<string,string> = {};
    for (const style of ["icon","hero"] as const) {
      for (const bg of ["cream","dark","light"]) variants[style + "-" + bg] = recipe(m,style,bg);
    }
    catalog.push({id:m.name,name:m.display,tags:m.tags||[],kind:treatment(m),image,variants});
  }
} finally {
  if (temp) await rm(temp,{recursive:true,force:true});
}

const data = JSON.stringify({catalog,master,separator,starter,workflow}).replaceAll("<","\\u003c");
const template = await readFile("studio/index.html","utf8");
const script = (await readFile("studio/preview.js","utf8")) + "\n" + (await readFile("studio/studio.js","utf8"));
const css = await readFile("studio/studio.css","utf8");
const html = template.replace("/*styles*/",()=>css).replace("/*script*/",()=>script).replace("/*catalog*/",()=>data);
const out = "output/studio";
await mkdir(out,{recursive:true});
await writeFile(out+"/index.html",html);
await writeFile(out+"/master.txt",master);
await writeFile(out+"/starter.txt",catalog.filter(m=>starter.includes(m.id)).map(m=>m.variants["icon-cream"]).join(separator));
console.log("Open " + out + "/index.html (" + catalog.length + " materials)");
