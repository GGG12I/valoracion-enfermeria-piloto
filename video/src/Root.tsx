import {Composition} from 'remotion';
import {Privacidad, DURACION} from './Privacidad';

export const Root: React.FC = () => (
  <>
    <Composition id="Horizontal" component={Privacidad} durationInFrames={DURACION} fps={30} width={1920} height={1080} />
    <Composition id="Vertical" component={Privacidad} durationInFrames={DURACION} fps={30} width={1080} height={1920} />
  </>
);
