import type {
  AddIncidentUpdateInput,
  CreateIncidentInput,
  CreateMaintenanceInput,
  CreateMonitorInput,
  EditIncidentUpdateInput,
  Incident,
  Maintenance,
  MonitorConfig,
  UpdateIncidentInput,
  UpdateMaintenanceInput,
  UpdateMonitorInput
} from '../types/status.types';

const TOKEN_STORAGE_KEY = 'status-admin-token';

export function useStatusAdmin() {
  const token = useState<string>('status-admin-token', () => '');
  const isUnlocked = computed(() => token.value.length > 0);

  onMounted(() => {
    const saved = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (saved && !token.value) token.value = saved;
  });

  function headers(): Record<string, string> {
    return { authorization: `Bearer ${token.value}` };
  }

  async function unlock(candidate: string): Promise<void> {
    await $fetch('/api/admin/verify', {
      method: 'POST',
      headers: { authorization: `Bearer ${candidate}` }
    });
    token.value = candidate;
    sessionStorage.setItem(TOKEN_STORAGE_KEY, candidate);
  }

  function lock(): void {
    token.value = '';
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  }

  function createIncident(input: CreateIncidentInput): Promise<Incident> {
    return $fetch<Incident>('/api/admin/incidents', {
      method: 'POST',
      headers: headers(),
      body: input
    });
  }

  function updateIncident(id: string, input: UpdateIncidentInput): Promise<Incident> {
    return $fetch<Incident>(`/api/admin/incidents/${id}`, {
      method: 'PATCH',
      headers: headers(),
      body: input
    });
  }

  function addUpdate(id: string, input: AddIncidentUpdateInput): Promise<Incident> {
    return $fetch<Incident>(`/api/admin/incidents/${id}/updates`, {
      method: 'POST',
      headers: headers(),
      body: input
    });
  }

  function editUpdate(
    id: string,
    updateId: string,
    input: EditIncidentUpdateInput
  ): Promise<Incident> {
    return $fetch<Incident>(`/api/admin/incidents/${id}/updates/${updateId}`, {
      method: 'PATCH',
      headers: headers(),
      body: input
    });
  }

  function removeUpdate(id: string, updateId: string): Promise<Incident> {
    return $fetch<Incident>(`/api/admin/incidents/${id}/updates/${updateId}`, {
      method: 'DELETE',
      headers: headers()
    });
  }

  async function removeIncident(id: string): Promise<void> {
    await $fetch(`/api/admin/incidents/${id}`, { method: 'DELETE', headers: headers() });
  }

  function createMaintenance(input: CreateMaintenanceInput): Promise<Maintenance> {
    return $fetch<Maintenance>('/api/admin/maintenances', {
      method: 'POST',
      headers: headers(),
      body: input
    });
  }

  function updateMaintenance(id: string, input: UpdateMaintenanceInput): Promise<Maintenance> {
    return $fetch<Maintenance>(`/api/admin/maintenances/${id}`, {
      method: 'PATCH',
      headers: headers(),
      body: input
    });
  }

  async function removeMaintenance(id: string): Promise<void> {
    await $fetch(`/api/admin/maintenances/${id}`, { method: 'DELETE', headers: headers() });
  }

  async function runCheckNow(): Promise<void> {
    await $fetch('/api/admin/check', { method: 'POST', headers: headers() });
  }

  async function sendDiscordTest(): Promise<void> {
    await $fetch('/api/admin/discord-test', { method: 'POST', headers: headers() });
  }

  function fetchMonitors(): Promise<MonitorConfig[]> {
    return $fetch<MonitorConfig[]>('/api/admin/monitors', { headers: headers() });
  }

  function createMonitor(input: CreateMonitorInput): Promise<MonitorConfig> {
    return $fetch<MonitorConfig>('/api/admin/monitors', {
      method: 'POST',
      headers: headers(),
      body: input
    });
  }

  function updateMonitor(id: string, input: UpdateMonitorInput): Promise<MonitorConfig> {
    return $fetch<MonitorConfig>(`/api/admin/monitors/${id}`, {
      method: 'PATCH',
      headers: headers(),
      body: input
    });
  }

  async function removeMonitor(id: string): Promise<void> {
    await $fetch(`/api/admin/monitors/${id}`, { method: 'DELETE', headers: headers() });
  }

  async function uploadIcon(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await $fetch<{ url: string }>('/api/admin/upload-icon', {
      method: 'POST',
      headers: headers(),
      body: formData
    });
    return response.url;
  }

  return {
    isUnlocked,
    unlock,
    lock,
    createIncident,
    updateIncident,
    addUpdate,
    editUpdate,
    removeUpdate,
    removeIncident,
    createMaintenance,
    updateMaintenance,
    removeMaintenance,
    runCheckNow,
    sendDiscordTest,
    fetchMonitors,
    createMonitor,
    updateMonitor,
    removeMonitor,
    uploadIcon
  };
}
