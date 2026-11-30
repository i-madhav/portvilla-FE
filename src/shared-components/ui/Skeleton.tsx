/** Width and height stay numeric because a skeleton is shaped like the specific
 *  content it stands in for. The corner is a design value, so it is a named
 *  shape backed by a radius token instead of a pixel number. */
export function Skeleton({ width, height = 12, shape = 'block' }: {
  width?: number | string;
  height?: number;
  shape?: 'block' | 'tile' | 'pill';
}) {
  return <span className={`pv-skel pv-skel-${shape}`} style={{ width: width ?? '100%', height }} />;
}
