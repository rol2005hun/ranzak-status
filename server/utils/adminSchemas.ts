import { z } from 'zod';

const serviceIdSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9-]+$/)
  .min(2)
  .max(40);

export const createIncidentSchema = z.object({
  serviceId: serviceIdSchema,
  title: z.string().trim().min(3).max(120),
  severity: z.enum(['degraded', 'outage']),
  message: z.string().trim().min(3).max(2000)
});

export const updateIncidentSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  severity: z.enum(['degraded', 'outage']).optional(),
  serviceId: serviceIdSchema.optional()
});

export const addUpdateSchema = z.object({
  phase: z.enum(['investigating', 'identified', 'monitoring', 'resolved']),
  message: z.string().trim().min(3).max(2000)
});

export const editUpdateSchema = addUpdateSchema;

export const createMaintenanceSchema = z
  .object({
    serviceId: serviceIdSchema,
    title: z.string().trim().min(3).max(120),
    message: z.string().trim().min(3).max(2000),
    startedAt: z.string().datetime({ offset: true }),
    endsAt: z.string().datetime({ offset: true })
  })
  .refine((data) => new Date(data.endsAt).getTime() > new Date(data.startedAt).getTime(), {
    message: 'endsAt must be after startedAt'
  });

export const updateMaintenanceSchema = createMaintenanceSchema;

const ICONIFY_PATTERN = /^[a-z0-9-]+:[a-z0-9-]+$/i;

function isValidMonitorIcon(value: string): boolean {
  if (ICONIFY_PATTERN.test(value)) return true;
  if (!value.startsWith('https://') && !value.startsWith('http://')) return false;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

export const createMonitorSchema = z.object({
  id: serviceIdSchema,
  name: z.string().trim().min(1).max(80),
  url: z
    .string()
    .trim()
    .url()
    .refine((value) => value.startsWith('https://') || value.startsWith('http://'), {
      message: 'URL must use http:// or https://'
    }),
  description: z.string().trim().min(1).max(120),
  icon: z.string().trim().refine(isValidMonitorIcon, {
    message: 'Icon must be an uploaded image URL or Iconify name (e.g. ph:stack)'
  }),
  group: z.enum(['core', 'apps', 'archive']),
  paused: z.boolean().optional(),
  slowThresholdMs: z.number().int().min(100).max(30_000).optional(),
  failuresBeforeIncident: z.number().int().min(1).max(20).optional()
});

export const updateMonitorSchema = createMonitorSchema.omit({ id: true }).partial();
