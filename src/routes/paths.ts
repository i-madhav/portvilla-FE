// Kept apart from the route tables: those import every page, and the pages
// import these paths. In one file that is a cycle, and a page reading a path
// while it loads finds it undefined.
export const ROUTES = {
  HOME: '/',
  NOT_FOUND: '*',
  LOGIN: '/login',
  SIGNUP: '/signup',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  VERIFY_EMAIL: '/verify-email',
  ONBOARDING: '/onboarding',
  DASHBOARD: '/dashboard',
  OVERVIEW: '/dashboard/overview',
  KNOWLEDGE: '/dashboard/knowledge',
  CONVERSATIONS: '/dashboard/conversations',
  QUESTIONS: '/dashboard/questions',
  AGENT: '/dashboard/agent',
  /** The owner's own page on its own, for the frame in Page preview. */
  OWN_PAGE: '/dashboard/page',
  /** Old address of the agent page; redirects to `AGENT` so bookmarks keep working. */
  CONFIGURATION: '/dashboard/configuration',
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];
