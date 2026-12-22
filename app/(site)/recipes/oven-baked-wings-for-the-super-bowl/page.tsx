import type { Metadata } from "next";
import { RecipeArticle } from "@/components/RecipeArticle";
import { recipes } from "@/lib/recipes";

const recipe = recipes.find((r) => r.slug === "oven-baked-wings-for-the-super-bowl")!;

export const metadata: Metadata = { title: recipe.title, description: recipe.summary };

export default function Wings() {
  return <RecipeArticle recipe={recipe} />;
}
