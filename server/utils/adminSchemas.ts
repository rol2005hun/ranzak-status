import { z } from 'zod';

import { MONITORS } from '~~/server/utils/monitors';

const serviceIds = MONITORS.map((monitor) => monitor.id) as [string, ...string[]];

export const createIncidentSchema = z.object({
  serviceId: z.enum(serviceIds),
  title: z.string().trim().min(3).max(120),
  severity: z.enum(['degraded', 'outage']),
  message: z.string().trim().min(3).max(2000)
});

export const updateIncidentSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  severity: z.enum(['degraded', 'outage']).optional(),
  serviceId: z.enum(serviceIds).optional()
});

export const addUpdateSchema = z.object({
  phase: z.enum(['investigating', 'identified', 'monitoring', 'resolved']),
  message: z.string().trim().min(3).max(2000)
});

export const editUpdateSchema = addUpdateSchema;

export const createMaintenanceSchema = z
  .object({
    serviceId: z.enum(serviceIds),
    title: z.string().trim().min(3).max(120),
    message: z.string().trim().min(3).max(2000),
    startedAt: z.string().datetime({ offset: true }),
    endsAt: z.string().datetime({ offset: true })
  })
  .refine((data) => new Date(data.endsAt).getTime() > new Date(data.startedAt).getTime(), {
    message: 'endsAt must be after startedAt'
  });

export const updateMaintenanceSchema = createMaintenanceSchema;
