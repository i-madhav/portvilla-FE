import { cssVars } from '@app/lib/ui/cssVars';

/** A place's name, as large as its length allows. */
export function PlaceTitle({ children, sole = false }: { children: string; /** With no picture beside it, it has the width to itself. */ sole?: boolean }) {
  return <h2 className="pv-place-title" data-sole={sole || undefined} style={cssVars({ '--pv-chars': Math.max(children.length, 4) })}>{children}</h2>;
}
