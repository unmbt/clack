import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import type { ResolvedTheme } from '../lib/theme';
import {
  SPIRAL_LOOK,
  buildConstructionCircle,
  buildSpiralArmMesh,
  buildSpiralTicks,
  clamp01,
  evaluatePulseGlow,
  hueRotateRgbYiq,
  resolveSpiralProfile,
  smoothstep,
} from '../lib/orbitalSpiral';
import {
  ORBIT_TILE_CONFIG,
  buildOrbitSlots,
  computeContainerEdgeVisibility,
  computeKeepOutVisibility,
  evaluateSlotJourney,
  evaluateTileOptics,
  spiralPointToScreen,
  type KeepOutRect,
} from '../lib/orbitalTiles';
import { COMPONENT_TILES, ComponentTileArtwork } from './ComponentTileIcons';

interface HeroSpiralCanvasProps {
  theme: ResolvedTheme;
  /** Element inside the hero section whose center anchors the spiral origin. */
  anchorRef?: RefObject<HTMLElement | null>;
  /** Foreground elements (copy block, live terminal) that orbiting tiles gracefully clear around. */
  keepOutRefs?: Array<RefObject<HTMLElement | null>>;
  /** Called when the user clicks an orbiting component tile to open its docs page. */
  onNavigate?: (route: string) => void;
}

const RIBBON_VERT_SRC = `
precision highp float;
attribute vec2 aPos;
attribute vec2 aN;
attribute float aSide;
attribute float aT;
attribute float aArm;

uniform vec2 uResolution;
uniform vec2 uCenter;
uniform float uSpin;
uniform float uTime;
uniform float uSpeed;
uniform float uWidth;
uniform float uCount;
uniform float uBaseW;
uniform float uPulseW;
uniform float uWaveR;
uniform float uWaveBand;

varying float vG;
varying float vSide;
varying float vArm;

void main() {
  // Band coordinate: comets travel outward (increasing aT),
  // arms dephased by the golden conjugate so they never flash in lockstep.
  // Asymmetric falloff: sharp leading head, longer tail trailing behind.
  float d = fract(aT * uCount - uTime * uSpeed + aArm * 0.618);
  float s = d - 0.5;
  float sig = uWidth * (s < 0.0 ? 1.7 : 0.55);
  float g = exp(-0.5 * (s / sig) * (s / sig));

  // Fade pulses softly out inside the inner birth pocket around the wordmark.
  g *= smoothstep(0.04, 0.14, aT);
  // Radial intro reveal wave sweeping outward from the center.
  g *= clamp((uWaveR - length(aPos)) / max(1.0, uWaveBand), 0.0, 1.0);

  vG = g;
  vSide = aSide;
  vArm = aArm;

  // Ribbon thickness swells above the resting hairline where a colored comet rides.
  float w = uBaseW + uPulseW * g;
  vec2 localP = aPos + aN * aSide * w * 0.5;

  float cs = cos(uSpin);
  float sn = sin(uSpin);
  vec2 rotated = vec2(
    localP.x * cs - localP.y * sn,
    localP.x * sn + localP.y * cs
  );

  // Map Y-up pixel offset around uCenter into clip space (-1..1).
  vec2 px = vec2(uCenter.x + rotated.x, uCenter.y - rotated.y);
  vec2 clip = vec2(
    (px.x / uResolution.x) * 2.0 - 1.0,
    1.0 - (px.y / uResolution.y) * 2.0
  );
  gl_Position = vec4(clip, 0.0, 1.0);
}
`;

const RIBBON_FRAG_SRC = `
precision highp float;
uniform vec3 uColor;
uniform float uAlpha;
uniform vec3 uPulseColor;
uniform float uPulseAlpha;
uniform float uHue;

varying float vG;
varying float vSide;
varying float vArm;

// Hue rotation in YIQ color space (matching ArtCraft's exact glow palette).
vec3 hueRotate(vec3 color, float a) {
  const mat3 toYIQ = mat3(
    0.299, 0.587, 0.114,
    0.596, -0.274, -0.322,
    0.211, -0.523, 0.312
  );
  const mat3 toRGB = mat3(
    1.0, 0.956, 0.621,
    1.0, -0.272, -0.647,
    1.0, -1.106, 1.703
  );
  vec3 yiq = color * toYIQ;
  float h = atan(yiq.z, yiq.y) + a;
  float c = length(yiq.yz);
  return clamp(vec3(yiq.x, c * cos(h), c * sin(h)) * toRGB, 0.0, 1.0);
}

void main() {
  // Soft ribbon cross-fade doubles as sub-pixel antialiasing.
  float edge = 1.0 - smoothstep(0.45, 1.0, abs(vSide));
  float g = clamp(vG, 0.0, 1.0);
  vec3 pulseCol = hueRotate(uPulseColor, vArm * uHue * 6.28318);
  vec3 col = mix(uColor, pulseCol, g);
  float alpha = clamp((uAlpha + uPulseAlpha * g) * edge, 0.0, 1.0);
  // Premultiplied alpha prevents dark halos when compositing over light pages.
  gl_FragColor = vec4(col * alpha, alpha);
}
`;

const LINE_VERT_SRC = `
precision highp float;
attribute vec2 aPos;

uniform vec2 uResolution;
uniform vec2 uCenter;
uniform float uSpin;

void main() {
  float cs = cos(uSpin);
  float sn = sin(uSpin);
  vec2 rotated = vec2(
    aPos.x * cs - aPos.y * sn,
    aPos.x * sn + aPos.y * cs
  );
  vec2 px = vec2(uCenter.x + rotated.x, uCenter.y - rotated.y);
  vec2 clip = vec2(
    (px.x / uResolution.x) * 2.0 - 1.0,
    1.0 - (px.y / uResolution.y) * 2.0
  );
  gl_Position = vec4(clip, 0.0, 1.0);
}
`;

const LINE_FRAG_SRC = `
precision highp float;
uniform vec3 uColor;
uniform float uAlpha;

void main() {
  float a = clamp(uAlpha, 0.0, 1.0);
  gl_FragColor = vec4(uColor * a, a);
}
`;

