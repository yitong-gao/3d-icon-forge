# Material Studio for Figma Weave

## First use

Start with one image of a single object. A wallet with a clasp, a letter with a counter, or a bell with a clapper makes shape changes easy to spot. The first batch uses Liquid Chrome, Chunky Knit Wool and Holographic Iridescent. Try one first if you want to limit spend.

1. Run `npm ci` and `npm run studio`. Open `output/studio/index.html`. On macOS, `npm run studio -- --portable` embeds smaller JPEG samples so you can move the HTML anywhere. The default build reads the PNGs from the checkout.
2. Choose finishes. Set lighting in Weave 02A and backdrop in 02B. Existing gallery images are reference swatches. The swatches show the original materials. Render in Weave to see scene changes. Use **View prompts** to read them.
3. Click **Copy recipes** and open your workflow. Paste over the full content of **01**. Leave the shared instructions in **03** in place. Replace the file in **04** with your original illustration.
4. Check that **02** shows one item per selected finish. Check the credit quote before starting the batch. If the count differs, stop and check the delimiter. You can also copy a complete standalone prompt from **View prompts** into a separate edit model with the original image attached.
5. Compare outputs with the original at the intended display size. For a failed variant, select just that finish in Studio and repeat with the original image. Keep the successful images before making further edits.

The local page has no API key or model calls. The Gemini CLI budget gate does not apply to runs in Weave. To link a personal editor, set `FORGE_WEAVE_URL` to your Weave editor URL when building. The address is embedded in that build. Keep workspace links out of public builds.

## Set up a reusable graph once

The build writes `starter.txt` and `master.txt` alongside the page. These are plain text for the editor. All editing runs take the original as input, so a previous finish cannot accumulate on the next.

| Node | Set once | Connect to |
| --- | --- | --- |
| 01 · Prompt | Paste starter.txt or a copied batch | 02 · Text or Array |
| 02 · Text Iterator | Literal delimiter `|||`, one value per finish | 03 · variable1 |
| 02A · List | lighting options from scene.json | 03 · variable2 |
| 02B · List | backdrops from scene.json | 03 · variable3 |
| 03 · Prompt | Paste master.txt with all three variables intact | Edit model · Prompt |
| 04 · File | Upload an illustration or use examples/modes/clay-icon-cream.png | Edit model · Image |
| ChatGPT Images 2.0 Edit | Start with medium quality, square source and prompt enhancement off | 05 · Output |
| 05 · Output | Review the model image | Final result |

Keep the graph private while evaluating it. Changes to master.txt require replacing node 03. Ordinary material changes travel in the copied batch. A workflow and a published Weave tool are separate deliverables.

## Project boundaries

| Location | Responsibility |
| --- | --- |
| materials/ and examples/ | Author one material and a matching preview per slug. Keep model credentials out of recipes. |
| src/materials.ts | Share loading and scene defaults with the existing Gemini CLI. |
| src/weave/recipes.ts | Translate each material to edit instructions. Define the shared preservation prompt, delimiter and starter set. |
| studio/ | Build the catalogue, select and inspect a batch, and copy or manually select the result. |
| src/forge.ts, src/gemini.ts and src/viewer.ts | Generate from text and browse CLI outputs independently. |
| Weave editor | Import the source once, apply recipes, inspect candidates and edit the chosen image. |

The treatment label describes the intended change. Surface tries to keep the outline. Sculpt allows local contour changes. Badge introduces a disc around the original. ASCII has its own lighting and black backdrop. These are instructions and cannot guarantee pixel alignment.

## What decides the next release

**First compare shape retention.** Try the same three finishes on a simple glyph, an object with a cutout and a detailed illustration. Keep lighting and crop fixed. Record each first result, including failures. Reject a missing part, filled hole or changed glyph even if the material looks great. Track material match, time to first usable image, reruns and credits per usable result.

**Then compare models.** Give both edit models the same reference image and complete prompt. Repeat a few cases to separate a lucky sample from consistent behavior. The old CLI uses text inputs, so comparing it directly with image editing would confound the model and input method.

**Next add one finish across multiple illustrations.** Start with the best performing surface. Keep batch size explicit. Compare visual weight, camera, reflections and lighting across the set. Only add a two-dimensional batch after both directions work on their own.

**Choose the distribution path from observations.** If handoff is the friction, package the workflow as a Weave tool or investigate a server-side integration with the [Weave API](https://help.weavy.ai/en/articles/17239354-weave-api). Check workspace permissions, who pays for generations and whether outputs can be reopened on an editable canvas. A successful API image response alone does not establish that last capability. If fidelity is the friction, improve reference handling and recipes first.
