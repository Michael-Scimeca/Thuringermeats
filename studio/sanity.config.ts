import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { schemaTypes } from "./schemaTypes";

/** The shop's editor for the menu: categories, products, prices and weekly specials. */
export default defineConfig({
  name: "default",
  title: "Thuringer Meats",
  projectId: "s0ah0y1c",
  dataset: "production",
  plugins: [structureTool(), visionTool()],
  schema: { types: schemaTypes },
});
