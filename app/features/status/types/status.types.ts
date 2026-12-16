export type ServiceStatus = 'operational' | 'degraded' | 'outage' | 'unknown';

export type CheckState = 'up' | 'slow' | 'down';

export type IncidentSeverity = 'degraded' | 'outage';

export type IncidentPhase = 'investigating' | 'identified' | 'monitoring' | 'resolved';

export type ServiceGroup = 'core' | 'apps' | 'archive';

export interface MonitorConfig {
  id: string;
  name: string;
  url: string;
  description: string;
  icon: string;
  group: ServiceGroup;
  paused?: boolean;
  slowThresholdMs?: number;
  failuresBeforeIncident?: number;
}

export interface CheckResult {
  timestamp: string;
  state: CheckState;
  statusCode: number | null;
  latencyMs: number | null;
  error: string | null;
}

export interface DailyStat {
  total: number;
  up: number;
  slow: number;
  down: number;
}

export interface MonitorRecord {
  recent: CheckResult[];
  daily: Record<string, DailyStat>;
  consecutiveFailures: number;
  firstFailureAt: string | null;
}

export interface IncidentUpdate {
  id: string;
  timestamp: string;
  phase: IncidentPhase;
  message: string;
}

export interface Incident {
  id: string;
  serviceId: string;
  title: string;
  severity: IncidentSeverity;
  startedAt: string;
  resolvedAt: string | null;
  automatic: boolean;
  updates: IncidentUpdate[];
}

export interface Maintenance {
  id: string;
  serviceId: string;
  title: string;
  message: string;
  startedAt: string;
  endsAt: string;
  createdAt: string;
}

export interface DayBar {
  date: string;
  status: ServiceStatus;
  uptime: number | null;
  downMinutes: number;
}

export interface ServiceSummary {
  id: string;
  name: string;
  url: string;
  description: string;
  icon: string;
  group: ServiceGroup;
  status: ServiceStatus;
  latencyMs: number | null;
  statusCode: number | null;
  lastError: string | null;
  avgLatencyMs: number | null;
  maxLatencyMs: number | null;
  uptime: number | null;
  uptime7: number | null;
  uptime30: number | null;
  totalChecks: number;
  trackedSince: string | null;
  lastIncidentAt: string | null;
  incidentCount: number;
  lastCheckedAt: string | null;
  latencySeries: number[];
  days: DayBar[];
  paused?: boolean;
  slowThresholdMs?: number;
  failuresBeforeIncident?: number;
}

export interface StatusSummaryStats {
  uptime: number | null;
  avgLatencyMs: number | null;
  incidentCount: number;
  activeCount: number;
  checkedServices: number;
}

export interface StatusPayload {
  overall: ServiceStatus;
  generatedAt: string;
  services: ServiceSummary[];
  incidents: Incident[];
  maintenances: Maintenance[];
  stats: StatusSummaryStats;
  checkIntervalSeconds: number;
}

export interface CreateIncidentInput {
  serviceId: string;
  title: string;
  severity: IncidentSeverity;
  message: string;
}

export interface UpdateIncidentInput {
  title?: string;
  severity?: IncidentSeverity;
  serviceId?: string;
}

export interface AddIncidentUpdateInput {
  phase: IncidentPhase;
  message: string;
}

export interface EditIncidentUpdateInput {
  phase: IncidentPhase;
  message: string;
}

export interface CreateMaintenanceInput {
  serviceId: string;
  title: string;
  message: string;
  startedAt: string;
  endsAt: string;
}

export interface UpdateMaintenanceInput {
  serviceId: string;
  title: string;
  message: string;
  startedAt: string;
  endsAt: string;
}

export interface SslInfo {
  valid: boolean;
  issuer: string | null;
  validTo: string;
  daysRemaining: number;
}

export interface LatencyPoint {
  timestamp: string;
  latencyMs: number | null;
  state: CheckState;
}

export interface ServiceDetailPayload {
  service: ServiceSummary;
  minLatencyMs: number | null;
  latencyPoints: LatencyPoint[];
  ssl: SslInfo | null;
  incidents: Incident[];
  maintenances: Maintenance[];
}

export type SlaExportFormat = 'json' | 'csv';

export interface SlaServiceReport {
  id: string;
  name: string;
  group: ServiceGroup;
  url: string;
  uptimePercent: number | null;
  totalChecks: number;
  upChecks: number;
  slowChecks: number;
  downChecks: number;
  downtimeMinutes: number;
  incidentCount: number;
  outageIncidents: number;
  degradedIncidents: number;
  mttrMinutes: number | null;
  maintenanceCount: number;
}

export interface SlaMonthlyReport {
  month: string;
  generatedAt: string;
  overallUptimePercent: number | null;
  totalIncidents: number;
  totalMaintenances: number;
  services: SlaServiceReport[];
  incidents: Incident[];
  maintenances: Maintenance[];
}

export type CommandPaletteGroup = 'services' | 'actions' | 'themes';

export interface CommandPaletteItem {
  id: string;
  group: CommandPaletteGroup;
  label: string;
  hint?: string;
  icon: string;
  keywords?: string;
  action: () => void | Promise<void>;
}

export interface CreateMonitorInput {
  id: string;
  name: string;
  url: string;
  description: string;
  icon: string;
  group: ServiceGroup;
  paused?: boolean;
  slowThresholdMs?: number;
  failuresBeforeIncident?: number;
}

export type UpdateMonitorInput = Partial<Omit<CreateMonitorInput, 'id'>>;

export interface IncidentTemplate {
  key: string;
  severity: IncidentSeverity;
}
