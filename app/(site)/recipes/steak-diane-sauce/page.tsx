import type { Metadata } from "next";
import { RecipeArticle } from "@/components/RecipeArticle";
import { recipes } from "@/lib/recipes";

const recipe = recipes.find((r) => r.slug === "steak-diane-sauce")!;

export const metadata: Metadata = { title: recipe.title, description: recipe.summary };

export default function SteakDiane() {
  return <RecipeArticle recipe={recipe} />;
}
