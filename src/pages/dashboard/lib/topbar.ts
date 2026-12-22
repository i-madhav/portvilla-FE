import { createContext } from 'react';

/** The top bar's action area; `null` until the bar has mounted. */
export const TopbarSlotContext = createContext<HTMLElement | null>(null);
