import { buildSchemaGraph, seoSettings } from "@/lib/seo-settings";

export function JsonLd() {
  const graph = buildSchemaGraph(seoSettings);
  const json = JSON.stringify(graph).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
