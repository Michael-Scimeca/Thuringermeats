import { defineField, defineType } from "sanity";

/** One thing a customer can order. Prices are in dollars here; the website converts them to cents. */
export const product = defineType({
  name: "product",
  title: "Product",
  type: "document",
  groups: [
    { name: "basics", title: "Basics", default: true },
    { name: "pricing", title: "Price and stock" },
  ],
  fields: [
    defineField({ name: "name", title: "Name", type: "string", group: "basics", validation: (r) => r.required() }),
    defineField({ name: "category", title: "Category", type: "reference", to: [{ type: "category" }], group: "basics", validation: (r) => r.required() }),
    defineField({ name: "description", title: "Description", type: "text", rows: 2, group: "basics" }),
    defineField({ name: "options", title: "Choices", type: "array", of: [{ type: "string" }], group: "basics", description: 'Choices the customer picks from, such as "Mild" and "Hot".' }),
    defineField({ name: "photo", title: "Photo", type: "image", options: { hotspot: true }, group: "basics" }),
    defineField({ name: "sitePhoto", title: "Current site photo", type: "string", group: "basics", description: "The photo the website already has. Upload a Photo above to replace it.", readOnly: true }),
    defineField({ name: "order", title: "Position in its category", type: "number", group: "basics" }),

    defineField({ name: "unit", title: "Sold by", type: "string", group: "pricing", options: { list: [{ title: "The pound", value: "lb" }, { title: "Each", value: "each" }], layout: "radio" }, initialValue: "lb", validation: (r) => r.required() }),
    defineField({ name: "price", title: "Price (dollars)", type: "number", group: "pricing", description: "Per pound or each. Leave empty to show no price.", validation: (r) => r.min(0).precision(2) }),
    defineField({ name: "averageWeightLb", title: "Average weight of one piece (pounds)", type: "number", group: "pricing", description: "For things ordered by the piece but priced by the pound, such as a steak. Used to estimate the total.", validation: (r) => r.min(0) }),
    defineField({ name: "soldOut", title: "Sold out", type: "boolean", group: "pricing", initialValue: false }),
    defineField({ name: "hidden", title: "Hide from the website", type: "boolean", group: "pricing", initialValue: false }),
    defineField({ name: "taxCategory", title: "Tax", type: "string", group: "pricing", options: { list: [{ title: "Grocery food", value: "grocery" }, { title: "Prepared food", value: "prepared" }, { title: "Not food", value: "general" }] }, initialValue: "grocery" }),
  ],
  orderings: [{ title: "Position in its category", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: {
    select: { title: "name", category: "category.name", price: "price", unit: "unit", soldOut: "soldOut", media: "photo" },
    prepare: ({ title, category, price, unit, soldOut, media }) => ({
      title,
      media,
      subtitle: [category, price != null ? `$${Number(price).toFixed(2)}${unit === "lb" ? "/lb" : " each"}` : "no price", soldOut ? "SOLD OUT" : ""].filter(Boolean).join(" · "),
    }),
  },
});
