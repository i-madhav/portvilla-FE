/*
 * The painted valley's seven layers and where a camera sees them. Shared by the
 * landing page's intro, which moves the camera on scroll, and the visitor page,
 * which lights the same place at night.
 */

/** Layer depths and vertical offsets, as the old three.js tunnel placed them. */
const LAYER_Z = [0, 1.0, 3.6, 3.0, 6.8, 8.4, 10.0];
const LAYER_Y = [0, -3, -2.5, -0.3, 0, 0, 0];

/** Recoloured scene layers, back to front. On the landing their paint order is in landing.css. */
export const LAYERS = LAYER_Z.map((_, i) => `/scene/l${i + 1}.webp`);

/** The camera's starting depth, where every layer is at scale 1; a 60° field of view. */
export const CAM_START = 18;
const VIEW_K = 2 * Math.tan(Math.PI / 6);

export interface LayerPlace {
  /** Vertical shift, as a share of the frame's height. */
  y: number;
  scale: number;
  /** 0 once the camera has passed the layer. */
  opacity: number;
}

/** Every layer as seen from depth `cam`, back to front. */
export function layersAt(cam: number): LayerPlace[] {
  return LAYER_Z.map((z, i) => {
    const d = cam - z;
    if (d < 0.6) return { y: 0, scale: 1, opacity: 0 };
    return { y: -(LAYER_Y[i] / (VIEW_K * d)), scale: (CAM_START - z) / d, opacity: d < 1.6 ? d - 0.6 : 1 };
  });
}
