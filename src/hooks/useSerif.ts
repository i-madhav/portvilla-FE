import { useEffect } from 'react';

const SERIF_ID = 'pv-font-serif';
const SERIF_HREF = 'https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,300;6..72,400;6..72,500&display=swap';

/**
 * Loads Newsreader (`--pv-font-serif`) for a page that is set in it: the landing
 * and the visitor's page. Everyone else is spared the download.
 */
export function useSerif(): void {
  useEffect(() => {
    if (document.getElementById(SERIF_ID)) return;
    document.head.appendChild(Object.assign(document.createElement('link'), { id: SERIF_ID, rel: 'stylesheet', href: SERIF_HREF }));
  }, []);
}
