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
  title: z.string().trim().min(3).max(120)
});

export const addUpdateSchema = z.object({
  phase: z.enum(['investigating', 'identified', 'monitoring', 'resolved']),
  message: z.string().trim().min(3).max(2000)
});

export const editUpdateSchema = addUpdateSchema;
