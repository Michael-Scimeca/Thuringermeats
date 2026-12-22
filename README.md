# Thuringer Meats

Next.js site for Thuringer Meats, rebuilt from the previous thuringermeats.com.

    npm run dev

Then open http://localhost:3001 (port 3001, set in `package.json`).

## Where to change things

- Logo, phone, address, opening hours and holiday hours: `lib/site.ts`. To swap the logo, change `LOGO`.
- Products: `lib/products.ts`
- Recipes: `lib/recipes.ts`, plus a folder in `app/(site)/blog/`
- Photos: `public/photos/`
- Colors, spacing, type and component styles: `app/globals.css`

Old page addresses redirect to the new ones in `next.config.ts`.

## Design pages, not part of the public site

- `/design-system`: colors, fonts and components
- `/logos` and `/shortlist`: logo options, drawn by `node tools/build-logos.mjs`
