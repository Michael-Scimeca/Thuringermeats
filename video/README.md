# Made in the shop video

A 20 second, 1920x1080 video built with Remotion. It is a separate app from the website.

    npm install
    npm run studio   # preview and edit
    npm run render   # writes out/made-in-the-shop-16x9.mp4

- `src/MadeInTheShop.tsx` holds the four scenes and all the words.
- `src/parts.tsx` holds the title styles, the smoke and the knife wipe.
- `tools/make_assets.py` cuts the pictures in `public/` out of the site's own photos and charts.
- `tools/make_audio.py` writes the music and knife sounds, so there is no music license to clear.

The smoked sausage photo shows Polish sausage, so the title says "Smoked sausage", not "Smoked Thuringer".
Swap in a real photo before naming Thuringer. The storefront photo has holiday garland on it.
