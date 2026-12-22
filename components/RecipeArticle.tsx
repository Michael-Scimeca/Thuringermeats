import Image from "next/image";
import Link from "next/link";
import s from "@/app/(site)/site.module.css";
import type { Recipe } from "@/lib/recipes";
import { BuyBox } from "./blog/BuyBox";
import { SignupBand } from "./blog/SignupBand";

export function RecipeArticle({ recipe: r }: { recipe: Recipe }) {
  return (
    <article>
      <div className={s.top}>
        <h1 className="display-xl">{r.title}</h1>
        <p className="small">{r.date}</p>
        {r.intro && <p className="body-l">{r.intro}</p>}
      </div>
      <div className={s.recipe}>
        <div>
          <Image {...r.photo} alt={r.photo.alt} sizes="(max-width: 900px) 100vw, 480px" loading="eager" />
          {r.extra && <Image {...r.extra} alt={r.extra.alt} sizes="(max-width: 900px) 100vw, 480px" />}
        </div>
        <div>
          <h2 className="heading">Ingredients</h2>
          <ul>{r.ingredients.map((i) => <li key={i}>{i}</li>)}</ul>
          <h2 className="heading">Directions</h2>
          <ol className={s.steps}>{r.steps.map((i) => <li key={i}>{i}</li>)}</ol>
          <p className="body-l">{r.closing}</p>
          <p><Link href="/recipes">All guides &amp; recipes</Link></p>
        </div>
      </div>
      <BuyBox title="Get it from our counter" picks={r.buy} />
      <SignupBand />
    </article>
  );
}
