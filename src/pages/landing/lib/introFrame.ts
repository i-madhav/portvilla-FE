/*
 * The scroll intro as one pure function of progress p (0 → 1), ported from the
 * approved mockup (docs/plan/launch/phase-1/landing/mockup/Intro.dc.html).
 *
 * Every length is in FRAME units: a 16:9 window 1040 wide. The stage scales the
 * frame to cover the viewport, so multiply by its scale to get CSS pixels.
 * Everything moves on the vertical centre line (x = FRAME.cx), so the motion is
 * symmetric.
 */

export const FRAME = { w: 1040, h: 585, cx: 520 } as const;

/** Layer depths and vertical offsets, as the old three.js tunnel placed them. */
const LAYER_Z = [0, 1.0, 3.6, 3.0, 6.8, 8.4, 10.0];
const LAYER_Y = [0, -3, -2.5, -0.3, 0, 0, 0];
export const LAYER_COUNT = LAYER_Z.length;

/** Camera: starts at 18, pushes in by 8.6; a 60° field of view. */
const CAM_START = 18;
const CAM_PUSH = 8.6;
const VIEW_K = 2 * Math.tan(Math.PI / 6);

/** The orb: hidden behind the far ridge → just above centre, growing as it nears. Disc diameters. */
export const ORB = { y0: 390, y1: 262, d0: 70, d1: 170, d2: 250 } as const;
/** Where the hero's orb and headline settle, frame units: the orb's centre and disc, the headline's centre line. */
export interface HeroPlace {
  orbY: number;
  orbD: number;
  headY: number;
}
/** From here the orb is clear of the ridge and paints in front of every layer. */
export const ORB_FRONT_AT = 0.26;

/** The headline: box height at its 38-unit base size, hero centre line, hero scale. */
export const HEAD = { h: 78, y: 116, base: 38, end: 46.2 / 38 } as const;

/** The hero as the mockup laid it out on a 16:9 window; IntroStage refits it to other shapes. */
export const HERO: HeroPlace = { orbY: 262, orbD: 170, headY: HEAD.y };
/** Radius of the headline's half circle in depth around the orb. */
const SWING = 176;

/** Top of the hero's buttons, in frame units. */
export const ACTIONS_Y = 372;

export interface IntroFrame {
  /** Per scene layer, back to front: vertical shift (frame units), scale, opacity. */
  layers: { y: number; scale: number; opacity: number }[];
  /** The camera lifting to follow the orb (frame units). */
  tilt: number;
  orb: {
    y: number;
    /** Disc diameter in frame units. */
    d: number;
    /** In front of the hills, not behind the far ridge. */
    front: boolean;
    /** Risen far enough to wake from dormant. */
    awake: boolean;
  };
  /** 0 → 1 as the orb rises: drives the dawn layers. */
  rise: number;
  /** The scene's light, 0.3 before dawn → 1. */
  lit: number;
  /** Radius of the white core of light round the orb (frame units). */
  glow: number;
  /** Rotation of the rays, degrees. */
  rays: number;
  head: { y: number; scale: number; opacity: number };
  /** Hand-off 0 → 1: the valley shrinks into the hero panel. */
  frame: number;
  /** The landing's nav and hero buttons fading in. */
  land: number;
  /** The intro's own controls (Skip intro, the scroll hint) fading out. */
  intro: number;
  /** The header's ground turning from night to day. */
  day: number;
  /** The "scroll" hint, only at the very start. */
  hint: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (t: number) => 1 - (1 - t) ** 2;
const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function introFrame(p: number, hero: HeroPlace = HERO): IntroFrame {
  const seg = (a: number, b: number) => clamp((p - a) / (b - a), 0, 1);

  const cam = CAM_START - CAM_PUSH * ease(seg(0, 0.55));
  const tilt = 60 * smooth(seg(0.1, 0.5));
  const layers = LAYER_Z.map((z, i) => {
    const d = cam - z;
    if (d < 0.6) return { y: 0, scale: 1, opacity: 0 };
    return {
      y: -(LAYER_Y[i] / (VIEW_K * d)) * FRAME.h + tilt,
      scale: (CAM_START - z) / d,
      opacity: d < 1.6 ? d - 0.6 : 1,
    };
  });

  /* The orb rises straight up the centre line, comes toward you, then settles in the hero. */
  const rise = smooth(seg(0, 0.24));
  const near = smooth(seg(0.24, 0.55));
  const land = smooth(seg(0.74, 0.94));
  const orbY = mix(mix(ORB.y0, ORB.y1, rise), hero.orbY, land);
  const orbD = mix(mix(ORB.d0, ORB.d1, rise) + (ORB.d2 - ORB.d1) * near, hero.orbD, land);

  /* The headline: a half circle in depth. phi 0 = in front, below; π/2 = behind; π = in front, above. */
  const appear = smooth(seg(0.3, 0.38));
  const phi = Math.PI * smooth(seg(0.4, 0.6));
  const back = Math.sin(phi);

  return {
    layers,
    tilt,
    orb: { y: orbY, d: orbD, front: p >= ORB_FRONT_AT, awake: rise >= 0.7 },
    rise,
    lit: 0.3 + 0.7 * rise,
    glow: Math.max(orbD, 110) * 3.4,
    rays: p * 24,
    head: {
      y: mix(ORB.y1 + SWING * Math.cos(phi), hero.headY, land),
      scale: mix(1 - 0.35 * back, HEAD.end, land),
      opacity: appear * (1 - 0.45 * back),
    },
    frame: smooth(seg(0.66, 0.88)),
    land: smooth(seg(0.78, 0.95)),
    intro: 1 - smooth(seg(0.66, 0.8)),
    day: smooth(seg(0.14, 0.26)),
    hint: 1 - seg(0, 0.06),
  };
}
