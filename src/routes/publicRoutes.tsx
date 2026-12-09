import type { RouteObject } from 'react-router-dom';
import App from '@app/App';
import LandingPage from '@pages/landing/LandingPage';

export const publicRoutes: RouteObject[] = [
  {
    // App is the provider shell. LandingPage is the scroll intro and the landing (launch 1.6).
    element: <App />,
    children: [
      {
        index: true,
        element: <LandingPage />,
      },
    ],
  },
];
