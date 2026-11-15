import { motion, useReducedMotion } from 'framer-motion';

type PixelPartProps = {
  x: number;
  y: number;
  scale?: number;
  reduced: boolean;
};

/** A quiet pixel village that gives the app a world without competing with the lesson. */
export function PixelWorldBackdrop() {
  const reduced = useReducedMotion() ?? false;

  return (
    <div className="pixel-world-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        shapeRendering="crispEdges"
      >
        <rect width="1440" height="900" fill="rgb(var(--info))" fillOpacity="0.035" />

        <motion.g
          opacity={0.28}
          animate={reduced ? undefined : { x: [0, 16, 0] }}
          transition={reduced ? undefined : { duration: 26, repeat: Infinity, ease: 'easeInOut' }}
        >
          <rect x="160" y="142" width="84" height="9" fill="rgb(var(--fg-muted))" fillOpacity="0.4" />
          <rect x="182" y="132" width="42" height="10" fill="rgb(var(--fg-muted))" fillOpacity="0.4" />
          <rect x="224" y="143" width="28" height="8" fill="rgb(var(--fg-muted))" fillOpacity="0.4" />
          <rect x="1050" y="208" width="110" height="9" fill="rgb(var(--fg-muted))" fillOpacity="0.32" />
          <rect x="1080" y="197" width="52" height="11" fill="rgb(var(--fg-muted))" fillOpacity="0.32" />
        </motion.g>

        <g opacity={0.18}>
          <path
            d="M0 568V500h76v-24h68v32h76v-52h74v44h82v-30h66v30h94v-44h73v44h105v-28h70v28h118v-30h79v30h86v-46h74v38h90v-26h78v34h100v68H0Z"
            fill="rgb(var(--mastery))"
          />
          <path
            d="M0 604V555h108v-22h74v22h110v-38h88v38h102v-22h74v22h96v-42h86v42h92v-28h82v28h105v-38h86v38h122v-30h70v30h105v48H0Z"
            fill="rgb(var(--info))"
            fillOpacity="0.55"
          />
        </g>

        <g opacity={0.36}>
          <PixelTree x={84} y={565} scale={1.3} reduced={reduced} />
          <PixelTree x={314} y={600} scale={0.86} reduced={reduced} />
          <PixelTree x={1210} y={570} scale={1.22} reduced={reduced} />
          <PixelTree x={1340} y={615} scale={0.78} reduced={reduced} />
        </g>

        <PixelVillageCluster reduced={reduced} />

        <path
          d="M0 742h175v-14h188v18h174v-13h210v18h192v-16h188v15h313v165H0Z"
          fill="rgb(var(--mastery))"
          fillOpacity="0.08"
        />
        <path d="M0 777h1440v16H0Z" fill="rgb(var(--line-strong))" fillOpacity="0.16" />
        <path d="M0 829h1440v7H0Z" fill="rgb(var(--line-strong))" fillOpacity="0.18" />
        <path d="M0 880h1440v20H0Z" fill="rgb(var(--surface))" fillOpacity="0.25" />

        <motion.g
          animate={reduced ? undefined : { x: [0, 12, 0], y: [0, -1, 0] }}
          transition={reduced ? undefined : { duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          opacity={0.55}
        >
          <PixelVillager x={510} y={700} reduced={reduced} colors="gold" />
        </motion.g>
        <motion.g
          animate={reduced ? undefined : { x: [0, -10, 0], y: [0, -1.5, 0] }}
          transition={reduced ? undefined : { duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
          opacity={0.48}
        >
          <PixelVillager x={820} y={716} reduced={reduced} colors="blue" />
        </motion.g>
        <motion.g
          animate={reduced ? undefined : { x: [0, 8, 0], y: [0, -1, 0] }}
          transition={reduced ? undefined : { duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
          opacity={0.42}
        >
          <PixelVillager x={1165} y={699} reduced={reduced} colors="green" />
        </motion.g>

        <g opacity={0.2}>
          <rect x="80" y="793" width="56" height="5" fill="rgb(var(--primary))" />
          <rect x="166" y="793" width="22" height="5" fill="rgb(var(--primary))" />
          <rect x="1260" y="793" width="72" height="5" fill="rgb(var(--primary))" />
          <rect x="1360" y="793" width="26" height="5" fill="rgb(var(--primary))" />
        </g>
      </svg>
    </div>
  );
}

function PixelVillageCluster({ reduced }: { reduced: boolean }) {
  return (
    <g className="pixel-world-village" opacity={0.56}>
      <path
        d="M106 676h126v-12h156v13h146v-14h178v14h160v-13h168v14h180v-12h122v38H106Z"
        fill="rgb(var(--line-strong))"
        fillOpacity="0.08"
      />
      <path
        d="M235 708c120-28 237-42 358-42 164 0 310 24 472 44"
        fill="none"
        stroke="rgb(var(--line-strong))"
        strokeOpacity="0.18"
        strokeWidth="12"
      />
      <PixelHouse x={178} y={646} scale={0.72} reduced={reduced} />
      <PixelHouse x={306} y={634} scale={0.58} reduced={reduced} />
      <PixelHouse x={448} y={654} scale={0.8} reduced={reduced} />
      <PixelHouse x={585} y={630} scale={0.62} reduced={reduced} />
      <PixelBigTree x={720} y={662} scale={1.05} reduced={reduced} />
      <PixelHouse x={854} y={642} scale={0.66} reduced={reduced} />
      <PixelHouse x={1015} y={654} scale={0.86} reduced={reduced} />
      <PixelHouse x={1185} y={636} scale={0.58} reduced={reduced} />
      <PixelHouse x={1298} y={656} scale={0.7} reduced={reduced} />
      <g opacity={0.42}>
        <rect x="256" y="694" width="50" height="5" fill="rgb(var(--primary))" />
        <rect x="390" y="688" width="34" height="5" fill="rgb(var(--primary))" />
        <rect x="926" y="694" width="46" height="5" fill="rgb(var(--primary))" />
        <rect x="1108" y="688" width="38" height="5" fill="rgb(var(--primary))" />
      </g>
    </g>
  );
}

function PixelTree({ x, y, scale = 1, reduced }: PixelPartProps) {
  return (
    <motion.g
      transform={`translate(${x} ${y}) scale(${scale})`}
      animate={reduced ? undefined : { y: [0, -2, 0] }}
      transition={reduced ? undefined : { duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
    >
      <rect x="-7" y="-116" width="14" height="116" fill="rgb(var(--line-strong))" />
      <rect x="-15" y="-62" width="30" height="9" fill="rgb(var(--line-strong))" />
      <rect x="-42" y="-148" width="84" height="60" fill="rgb(var(--mastery))" />
      <rect x="-30" y="-164" width="60" height="18" fill="rgb(var(--mastery))" />
      <rect x="-22" y="-178" width="44" height="16" fill="rgb(var(--mastery))" />
      <rect x="-51" y="-130" width="9" height="24" fill="rgb(var(--info))" fillOpacity="0.45" />
      <rect x="42" y="-135" width="10" height="29" fill="rgb(var(--info))" fillOpacity="0.45" />
      <rect x="-29" y="-147" width="14" height="10" fill="rgb(var(--primary))" fillOpacity="0.35" />
      <rect x="17" y="-166" width="12" height="9" fill="rgb(var(--primary))" fillOpacity="0.35" />
    </motion.g>
  );
}

function PixelBigTree({ x, y, scale = 1, reduced }: PixelPartProps) {
  const leafSway = reduced ? undefined : { y: [0, -3, 0], rotate: [0, 0.4, 0] };
  const glow = reduced ? undefined : { opacity: [0.34, 0.7, 0.34] };

  return (
    <motion.g
      transform={`translate(${x} ${y}) scale(${scale})`}
      animate={leafSway}
      transition={reduced ? undefined : { duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
    >
      <rect x="-30" y="-170" width="60" height="170" fill="rgb(var(--line-strong))" fillOpacity="0.82" />
      <rect x="-44" y="-90" width="88" height="12" fill="rgb(var(--line-strong))" fillOpacity="0.72" />
      <rect x="-82" y="-192" width="164" height="92" fill="rgb(var(--mastery))" />
      <rect x="-62" y="-226" width="124" height="38" fill="rgb(var(--mastery))" />
      <rect x="-42" y="-256" width="84" height="32" fill="rgb(var(--mastery))" />
      <rect x="-102" y="-166" width="24" height="50" fill="rgb(var(--info))" fillOpacity="0.5" />
      <rect x="78" y="-166" width="24" height="50" fill="rgb(var(--info))" fillOpacity="0.5" />
      <rect x="-58" y="-212" width="22" height="18" fill="rgb(var(--primary))" fillOpacity="0.38" />
      <rect x="32" y="-238" width="20" height="16" fill="rgb(var(--primary))" fillOpacity="0.38" />
      <rect x="-18" y="-138" width="36" height="138" fill="rgb(var(--world-house-trim))" fillOpacity="0.2" />
      <motion.rect
        x="-11"
        y="-124"
        width="22"
        height="18"
        fill="rgb(var(--warn))"
        fillOpacity="0.74"
        animate={glow}
        transition={reduced ? undefined : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
      />
      <rect x="-5" y="-118" width="10" height="18" fill="rgb(var(--bg))" fillOpacity="0.55" />
      <rect x="-146" y="0" width="292" height="12" fill="rgb(var(--line-strong))" fillOpacity="0.1" />
    </motion.g>
  );
}

function PixelHouse({ x, y, scale = 1, reduced }: PixelPartProps) {
  const windowGlow = reduced ? undefined : { opacity: [0.32, 0.75, 0.32] };

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="-92" y="-96" width="184" height="96" fill="rgb(var(--world-house))" />
      <rect x="-92" y="-96" width="184" height="10" fill="rgb(var(--world-house-trim))" fillOpacity="0.72" />
      <polygon points="-110,-96 0,-164 110,-96" fill="rgb(var(--primary))" fillOpacity="0.84" />
      <polygon points="-88,-96 0,-146 88,-96" fill="rgb(var(--danger))" fillOpacity="0.34" />
      <rect x="-24" y="-58" width="48" height="58" fill="rgb(var(--world-house-trim))" fillOpacity="0.78" />
      <rect x="-14" y="-45" width="28" height="45" fill="rgb(var(--bg))" fillOpacity="0.75" />
      <motion.rect
        x="-72"
        y="-68"
        width="30"
        height="24"
        fill="rgb(var(--warn))"
        animate={windowGlow}
        transition={reduced ? undefined : { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.rect
        x="42"
        y="-68"
        width="30"
        height="24"
        fill="rgb(var(--warn))"
        animate={windowGlow}
        transition={reduced ? undefined : { duration: 3.6, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
      />
      <rect x="-68" y="-64" width="22" height="4" fill="rgb(var(--world-house))" fillOpacity="0.72" />
      <rect x="46" y="-64" width="22" height="4" fill="rgb(var(--world-house))" fillOpacity="0.72" />
      <rect x="-7" y="-172" width="16" height="24" fill="rgb(var(--world-house-trim))" fillOpacity="0.9" />
    </g>
  );
}

function PixelVillager({ x, y, reduced, colors }: PixelPartProps & { colors: 'gold' | 'blue' | 'green' }) {
  const clothes = colors === 'gold' ? 'var(--primary)' : colors === 'blue' ? 'var(--info)' : 'var(--mastery)';

  return (
    <g transform={`translate(${x} ${y})`} shapeRendering="crispEdges">
      <rect x="-7" y="-40" width="14" height="13" fill="rgb(var(--warn))" />
      <rect x="-12" y="-29" width="24" height="25" fill={`rgb(${clothes})`} />
      <rect x="-18" y="-24" width="6" height="21" fill={`rgb(${clothes})`} />
      <rect x="12" y="-24" width="6" height="21" fill={`rgb(${clothes})`} />
      <rect x="-11" y="-4" width="8" height="22" fill="rgb(var(--line-strong))" />
      <rect x="3" y="-4" width="8" height="22" fill="rgb(var(--line-strong))" />
      <motion.g
        animate={reduced ? undefined : { y: [0, -2, 0] }}
        transition={reduced ? undefined : { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
      >
        <rect x="-14" y="-45" width="28" height="6" fill="rgb(var(--line-strong))" />
      </motion.g>
    </g>
  );
}
