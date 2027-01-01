import type { Place } from '../lib/places';
import { FiguresPlace } from './FiguresPlace';
import { MeetPlace } from './MeetPlace';
import { NamePlace } from './NamePlace';
import { ObjectPlace } from './ObjectPlace';
import { RoadPlace } from './RoadPlace';
import { VoicesPlace } from './VoicesPlace';
import { WordsPlace } from './WordsPlace';

export interface PlaceActions {
  /** The spot being told, or null. */
  spot: string | null;
  /** The orb was set down on a spot, or it was pressed. */
  onAsk: (key: string) => void;
  onOpen: (placeId: string) => void;
  /** A link out was followed. */
  /** With the ring that was followed. */
  onLeave: (ring: string) => void;
}

/** What stands in the light. Each kind draws one sort of thing; none of them is a card. */
export function PlaceView({ place, ...actions }: { place: Place } & PlaceActions) {
  switch (place.kind) {
    case 'object': return <ObjectPlace place={place} {...actions} />;
    case 'figures': return <FiguresPlace place={place} {...actions} />;
    case 'road': return <RoadPlace place={place} {...actions} />;
    case 'voices': return <VoicesPlace place={place} {...actions} />;
    case 'words': return <WordsPlace place={place} {...actions} />;
    case 'meet': return <MeetPlace place={place} {...actions} />;
    case 'name': return <NamePlace place={place} />;
  }
}

/** One place of a given kind. */
export type PlaceOf<K extends Place['kind']> = Extract<Place, { kind: K }>;
