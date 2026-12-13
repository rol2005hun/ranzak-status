import type { MonitorConfig } from '../../app/features/status/types/status.types';

export const MONITORS: MonitorConfig[] = [
  {
    id: 'ranzak',
    name: 'ranzak.dev',
    url: 'https://ranzak.dev',
    description: 'ranzak.dev',
    icon: '/ranzak.webp',
    group: 'core'
  },
  {
    id: 'kord',
    name: 'Kord',
    url: 'https://kord.ranzak.dev',
    description: 'kord.ranzak.dev',
    icon: '/ranzaKord.webp',
    group: 'core'
  },
  {
    id: 'konnect',
    name: 'Konnect',
    url: 'https://konnect.ranzak.dev',
    description: 'konnect.ranzak.dev',
    icon: '/ranzaKonnect.webp',
    group: 'core'
  },
  {
    id: 'kube',
    name: 'Kube',
    url: 'https://kube.ranzak.dev',
    description: 'kube.ranzak.dev',
    icon: '/ranzaKube.ico',
    group: 'core'
  },
  {
    id: 'sanovise',
    name: 'Sanovise',
    url: 'https://sanovise.ranzak.dev',
    description: 'sanovise.ranzak.dev',
    icon: '/sanovise.webp',
    group: 'apps'
  },
  {
    id: 'sanovise-app',
    name: 'Sanovise App',
    url: 'https://app.sanovise.ranzak.dev',
    description: 'app.sanovise.ranzak.dev',
    icon: '/sanovise.webp',
    group: 'apps'
  },
  {
    id: 'dreamlytics',
    name: 'Dreamlytics',
    url: 'https://dreamlytics.ranzak.dev',
    description: 'dreamlytics.ranzak.dev',
    icon: '/dreamlytics.svg',
    group: 'apps'
  },
  {
    id: 'monetraq',
    name: 'Monetraq',
    url: 'https://monetraq.ranzak.dev',
    description: 'monetraq.ranzak.dev',
    icon: '/monetraq.svg',
    group: 'apps'
  },
  {
    id: 'opnexus',
    name: 'OpNexus',
    url: 'https://opnexus.ranzak.dev',
    description: 'opnexus.ranzak.dev',
    icon: '/opnexus.webp',
    group: 'apps'
  },
  {
    id: 'nuxt-boilerplate',
    name: 'Nuxt Boilerplate',
    url: 'https://nuxt-boilerplate.ranzak.dev',
    description: 'nuxt-boilerplate.ranzak.dev',
    icon: 'ph:stack',
    group: 'apps'
  },
  {
    id: 'v2',
    name: 'ranzak.dev v2',
    url: 'https://v2.ranzak.dev',
    description: 'v2.ranzak.dev',
    icon: '/ranzak.webp',
    group: 'archive'
  },
  {
    id: 'v1',
    name: 'ranzak.dev v1',
    url: 'https://v1.ranzak.dev',
    description: 'v1.ranzak.dev',
    icon: '/ranzak.webp',
    group: 'archive'
  }
];

export const CHECK_INTERVAL_MS = 60_000;
export const REQUEST_TIMEOUT_MS = 10_000;
export const SLOW_THRESHOLD_MS = 3_000;
export const FAILURES_BEFORE_INCIDENT = 2;
export const RECENT_CHECKS_LIMIT = 60;
export const HISTORY_DAYS = 90;
export const RESOLVED_INCIDENT_DAYS = 90;
