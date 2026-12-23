import { Mojo } from "./mojo";
import { SoundWave } from "./sound-wave";

export function Greeting({ paused }: { paused: boolean }) {
  return (
    <div className="greeting">
      <div aria-hidden="true" className="stage">
        <SoundWave paused={paused} />
        <div className="host">
          <Mojo />
        </div>
      </div>
      <h1>
        Hey, I’m <span>Mojo.</span>
      </h1>
      <p>What’s on your mind?</p>
    </div>
  );
}
