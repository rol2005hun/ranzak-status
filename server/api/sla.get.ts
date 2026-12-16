import {
  buildSlaMonthlyReport,
  currentMonthKey,
  formatSlaReportCsv,
  isValidMonth
} from '~~/server/utils/slaReport';
import {
  readIncidents,
  readMaintenances,
  readMonitors,
  readRecords
} from '~~/server/utils/statusStore';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const month = typeof query.month === 'string' && query.month ? query.month : currentMonthKey();
  const format = typeof query.format === 'string' && query.format ? query.format : 'json';
  const download = query.download === '1' || query.download === 'true';

  if (!isValidMonth(month)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid month format (expected YYYY-MM)'
    });
  }
  if (format !== 'json' && format !== 'csv') {
    throw createError({ statusCode: 400, statusMessage: 'Invalid format (expected json or csv)' });
  }

  const monitors = await readMonitors();
  const monitorIds = monitors.map((monitor) => monitor.id);
  const [incidents, maintenances, records] = await Promise.all([
    readIncidents(),
    readMaintenances(),
    readRecords(monitorIds)
  ]);

  const report = buildSlaMonthlyReport(month, monitors, records, incidents, maintenances);

  if (format === 'csv') {
    setResponseHeader(event, 'content-type', 'text/csv; charset=utf-8');
    setResponseHeader(
      event,
      'content-disposition',
      `attachment; filename="sla-report-${month}.csv"`
    );
    return formatSlaReportCsv(report);
  }

  if (download) {
    setResponseHeader(
      event,
      'content-disposition',
      `attachment; filename="sla-report-${month}.json"`
    );
  }

  return report;
});
