import { clamp01, smoothstep, type SpiralProfile } from './orbitalSpiral';

export interface KeepOutRect {
  /** Center X in container CSS pixels */
  cx: number;
  /** Center Y in container CSS pixels */
  cy: number;
  /** Half width in CSS pixels */
  halfW: number;
  /** Half height in CSS pixels */
  halfH: number;
}

export interface OrbitTileSlot {
  index: number;
  arm: number;
  slot: number;
  /** Default component tile index (0..componentCount-1) */
  componentIndex: number;
}

export const ORBIT_TILE_CONFIG = {
  /** Ambient conveyor journeys (birth -> outer exit) per minute */
  idleCyclesPerMin: 0.52,
  /** Conveyor journeys advanced per 1000px of vertical scroll (reversible on scroll up) */
  scrollScrubPer1kPx: 0.34,
  /** Extra spiral rotation (radians) per 1000px of scroll */
  scrollSpinRadPer1kPx: 0.42,
  /** Golden-ratio stagger across arms so tiles emerge organically rather than in rings */
  armJitter: 0.76,
  /** Organic floating wobble amplitude in px */
  wobbleAmpPx: 7,
  /** Floating wobble frequency in Hz */
  wobbleFreqHz: 0.24,
  /** Max desktop tile slots riding the 6 spiral arms (doubled for ArtCraft-like density) */
  desktopSlotCount: 40,
  /** Mobile tile slots riding the 3 spiral arms */
  mobileSlotCount: 20,
  /** Inner birth fade-in journey fraction (0 -> birthFadeEnd) */
  birthFadeEnd: 0.14,
  /** Inner birth blur-to-focus journey fraction (0 -> birthBlurEnd) */
  birthBlurEnd: 0.2,
  /** Outer exit blur-out start journey fraction */
  exitBlurStart: 0.78,
  /** Outer exit fade-out end journey fraction */
  exitFadeEnd: 0.98,
  /** Container viewport edge softness band in px (prevents harsh edge clipping) */
  edgeFadeBandPx: 84,
  /** Peak Gaussian blur radius in px at birth, keep-out boundary, and exit */
  maxBlurPx: 11,
  /** Minimum tile size factor at inner birth */
  innerCap: 0.56,
  /** Maximum fraction of nearest-neighbor gap a tile may occupy (collision-free) */
  density: 0.78,
  /** Keep-out clear margin around hero text & interactive terminal in px */
  keepPadPx: 12,
  /** Keep-out soft emergence band on desktop in px */
  keepBandPx: 56,
  /** Keep-out soft emergence band on mobile in px */
  keepBandMobPx: 18,
  /** Scale floor as a tile surfaces from a keep-out pocket */
  keepScale: 0.68,
  /** Cursor magnetic field radius in px */
  fieldPx: 300,
  /** Max magnetic pull displacement toward cursor in px */
  tugPx: 9,
  /** Time constant (s) for freezing the targeted hovered tile */
  holdTauSec: 0.14,
  /** Time constant (s) for slowing the rest of the spiral when a tile is held */
  restTauSec: 0.85,
  /** Extra wobble multiplier on surrounding tiles while one tile is held */
  holdWobbleMul: 1.18,
  /** Scale multiplier on hover card elevation */
  boostScale: 1.24,
  /** Gap in px between hovered tile bottom edge and HUD title badge */
  labelGapPx: 12,
  /** Intro reveal speed burst multiplier & ease duration */
  burstMul: 2.6,
  burstDurSec: 2.2,
  rollChunk: 0.1,
} as const;

/** Wraps any real number cleanly into [0, 1), supporting negative reverse scroll. */
export function wrap01(value: number): number {
  return ((value % 1) + 1) % 1;
}

/**
 * Builds evenly distributed round-robin slots across the active spiral arms
 * with golden-ratio paint/shuffle order and distinct component assignments.
 */
export function buildOrbitSlots(
  profile: SpiralProfile,
  componentCount: number,
): { slots: OrbitTileSlot[]; slotsPerArm: number } {
  const safeComp = Math.max(1, componentCount);
  const count = profile.mobile
    ? ORBIT_TILE_CONFIG.mobileSlotCount
    : ORBIT_TILE_CONFIG.desktopSlotCount;
  const slotsPerArm = Math.max(1, Math.ceil(count / profile.arms));

  const slots: OrbitTileSlot[] = Array.from({ length: count }, (_, index) => ({
    index,
    arm: index % profile.arms,
    slot: Math.floor(index / profile.arms),
    // Offset the second pass by 1 slot so duplicate icons always sit on the opposite
    // spiral arm (180° apart) rather than sharing the same side of the viewport.
    componentIndex: index < safeComp ? index : (index - 1) % safeComp,
  }));

  return { slots, slotsPerArm };
}

/**
 * Computes the screen-space position (CSS pixels inside the hero container)
 * of a point on an Archimedean spiral arm, matching `HeroSpiralCanvas`'s WebGL
 * vertex shader to the sub-pixel.
 */