interface PaletteTarget {
  line: [number, number, number];
  pulse: [number, number, number];
  trackAlpha: number;
  circAlpha: number;
  tickAlpha: number;
  pulseAlpha: number;
  pulseHue: number;
}

function getThemePalette(theme: ResolvedTheme): PaletteTarget {
  if (theme === 'dark') {
    return {
      line: [100 / 255, 102 / 255, 112 / 255],
      pulse: [0.03, 0.22, 1.0],
      trackAlpha: SPIRAL_LOOK.trackAlphaDark,
      circAlpha: SPIRAL_LOOK.circAlphaDark,
      tickAlpha: SPIRAL_LOOK.tickAlphaDark,
      pulseAlpha: SPIRAL_LOOK.pulseAlphaDark,
      pulseHue: SPIRAL_LOOK.pulseHueDark,
    };
  }
  return {
    line: [76 / 255, 80 / 255, 92 / 255],
    pulse: [30 / 255, 34 / 255, 44 / 255],
    trackAlpha: SPIRAL_LOOK.trackAlphaLight,
    circAlpha: SPIRAL_LOOK.circAlphaLight,
    tickAlpha: SPIRAL_LOOK.tickAlphaLight,
    pulseAlpha: SPIRAL_LOOK.pulseAlphaLight,
    pulseHue: SPIRAL_LOOK.pulseHueLight,
  };
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function linkProgram(
  gl: WebGLRenderingContext,
  vertSrc: string,
  fragSrc: string,
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const prog = gl.createProgram();
  if (!prog) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

const TILE_COUNT = COMPONENT_TILES.length;
const MAX_ORBIT_SLOTS = ORBIT_TILE_CONFIG.desktopSlotCount;
function componentIndexForSlot(slotIdx: number): number {
  return slotIdx < TILE_COUNT ? slotIdx : (slotIdx - 1) % TILE_COUNT;
}
const ORBIT_SLOT_RENDER_ITEMS = Array.from({ length: MAX_ORBIT_SLOTS }, (_, slotIdx) => ({
  slotIdx,
  spec: COMPONENT_TILES[componentIndexForSlot(slotIdx)],
}));

/**
 * ArtCraft-inspired WebGL Archimedean spiral orbital underlay paired with 20
 * interactive `unmbt/clack` component icon tiles:
 * - Tiles glide smoothly along the 6 spiral arms (3 on mobile)
 * - Scrolling down drives the galaxy forward; scrolling up reverses it
 * - Colored blurred background halo behind each squircle
 * - Soft Gaussian blur-in on birth/emergence and blur-out on outer/edge exit
 * - Hovering any tile freezes it in place, blooms a frosted hover card frame,
 *   and reveals an inverted HUD title badge beneath it; clicking opens its docs.
 */
export function HeroSpiralCanvas({
  theme,
  anchorRef,
  keepOutRefs,
  onNavigate,
}: HeroSpiralCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tileElsRef = useRef<Array<HTMLAnchorElement | null>>([]);
  const hudLabelRef = useRef<HTMLDivElement>(null);
  const hudBadgeRef = useRef<HTMLSpanElement>(null);
  const hudTitleRef = useRef<HTMLSpanElement>(null);

  const themeRef = useRef<ResolvedTheme>(theme);
  themeRef.current = theme;
  const keepOutRefsRef = useRef(keepOutRefs);
  keepOutRefsRef.current = keepOutRefs;

  const hoveredIndexRef = useRef<number>(-1);
  const focusedIndexRef = useRef<number>(-1);
  const pointerRef = useRef({ x: 0, y: 0, active: false });
  const repaintRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const gl = canvas.getContext('webgl', {
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });

    const ctx2d = gl ? null : canvas.getContext('2d');
    if (!gl && !ctx2d) return;

    let ribbonProg: WebGLProgram | null = null;
    let lineProg: WebGLProgram | null = null;
    let armVbo: WebGLBuffer | null = null;
    let armIbo: WebGLBuffer | null = null;
    let tickVbo: WebGLBuffer | null = null;
    let circVbo: WebGLBuffer | null = null;

    if (gl) {
      ribbonProg = linkProgram(gl, RIBBON_VERT_SRC, RIBBON_FRAG_SRC);
      lineProg = linkProgram(gl, LINE_VERT_SRC, LINE_FRAG_SRC);
      if (!ribbonProg || !lineProg) {
        if (ribbonProg) gl.deleteProgram(ribbonProg);
        if (lineProg) gl.deleteProgram(lineProg);
        return;
      }
      armVbo = gl.createBuffer();
      armIbo = gl.createBuffer();
      tickVbo = gl.createBuffer();
      circVbo = gl.createBuffer();
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
    }

    const rLoc =
      gl && ribbonProg
        ? {
            aPos: gl.getAttribLocation(ribbonProg, 'aPos'),
            aN: gl.getAttribLocation(ribbonProg, 'aN'),
            aSide: gl.getAttribLocation(ribbonProg, 'aSide'),
            aT: gl.getAttribLocation(ribbonProg, 'aT'),
            aArm: gl.getAttribLocation(ribbonProg, 'aArm'),
            uResolution: gl.getUniformLocation(ribbonProg, 'uResolution'),
            uCenter: gl.getUniformLocation(ribbonProg, 'uCenter'),
            uSpin: gl.getUniformLocation(ribbonProg, 'uSpin'),
            uTime: gl.getUniformLocation(ribbonProg, 'uTime'),
            uSpeed: gl.getUniformLocation(ribbonProg, 'uSpeed'),
            uWidth: gl.getUniformLocation(ribbonProg, 'uWidth'),
            uCount: gl.getUniformLocation(ribbonProg, 'uCount'),
            uBaseW: gl.getUniformLocation(ribbonProg, 'uBaseW'),
            uPulseW: gl.getUniformLocation(ribbonProg, 'uPulseW'),
            uWaveR: gl.getUniformLocation(ribbonProg, 'uWaveR'),
            uWaveBand: gl.getUniformLocation(ribbonProg, 'uWaveBand'),
            uColor: gl.getUniformLocation(ribbonProg, 'uColor'),
            uAlpha: gl.getUniformLocation(ribbonProg, 'uAlpha'),
            uPulseColor: gl.getUniformLocation(ribbonProg, 'uPulseColor'),
            uPulseAlpha: gl.getUniformLocation(ribbonProg, 'uPulseAlpha'),
            uHue: gl.getUniformLocation(ribbonProg, 'uHue'),
          }
        : null;

    const lLoc =
      gl && lineProg
        ? {
            aPos: gl.getAttribLocation(lineProg, 'aPos'),
            uResolution: gl.getUniformLocation(lineProg, 'uResolution'),
            uCenter: gl.getUniformLocation(lineProg, 'uCenter'),
            uSpin: gl.getUniformLocation(lineProg, 'uSpin'),
            uColor: gl.getUniformLocation(lineProg, 'uColor'),
            uAlpha: gl.getUniformLocation(lineProg, 'uAlpha'),
          }
        : null;

    let cssW = 0;
    let cssH = 0;
    let centerX = 0;
    let centerY = 0;
    let profile = resolveSpiralProfile(1200, 800);
    let slotLayout = buildOrbitSlots(profile, TILE_COUNT);
    let keepOuts: KeepOutRect[] = [];
    let armIndexCount = 0;
    let tickVertexCount = 0;
    let circVertexCount = 0;
    let cachedTicks: Float32Array = new Float32Array(0);
    let cachedCirc: Float32Array = new Float32Array(0);

    const measureKeepOuts = (containerRect: DOMRect) => {
      const refs = keepOutRefsRef.current;
      if (!refs || refs.length === 0) {
        keepOuts = [];
        return;
      }
      const next: KeepOutRect[] = [];
      for (let i = 0; i < refs.length; i += 1) {
        const el = refs[i]?.current;
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;
        // Inset the hero copy box slightly horizontally so icons frame the wordmark closely
        const shrinkX = i === 0 ? 0.86 : 0.99;
        const shrinkY = i === 0 ? 0.94 : 0.99;
        next.push({
          cx: r.left - containerRect.left + r.width * 0.5,
          cy: r.top - containerRect.top + r.height * 0.5,
          halfW: (r.width * shrinkX) * 0.5,
          halfH: (r.height * shrinkY) * 0.5,
        });
      }
      keepOuts = next;
    };

    const rebuildGeometry = () => {
      const rect = container.getBoundingClientRect();
      const nextW = Math.max(1, Math.round(rect.width));
      const nextH = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      const anchor = anchorRef?.current;
      let nextCenterX = nextW * 0.5;
      let nextCenterY = Math.min(nextH * 0.42, 420);
      if (anchor) {
        const aRect = anchor.getBoundingClientRect();
        nextCenterX = aRect.left - rect.left + aRect.width * 0.5;
        // Anchor near the lower-middle of the hero viewport so arms frame both
        // the wordmark above and the live xterm.js terminal below symmetrically.
        const copyBottom = aRect.top - rect.top + aRect.height;
        nextCenterY = Math.max(aRect.top - rect.top + aRect.height * 0.62, Math.min(copyBottom + 24, nextH * 0.42));
      }

      measureKeepOuts(rect);

      const geomChanged = nextW !== cssW || nextH !== cssH;
      cssW = nextW;
      cssH = nextH;
      centerX = nextCenterX;
      centerY = nextCenterY;

      if (!geomChanged) return;

      canvas.width = Math.max(1, Math.round(cssW * dpr));
      canvas.height = Math.max(1, Math.round(cssH * dpr));

      // Size spiral relative to visible hero viewport so winding pitch matches ArtCraft
      const stageH = Math.min(cssH, Math.max(window.innerHeight, 760));
      profile = resolveSpiralProfile(cssW, stageH);
      slotLayout = buildOrbitSlots(profile, TILE_COUNT);

      const armMesh = buildSpiralArmMesh(profile);
      const tickData = buildSpiralTicks(profile, 6);
      const circData = buildConstructionCircle(profile);
      cachedTicks = tickData;
      cachedCirc = circData;

      armIndexCount = armMesh.indexCount;
      tickVertexCount = tickData.length / 2;
      circVertexCount = circData.length / 2;

      if (gl && armVbo && armIbo && tickVbo && circVbo) {
        gl.viewport(0, 0, canvas.width, canvas.height);

        gl.bindBuffer(gl.ARRAY_BUFFER, armVbo);
        gl.bufferData(gl.ARRAY_BUFFER, armMesh.vertices, gl.STATIC_DRAW);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, armIbo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, armMesh.indices, gl.STATIC_DRAW);

        gl.bindBuffer(gl.ARRAY_BUFFER, tickVbo);
        gl.bufferData(gl.ARRAY_BUFFER, tickData, gl.STATIC_DRAW);

        gl.bindBuffer(gl.ARRAY_BUFFER, circVbo);
        gl.bufferData(gl.ARRAY_BUFFER, circData, gl.STATIC_DRAW);
      }
    };

    const initialPalette = getThemePalette(themeRef.current);
    const curPalette: PaletteTarget = {
      line: [...initialPalette.line],
      pulse: [...initialPalette.pulse],
      trackAlpha: initialPalette.trackAlpha,
      circAlpha: initialPalette.circAlpha,
      tickAlpha: initialPalette.tickAlpha,
      pulseAlpha: initialPalette.pulseAlpha,
      pulseHue: initialPalette.pulseHue,
    };

    // Per-tile mutable physics arrays (0 React re-renders per frame)
    const holdOffset = new Float32Array(MAX_ORBIT_SLOTS);
    const tileX = new Float32Array(MAX_ORBIT_SLOTS);
    const tileY = new Float32Array(MAX_ORBIT_SLOTS);
    const tileJourney = new Float32Array(MAX_ORBIT_SLOTS);
    const tileSize = new Float32Array(MAX_ORBIT_SLOTS);
    const tileTargetBlend = new Float32Array(MAX_ORBIT_SLOTS);
    const tileFocusBlend = new Float32Array(MAX_ORBIT_SLOTS);
    const tileTiltX = new Float32Array(MAX_ORBIT_SLOTS);
    const tileTiltY = new Float32Array(MAX_ORBIT_SLOTS);

    let elapsed = prefersReduced || document.hidden ? 4.0 : 0;
    let idleP = 0;
    let lastConveyorP = window.scrollY * (ORBIT_TILE_CONFIG.scrollScrubPer1kPx / 1000);
    let spinRad = 0;
    let smoothedScrollY = window.scrollY;
    let holdTarget = 0;
    let holdRest = 0;
    let fieldK = 1;
    let lastHudTile = -1;
    let lastNow = performance.now();
    let rafId = 0;
    let inView = true;

    const updateTiles = (dt: number, effectiveSpin: number, waveR: number, waveT: number) => {
      const cfg = ORBIT_TILE_CONFIG;
      const activeCount = Math.min(slotLayout.slots.length, MAX_ORBIT_SLOTS);
      const slotsPerArm = slotLayout.slotsPerArm;
      const targetI = hoveredIndexRef.current;
      const hasTarget = targetI >= 0 && targetI < activeCount;

      if (!prefersReduced) {
        const burstT = clamp01(elapsed / cfg.burstDurSec);
        const burstEase = 1 - Math.pow(1 - burstT, 3);
        const burstMul = 1 + (cfg.burstMul - 1) * (1 - burstEase);
        idleP += (dt * cfg.idleCyclesPerMin * burstMul) / 60;

        holdTarget += ((hasTarget ? 1 : 0) - holdTarget) * (1 - Math.exp(-dt / cfg.holdTauSec));
        holdRest += ((hasTarget ? 1 : 0) - holdRest) * (1 - Math.exp(-dt / cfg.restTauSec));
        fieldK += ((hasTarget ? 0 : 1) - fieldK) * (1 - Math.exp(-dt / 0.12));
      } else {
        holdTarget = hasTarget ? 1 : 0;
        holdRest = hasTarget ? 1 : 0;
        fieldK = hasTarget ? 0 : 1;
      }

      const conveyorP = idleP + (smoothedScrollY * cfg.scrollScrubPer1kPx) / 1000;
      const deltaP = conveyorP - lastConveyorP;
      lastConveyorP = conveyorP;

      const introWaveEased = 1 - Math.pow(1 - waveT, 3);
      const introRoll = prefersReduced ? 0 : -cfg.rollChunk * (1 - introWaveEased);
      const ptr = pointerRef.current;

      // Fit tile birth & outer orbit radii to the visible hero stage so ~10-13
      // unique component tiles gracefully frame both wings, blurring in from
      // the center pocket and blurring out before the outer bounds.
      const stageInnerR = profile.mobile
        ? profile.b * profile.thetaBirth
        : Math.min(profile.rMax * 0.26, 195);
      const tileThetaBirth = Math.max(profile.thetaBirth, stageInnerR / Math.max(1, profile.b));
      const stageOuterR = Math.min(
        profile.b * profile.thetaExit,
        Math.hypot(cssW * 0.49, Math.min(cssH, Math.max(window.innerHeight, 820)) * 0.48),
      );
      const tileThetaExit = Math.max(tileThetaBirth + 1.8, stageOuterR / Math.max(1, profile.b));

      // Pass 1: Compute spiral positions, organic floating wobble, and cursor tug
      for (let i = 0; i < activeCount; i += 1) {
        const slot = slotLayout.slots[i];
        const freezeWeight = i === targetI ? Math.max(holdTarget, holdRest) : holdRest;
        holdOffset[i] -= deltaP * freezeWeight;

        const o = evaluateSlotJourney(slot, slotsPerArm, conveyorP, holdOffset[i], introRoll);
        tileJourney[i] = o;

        const u = tileThetaBirth + o * (tileThetaExit - tileThetaBirth);
        const armAngle = (slot.arm * Math.PI * 2) / profile.arms;

        const wobbleAmp = prefersReduced
          ? 0
          : cfg.wobbleAmpPx *
            (1 + (cfg.holdWobbleMul - 1) * holdRest) *
            (1 - tileTargetBlend[i]);
        const wobblePhase = elapsed * cfg.wobbleFreqHz * Math.PI * 2;
        const wSin = Math.sin(wobblePhase + 2.399 * i);
        const wCos = Math.cos(wobblePhase * 0.7 + 1.713 * i);
        const angle = u + armAngle;
        const ca = Math.cos(angle);
        const sa = Math.sin(angle);
        const wx = wobbleAmp * (-wSin * sa + 0.6 * wCos * ca);
        const wy = wobbleAmp * (wSin * ca + 0.6 * wCos * sa);

        const pos = spiralPointToScreen(u, armAngle, profile.b, effectiveSpin, centerX, centerY, wx, wy);
        let sx = pos.x;
        let sy = pos.y;

        // Magnetic tug toward pointer for non-hovered nearby tiles
        if (!prefersReduced && ptr.active && cfg.tugPx > 0 && fieldK > 0.001) {
          const dx = ptr.x - sx;
          const dy = ptr.y - sy;
          const dist2 = dx * dx + dy * dy;
          const pull =
            (cfg.tugPx *
              Math.exp(-dist2 / (cfg.fieldPx * cfg.fieldPx)) *
              fieldK *
              (1 - tileTargetBlend[i])) /
            Math.max(1, Math.sqrt(dist2));
          sx += dx * pull;
          sy += dy * pull;
        }

        tileX[i] = sx;
        tileY[i] = sy;
      }

      const maxTileCap = profile.mobile ? 64 : Math.min(92, Math.max(64, profile.cardHCap * 0.74));
      const minTileCap = profile.mobile ? 36 : 46;
      const keepBand = profile.mobile ? cfg.keepBandMobPx : cfg.keepBandPx;
      const waveBand = Math.max(1, SPIRAL_LOOK.waveBandPx);

      // Geometric hit-test with ArtCraft-style hysteresis cushion so a tile gliding
      // under a stationary cursor locks smoothly and never flickers.
      if (ptr.active && focusedIndexRef.current < 0) {
        let nextTarget = -1;
        let bestJourney = -1;
        const curTarget = hoveredIndexRef.current;
        if (curTarget >= 0 && curTarget < activeCount && tileSize[curTarget] > 16) {
          const cushion = (tileSize[curTarget] * cfg.boostScale) * 0.5 + 14;
          if (
            Math.abs(ptr.x - tileX[curTarget]) <= cushion &&
            Math.abs(ptr.y - tileY[curTarget]) <= cushion
          ) {
            nextTarget = curTarget;
          }
        }
        if (nextTarget < 0) {
          for (let i = 0; i < activeCount; i += 1) {
            const sz = tileSize[i];
            if (sz < 16) continue;
            const o = tileJourney[i];
            if (o < 0.05 || o > 0.96 || o <= bestJourney) continue;
            const el = tileElsRef.current[i];
            const prevOpacity = el ? parseFloat(el.style.opacity || '0') : 0;
            if (prevOpacity < 0.25) continue;
            if (Math.abs(ptr.x - tileX[i]) <= sz * 0.52 && Math.abs(ptr.y - tileY[i]) <= sz * 0.52) {
              bestJourney = o;
              nextTarget = i;
            }
          }
        }
        hoveredIndexRef.current = nextTarget;
      }

      const activeTarget = hoveredIndexRef.current;

      // Pass 2: Collision-free sizing, optics (blur-in / blur-out / keep-out), and DOM updates
      for (let i = 0; i < MAX_ORBIT_SLOTS; i += 1) {
        const el = tileElsRef.current[i];
        if (!el) continue;

        if (i >= activeCount) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const isTarget = i === activeTarget;
        const targetK = prefersReduced ? 1 : 1 - Math.exp(-dt / 0.16);
        const focusK = prefersReduced ? 1 : 1 - Math.exp(-dt / 0.1);
        tileTargetBlend[i] += ((isTarget ? 1 : 0) - tileTargetBlend[i]) * targetK;
        tileFocusBlend[i] += ((isTarget ? 1 : 0) - tileFocusBlend[i]) * focusK;

        const sx = tileX[i];
        const sy = tileY[i];
        const o = tileJourney[i];

        let minGap = Number.POSITIVE_INFINITY;
        for (let j = 0; j < activeCount; j += 1) {
          if (j === i) continue;
          const gap = Math.max(Math.abs(tileX[j] - sx), Math.abs(tileY[j] - sy));
          if (gap < minGap) minGap = gap;
        }

        const targetBaseSize = Math.max(
          minTileCap,
          Math.min(
            maxTileCap * (cfg.innerCap + (1 - cfg.innerCap) * o),
            cfg.density * minGap,
          ),
        );

        if (tileSize[i] <= 0) {
          tileSize[i] = targetBaseSize;
        } else {
          const sizeRate = tileTargetBlend[i] > 0.3 ? 6 : targetBaseSize < tileSize[i] ? 18 : 3.5;
          tileSize[i] += (targetBaseSize - tileSize[i]) * (1 - Math.exp(-sizeRate * dt));
        }

        const baseSize = tileSize[i];
        const radiusPx = profile.b * (tileThetaBirth + o * (tileThetaExit - tileThetaBirth));
        const waveVis = prefersReduced ? 1 : clamp01((waveR - radiusPx) / waveBand);
        const keepVis = computeKeepOutVisibility(
          sx,
          sy,
          baseSize * 0.5,
          keepOuts,
          cfg.keepPadPx,
          keepBand,
        );
        const edgeVis = computeContainerEdgeVisibility(
          sx,
          sy,
          cssW,
          cssH,
          baseSize * 0.5,
          cfg.edgeFadeBandPx,
        );

        const optics = evaluateTileOptics({
          journeyT: o,
          waveVisibility: waveVis,
          keepVisibility: keepVis,
          edgeVisibility: edgeVis,
          hoverFocus: tileFocusBlend[i],
        });

        // Subtle 3D tilt inside the hovered card following cursor offset
        let desiredTiltX = 0;
        let desiredTiltY = 0;
        if (isTarget && ptr.active && !prefersReduced) {
          const nx = Math.max(-1, Math.min(1, (ptr.x - sx) / Math.max(24, baseSize * 0.6)));
          const ny = Math.max(-1, Math.min(1, (ptr.y - sy) / Math.max(24, baseSize * 0.6)));
          desiredTiltX = -ny * 9;
          desiredTiltY = nx * 9;
        }
        const tiltK = 1 - Math.exp(-dt * 12);
        tileTiltX[i] += (desiredTiltX - tileTiltX[i]) * tiltK;
        tileTiltY[i] += (desiredTiltY - tileTiltY[i]) * tiltK;

        const hoverScale = 1 + (cfg.boostScale - 1) * tileTargetBlend[i];
        const finalScale = optics.scaleMul * hoverScale;
        const visualOpacity = isTarget ? Math.max(optics.opacity, 0.96) : optics.opacity;

        el.style.width = `${baseSize.toFixed(1)}px`;
        el.style.height = `${baseSize.toFixed(1)}px`;
        el.style.transform = `translate3d(${(sx - baseSize * 0.5).toFixed(1)}px, ${(sy - baseSize * 0.5).toFixed(1)}px, 0) perspective(480px) rotateX(${tileTiltX[i].toFixed(2)}deg) rotateY(${tileTiltY[i].toFixed(2)}deg) scale(${finalScale.toFixed(4)})`;
        el.style.opacity = visualOpacity.toFixed(3);
        el.style.filter = optics.blurPx > 0.15 ? `blur(${optics.blurPx.toFixed(2)}px)` : '';
        el.style.zIndex = String(10 + Math.round(o * 40) + Math.round(tileTargetBlend[i] * 50));
        el.style.pointerEvents = visualOpacity > 0.24 ? 'auto' : 'none';
        el.dataset.hovered = isTarget ? 'true' : 'false';

        // If a hovered tile gets scrolled deep into a keep-out pocket, release hover cleanly
        if (isTarget && optics.opacity < 0.08) {
          hoveredIndexRef.current = -1;
        }
      }

      // Update ArtCraft-style inverted HUD label pinned right below the hovered tile
      const hud = hudLabelRef.current;
      const activeHover = hoveredIndexRef.current;
      if (hud) {
        if (activeHover >= 0 && activeHover < activeCount) {
          if (lastHudTile !== activeHover) {
            lastHudTile = activeHover;
            const spec = COMPONENT_TILES[componentIndexForSlot(activeHover)];
            if (hudBadgeRef.current) hudBadgeRef.current.textContent = spec.badge;
            if (hudTitleRef.current) hudTitleRef.current.textContent = spec.titleZh;
          }
          const hx = tileX[activeHover];
          const hy = tileY[activeHover];
          const halfH = (tileSize[activeHover] * cfg.boostScale) * 0.5 + cfg.labelGapPx + 10;
          hud.style.transform = `translate3d(${hx.toFixed(1)}px, ${(hy + halfH).toFixed(1)}px, 0) translateX(-50%)`;
          hud.dataset.visible = 'true';
        } else {
          if (lastHudTile !== -1) lastHudTile = -1;
          hud.dataset.visible = 'false';
        }
      }
    };

    const renderFrame = (dt: number) => {
      const target = getThemePalette(themeRef.current);
      const k = prefersReduced ? 1 : 1 - Math.exp(-dt / 0.13);
      for (let i = 0; i < 3; i += 1) {
        curPalette.line[i] += (target.line[i] - curPalette.line[i]) * k;
        curPalette.pulse[i] += (target.pulse[i] - curPalette.pulse[i]) * k;
      }
      curPalette.trackAlpha += (target.trackAlpha - curPalette.trackAlpha) * k;
      curPalette.circAlpha += (target.circAlpha - curPalette.circAlpha) * k;
      curPalette.tickAlpha += (target.tickAlpha - curPalette.tickAlpha) * k;
      curPalette.pulseAlpha += (target.pulseAlpha - curPalette.pulseAlpha) * k;
      curPalette.pulseHue += (target.pulseHue - curPalette.pulseHue) * k;

      // Smoothly track vertical scroll for silky reversible spiral + tile motion
      const rawScrollY = window.scrollY;
      smoothedScrollY +=
        (rawScrollY - smoothedScrollY) * (prefersReduced ? 1 : 1 - Math.exp(-dt * 14));

      if (!prefersReduced) {
        elapsed += dt;
        spinRad +=
          ((dt * (SPIRAL_LOOK.spinDegPerMin * Math.PI)) / (180 * 60)) * (1 - holdRest);
      }

      const scrollSpin =
        (smoothedScrollY * ORBIT_TILE_CONFIG.scrollSpinRadPer1kPx) / 1000;
      const effectiveSpin = spinRad - scrollSpin;
      const cometTime = elapsed + (smoothedScrollY / 1000) * 1.15;

      const introFade = prefersReduced
        ? 1
        : smoothstep(0, 1, clamp01(elapsed / SPIRAL_LOOK.introFadeDurSec));
      const waveT = prefersReduced
        ? 1
        : clamp01(elapsed / SPIRAL_LOOK.introWaveDurSec);
      const waveEased = 1 - Math.pow(1 - waveT, 3);
      const waveR = prefersReduced
        ? 1e6
        : waveEased * profile.b * profile.thetaExit;

      if (gl && ribbonProg && lineProg && rLoc && lLoc) {
        gl.clear(gl.COLOR_BUFFER_BIT);

        // 1. Dashed construction circle + radial micro-ticks
        gl.useProgram(lineProg);
        gl.uniform2f(lLoc.uResolution, cssW, cssH);
        gl.uniform2f(lLoc.uCenter, centerX, centerY);
        gl.uniform1f(lLoc.uSpin, effectiveSpin);
        gl.uniform3f(lLoc.uColor, curPalette.line[0], curPalette.line[1], curPalette.line[2]);
        gl.enableVertexAttribArray(lLoc.aPos);

        gl.uniform1f(lLoc.uAlpha, curPalette.circAlpha * introFade);
        gl.bindBuffer(gl.ARRAY_BUFFER, circVbo);
        gl.vertexAttribPointer(lLoc.aPos, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.LINES, 0, circVertexCount);

        gl.uniform1f(lLoc.uAlpha, curPalette.tickAlpha * introFade);
        gl.bindBuffer(gl.ARRAY_BUFFER, tickVbo);
        gl.vertexAttribPointer(lLoc.aPos, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.LINES, 0, tickVertexCount);
        gl.disableVertexAttribArray(lLoc.aPos);

        // 2. Spiral guide ribbons + YIQ luminous comet pulses
        gl.useProgram(ribbonProg);
        gl.uniform2f(rLoc.uResolution, cssW, cssH);
        gl.uniform2f(rLoc.uCenter, centerX, centerY);
        gl.uniform1f(rLoc.uSpin, effectiveSpin);
        gl.uniform1f(rLoc.uTime, cometTime);
        gl.uniform1f(rLoc.uSpeed, SPIRAL_LOOK.pulseSpeed);
        gl.uniform1f(rLoc.uWidth, SPIRAL_LOOK.pulseWidth);
        gl.uniform1f(rLoc.uCount, SPIRAL_LOOK.pulseCount);
        gl.uniform1f(rLoc.uBaseW, SPIRAL_LOOK.lineW);
        gl.uniform1f(rLoc.uPulseW, SPIRAL_LOOK.pulseW);
        gl.uniform1f(rLoc.uWaveR, waveR);
        gl.uniform1f(rLoc.uWaveBand, SPIRAL_LOOK.waveBandPx);
        gl.uniform3f(rLoc.uColor, curPalette.line[0], curPalette.line[1], curPalette.line[2]);
        gl.uniform1f(rLoc.uAlpha, curPalette.trackAlpha * introFade);
        gl.uniform3f(rLoc.uPulseColor, curPalette.pulse[0], curPalette.pulse[1], curPalette.pulse[2]);
        gl.uniform1f(rLoc.uPulseAlpha, curPalette.pulseAlpha * introFade);
        gl.uniform1f(rLoc.uHue, curPalette.pulseHue);

        const stride = 7 * 4;
        gl.bindBuffer(gl.ARRAY_BUFFER, armVbo);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, armIbo);

        gl.enableVertexAttribArray(rLoc.aPos);
        gl.vertexAttribPointer(rLoc.aPos, 2, gl.FLOAT, false, stride, 0);
        gl.enableVertexAttribArray(rLoc.aN);
        gl.vertexAttribPointer(rLoc.aN, 2, gl.FLOAT, false, stride, 2 * 4);
        gl.enableVertexAttribArray(rLoc.aSide);
        gl.vertexAttribPointer(rLoc.aSide, 1, gl.FLOAT, false, stride, 4 * 4);
        gl.enableVertexAttribArray(rLoc.aT);
        gl.vertexAttribPointer(rLoc.aT, 1, gl.FLOAT, false, stride, 5 * 4);
        gl.enableVertexAttribArray(rLoc.aArm);
        gl.vertexAttribPointer(rLoc.aArm, 1, gl.FLOAT, false, stride, 6 * 4);

        gl.drawElements(gl.TRIANGLES, armIndexCount, gl.UNSIGNED_SHORT, 0);

        gl.disableVertexAttribArray(rLoc.aPos);
        gl.disableVertexAttribArray(rLoc.aN);
        gl.disableVertexAttribArray(rLoc.aSide);
        gl.disableVertexAttribArray(rLoc.aT);
        gl.disableVertexAttribArray(rLoc.aArm);
      } else if (ctx2d) {
        const dpr = canvas.width / Math.max(1, cssW);
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx2d.clearRect(0, 0, cssW, cssH);
        ctx2d.save();
        ctx2d.translate(centerX, centerY);
        ctx2d.rotate(-effectiveSpin);

        const lr = Math.round(curPalette.line[0] * 255);
        const lg = Math.round(curPalette.line[1] * 255);
        const lb = Math.round(curPalette.line[2] * 255);

        ctx2d.strokeStyle = `rgba(${lr}, ${lg}, ${lb}, ${(curPalette.circAlpha * introFade).toFixed(3)})`;
        ctx2d.lineWidth = 1;
        ctx2d.beginPath();
        for (let i = 0; i < cachedCirc.length; i += 4) {
          ctx2d.moveTo(cachedCirc[i], -cachedCirc[i + 1]);
          ctx2d.lineTo(cachedCirc[i + 2], -cachedCirc[i + 3]);
        }
        ctx2d.stroke();

        ctx2d.strokeStyle = `rgba(${lr}, ${lg}, ${lb}, ${(curPalette.tickAlpha * introFade).toFixed(3)})`;
        ctx2d.beginPath();
        for (let i = 0; i < cachedTicks.length; i += 4) {
          ctx2d.moveTo(cachedTicks[i], -cachedTicks[i + 1]);
          ctx2d.lineTo(cachedTicks[i + 2], -cachedTicks[i + 3]);
        }
        ctx2d.stroke();

        const uStart = 0.3 * profile.thetaBirth;
        const uSpan = profile.thetaExit - uStart;
        const steps = 140;
        for (let arm = 0; arm < profile.arms; arm += 1) {
          const armAngle = (arm * Math.PI * 2) / profile.arms;
          const pulseRgb =
            curPalette.pulseHue > 0.001
              ? hueRotateRgbYiq(curPalette.pulse, arm * curPalette.pulseHue * Math.PI * 2)
              : curPalette.pulse;

          ctx2d.strokeStyle = `rgba(${lr}, ${lg}, ${lb}, ${(curPalette.trackAlpha * introFade).toFixed(3)})`;
          ctx2d.lineWidth = 1;
          ctx2d.beginPath();
          for (let n = 0; n <= steps; n += 1) {
            const u = uStart + (n / steps) * uSpan;
            const r = profile.b * u;
            const x = r * Math.cos(u + armAngle);
            const y = -r * Math.sin(u + armAngle);
            if (n === 0) ctx2d.moveTo(x, y);
            else ctx2d.lineTo(x, y);
          }
          ctx2d.stroke();

          const pr = Math.round(pulseRgb[0] * 255);
          const pg = Math.round(pulseRgb[1] * 255);
          const pb = Math.round(pulseRgb[2] * 255);
          for (let n = 0; n < steps; n += 1) {
            const tMid = (n + 0.5) / steps;
            const g = evaluatePulseGlow(tMid, arm, cometTime);
            if (g < 0.04) continue;
            const u0 = uStart + (n / steps) * uSpan;
            const u1 = uStart + ((n + 1) / steps) * uSpan;
            const r0 = profile.b * u0;
            const r1 = profile.b * u1;
            ctx2d.strokeStyle = `rgba(${pr}, ${pg}, ${pb}, ${(curPalette.pulseAlpha * g * introFade).toFixed(3)})`;
            ctx2d.lineWidth = 1 + SPIRAL_LOOK.pulseW * 0.55 * g;
            ctx2d.beginPath();
            ctx2d.moveTo(r0 * Math.cos(u0 + armAngle), -r0 * Math.sin(u0 + armAngle));
            ctx2d.lineTo(r1 * Math.cos(u1 + armAngle), -r1 * Math.sin(u1 + armAngle));
            ctx2d.stroke();
          }
        }
        ctx2d.restore();
      }

      // 3. Synchronize the 20 orbiting interactive component tiles in the exact same frame
      updateTiles(dt, effectiveSpin, waveR, waveT);
    };

    const tick = (now: number) => {
      if (!inView || document.hidden) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      renderFrame(dt);
      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (rafId || !inView || document.hidden) return;
      lastNow = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (!rafId) return;
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const inside = x >= -60 && x <= rect.width + 60 && y >= -60 && y <= rect.height + 60;
      pointerRef.current.x = x;
      pointerRef.current.y = y;
      pointerRef.current.active = inside;
      if (!inside && hoveredIndexRef.current !== -1 && focusedIndexRef.current < 0) {
        hoveredIndexRef.current = -1;
      }
      if (prefersReduced || rafId === 0) renderFrame(0.016);
    };

    const onPointerLeave = () => {
      pointerRef.current.active = false;
      if (focusedIndexRef.current < 0) hoveredIndexRef.current = -1;
      if (prefersReduced || rafId === 0) renderFrame(0.016);
    };

    repaintRef.current = () => {
      if (rafId === 0) renderFrame(0.016);
    };

    const onScrollPassive = () => {
      if (rafId === 0 && !prefersReduced) renderFrame(0.016);
    };

    rebuildGeometry();
    renderFrame(0.016);
    if (!prefersReduced) startLoop();

    const ro = new ResizeObserver(() => {
      rebuildGeometry();
      if (prefersReduced || rafId === 0) renderFrame(0.016);
    });
    ro.observe(container);
    if (anchorRef?.current) ro.observe(anchorRef.current);
    if (keepOutRefsRef.current) {
      for (const ref of keepOutRefsRef.current) {
        if (ref.current) ro.observe(ref.current);
      }
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !document.hidden) {
          if (prefersReduced) renderFrame(0.016);
          else startLoop();
        } else {
          stopLoop();
        }
      },
      { rootMargin: '400px 0px' },
    );
    io.observe(container);

    const onVisChange = () => {
      if (document.hidden) stopLoop();
      else if (inView && !prefersReduced) startLoop();
    };
    document.addEventListener('visibilitychange', onVisChange);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScrollPassive, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);

    return () => {
      repaintRef.current = null;
      stopLoop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScrollPassive);
      document.removeEventListener('pointerleave', onPointerLeave);
      if (gl) {
        if (armVbo) gl.deleteBuffer(armVbo);
        if (armIbo) gl.deleteBuffer(armIbo);
        if (tickVbo) gl.deleteBuffer(tickVbo);
        if (circVbo) gl.deleteBuffer(circVbo);
        if (ribbonProg) gl.deleteProgram(ribbonProg);
        if (lineProg) gl.deleteProgram(lineProg);
      }
    };
  }, [anchorRef]);

  // Trigger a single repaint in reduced-motion mode when theme changes
  useEffect(() => {
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReduced) return;
    window.dispatchEvent(new Event('resize'));
  }, [theme]);

  return (
    <div
      ref={containerRef}
      data-testid="hero-spiral-canvas"
      className="pointer-events-none absolute inset-y-0 right-0 left-0 overflow-hidden select-none lg:-right-[60px]"
    >
      {/* WebGL spiral tracks + radial ticks + construction circle + YIQ comets */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          maskImage:
            'linear-gradient(to bottom, black 0%, black 76%, rgba(0,0,0,0.45) 90%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, black 0%, black 76%, rgba(0,0,0,0.45) 90%, transparent 100%)',
        }}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {/* 40 Interactive Orbiting Component Icon Slots (cycling across all 20 unique components) */}
      <div
        aria-label="组件快速入口"
        className="pointer-events-none absolute inset-0 z-10"
      >
        {ORBIT_SLOT_RENDER_ITEMS.map(({ slotIdx, spec }) => {
          const tileStyle = {
            '--tile-rgb': `${spec.glowRgb[0]}, ${spec.glowRgb[1]}, ${spec.glowRgb[2]}`,
            opacity: 0,
            pointerEvents: 'none',
          } as CSSProperties;

          return (
            <a
              key={`${spec.id}-${slotIdx}`}
              ref={(el) => {
                tileElsRef.current[slotIdx] = el;
              }}
              href={`#${spec.route}`}
              aria-label={`${spec.badge} · ${spec.titleZh}（点击查看组件文档）`}
              data-testid={slotIdx < TILE_COUNT ? `orbit-tile-${spec.id}` : `orbit-tile-${spec.id}-${slotIdx}`}
              data-component={spec.id}
              data-hovered="false"
              style={tileStyle}
              className="clack-orbit-tile"
              onPointerEnter={() => {
                hoveredIndexRef.current = slotIdx;
                repaintRef.current?.();
              }}
              onPointerLeave={() => {
                if (hoveredIndexRef.current === slotIdx) {
                  hoveredIndexRef.current = -1;
                  repaintRef.current?.();
                }
              }}
              onFocus={() => {
                focusedIndexRef.current = slotIdx;
                hoveredIndexRef.current = slotIdx;
                repaintRef.current?.();
              }}
              onBlur={() => {
                if (focusedIndexRef.current === slotIdx) {
                  focusedIndexRef.current = -1;
                }
                if (hoveredIndexRef.current === slotIdx) {
                  hoveredIndexRef.current = -1;
                  repaintRef.current?.();
                }
              }}
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  hoveredIndexRef.current = -1;
                  onNavigate(spec.route);
                }
              }}
            >
              <span aria-hidden="true" className="clack-orbit-halo" />
              <span aria-hidden="true" className="clack-orbit-card-shell" />
              <span className="clack-orbit-icon-wrap block">
                <ComponentTileArtwork spec={spec} />
              </span>
            </a>
          );
        })}

        {/* Inverted ArtCraft-style HUD title badge positioned right below the frozen hovered tile */}
        <div
          ref={hudLabelRef}
          aria-hidden="true"
          data-testid="orbit-hud-label"
          data-visible="false"
          className="clack-orbit-hud-label"
        >
          <span ref={hudBadgeRef} className="font-bold" />
          <span className="opacity-40">·</span>
          <span ref={hudTitleRef} className="font-sans text-[11px] font-medium tracking-normal" />
          <span className="ml-0.5 text-[10px] opacity-60">↗</span>
        </div>
      </div>
    </div>
  );
}
