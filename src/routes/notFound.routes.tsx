import type { RouteObject } from 'react-router-dom';
import { ButtonLink, StatusPage } from '@shared-components/ui';

/**
 * Any path no other route matches. `/:username` catches one segment, so this
 * is what a deeper unknown path (`/a/b`) reaches. Without it React Router
 * shows its own developer error screen.
 */
export const notFoundRoutes: RouteObject[] = [
  {
    path: '*',
    element: (
      <StatusPage
        title="Page not found"
        body="There is nothing at this address. Check the link, or start from the home page."
        action={<ButtonLink variant="primary" to="/">Go to Portvilla</ButtonLink>}
      />
    ),
  },
];
