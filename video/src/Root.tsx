import { Composition } from "remotion";
import { adLength, AdVideo } from "./AdVideo";
import { ads } from "./ads";
import { PictureStills } from "./Pictures";

export const Root = () => (
  <>
    {ads.map((ad) => (
      <Composition key={ad.id} id={ad.id} component={AdVideo} defaultProps={{ ad }} durationInFrames={adLength(ad)} fps={30} width={1920} height={1080} />
    ))}
    <PictureStills />
  </>
);
