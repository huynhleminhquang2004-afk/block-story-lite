import { Composition } from 'remotion';
import { END } from './engine/time';
import { Test } from './Test';
import { SHOTS } from './shots';
import { Video } from './Video';

const cuts = SHOTS.map((x) => x[1]), V = Video as any;   // edges.mjs reads the shot starts here

// Video = the short (1080x1920, 30 fps). Clean = the same without captions (for re-editing). Test = a sandbox scene.
export const Root = () => <>
  <Composition id="Video" component={V} defaultProps={{ captions: true, cuts, end: END }} durationInFrames={Math.ceil(END * 30)} fps={30} width={1080} height={1920} />
  <Composition id="Clean" component={V} defaultProps={{ captions: false, cuts, end: END }} durationInFrames={Math.ceil(END * 30)} fps={30} width={1080} height={1920} />
  <Composition id="Test" component={Test} durationInFrames={120} fps={30} width={1080} height={1920} />
</>;
