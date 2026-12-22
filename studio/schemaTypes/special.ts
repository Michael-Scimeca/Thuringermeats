import { defineField, defineType } from "sanity";

/** A weekly special or holiday offer shown on the website between two dates. */
export const special = defineType({
  name: "special",
  title: "Special",
  type: "document",
  fields: [
    defineField({ name: "title", title: "Title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "details", title: "Details", type: "text", rows: 3 }),
    defineField({ name: "product", title: "Product", type: "reference", to: [{ type: "product" }] }),
    defineField({ name: "specialPrice", title: "Special price (dollars)", type: "number", validation: (r) => r.min(0).precision(2) }),
    defineField({ name: "starts", title: "First day", type: "date", validation: (r) => r.required() }),
    defineField({ name: "ends", title: "Last day", type: "date", validation: (r) => r.required().min(r.valueOfField("starts")) }),
  ],
  preview: { select: { title: "title", starts: "starts", ends: "ends" }, prepare: ({ title, starts, ends }) => ({ title, subtitle: `${starts ?? "?"} to ${ends ?? "?"}` }) },
});
