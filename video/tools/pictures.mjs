// Draws the word-free scene pictures into public/scenes/. It never replaces a picture that is
// already there, because that one may have been edited. Delete a picture first to redraw it.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const extra = process.argv.slice(2);
for (const id of ["brats", "smoked-sausage", "beef-chart", "storefront", "storefront-dim"]) {
  const file = `public/scenes/${id}.png`;
  if (existsSync(file)) { console.log(`kept ${file}`); continue; }
  execFileSync("npx", ["remotion", "still", "src/index.ts", `picture-${id}`, file, ...extra], { stdio: "inherit" });
}
