/** Every word on the site about projects and experience lives here. */
export const name = 'Arsalan Jeelani';

export interface Project { id: 'networklens' | 'speedbump' | 'dua'; name: string; text: string; stack: string[] }
export const projects: Project[] = [
  {
    id: 'networklens', name: 'NetworkLens',
    text: 'A Chrome extension that records a page’s network activity, draws it as a timeline and points out what is slowing it down.',
    stack: ['TypeScript', 'React', 'Chrome DevTools Protocol', 'IndexedDB'],
  },
  {
    id: 'speedbump', name: 'SpeedBump',
    text: 'A backtesting engine that replays market history one day at a time to show what a trading strategy would have earned after fees and slippage.',
    stack: ['Python', 'FastAPI'],
  },
  {
    id: 'dua', name: 'One Dua Away',
    text: 'A mobile-first app for finding Islamic supplications by describing how you feel. It works offline too.',
    stack: ['React', 'TypeScript', 'Tailwind CSS', 'FastAPI', 'PostgreSQL'],
  },
];

export const experience = [
  { place: 'Waterloo Reality Labs', role: 'Software Developer', dates: 'Oct 2026 – Present', text: 'Real-time hand tracking and gesture recognition for VR.' },
  { place: 'Free Your Mind', role: 'Front End Developer', dates: 'Oct 2025 – Jun 2026', text: 'Responsive pages and about 150 articles for a WordPress site.' },
];
