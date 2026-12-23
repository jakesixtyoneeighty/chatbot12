import { useId } from "react";

export function Signal() {
  return (
    <span aria-hidden="true" className="signal">
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark">
      <Signal />
      Mojo’s Vibe House
    </span>
  );
}

export type MojoMood = "idle" | "typing" | "thinking" | "streaming" | "error";

const paintUrl = (id: string, name: string) => `url(#${id}-${name})`;

const EQ_BARS = [
  { dx: -9, height: 18 },
  { dx: -2, height: 28 },
  { dx: 5, height: 20 },
];

function MojoEyes({ id, mood }: { id: string; mood: MojoMood }) {
  const blur = paintUrl(id, "blur");
  const led = paintUrl(id, "led");

  if (mood === "thinking") {
    return (
      <g className="mojo-eyes-track">
        {[91, 149].map((x) => (
          <g key={x}>
            <rect
              fill="#00bcff"
              filter={blur}
              height="34"
              opacity=".55"
              rx="10"
              width="21"
              x={x - 10.5}
              y="96"
            />
            {EQ_BARS.map((bar, index) => (
              <rect
                className={`mojo-eq-bar mojo-eq-${index + 1}`}
                fill={led}
                height={bar.height}
                key={bar.dx}
                rx="2.5"
                width="4.5"
                x={x + bar.dx}
                y={129 - bar.height}
              />
            ))}
          </g>
        ))}
      </g>
    );
  }

  if (mood === "streaming" || mood === "error") {
    const isError = mood === "error";
    const shapes = isError
      ? ["M83 105L99 121M99 105L83 121", "M141 105L157 121M157 105L141 121"]
      : ["M81 118Q91 98 101 118", "M139 118Q149 98 159 118"];
    return (
      <g className="mojo-eyes-track">
        {shapes.map((d) => (
          <g fill="none" key={d} strokeLinecap="round">
            <path
              d={d}
              filter={blur}
              stroke={isError ? "#ff4b96" : "#35cfff"}
              strokeWidth="7"
            />
            <path
              d={d}
              stroke={isError ? "#ffd6ec" : "#d9feff"}
              strokeWidth={isError ? "3.5" : "4"}
            />
          </g>
        ))}
      </g>
    );
  }

  return (
    <g className="mojo-eyes-track">
      <g className="mojo-eyes">
        {[91, 149].map((x) => (
          <g key={x}>
            <rect
              fill="#00bcff"
              filter={blur}
              height="34"
              rx="10"
              width="21"
              x={x - 10.5}
              y="96"
            />
            <rect fill={led} height="32" rx="9" width="16" x={x - 8} y="97" />
          </g>
        ))}
      </g>
    </g>
  );
}

const MOUTHS: Record<MojoMood, { d: string; halo: string; core: string }> = {
  error: {
    core: "#ffd6ec",
    d: "M100 158L108 153L116 160L124 153L132 160L140 156",
    halo: "#ff6aa9",
  },
  idle: {
    core: "#b6faff",
    d: "M98 154C108 164 132 164 142 154",
    halo: "#35cfff",
  },
  streaming: {
    core: "#b6faff",
    d: "M94 152C106 167 134 167 146 152",
    halo: "#35cfff",
  },
  thinking: {
    core: "#b6faff",
    d: "M103 158Q111 153 120 158T137 158",
    halo: "#35cfff",
  },
  typing: {
    core: "#b6faff",
    d: "M98 154C108 164 132 164 142 154",
    halo: "#35cfff",
  },
};

function MojoMouth({ id, mood }: { id: string; mood: MojoMood }) {
  const mouth = MOUTHS[mood];
  return (
    <g fill="none" strokeLinecap="round">
      <path
        d={mouth.d}
        filter={paintUrl(id, "blur")}
        stroke={mouth.halo}
        strokeLinejoin="round"
        strokeWidth="7"
      />
      <path
        d={mouth.d}
        stroke={mouth.core}
        strokeLinejoin="round"
        strokeWidth="3.8"
      />
    </g>
  );
}

