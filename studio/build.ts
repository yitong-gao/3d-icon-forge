import { readFile, mkdir, writeFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { loadMaterials } from "../src/materials.ts";
import { lighting, backdrops, master, recipe, separator, starter, treatment } from "../src/weave/recipes.ts";

const materials = await loadMaterials("materials");
const workflow = process.env.FORGE_WEAVE_URL || "";
if (workflow && !/^https:\/\/(app\.weavy\.ai|weave\.figma\.com)\//.test(workflow)) throw Error("Expected a Weave editor URL");
const portable = process.argv.includes("--portable");
const temp = portable ? await mkdtemp(join(tmpdir(), "forge-studio-")) : "";
const order = [...starter, "arabesque-glass", "royal-marble", "glitter-resin", "shaggy-fur", "steel-blue-satin", "pixel-confetti", "moss-grass", "liquid-gold", "chrome-rose-glass"];
function rank(name: string) { return order.includes(name) ? order.indexOf(name) : order.length; }
materials.sort((a,b) => rank(a.name)-rank(b.name));

const catalog = [];
async function picture(slug: string) {
  const path = "examples/" + slug + ".png";
  if (!portable) return "data:image/png;base64," + (await readFile(path)).toString("base64");
  const dest = join(temp, slug.replaceAll("/", "-") + ".jpg");
  execFileSync("sips", ["-Z","512","-s","format","jpeg","-s","formatOptions","89",path,"--out",dest]);
  return "data:image/jpeg;base64," + (await readFile(dest)).toString("base64");
}
const studies: Record<string,string[]> = {};
try {
  for (const finish of ["chrome","clay"]) {
    studies[finish] = [];
    for (const mode of ["icon-cream","hero-cream","hero-dark"]) {
      studies[finish].push(await picture("modes/" + finish + "-" + mode));
    }
  }
  for (const m of materials) {
    const image = await picture(m.name);
    catalog.push({id:m.name,name:m.display,tags:m.tags||[],kind:treatment(m),image,finish:recipe(m)});
  }
} finally {
  if (temp) await rm(temp,{recursive:true,force:true});
}

const data = JSON.stringify({catalog,studies,master,lighting,backdrops,separator,starter,workflow}).replaceAll("<","\\u003c");
const template = await readFile("studio/index.html","utf8");
const script = (await readFile("studio/studio.js","utf8"));
const css = await readFile("studio/studio.css","utf8");
const html = template.replace("/*styles*/",()=>css).replace("/*script*/",()=>script).replace("/*catalog*/",()=>data);
const out = "output/studio";
await mkdir(out,{recursive:true});
await writeFile(out+"/index.html",html);
await writeFile(out+"/master.txt",master);
await writeFile(out+"/starter.txt",catalog.filter(m=>starter.includes(m.id)).map(m=>m.finish).join(separator));
console.log("Open " + out + "/index.html (" + catalog.length + " materials)");

await writeFile(out+"/scene.json",JSON.stringify({lighting,backdrops},null,2));
