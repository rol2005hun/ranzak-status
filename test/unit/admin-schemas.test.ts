import { describe, it, expect } from 'vitest';

import {
  addUpdateSchema,
  createIncidentSchema,
  createMaintenanceSchema,
  editUpdateSchema,
  updateIncidentSchema,
  updateMaintenanceSchema
} from '../../server/utils/adminSchemas';
import { MONITORS } from '../../server/utils/monitors';

describe('MONITORS config', () => {
  it('has unique ids and valid groups and urls', () => {
    const ids = MONITORS.map((monitor) => monitor.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const monitor of MONITORS) {
      expect(monitor.url.startsWith('https://')).toBe(true);
      expect(['core', 'apps', 'archive']).toContain(monitor.group);
      expect(monitor.name.length).toBeGreaterThan(0);
      expect(monitor.description.length).toBeGreaterThan(0);
      expect(monitor.icon.startsWith('/') || monitor.icon.startsWith('ph:')).toBe(true);
    }
  });
});

describe('adminSchemas', () => {
  it('validates createIncidentSchema', () => {
    const valid = createIncidentSchema.safeParse({
      serviceId: MONITORS[0]?.id,
      title: 'Service outage',
      severity: 'outage',
      message: 'We are investigating the issue.'
    });
    expect(valid.success).toBe(true);

    const invalidService = createIncidentSchema.safeParse({
      serviceId: 'non-existent',
      title: 'Service outage',
      severity: 'outage',
      message: 'We are investigating the issue.'
    });
    expect(invalidService.success).toBe(false);

    const shortTitle = createIncidentSchema.safeParse({
      serviceId: MONITORS[0]?.id,
      title: 'ab',
      severity: 'degraded',
      message: 'Valid message'
    });
    expect(shortTitle.success).toBe(false);
  });

  it('validates updateIncidentSchema with partial fields', () => {
    expect(updateIncidentSchema.safeParse({ title: 'Updated title' }).success).toBe(true);
    expect(updateIncidentSchema.safeParse({ severity: 'degraded' }).success).toBe(true);
    expect(updateIncidentSchema.safeParse({ serviceId: MONITORS[0]?.id }).success).toBe(true);
    expect(updateIncidentSchema.safeParse({ title: 'x' }).success).toBe(false);
    expect(updateIncidentSchema.safeParse({ severity: 'invalid' }).success).toBe(false);
  });

  it('validates addUpdateSchema and editUpdateSchema', () => {
    const payload = { phase: 'monitoring', message: 'Issue looks stable now.' };
    expect(addUpdateSchema.safeParse(payload).success).toBe(true);
    expect(editUpdateSchema.safeParse(payload).success).toBe(true);
    expect(addUpdateSchema.safeParse({ phase: 'unknown', message: 'Valid text' }).success).toBe(
      false
    );
    expect(editUpdateSchema.safeParse({ phase: 'resolved', message: 'no' }).success).toBe(false);
  });

  it('validates createMaintenanceSchema and updateMaintenanceSchema window order', () => {
    const valid = {
      serviceId: MONITORS[0]?.id,
      title: 'Database upgrade',
      message: 'Short downtime expected.',
      startedAt: '2026-12-15T10:00:00.000Z',
      endsAt: '2026-12-15T12:00:00.000Z'
    };
    expect(createMaintenanceSchema.safeParse(valid).success).toBe(true);
    expect(updateMaintenanceSchema.safeParse(valid).success).toBe(true);

    const reversed = {
      ...valid,
      startedAt: '2026-12-15T14:00:00.000Z',
      endsAt: '2026-12-15T12:00:00.000Z'
    };
    expect(createMaintenanceSchema.safeParse(reversed).success).toBe(false);
    expect(updateMaintenanceSchema.safeParse(reversed).success).toBe(false);
  });
});