export function Mojo({ mood = "idle" }: { mood?: MojoMood }) {
  const id = useId();
  const paint = (name: string) => `url(#${id}-${name})`;
  return (
    <svg
      aria-hidden="true"
      className="mojo"
      data-mood={mood}
      viewBox="-22 0 284 198"
    >
      <defs>
        <linearGradient id={`${id}-rim`} x1="0" x2="1" y1="0.3" y2="0.6">
          <stop stopColor="#ff936b" />
          <stop offset=".15" stopColor="#ff4ba6" />
          <stop offset=".32" stopColor="#ffc6f2" />
          <stop offset=".58" stopColor="#a472ff" />
          <stop offset=".81" stopColor="#6053ff" />
          <stop offset="1" stopColor="#65eeff" />
        </linearGradient>
        <linearGradient id={`${id}-band`} x2="0" y2="1">
          <stop stopColor="#ffe5ff" />
          <stop offset=".02" stopColor="#b48aff" />
          <stop offset=".075" stopColor="#6233c5" />
          <stop offset=".15" stopColor="#200e49" />
          <stop offset=".5" stopColor="#0f0a24" />
          <stop offset="1" stopColor="#953adc" />
        </linearGradient>
        <radialGradient cx=".49" cy=".21" id={`${id}-case`} r=".81">
          <stop stopColor="#7650a7" />
          <stop offset=".31" stopColor="#3c2263" />
          <stop offset=".62" stopColor="#210f43" />
          <stop offset=".8" stopColor="#0d0922" />
          <stop offset=".94" stopColor="#422282" />
          <stop offset="1" stopColor="#965bfc" />
        </radialGradient>
        <radialGradient cx=".52" cy=".58" id={`${id}-ear`} r=".58">
          <stop stopColor="#0a051c" />
          <stop offset=".64" stopColor="#25123d" />
          <stop offset=".84" stopColor="#43275f" />
          <stop offset=".95" stopColor="#745086" />
          <stop offset="1" stopColor="#ad79bb" />
        </radialGradient>
        <radialGradient cx=".64" cy=".7" id={`${id}-inner-ear`} r=".72">
          <stop stopColor="#96649a" />
          <stop offset=".7" stopColor="#452758" />
          <stop offset="1" stopColor="#160928" />
        </radialGradient>
        <linearGradient id={`${id}-tuft`} x1=".3" x2=".48" y1="0" y2=".86">
          <stop stopColor="#f2abd9" />
          <stop offset=".19" stopColor="#995acf" />
          <stop offset=".46" stopColor="#301450" />
          <stop offset="1" stopColor="#321955" stopOpacity="0" />
        </linearGradient>
        <radialGradient cx=".5" cy=".2" id={`${id}-muzzle`} r=".85">
          <stop stopColor="#b489bd" />
          <stop offset=".38" stopColor="#765288" />
          <stop offset=".65" stopColor="#452b5e" />
          <stop offset=".85" stopColor="#231539" />
          <stop offset="1" stopColor="#624478" />
        </radialGradient>
        <linearGradient id={`${id}-nose`} x2=".1" y2="1">
          <stop stopColor="#cf99d6" />
          <stop offset=".36" stopColor="#593664" />
          <stop offset="1" stopColor="#9d78b0" />
        </linearGradient>
        <radialGradient cx=".44" cy=".13" id={`${id}-glass`} r=".93">
          <stop stopColor="#352658" />
          <stop offset=".5" stopColor="#0e0921" />
          <stop offset=".8" stopColor="#060518" />
          <stop offset="1" stopColor="#1e0e45" />
        </radialGradient>
        <linearGradient id={`${id}-shine`} x2="0.16" y2="1">
          <stop stopColor="white" stopOpacity=".7" />
          <stop offset=".5" stopColor="#efa3ff" stopOpacity=".12" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-pink`} x2=".9" y2=".35">
          <stop stopColor="#a1226c" />
          <stop offset=".15" stopColor="#ff636e" />
          <stop offset=".31" stopColor="#ffb798" />
          <stop offset=".54" stopColor="#ff5278" />
          <stop offset=".83" stopColor="#e91d85" />
          <stop offset="1" stopColor="#73094f" />
        </linearGradient>
        <linearGradient id={`${id}-blue`} x2=".95" y2=".35">
          <stop stopColor="#1842fd" />
          <stop offset=".2" stopColor="#52baff" />
          <stop offset=".32" stopColor="#bbf3ff" />
          <stop offset=".58" stopColor="#618cff" />
          <stop offset=".85" stopColor="#7746fa" />
          <stop offset="1" stopColor="#281077" />
        </linearGradient>
        <linearGradient id={`${id}-led`} x2=".3" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".55" stopColor="#b6fcff" />
          <stop offset="1" stopColor="#47dcff" />
        </linearGradient>
        <filter
          height="600%"
          id={`${id}-blur`}
          width="300%"
          x="-100%"
          y="-250%"
        >
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      {["pink", "blue"].map((side) => (
        <g
          key={side}
          transform={side === "blue" ? "translate(240) scale(-1 1)" : undefined}
        >
          <g transform="rotate(-12 7 99)">
            <ellipse
              cx="7"
              cy="99"
              fill={paint("ear")}
              rx="26"
              ry="36"
              stroke={paint(side)}
              strokeOpacity=".74"
              strokeWidth="1.5"
            />
            <ellipse
              cx="6"
              cy="102"
              fill={paint("inner-ear")}
              rx="17"
              ry="27"
            />
            <ellipse cx="10" cy="103" fill={paint("ear")} rx="10" ry="18" />
          </g>
        </g>
      ))}
      <g fill="none" strokeLinecap="round">
        <path
          d="M23 110C14 -23 226 -23 217 110"
          stroke={paint("rim")}
          strokeWidth="18"
        />
        <path
          d="M23 110C14 -23 226 -23 217 110"
          stroke={paint("band")}
          strokeWidth="14"
        />
        <path d="M34 60Q46 32 80 18" stroke="#ffb5d7" strokeWidth="2" />
      </g>
      <path
        d="M104 40C106 39 101 36 99 35Q105 32 114 36L110 27Q119 28 129 37L130 30Q134 39 143 40C184 45 208 68 208 116Q208 189 120 189Q32 189 32 116C32 68 60 45 104 40Z"
        fill={paint("case")}
        stroke={paint("rim")}
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path
        d="M65 61Q93 42 116 49Q89 51 65 61"
        fill={paint("shine")}
        opacity=".5"
      />
      <g fill={paint("tuft")} stroke={paint("shine")} strokeLinejoin="round">
        <path d="M110 50Q107 40 99 35Q109 31 122 42L123 52" />
        <path d="M119 51Q117 37 110 27Q123 28 135 46L134 53" />
        <path d="M132 51Q126 37 130 30Q134 38 144 42L149 52" />
      </g>
      <path
        d="M120 74C112 74 105 66 90 66C63 66 48 86 48 115Q48 171 103 171H137Q192 171 192 115C192 86 177 66 150 66C135 66 128 74 120 74Z"
        fill={paint("glass")}
        stroke={paint("rim")}
        strokeOpacity=".58"
        strokeWidth="1.6"
      />
      <path
        d="M56 109C58 77 78 68 95 71C104 72 114 79 120 78C136 78 145 59 174 82Q99 77 56 109"
        fill={paint("shine")}
        opacity=".57"
      />
      {["pink", "blue"].map((side) => (
        <g
          key={side}
          transform={side === "blue" ? "translate(240) scale(-1 1)" : undefined}
        >
          <g
            className={`mojo-cup mojo-cup-${side}`}
            transform="rotate(-7 23 115)"
          >
            <ellipse
              className="mojo-cup-glow"
              cx="16"
              cy="118"
              fill={side === "pink" ? "#ff4ba6" : "#42caff"}
              filter={paint("blur")}
              opacity="0"
              rx="18"
              ry="34"
            />
            <rect
              fill="#130b27"
              height="80"
              rx="14"
              stroke={paint(side)}
              strokeWidth="2"
              width="28"
              x="20"
              y="78"
            />
            <rect
              fill={paint(side)}
              height="68"
              rx="15"
              width="29"
              x="7"
              y="84"
            />
            <rect
              fill="#1a0c32"
              height="47"
              rx="8"
              stroke={paint(side)}
              strokeWidth="3"
              width="16"
              x="3"
              y="94"
            />
            <rect
              fill={paint(side)}
              height="32"
              rx="3"
              width="5"
              x="9"
              y="101"
            />
            <path
              d="M17 89Q26 86 30 94"
              fill="none"
              stroke="#fff"
              strokeLinecap="round"
              strokeOpacity=".7"
              strokeWidth="2"
            />
          </g>
          <ellipse
            cx="71"
            cy="136"
            fill="#ff5099"
            filter={paint("blur")}
            opacity=".6"
            rx="10"
            ry="3.5"
          />
        </g>
      ))}
      <g className="mojo-face">
        <MojoEyes id={id} mood={mood} />
        <ellipse
          cx="120"
          cy="156"
          fill={paint("muzzle")}
          rx="38"
          ry="28"
          stroke={paint("rim")}
          strokeOpacity=".25"
        />
        <path
          d="M120 141V157"
          opacity=".4"
          stroke="#361541"
          strokeWidth="1.1"
        />
        <path
          d="M120 129C114 124 106 125 104 131C101 137 109 142 120 142C131 142 139 137 136 131C134 125 126 124 120 129Z"
          fill={paint("nose")}
          stroke="#452450"
          strokeWidth="1.2"
        />
        <path
          d="M117 139C116 132 109 130 109 134Q109 136 117 139ZM123 139C124 132 131 130 131 134Q131 136 123 139Z"
          fill="#261030"
        />
        <MojoMouth id={id} mood={mood} />
      </g>
    </svg>
  );
}
