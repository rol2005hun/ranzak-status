import type { MonitorConfig } from '../../app/features/status/types/status.types';

export const MONITORS: MonitorConfig[] = [
  {
    id: 'kord',
    name: 'Kord',
    url: 'https://kord.ranzak.dev',
    description: 'kord.ranzak.dev',
    icon: 'ph:compass-tool'
  },
  {
    id: 'konnect',
    name: 'Konnect',
    url: 'https://konnect.ranzak.dev',
    description: 'konnect.ranzak.dev',
    icon: 'ph:plugs-connected'
  },
  {
    id: 'kube',
    name: 'Kube',
    url: 'https://kube.ranzak.dev',
    description: 'kube.ranzak.dev',
    icon: 'ph:cube'
  }
];

export const CHECK_INTERVAL_MS = 60_000;
export const REQUEST_TIMEOUT_MS = 10_000;
export const SLOW_THRESHOLD_MS = 3_000;
export const FAILURES_BEFORE_INCIDENT = 2;
export const RECENT_CHECKS_LIMIT = 60;
export const HISTORY_DAYS = 90;
export const RESOLVED_INCIDENT_DAYS = 90;
