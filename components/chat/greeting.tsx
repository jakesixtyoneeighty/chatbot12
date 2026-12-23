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
        Mojo’s <span>Vibe House</span>
      </h1>
      <p>
        The booth is live. Bring a wild idea, a stubborn bug, or late-night
        chaos.
      </p>
    </div>
  );
}
