import { defineField, defineType } from "sanity";

/** A recipe or article in the Recipes section of the website. */
export const recipe = defineType({
  name: "recipe",
  title: "Recipe or article",
  type: "document",
  fields: [
    defineField({ name: "title", title: "Title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", title: "Web address name", type: "slug", options: { source: "title" }, validation: (r) => r.required() }),
    defineField({ name: "publishedAt", title: "Date", type: "date" }),
    defineField({
      name: "hub", title: "Section", type: "string", validation: (r) => r.required(),
      options: { list: [{ title: "Sausage", value: "sausage" }, { title: "Steaks", value: "steaks" }, { title: "Party food", value: "party" }, { title: "Holidays", value: "holiday" }, { title: "From the counter", value: "counter" }] },
    }),
    defineField({ name: "summary", title: "One-line summary", type: "string" }),
    defineField({ name: "intro", title: "Introduction", type: "text", rows: 3 }),
    defineField({ name: "photo", title: "Photo", type: "image", options: { hotspot: true }, fields: [defineField({ name: "alt", title: "Describe the photo", type: "string" })] }),
    defineField({ name: "sitePhoto", title: "Current site photo", type: "string", description: "The photo the website already has. Upload a Photo above to replace it.", readOnly: true }),
    defineField({ name: "sitePhotoAlt", title: "Current site photo description", type: "string", readOnly: true }),
    defineField({ name: "ingredients", title: "Ingredients", type: "array", of: [{ type: "string" }] }),
    defineField({ name: "steps", title: "Steps", type: "array", of: [{ type: "text", rows: 2 }] }),
    defineField({ name: "body", title: "Article text", type: "array", of: [{ type: "block" }, { type: "image", options: { hotspot: true } }], description: "For articles that aren't a recipe." }),
    defineField({ name: "closing", title: "Closing line", type: "string" }),
    defineField({
      name: "buy", title: "What to buy", type: "array", description: "Products offered next to the recipe.",
      of: [{ type: "object", fields: [defineField({ name: "product", title: "Product", type: "reference", to: [{ type: "product" }] }), defineField({ name: "note", title: "Note", type: "string" })], preview: { select: { title: "product.name", subtitle: "note" } } }],
    }),
  ],
  orderings: [{ title: "Newest first", name: "date", by: [{ field: "publishedAt", direction: "desc" }] }],
  preview: { select: { title: "title", subtitle: "hub", media: "photo" } },
});
