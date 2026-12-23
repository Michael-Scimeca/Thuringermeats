import { Composition } from "remotion";
import { MadeInTheShop, TOTAL } from "./MadeInTheShop";

export const Root = () => (
  <Composition id="MadeInTheShop" component={MadeInTheShop} durationInFrames={TOTAL} fps={30} width={1920} height={1080} />
);
