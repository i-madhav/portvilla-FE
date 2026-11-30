import { SlideTemplate, type Slide } from '@typings/slides';

/** A bundled image, so the image paths render without a CDN. */
const DEMO_IMAGE = '/assets/scene1_1-D7eS8Ahv.webp';

/** An individual's skills: name, category, proficiency, years. */
const SKILLS: [string, string, string | null, number][] = [
  ['TypeScript', 'Languages', 'expert', 8], ['Python', 'Languages', 'proficient', 6], ['Go', 'Languages', 'familiar', 2],
  ['SQL', 'Languages', 'proficient', 9], ['React', 'Frontend', 'expert', 7], ['CSS architecture', 'Frontend', 'expert', 10],
  ['Accessibility', 'Frontend', 'proficient', 5], ['Motion design', 'Frontend', 'proficient', 4], ['NestJS', 'Backend', 'expert', 5],
  ['MongoDB', 'Backend', 'proficient', 6], ['PostgreSQL', 'Backend', 'proficient', 7], ['Event queues', 'Backend', 'familiar', 3],
  ['LiveKit', 'Realtime', 'proficient', 2], ['WebRTC', 'Realtime', 'familiar', 2], ['WebSockets', 'Realtime', 'expert', 6],
  ['Docker', 'Delivery', 'proficient', 7], ['Cloud Run', 'Delivery', 'proficient', 3], ['GitHub Actions', 'Delivery', 'expert', 5],
  ['Terraform', 'Delivery', 'familiar', 1], ['Observability', 'Delivery', 'proficient', 4], ['Design systems', 'Frontend', 'expert', 6],
  ['Testing', 'Delivery', 'expert', 9], ['Mentoring', 'Delivery', null, 5], ['Technical writing', 'Delivery', 'proficient', 8],
  ['Public speaking', 'Delivery', 'familiar', 2], ['Rust', 'Languages', 'familiar', 1],
];

/** Portvilla's milestones, Appendix A dates: date, label, description, highlight. */
const MILESTONES: [string, string, string | null, boolean][] = [
  ['2026-05-30', 'Accounts and first profile endpoints', null, false],
  ['2026-06-02', 'One profile schema for every entity type', null, false],
  ['2026-06-04', 'A provider-agnostic LLM layer', null, false],
  ['2026-06-14', 'The LiveKit session lifecycle', 'The browser joins a room; a Python worker runs speech-to-text, the model and the voice.', true],
  ['2026-06-28', 'Docker packaging', null, false],
  ['2026-07-04', 'The onboarding revamp and the dashboard', null, false],
  ['2026-07-11', 'Continuous deployment to Cloud Run', null, false],
  ['2026-07-17', 'Résumé parsing with prefilled suggestions', null, false],
  ['2026-07-18', 'The public profile page', null, true],
  ['2026-08-23', 'The warm voice-first design system', null, false],
  ['2026-09-07', 'Agent stack configuration', null, false],
  ['2026-09-13', 'Presets and cost guards', null, false],
  ['2026-09-16', 'The owner’s slide preview', null, true],
];

/**
 * One payload per template for the `/demo/slides` specimen, so every
 * composition can be reviewed — and every transition walked — without a real
 * profile. The Portvilla facts come from `docs/plan/plan.md` Appendix A; the
 * offerings, testimonials, team, content and most metrics are illustrative,
 * because the demo profile honestly has none of those (plan §11), and so are
 * the contact slide's calendar and extra links (the pulse needs a primary
 * action). They are shaped to exercise each composition: a highlighted plan
 * with more features than the cap, metrics in two categories plus an
 * uncategorised one and one past the cap, a featured quote that is not first
 * in the payload, a member with more links than the cap.
 *
 * Capabilities appears twice: Portvilla's features in three category columns,
 * and an individual's skills — years, five categories, more than the cap — to
 * show the single grid, the count-up and "+N more".
 *
 * The gallery uses same-origin landing images, never external URLs (design
 * guide §11), plus one path that does not exist, to show the generated
 * fallback an image falls back to when it will not load.
 */
