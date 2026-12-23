import "@fontsource/alfa-slab-one";
import "@fontsource/raleway/600.css";
import "@fontsource/raleway/800.css";
import { continueRender, delayRender, staticFile } from "remotion";

export const C = {
  midnight: "#1e2033",
  deep: "#14162a",
  gold: "#c9962e",
  goldLight: "#e2b85a",
  cream: "#f3ebdd",
  oxblood: "#9e2b25",
};
export const SLAB = "Thuringer Slab";
export const PRICE = "Alfa Slab One"; // has $ and /, which Thuringer Slab does not
export const SANS = "Raleway";

const wait = delayRender("Loading fonts");
const slab = new FontFace(SLAB, `url(${staticFile("ThuringerSlab-Regular.woff2")})`);
Promise.all([slab.load(), document.fonts.load(`600 20px ${SANS}`), document.fonts.load(`800 20px ${SANS}`), document.fonts.load(`20px "${PRICE}"`)])
  .then(() => {
    document.fonts.add(slab);
    continueRender(wait);
  });
