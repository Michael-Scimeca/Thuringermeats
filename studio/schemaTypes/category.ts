import { defineField, defineType } from "sanity";

/** A section of the meat counter, such as Steaks or Homemade sausages. */
export const category = defineType({
  name: "category",
  title: "Category",
  type: "document",
  fields: [
    defineField({ name: "name", title: "Name", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", title: "Web address name", type: "slug", options: { source: "name" }, validation: (r) => r.required() }),
    defineField({ name: "listTitle", title: "List heading", type: "string", description: 'Shown above the items, such as "Butcher cuts" or "Varieties".' }),
    defineField({ name: "intro", title: "Introduction", type: "text", rows: 3 }),
    defineField({ name: "photo", title: "Photo", type: "image", options: { hotspot: true }, fields: [defineField({ name: "alt", title: "Describe the photo", type: "string" })] }),
    defineField({ name: "sitePhoto", title: "Current site photo", type: "string", description: "The photo the website already has. Upload a Photo above to replace it.", readOnly: true }),
    defineField({ name: "sitePhotoAlt", title: "Current site photo description", type: "string", readOnly: true }),
    defineField({ name: "order", title: "Position on the page", type: "number", description: "Lower numbers come first." }),
  ],
  orderings: [{ title: "Position on the page", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: { select: { title: "name", media: "photo" } },
});
