/** Every project on the site is described here. The short paragraphs are in components/Views.tsx. */
export const name = 'Arsalan Jeelani';
export const github = 'https://github.com/ArAhJeelani';

export interface Project { id: 'networklens' | 'speedbump' | 'dua'; name: string; logo: string; tone: 'blue' | 'sage' | 'ochre'; text: string; stack: string[]; repo?: string }
export const projects: Project[] = [
  {
    id: 'networklens', name: 'NetworkLens', logo: 'networklens.png', tone: 'blue',
    text: 'A Chrome extension that records a page’s network activity, draws it as a timeline and points out what is slowing it down.',
    stack: ['TypeScript', 'React', 'Chrome DevTools Protocol', 'IndexedDB'],
  },
  {
    id: 'speedbump', name: 'SpeedBump', logo: 'speedbump.svg', tone: 'sage',
    text: 'A backtesting engine that replays market history a day at a time to show what a trading strategy would have earned after fees.',
    stack: ['Python', 'FastAPI'],
  },
  {
    id: 'dua', name: 'One Dua Away', logo: 'dua.webp', tone: 'ochre',
    text: 'A mobile-first app for finding Islamic supplications by describing how you feel. It works offline too.',
    stack: ['React', 'TypeScript', 'Tailwind CSS', 'FastAPI', 'PostgreSQL'],
  },
];