export function spiralPointToScreen(
  u: number,
  armAngle: number,
  b: number,
  spinRad: number,
  centerX: number,
  centerY: number,
  wobbleX = 0,
  wobbleY = 0,
): { x: number; y: number } {
  const r = b * u;
  const angle = u + armAngle;
  const lx = r * Math.cos(angle) + wobbleX;
  const ly = r * Math.sin(angle) + wobbleY;

  const cs = Math.cos(spinRad);
  const sn = Math.sin(spinRad);
  const rx = lx * cs - ly * sn;
  const ry = lx * sn + ly * cs;

  return {
    x: centerX + rx,
    y: centerY - ry,
  };
}

/**
 * Computes the signed-distance visibility [0, 1] of a tile against one or more
 * keep-out pockets (e.g. hero title stack and live xterm.js terminal).
 * Returns 0 deep inside any pocket and smoothly ramps to 1 across `bandPx`.
 */
export function computeKeepOutVisibility(
  x: number,
  y: number,
  tileHalfSize: number,
  keepOuts: readonly KeepOutRect[],
  padPx: number,
  bandPx: number,
): number {
  let visibility = 1;
  const safeBand = Math.max(1, bandPx);

  for (const rect of keepOuts) {
    if (rect.halfW <= 0 || rect.halfH <= 0) continue;
    const dx = Math.abs(x - rect.cx) - rect.halfW - padPx - tileHalfSize;
    const dy = Math.abs(y - rect.cy) - rect.halfH - padPx - tileHalfSize;
    const sdf = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0);
    const factor = smoothstep(0, safeBand, sdf);
    if (factor < visibility) visibility = factor;
  }

  return visibility;
}

/**
 * Computes soft visibility [0, 1] near container edges so tiles gracefully blur
 * and dissolve out instead of clipping abruptly at hero boundaries.
 */
export function computeContainerEdgeVisibility(
  x: number,
  y: number,
  width: number,
  height: number,
  tileHalfSize: number,
  bandPx = ORBIT_TILE_CONFIG.edgeFadeBandPx,
): number {
  const safeBand = Math.max(1, bandPx);
  const distLeft = x - tileHalfSize * 0.45;
  const distRight = width - x - tileHalfSize * 0.45;
  const distTop = y - tileHalfSize * 0.45;
  const distBottom = height - y - tileHalfSize * 0.55;
  const minDist = Math.min(distLeft, distRight, distTop, distBottom);
  return smoothstep(-tileHalfSize * 0.5, safeBand, minDist);
}

export interface TileOptics {
  /** Final opacity [0, 1] */
  opacity: number;
  /** Final Gaussian blur radius in CSS px */
  blurPx: number;
  /** Emergence/exit scale multiplier [keepScale, 1] */
  scaleMul: number;
}

/**
 * Evaluates birth blur-in, outer exit blur-out, keep-out pocket emergence,
 * intro wave reveal, and hover focus-clear optics for a single orbiting tile.
 */
export function evaluateTileOptics(params: {
  /** Normalized journey progress along arm [0, 1] */
  journeyT: number;
  /** Intro radial reveal wave factor [0, 1] */
  waveVisibility: number;
  /** Keep-out pocket clearance factor [0, 1] */
  keepVisibility: number;
  /** Container edge proximity factor [0, 1] */
  edgeVisibility: number;
  /** Hover focus blend [0, 1] — clears blur immediately when hovered */
  hoverFocus: number;
}): TileOptics {
  const { journeyT, waveVisibility, keepVisibility, edgeVisibility, hoverFocus } = params;
  const cfg = ORBIT_TILE_CONFIG;

  const birthFade = clamp01(journeyT / cfg.birthFadeEnd);
  const birthSharp = smoothstep(0, cfg.birthBlurEnd, journeyT);

  const exitFade = 1 - smoothstep(cfg.exitBlurStart, cfg.exitFadeEnd, journeyT);
  const exitSharp = 1 - smoothstep(cfg.exitBlurStart - 0.04, cfg.exitFadeEnd, journeyT);

  const opacity = clamp01(birthFade * exitFade * waveVisibility * keepVisibility * edgeVisibility);

  const blurFactor = Math.max(
    1 - birthSharp,
    1 - exitSharp,
    1 - waveVisibility,
    1 - keepVisibility,
    1 - edgeVisibility,
  );
  const blurPx = cfg.maxBlurPx * clamp01(blurFactor) * (1 - clamp01(hoverFocus));

  const spatialScale = Math.min(keepVisibility, exitFade, edgeVisibility);
  const scaleMul = cfg.keepScale + (1 - cfg.keepScale) * clamp01(spatialScale);

  return { opacity, blurPx, scaleMul };
}

/**
 * Evaluates tile conveyor journey coordinate `o ∈ [0, 1)` for a slot given
 * combined idle + scroll progress `conveyorP` and per-slot hold offset.
 */
export function evaluateSlotJourney(
  slot: OrbitTileSlot,
  slotsPerArm: number,
  conveyorP: number,
  holdOffset: number,
  introRollOffset = 0,
): number {
  const base = (slot.slot + 0.5 + slot.arm * ORBIT_TILE_CONFIG.armJitter) / Math.max(1, slotsPerArm);
  return clamp01(wrap01(base + conveyorP + holdOffset) + introRollOffset);
}
