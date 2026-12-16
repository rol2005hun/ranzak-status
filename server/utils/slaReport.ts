import type {
  DailyStat,
  Incident,
  Maintenance,
  MonitorConfig,
  MonitorRecord,
  SlaMonthlyReport,
  SlaServiceReport
} from '~~/app/features/status/types/status.types';

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isValidMonth(month: string): boolean {
  return MONTH_PATTERN.test(month);
}

export function currentMonthKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 7);
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function calculateMttrMinutes(incidents: Incident[]): number | null {
  const durations = incidents
    .filter((item) => item.resolvedAt !== null)
    .map((item) => {
      const start = new Date(item.startedAt).getTime();
      const end = new Date(item.resolvedAt as string).getTime();
      return Math.max(0, Math.round((end - start) / 60_000));
    });
  if (durations.length === 0) return null;
  const sum = durations.reduce((acc, value) => acc + value, 0);
  return Math.round(sum / durations.length);
}

function buildServiceReport(
  month: string,
  monitor: MonitorConfig,
  record: MonitorRecord,
  incidents: Incident[],
  maintenances: Maintenance[]
): SlaServiceReport {
  const prefix = `${month}-`;
  const monthStats = Object.entries(record.daily)
    .filter(([date]) => date.startsWith(prefix))
    .map(([, stat]) => stat)
    .filter((stat): stat is DailyStat => stat !== undefined);

  const totalChecks = monthStats.reduce((sum, stat) => sum + stat.total, 0);
  const upChecks = monthStats.reduce((sum, stat) => sum + stat.up, 0);
  const slowChecks = monthStats.reduce((sum, stat) => sum + stat.slow, 0);
  const downChecks = monthStats.reduce((sum, stat) => sum + stat.down, 0);
  const uptimePercent =
    totalChecks > 0 ? roundTwo(((upChecks + slowChecks) / totalChecks) * 100) : null;

  const serviceIncidents = incidents.filter((item) => item.serviceId === monitor.id);
  const serviceMaintenances = maintenances.filter((item) => item.serviceId === monitor.id);

  return {
    id: monitor.id,
    name: monitor.name,
    group: monitor.group,
    url: monitor.url,
    uptimePercent,
    totalChecks,
    upChecks,
    slowChecks,
    downChecks,
    downtimeMinutes: downChecks,
    incidentCount: serviceIncidents.length,
    outageIncidents: serviceIncidents.filter((item) => item.severity === 'outage').length,
    degradedIncidents: serviceIncidents.filter((item) => item.severity === 'degraded').length,
    mttrMinutes: calculateMttrMinutes(serviceIncidents),
    maintenanceCount: serviceMaintenances.length
  };
}

export function buildSlaMonthlyReport(
  month: string,
  monitors: MonitorConfig[],
  records: Record<string, MonitorRecord>,
  incidents: Incident[],
  maintenances: Maintenance[],
  now: Date = new Date()
): SlaMonthlyReport {
  const prefix = `${month}-`;
  const monthIncidents = incidents
    .filter((item) => item.startedAt.startsWith(prefix))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const monthMaintenances = maintenances
    .filter((item) => item.startedAt.startsWith(prefix))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  const empty: MonitorRecord = {
    recent: [],
    daily: {},
    consecutiveFailures: 0,
    firstFailureAt: null
  };

  const services = monitors.map((monitor) =>
    buildServiceReport(
      month,
      monitor,
      records[monitor.id] ?? empty,
      monthIncidents,
      monthMaintenances
    )
  );

  const uptimes = services
    .map((service) => service.uptimePercent)
    .filter((value): value is number => value !== null);
  const overallUptimePercent =
    uptimes.length > 0
      ? roundTwo(uptimes.reduce((sum, value) => sum + value, 0) / uptimes.length)
      : null;

  return {
    month,
    generatedAt: now.toISOString(),
    overallUptimePercent,
    totalIncidents: monthIncidents.length,
    totalMaintenances: monthMaintenances.length,
    services,
    incidents: monthIncidents,
    maintenances: monthMaintenances
  };
}

function escapeCsvCell(value: string | number | null): string {
  if (value === null) return '';
  const text = String(value);
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function formatSlaReportCsv(report: SlaMonthlyReport): string {
  const headers = [
    'month',
    'service_id',
    'service_name',
    'group',
    'url',
    'uptime_percent',
    'total_checks',
    'up_checks',
    'slow_checks',
    'down_checks',
    'downtime_minutes',
    'incident_count',
    'outage_incidents',
    'degraded_incidents',
    'mttr_minutes',
    'maintenance_count'
  ];

  const rows = report.services.map((service) =>
    [
      report.month,
      service.id,
      service.name,
      service.group,
      service.url,
      service.uptimePercent,
      service.totalChecks,
      service.upChecks,
      service.slowChecks,
      service.downChecks,
      service.downtimeMinutes,
      service.incidentCount,
      service.outageIncidents,
      service.degradedIncidents,
      service.mttrMinutes,
      service.maintenanceCount
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}
