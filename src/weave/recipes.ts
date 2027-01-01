import type { Material } from "../types.ts";
export const lighting = [
  {label:"Icon",value:"Even diffuse studio fill. Soft highlights, clear edges. No cast or contact shadow."},
  {label:"Hero",value:"Directional softbox from above left, subtle rim from behind, dimensional reflections and a soft contact shadow beneath the object."}
];
export const backdrops = [
  {label:"Cream",value:"Seamless warm ivory studio, subtle cream reflections."},
  {label:"White",value:"Pure bright white seamless studio with neutral reflections."},
  {label:"Charcoal",value:"Deep neutral charcoal studio. Keep edge highlights clean, with dark reflections and no luminous background patches."}
];

export const separator = "|||";
export const starter = ["liquid-chrome", "knit-wool", "holographic"];
export const master = [
  "Edit the supplied illustration into one tactile 3D design asset. Use the image as the geometry reference.",
  "Lock the subject's identity, pose, proportions, internal gaps, part count and relative positions. Keep existing glyphs legible. Replace the original finish throughout.",
  "{{variable1}}",
  "Unless the finish specifies a fixed scene, use these settings.",
  "Lighting: {{variable2}}",
  "Backdrop: {{variable3}}",
  "Return one square image. Keep the whole subject in view with a clear margin. No extra captions, watermarks, props or comparison panels."
].join("\n");

export function treatment(m: Material) {
  if (m.name.startsWith("chrome-led-")) return "Badge";
  if (m.name === "ascii-art") return "ASCII";
  if (["liquid-gold", "gold-chain", "iridescent-fur", "shaggy-fur", "moss-grass", "chrome-balloon", "pearl-balloon"].includes(m.name)) return "Sculpt";
  return "Surface";
}

export function recipe(m: Material) {
  const kind = treatment(m);
  const rule = {
    Badge: "Use the source silhouette as raised relief on one new circular disc. Keep the mark intact on its face.",
    Surface: "Preserve the original outline and camera angle. Fit all surface details inside that outline.",
    Sculpt: "Allow slight edge changes for the new material while keeping the outline recognizable and openings clear.",
    ASCII: "Trace the same contour using character density alone."
  }[kind];
  const value = [
    rule, "Finish:", m.material.trim(),
    m.background ? "Fixed scene: " + m.background + ". " + m.lighting : "",
    m.negative ? "Avoid: " + m.negative + "." : ""
  ].join(" ").replace(/-\r?\n/g, "-").replace(/\s+/g, " ").trim();
  if (value.includes(separator) || value.includes("{{")) throw Error("Reserved syntax in " + m.name);
  return value;
}
