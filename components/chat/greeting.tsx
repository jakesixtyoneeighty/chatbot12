import { Mojo, type MojoMood } from "./mojo";
import { SoundWave } from "./sound-wave";

export function Greeting({
  paused,
  mood = "idle",
}: {
  paused: boolean;
  mood?: MojoMood;
}) {
  return (
    <div className="greeting">
      <div aria-hidden="true" className="stage">
        <SoundWave activity={mood} paused={paused} variant="stage" />
        <div className="host">
          <Mojo mood={mood} />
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