export const SLIDE_FIXTURES: Slide[] = [
  {
    slideId: 'identity',
    template: SlideTemplate.Identity,
    title: 'Portvilla',
    payload: {
      entityType: 'product',
      name: 'Portvilla',
      tagline: 'A portfolio that talks back — a voice agent that speaks for its owner.',
      bio: 'Visitors talk to an agent that represents the owner, answers questions about their work, and puts the matching slide on screen while it speaks.',
      about: null,
      primaryImage: null,
      coverImage: null,
      location: null,
      foundedOrBorn: '2026',
      industry: 'Developer tools',
      availability: 'Early access',
    },
  },
  {
    slideId: 'work:voiceag1',
    template: SlideTemplate.Work,
    title: 'The voice agent',
    payload: {
      key: 'voiceag1',
      type: 'product',
      name: 'The voice agent',
      tagline: 'It can only say what it has shown.',
      description: 'A LiveKit Agents worker runs speech-to-text, a language model and text-to-speech, and calls a show-slide tool before it describes anything.',
      url: 'https://portvilla.in',
      repoUrl: null,
      coverImage: null,
      screenshots: [
        { key: 'shot0001', url: DEMO_IMAGE, caption: 'The intro agent', hotspots: [{ key: 'hot00001', label: 'The orb', x: 36, y: 22, w: 28, h: 44 }] },
        { key: 'shot0002', url: DEMO_IMAGE, caption: 'Slides beside the voice', hotspots: [] },
        // Never uploaded: the tile and the hotspot view both fall back to art.
        { key: 'shot0003', url: '/assets/never-uploaded.webp', caption: 'A screenshot that failed to load', hotspots: [{ key: 'hot00002', label: 'A region on a missing image', x: 10, y: 10, w: 20, h: 20 }] },
        { key: null, url: DEMO_IMAGE, caption: 'Saved before keys existed', hotspots: [] },
        { key: 'shot0005', url: DEMO_IMAGE, caption: 'Past the strip’s cap', hotspots: [] },
      ],
      technologies: ['LiveKit', 'Python', 'NestJS', 'React'],
      tags: [],
      status: 'active',
      highlights: ['Slides travel over the data channel, payload inline', 'Walks a story one stage per turn'],
      featured: true,
      codeSnippets: [],
      date: '2026-06-14',
      stageCount: 3,
    },
  },
  {
    slideId: 'work:voiceag1:stage:stage002',
    template: SlideTemplate.WorkStage,
    title: 'The voice agent — Cost guards',
    payload: {
      key: 'stage002',
      workKey: 'voiceag1',
      workName: 'The voice agent',
      label: 'Cost guards',
      status: 'completed',
      date: '2026-09-13',
      endDate: null,
      highlights: ['120 voice minutes a month by default', 'Wraps up at nine minutes, ends at ten'],
      position: 2,
      total: 3,
    },
  },
  {
    slideId: 'capabilities',
    template: SlideTemplate.Capabilities,
    title: 'Capabilities',
    payload: {
      items: [
        { key: 'cap00001', name: 'Voice conversation', description: null, icon: null, category: 'Agent', proficiency: 'expert', yearsOfExperience: null },
        { key: 'cap00002', name: 'Derived slide catalog', description: null, icon: null, category: 'Agent', proficiency: 'expert', yearsOfExperience: null },
        { key: 'cap00005', name: 'Story walk-through', description: null, icon: null, category: 'Agent', proficiency: 'proficient', yearsOfExperience: null },
        { key: 'cap00003', name: 'Résumé to suggestions', description: null, icon: null, category: 'Onboarding', proficiency: 'proficient', yearsOfExperience: null },
        { key: 'cap00006', name: 'One-time-code sign-up', description: null, icon: null, category: 'Onboarding', proficiency: 'expert', yearsOfExperience: null },
        { key: 'cap00004', name: 'Agent stack presets', description: null, icon: null, category: 'Owner controls', proficiency: 'proficient', yearsOfExperience: null },
        { key: 'cap00007', name: 'Voice-minute budget', description: null, icon: null, category: 'Owner controls', proficiency: 'familiar', yearsOfExperience: null },
        { key: 'cap00008', name: 'Protected profiles', description: null, icon: null, category: 'Owner controls', proficiency: null, yearsOfExperience: null },
      ],
    },
  },
  {
    slideId: 'capabilities:individual',
    template: SlideTemplate.Capabilities,
    title: 'Capabilities — an individual',
    payload: {
      items: SKILLS.map(([name, category, proficiency, yearsOfExperience], index) => ({
        key: `skill${String(index).padStart(3, '0')}`,
        name,
        description: null,
        icon: null,
        category,
        proficiency,
        yearsOfExperience,
      })),
    },
  },
  {
    slideId: 'timeline',
    template: SlideTemplate.Timeline,
    title: 'Timeline',
    payload: {
      items: MILESTONES.map(([date, label, description, highlight], index) => ({
        key: `tl${String(index).padStart(6, '0')}`,
        category: 'milestone',
        date,
        endDate: null,
        label,
        organization: null,
        organizationLogoUrl: null,
        description,
        highlight,
        url: null,
      })),
    },
  },
  {
    slideId: 'offerings',
    template: SlideTemplate.Offerings,
    title: 'Offerings',
    payload: {
      items: [
        { key: 'off00001', name: 'Starter', description: 'One profile and a voice agent that speaks for it.', icon: null, price: 'Free', features: ['120 voice minutes a month', 'Public or password-protected', 'Eleven knowledge sections'], highlighted: false, tags: [], cta: null },
        { key: 'off00002', name: 'Pro', description: 'For people whose portfolio is how they get hired.', icon: null, price: '$19/mo', features: ['1,000 voice minutes a month', 'Your own voice and language', 'Transcripts of every visit', 'Custom domain', 'Slide deck generation', 'Priority support'], highlighted: true, tags: ['popular'], cta: { label: 'Start a trial', url: 'https://portvilla.in' } },
        { key: 'off00003', name: 'Team', description: 'Profiles for a whole team, managed in one place.', icon: null, price: '$49/mo', features: ['Shared presets', 'Five profiles', 'Transcripts'], highlighted: false, tags: [], cta: null },
      ],
    },
  },
  {
    slideId: 'metrics',
    template: SlideTemplate.Metrics,
    title: 'By the numbers',
    payload: {
      items: [
        { key: 'met00001', value: '11', label: 'Knowledge sections', description: 'Everything an agent can speak to.', icon: null, category: 'Product' },
        { key: 'met00002', value: '120', label: 'Voice minutes a month', description: 'The default budget for one profile.', icon: null, category: 'Cost guards' },
        { key: 'met00003', value: '99.9%', label: 'Illustrative uptime', description: null, icon: null, category: 'Product' },
        { key: 'met00004', value: '5 MB', label: 'Résumé upload limit', description: null, icon: null, category: 'Cost guards' },
        { key: 'met00005', value: '1,200+', label: 'Illustrative visits', description: null, icon: null, category: 'Product' },
        { key: 'met00006', value: 'Worldwide', label: 'Where visitors come from', description: 'A value with no number is shown as written.', icon: null, category: null },
        { key: 'met00007', value: '3', label: 'Past the cap', description: null, icon: null, category: null },
      ],
    },
  },
  {
    slideId: 'testimonials',
    template: SlideTemplate.Testimonials,
    title: 'What people say',
    payload: {
      items: [
        { key: 'tst00002', text: 'Visitors stayed longer on my profile in a week than they had in a year.', author: 'Priya Natarajan', role: 'Product designer', organization: null, avatarUrl: null, relationship: 'user', featured: false },
        { key: 'tst00001', text: 'I asked it about the checkout rewrite and it pulled up the exact story, stage by stage, and then answered my follow-up about the migration without missing a beat.', author: 'Sam Rivera', role: 'Engineering manager', organization: 'Northwind', avatarUrl: null, relationship: 'colleague', featured: true },
        { key: 'tst00003', text: 'It is the first portfolio I have seen that answers the question I actually had.', author: 'Jordan Okafor', role: 'Recruiter', organization: null, avatarUrl: null, relationship: 'client', featured: false },
      ],
    },
  },
  {
    slideId: 'team',
    template: SlideTemplate.Team,
    title: 'The team',
    payload: {
      items: [
        { key: 'team0001', name: 'Ada Lovelace', role: 'Engineering', bio: null, avatarUrl: null, links: [{ platform: 'github', url: 'https://github.com' }, { platform: 'website', url: 'https://portvilla.in' }] },
        { key: 'team0002', name: 'Grace Hopper', role: 'Design', bio: null, avatarUrl: null, links: [{ platform: 'linkedin', url: 'https://linkedin.com' }] },
        { key: 'team0003', name: 'Alan Turing', role: 'Research', bio: null, avatarUrl: null, links: [] },
        { key: 'team0004', name: 'Katherine Johnson', role: 'Voice and audio', bio: null, avatarUrl: null, links: [{ platform: 'x', url: 'https://x.com' }, { platform: 'github', url: 'https://github.com' }, { platform: 'website', url: 'https://portvilla.in' }, { platform: 'youtube', url: 'https://youtube.com' }] },
        { key: 'team0005', name: 'Hedy Lamarr', role: 'Realtime', bio: null, avatarUrl: null, links: [] },
      ],
    },
  },
  {
    slideId: 'content',
    template: SlideTemplate.Content,
    title: 'Writing and talks',
    payload: {
      items: [
        { key: 'cnt00001', type: 'blog', title: 'Slides are derived, never authored', url: 'https://portvilla.in', description: null, thumbnailUrl: null, date: '2026-08-29', tags: ['architecture', 'narrative'], featured: true },
        { key: 'cnt00002', type: 'talk', title: 'A portfolio that talks back', url: 'https://portvilla.in', description: null, thumbnailUrl: null, date: '2026-07-18', tags: ['voice'], featured: false },
        { key: 'cnt00003', type: 'podcast', title: 'Latency budgets for voice agents', url: 'https://portvilla.in', description: null, thumbnailUrl: null, date: '2026-06-14', tags: ['livekit', 'realtime', 'audio', 'latency'], featured: false },
        { key: 'cnt00004', type: 'video', title: 'Motion without media: designing slides with no images', url: 'https://portvilla.in', description: null, thumbnailUrl: null, date: null, tags: [], featured: false },
      ],
    },
  },
  {
    slideId: 'media',
    template: SlideTemplate.Media,
    title: 'Gallery',
    payload: {
      items: [
        { key: 'med00001', url: DEMO_IMAGE, caption: 'The intro agent', category: null },
        { key: 'med00002', url: '/assets/scene1_3-DvxzVzdZ.webp', caption: null, category: null },
        { key: 'med00003', url: '/assets/does-not-exist.webp', caption: 'A missing image falls back to art', category: null },
        { key: 'med00004', url: '/assets/scene1_5-vIcvqbzi.webp', caption: 'Landing, scene five', category: null },
        { key: 'med00005', url: '/assets/scene1_6-CHlc-8aL.webp', caption: null, category: null },
        { key: 'med00006', url: '/assets/scene1_7-BXbFlz1e.webp', caption: null, category: null },
        { key: 'med00007', url: '/assets/scene1_2-BczT2acV.webp', caption: null, category: null },
      ],
    },
  },
  {
    slideId: 'contact',
    template: SlideTemplate.Contact,
    title: 'Get in touch',
    payload: {
      links: [
        { platform: 'website', url: 'https://portvilla.in', label: 'portvilla.in' },
        { platform: 'github', url: 'https://github.com/portvilla', label: null },
        { platform: 'linkedin', url: 'https://www.linkedin.com/company/portvilla', label: 'Portvilla on LinkedIn' },
        { platform: 'email', url: 'mailto:hello@portvilla.in', label: 'hello@portvilla.in' },
      ],
      calendarUrl: 'https://portvilla.in/book',
    },
  },
];

/**
 * The pointing specimen (plan §15): one entry per kind of focus target, on
 * the fixtures above. Stepping between two targets on the same slide must
 * change the focus without a crossfade.
 */
export const FOCUS_FIXTURES: { label: string; slideId: string; focusKey: string | null }[] = [
  { label: 'Capabilities — nothing lit', slideId: 'capabilities', focusKey: null },
  { label: 'Capability', slideId: 'capabilities', focusKey: 'cap00005' },
  { label: 'Another capability', slideId: 'capabilities', focusKey: 'cap00007' },
  { label: 'Timeline entry', slideId: 'timeline', focusKey: 'tl000003' },
  { label: 'Screenshot', slideId: 'work:voiceag1', focusKey: 'shot0002' },
  { label: 'Hotspot', slideId: 'work:voiceag1', focusKey: 'shot0001.hot00001' },
  { label: 'Hotspot, broken image', slideId: 'work:voiceag1', focusKey: 'shot0003.hot00002' },
  { label: 'Unknown key', slideId: 'work:voiceag1', focusKey: 'nothing1' },
];
