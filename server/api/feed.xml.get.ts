import { buildStatusFeedXml } from '~~/server/utils/rssFeed';
import { readIncidents, readMaintenances, readMonitors } from '~~/server/utils/statusStore';

export default defineEventHandler(async (event) => {
  const [incidents, maintenances, monitors] = await Promise.all([
    readIncidents(),
    readMaintenances(),
    readMonitors()
  ]);
  const xml = buildStatusFeedXml(incidents, maintenances, monitors);

  setHeader(event, 'content-type', 'application/rss+xml; charset=utf-8');
  setHeader(event, 'cache-control', 'public, max-age=60, stale-while-revalidate=120');
  return xml;
});
