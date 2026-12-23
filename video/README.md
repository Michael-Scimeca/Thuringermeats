# Thuringer video ads

Short 1920x1080 video ads built with Remotion. A separate app from the website.

    npm install
    npm run studio                     # preview every ad
    npm run check                      # what is wrong or still blank in each ad
    npm run ad weekly-specials         # check one ad, then write out/weekly-specials.mp4
    npm run ad weekly-specials -- --draft   # render with blanks still in it

## Editing the pictures

Each scene reads one picture from `public/scenes/`. Edit the PNG, keep the same name and the
1920x1080 size, and render again. The words, smoke and knife are added on top.

- Keep the left half calm and dark, because the words go there.
- In `beef-chart.png`, keep the steer where it is, because the gold cuts are laid over it.
- `burger.png` is the Triple Play drawing. A burger photo with a clear background can replace it.
- If a picture already has its words painted in, set that scene to `"type": "finished"`.

`npm run pictures` redraws a missing picture and never replaces one that is there.

## Making an ad

Each ad is one file in `ads/`: the scenes, words, price, and last day it may run.
To add an ad, copy a file, change its `id`, and list it in `src/ads.ts`.
`tools/ad.mjs` holds the rules. It stops a render when a price has no unit, a date has passed,
the shop is closed on the last day, a photo is missing, or a sample price is still there.

`tools/make_assets.py` cuts the source pictures out of the site's photos and charts, and
`tools/make_audio.py` writes the music and knife sounds, so there is no music license to clear.

The smoked sausage photo shows Polish sausage, so the ads say "Smoked sausage". Swap in a real
photo before naming Thuringer. The storefront photos have holiday garland on them.
