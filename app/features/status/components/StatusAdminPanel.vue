<script setup lang="ts">
import type {
  Incident,
  IncidentPhase,
  IncidentSeverity,
  IncidentTemplate,
  IncidentUpdate,
  Maintenance,
  ServiceSummary
} from '../types/status.types';

interface Props {
  services: ServiceSummary[];
  incidents: Incident[];
  maintenances: Maintenance[];
  loading?: boolean;
}

interface PendingConfirm {
  title: string;
  message: string;
  action: () => Promise<void>;
}

const props = withDefaults(defineProps<Props>(), { loading: false });
const emit = defineEmits<{ changed: [] }>();

const { t } = useI18n();
const toast = useToast();
const admin = useStatusAdmin();
const { formatDateTime } = useStatusFormat();

const tokenInput = ref('');
const unlockError = ref('');
const isBusy = ref(false);

const confirmOpen = ref(false);
const pendingConfirm = ref<PendingConfirm | null>(null);

const draft = reactive({
  serviceId: '',
  severity: 'outage' as IncidentSeverity,
  title: '',
  message: ''
});

function localDateTimeOffset(hoursFromNow: number): string {
  const date = new Date(Date.now() + hoursFromNow * 3_600_000);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function isoToLocalInput(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const maintenanceDraft = reactive({
  serviceId: '',
  title: '',
  message: '',
  startedAt: localDateTimeOffset(1),
  endsAt: localDateTimeOffset(3)
});

const updateDrafts = reactive<Record<string, { phase: IncidentPhase; message: string }>>({});

const editingIncidentId = ref<string | null>(null);
const editIncidentDraft = reactive({
  serviceId: '',
  severity: 'outage' as IncidentSeverity,
  title: ''
});

const editingUpdateKey = ref<string | null>(null);
const editUpdateDraft = reactive<{ phase: IncidentPhase; message: string }>({
  phase: 'investigating',
  message: ''
});

const editingMaintenanceId = ref<string | null>(null);
const editMaintenanceDraft = reactive({
  serviceId: '',
  title: '',
  message: '',
  startedAt: '',
  endsAt: ''
});

const serviceOptions = computed(() =>
  props.services.map((service) => ({ label: service.name, value: service.id }))
);

const severityOptions = computed(() =>
  (['outage', 'degraded'] as const).map((value) => ({
    label: t(`status.incidents.severity.${value}`),
    value
  }))
);

const phaseOptions = computed(() =>
  (['investigating', 'identified', 'monitoring', 'resolved'] as const).map((value) => ({
    label: t(`status.incidents.phase.${value}`),
    value
  }))
);

watch(
  () => props.services,
  (services) => {
    if (!draft.serviceId && services[0]) draft.serviceId = services[0].id;
    if (!maintenanceDraft.serviceId && services[0]) maintenanceDraft.serviceId = services[0].id;
  },
  { immediate: true }
);

const INCIDENT_TEMPLATES: IncidentTemplate[] = [
  { key: 'cloudflare530', severity: 'outage' },
  { key: 'highLatency', severity: 'degraded' },
  { key: 'dbMaintenance', severity: 'degraded' },
  { key: 'sslRenewal', severity: 'degraded' }
];

function applyIncidentTemplate(template: IncidentTemplate): void {
  draft.severity = template.severity;
  draft.title = t(`status.templates.${template.key}.title`);
  draft.message = t(`status.templates.${template.key}.message`);
}

function updateDraftFor(id: string): { phase: IncidentPhase; message: string } {
  return (updateDrafts[id] ??= { phase: 'monitoring', message: '' });
}

function updateKey(incidentId: string, updateId: string): string {
  return `${incidentId}:${updateId}`;
}

function sortedUpdates(incident: Incident): IncidentUpdate[] {
  return [...incident.updates].reverse();
}

function serviceName(id: string): string {
  return props.services.find((service) => service.id === id)?.name ?? id;
}

function askConfirm(title: string, message: string, action: () => Promise<void>): void {
  pendingConfirm.value = { title, message, action };
  confirmOpen.value = true;
}

async function runConfirmed(): Promise<void> {
  const current = pendingConfirm.value;
  confirmOpen.value = false;
  pendingConfirm.value = null;
  if (current) await current.action();
}

function startEditIncident(incident: Incident): void {
  editingIncidentId.value = incident.id;
  editIncidentDraft.serviceId = incident.serviceId;
  editIncidentDraft.severity = incident.severity;
  editIncidentDraft.title = incident.title;
}

function cancelEditIncident(): void {
  editingIncidentId.value = null;
  editIncidentDraft.title = '';
}

function startEditUpdate(incidentId: string, update: IncidentUpdate): void {
  editingUpdateKey.value = updateKey(incidentId, update.id);
  editUpdateDraft.phase = update.phase;
  editUpdateDraft.message = update.message;
}

function cancelEditUpdate(): void {
  editingUpdateKey.value = null;
  editUpdateDraft.message = '';
}

function startEditMaintenance(item: Maintenance): void {
  editingMaintenanceId.value = item.id;
  editMaintenanceDraft.serviceId = item.serviceId;
  editMaintenanceDraft.title = item.title;
  editMaintenanceDraft.message = item.message;
  editMaintenanceDraft.startedAt = isoToLocalInput(item.startedAt);
  editMaintenanceDraft.endsAt = isoToLocalInput(item.endsAt);
}

function cancelEditMaintenance(): void {
  editingMaintenanceId.value = null;
}

async function guarded(action: () => Promise<void>): Promise<void> {
  isBusy.value = true;
  try {
    await action();
    emit('changed');
  } catch {
    toast.danger(t('status.admin.failed'));
  } finally {
    isBusy.value = false;
  }
}

async function submitToken(): Promise<void> {
  unlockError.value = '';
  isBusy.value = true;
  try {
    await admin.unlock(tokenInput.value.trim());
    tokenInput.value = '';
  } catch (error: unknown) {
    const code = (error as { statusCode?: number }).statusCode;
    unlockError.value = t(
      code === 503 ? 'status.admin.notConfigured' : 'status.admin.invalidToken'
    );
  } finally {
    isBusy.value = false;
  }
}

function submitIncident(): Promise<void> {
  return guarded(async () => {
    await admin.createIncident({
      serviceId: draft.serviceId,
      severity: draft.severity,
      title: draft.title,
      message: draft.message
    });
    draft.title = '';
    draft.message = '';
    toast.success(t('status.admin.created'));
  });
}

function submitIncidentEdit(id: string): Promise<void> {
  return guarded(async () => {
    await admin.updateIncident(id, {
      serviceId: editIncidentDraft.serviceId,
      severity: editIncidentDraft.severity,
      title: editIncidentDraft.title
    });
    cancelEditIncident();
    toast.success(t('status.admin.titleUpdated'));
  });
}

function submitUpdate(id: string): Promise<void> {
  return guarded(async () => {
    const form = updateDraftFor(id);
    await admin.addUpdate(id, { phase: form.phase, message: form.message });
    form.message = '';
    toast.success(t('status.admin.updatePosted'));
  });
}

function submitUpdateEdit(incidentId: string, updateId: string): Promise<void> {
  return guarded(async () => {
    await admin.editUpdate(incidentId, updateId, {
      phase: editUpdateDraft.phase,
      message: editUpdateDraft.message
    });
    cancelEditUpdate();
    toast.success(t('status.admin.updateEdited'));
  });
}

function confirmRemoveUpdate(incidentId: string, updateId: string): void {
  askConfirm(t('status.admin.confirmTitle'), t('status.admin.confirmDeleteUpdate'), () =>
    guarded(async () => {
      await admin.removeUpdate(incidentId, updateId);
      toast.success(t('status.admin.updateDeleted'));
    })
  );
}

function confirmRemoveIncident(id: string): void {
  askConfirm(t('status.admin.confirmTitle'), t('status.admin.confirmDelete'), () =>
    guarded(async () => {
      await admin.removeIncident(id);
      toast.success(t('status.admin.deleted'));
    })
  );
}

function submitMaintenance(): Promise<void> {
  return guarded(async () => {
    await admin.createMaintenance({
      serviceId: maintenanceDraft.serviceId,
      title: maintenanceDraft.title,
      message: maintenanceDraft.message,
      startedAt: new Date(maintenanceDraft.startedAt).toISOString(),
      endsAt: new Date(maintenanceDraft.endsAt).toISOString()
    });
    maintenanceDraft.title = '';
    maintenanceDraft.message = '';
    toast.success(t('status.maintenance.created'));
  });
}

function submitMaintenanceEdit(id: string): Promise<void> {
  return guarded(async () => {
    await admin.updateMaintenance(id, {
      serviceId: editMaintenanceDraft.serviceId,
      title: editMaintenanceDraft.title,
      message: editMaintenanceDraft.message,
      startedAt: new Date(editMaintenanceDraft.startedAt).toISOString(),
      endsAt: new Date(editMaintenanceDraft.endsAt).toISOString()
    });
    cancelEditMaintenance();
    toast.success(t('status.maintenance.updated'));
  });
}

function confirmRemoveMaintenance(id: string): void {
  askConfirm(t('status.admin.confirmTitle'), t('status.maintenance.confirmDelete'), () =>
    guarded(async () => {
      await admin.removeMaintenance(id);
      toast.success(t('status.maintenance.deleted'));
    })
  );
}

function triggerCheckNow(): Promise<void> {
  return guarded(async () => {
    await admin.runCheckNow();
    toast.success(t('status.admin.checkDone'));
  });
}

async function triggerDiscordTest(): Promise<void> {
  isBusy.value = true;
  try {
    await admin.sendDiscordTest();
    toast.success(t('status.admin.discordTestSent'));
  } catch (error: unknown) {
    const code = (error as { statusCode?: number }).statusCode;
    toast.danger(t(code === 503 ? 'status.admin.discordNotConfigured' : 'status.admin.failed'));
  } finally {
    isBusy.value = false;
  }
}
</script>

<template>
  <div class="admin">
    <ClientOnly>
      <template #fallback>
        <div class="admin__card admin__lock" aria-busy="true">
          <AppSkeleton variant="circle" width="3rem" height="3rem" />
          <AppSkeleton variant="text" width="min(19rem, 80%)" height="1rem" />
          <div class="admin__lock-sk-field">
            <AppSkeleton variant="text" width="5.5rem" height="0.8rem" />
            <AppSkeleton width="100%" height="2.5rem" radius="md" />
          </div>
          <AppSkeleton width="6.5rem" height="2.5rem" radius="md" />
        </div>
      </template>

      <form
        v-if="!admin.isUnlocked.value"
        class="admin__card admin__lock"
        @submit.prevent="submitToken">
        <span class="admin__lock-icon" aria-hidden="true">
          <AppIcon name="ph:shield-check-bold" size="1.75rem" />
        </span>
        <p class="admin__lock-hint">{{ $t('status.admin.lockHint') }}</p>
        <label class="admin__label" for="admin-token">{{ $t('status.admin.tokenLabel') }}</label>
        <AppInput
          id="admin-token"
          v-model="tokenInput"
          type="password"
          :placeholder="$t('status.admin.tokenPlaceholder')"
          :error="unlockError || undefined" />
        <AppButton type="submit" :loading="isBusy" :disabled="tokenInput.length === 0">
          <AppIcon name="ph:lock-key-open" />
          {{ $t('status.admin.signIn') }}
        </AppButton>
      </form>

      <template v-else>
        <div class="admin__bar">
          <div class="admin__bar-actions">
            <AppButton variant="secondary" size="sm" :loading="isBusy" @click="triggerCheckNow">
              <AppIcon name="ph:arrows-clockwise" />
              {{ $t('status.admin.checkNow') }}
            </AppButton>
            <AppButton variant="secondary" size="sm" :loading="isBusy" @click="triggerDiscordTest">
              <AppIcon name="ph:bell-ringing" />
              {{ $t('status.admin.discordTest') }}
            </AppButton>
          </div>
          <AppButton variant="ghost" @click="admin.lock">
            <AppIcon name="ph:lock-key" />
            {{ $t('status.admin.signOut') }}
          </AppButton>
        </div>

        <StatusSlaExport compact />

        <StatusMonitorManager
          :services="props.services"
          :loading="props.loading"
          @changed="emit('changed')"
          @confirm="askConfirm" />

        <form class="admin__card" @submit.prevent="submitIncident">
          <h2 class="admin__heading">{{ $t('status.admin.newIncident') }}</h2>
          <div class="admin__templates">
            <span class="admin__label">{{ $t('status.templates.label') }}</span>
            <div class="admin__template-list">
              <button
                v-for="tpl in INCIDENT_TEMPLATES"
                :key="tpl.key"
                type="button"
                class="admin__template-btn"
                @click="applyIncidentTemplate(tpl)">
                {{ $t(`status.templates.${tpl.key}.label`) }}
              </button>
            </div>
          </div>
          <div class="admin__row">
            <div class="admin__field">
              <label class="admin__label" for="incident-service">
                {{ $t('status.admin.service') }}
              </label>
              <AppSelect
                id="incident-service"
                v-model="draft.serviceId"
                :options="serviceOptions" />
            </div>
            <div class="admin__field">
              <label class="admin__label" for="incident-severity">
                {{ $t('status.admin.severity') }}
              </label>
              <AppSelect
                id="incident-severity"
                :model-value="draft.severity"
                :options="severityOptions"
                @update:model-value="draft.severity = $event as IncidentSeverity" />
            </div>
          </div>
          <div class="admin__field">
            <label class="admin__label" for="incident-title">
              {{ $t('status.admin.incidentTitle') }}
            </label>
            <AppInput id="incident-title" v-model="draft.title" />
          </div>
          <div class="admin__field">
            <label class="admin__label" for="incident-message">
              {{ $t('status.admin.message') }}
            </label>
            <AppTextarea
              id="incident-message"
              v-model="draft.message"
              :placeholder="$t('status.admin.messagePlaceholder')" />
          </div>
          <AppButton
            type="submit"
            :loading="isBusy"
            :disabled="draft.title.trim().length < 3 || draft.message.trim().length < 3">
            <AppIcon name="ph:megaphone" />
            {{ $t('status.admin.create') }}
          </AppButton>
        </form>

        <form class="admin__card" @submit.prevent="submitMaintenance">
          <h2 class="admin__heading">{{ $t('status.maintenance.schedule') }}</h2>
          <div class="admin__row">
            <div class="admin__field">
              <label class="admin__label" for="maint-service">
                {{ $t('status.admin.service') }}
              </label>
              <AppSelect
                id="maint-service"
                v-model="maintenanceDraft.serviceId"
                :options="serviceOptions" />
            </div>
            <div class="admin__field">
              <label class="admin__label" for="maint-title">
                {{ $t('status.admin.incidentTitle') }}
              </label>
              <AppInput id="maint-title" v-model="maintenanceDraft.title" />
            </div>
          </div>
          <div class="admin__row">
            <div class="admin__field">
              <label class="admin__label" for="maint-start">
                {{ $t('status.maintenance.startsAt') }}
              </label>
              <input
                id="maint-start"
                v-model="maintenanceDraft.startedAt"
                type="datetime-local"
                class="admin__datetime" />
            </div>
            <div class="admin__field">
              <label class="admin__label" for="maint-end">
                {{ $t('status.maintenance.endsAt') }}
              </label>
              <input
                id="maint-end"
                v-model="maintenanceDraft.endsAt"
                type="datetime-local"
                class="admin__datetime" />
            </div>
          </div>
          <div class="admin__field">
            <label class="admin__label" for="maint-message">
              {{ $t('status.admin.message') }}
            </label>
            <AppTextarea
              id="maint-message"
              v-model="maintenanceDraft.message"
              :placeholder="$t('status.maintenance.messagePlaceholder')"
              :rows="3" />
          </div>
          <AppButton
            type="submit"
            :loading="isBusy"
            :disabled="
              maintenanceDraft.title.trim().length < 3 ||
              maintenanceDraft.message.trim().length < 3 ||
              !maintenanceDraft.startedAt ||
              !maintenanceDraft.endsAt
            ">
            <AppIcon name="ph:calendar-blank" />
            {{ $t('status.maintenance.publish') }}
          </AppButton>
        </form>

        <article v-for="item in props.maintenances" :key="item.id" class="admin__card">
          <form
            v-if="editingMaintenanceId === item.id"
            class="admin__edit-box"
            @submit.prevent="submitMaintenanceEdit(item.id)">
            <div class="admin__row">
              <div class="admin__field">
                <label class="admin__label" :for="`edit-maint-service-${item.id}`">
                  {{ $t('status.admin.service') }}
                </label>
                <AppSelect
                  :id="`edit-maint-service-${item.id}`"
                  v-model="editMaintenanceDraft.serviceId"
                  :options="serviceOptions" />
              </div>
              <div class="admin__field">
                <label class="admin__label" :for="`edit-maint-title-${item.id}`">
                  {{ $t('status.admin.incidentTitle') }}
                </label>
                <AppInput
                  :id="`edit-maint-title-${item.id}`"
                  v-model="editMaintenanceDraft.title" />
              </div>
            </div>
            <div class="admin__row">
              <div class="admin__field">
                <label class="admin__label" :for="`edit-maint-start-${item.id}`">
                  {{ $t('status.maintenance.startsAt') }}
                </label>
                <input
                  :id="`edit-maint-start-${item.id}`"
                  v-model="editMaintenanceDraft.startedAt"
                  type="datetime-local"
                  class="admin__datetime" />
              </div>
              <div class="admin__field">
                <label class="admin__label" :for="`edit-maint-end-${item.id}`">
                  {{ $t('status.maintenance.endsAt') }}
                </label>
                <input
                  :id="`edit-maint-end-${item.id}`"
                  v-model="editMaintenanceDraft.endsAt"
                  type="datetime-local"
                  class="admin__datetime" />
              </div>
            </div>
            <div class="admin__field">
              <label class="admin__label" :for="`edit-maint-msg-${item.id}`">
                {{ $t('status.admin.message') }}
              </label>
              <AppTextarea
                :id="`edit-maint-msg-${item.id}`"
                v-model="editMaintenanceDraft.message"
                :rows="3" />
            </div>
            <div class="admin__inline-actions">
              <AppButton
                type="submit"
                size="sm"
                :loading="isBusy"
                :disabled="
                  editMaintenanceDraft.title.trim().length < 3 ||
                  editMaintenanceDraft.message.trim().length < 3 ||
                  !editMaintenanceDraft.startedAt ||
                  !editMaintenanceDraft.endsAt
                ">
                <AppIcon name="ph:check-bold" />
                {{ $t('status.admin.save') }}
              </AppButton>
              <AppButton
                variant="ghost"
                size="sm"
                :disabled="isBusy"
                @click="cancelEditMaintenance">
                <AppIcon name="ph:x" />
                {{ $t('status.admin.cancel') }}
              </AppButton>
            </div>
          </form>

          <template v-else>
            <header class="admin__incident-head">
              <div class="admin__title-block">
                <div class="admin__title-row">
                  <h3 class="admin__incident-title">{{ item.title }}</h3>
                  <button
                    type="button"
                    class="admin__icon-btn"
                    :aria-label="$t('status.maintenance.edit')"
                    :title="$t('status.maintenance.edit')"
                    @click="startEditMaintenance(item)">
                    <AppIcon name="ph:pencil-simple" size="0.9rem" />
                  </button>
                </div>
                <p class="admin__incident-meta">
                  {{ serviceName(item.serviceId) }} · {{ formatDateTime(item.startedAt) }} –
                  {{ formatDateTime(item.endsAt) }}
                </p>
              </div>
              <AppButton
                variant="danger"
                size="sm"
                :disabled="isBusy"
                @click="confirmRemoveMaintenance(item.id)">
                <AppIcon name="ph:trash" />
                {{ $t('status.admin.delete') }}
              </AppButton>
            </header>
            <p class="admin__update-message">{{ item.message }}</p>
          </template>
        </article>

        <template v-if="props.loading">
          <article v-for="n in 2" :key="n" class="admin__card" aria-hidden="true">
            <div class="admin__incident-head">
              <div class="admin__title-block">
                <div class="admin__title-row">
                  <AppSkeleton variant="text" width="13rem" height="1.125rem" />
                  <AppSkeleton variant="pill" width="4rem" height="1.125rem" />
                </div>
                <AppSkeleton variant="text" width="9rem" height="0.8rem" />
              </div>
              <AppSkeleton width="4.5rem" height="2rem" radius="md" />
            </div>
            <div class="admin__sk-timeline">
              <AppSkeleton variant="text" width="5rem" height="0.75rem" />
              <AppSkeleton variant="text" :lines="2" width="88%" height="0.85rem" />
            </div>
          </article>
        </template>

        <p v-else-if="props.incidents.length === 0" class="admin__empty">
          {{ $t('status.admin.empty') }}
        </p>

        <article v-for="incident in props.incidents" :key="incident.id" class="admin__card">
          <header class="admin__incident-head">
            <form
              v-if="editingIncidentId === incident.id"
              class="admin__edit-box admin__title-edit"
              @submit.prevent="submitIncidentEdit(incident.id)">
              <div class="admin__row">
                <div class="admin__field">
                  <label class="admin__label" :for="`edit-service-${incident.id}`">
                    {{ $t('status.admin.service') }}
                  </label>
                  <AppSelect
                    :id="`edit-service-${incident.id}`"
                    v-model="editIncidentDraft.serviceId"
                    :options="serviceOptions" />
                </div>
                <div class="admin__field">
                  <label class="admin__label" :for="`edit-severity-${incident.id}`">
                    {{ $t('status.admin.severity') }}
                  </label>
                  <AppSelect
                    :id="`edit-severity-${incident.id}`"
                    :model-value="editIncidentDraft.severity"
                    :options="severityOptions"
                    @update:model-value="editIncidentDraft.severity = $event as IncidentSeverity" />
                </div>
              </div>
              <div class="admin__field">
                <label class="admin__label" :for="`edit-title-${incident.id}`">
                  {{ $t('status.admin.incidentTitle') }}
                </label>
                <AppInput :id="`edit-title-${incident.id}`" v-model="editIncidentDraft.title" />
              </div>
              <div class="admin__inline-actions">
                <AppButton
                  type="submit"
                  size="sm"
                  :loading="isBusy"
                  :disabled="editIncidentDraft.title.trim().length < 3">
                  <AppIcon name="ph:check-bold" />
                  {{ $t('status.admin.save') }}
                </AppButton>
                <AppButton variant="ghost" size="sm" :disabled="isBusy" @click="cancelEditIncident">
                  <AppIcon name="ph:x" />
                  {{ $t('status.admin.cancel') }}
                </AppButton>
              </div>
            </form>
            <div v-else class="admin__title-block">
              <div class="admin__title-row">
                <h3 class="admin__incident-title">{{ incident.title }}</h3>
                <button
                  type="button"
                  class="admin__icon-btn"
                  :aria-label="$t('status.admin.editTitle')"
                  :title="$t('status.admin.editTitle')"
                  @click="startEditIncident(incident)">
                  <AppIcon name="ph:pencil-simple" size="0.9rem" />
                </button>
              </div>
              <p class="admin__incident-meta">
                {{ serviceName(incident.serviceId) }} · {{ formatDateTime(incident.startedAt) }} ·
                {{
                  $t(incident.resolvedAt ? 'status.incidents.resolved' : 'status.incidents.ongoing')
                }}
              </p>
            </div>
            <AppButton
              variant="danger"
              size="sm"
              :disabled="isBusy"
              @click="confirmRemoveIncident(incident.id)">
              <AppIcon name="ph:trash" />
              {{ $t('status.admin.delete') }}
            </AppButton>
          </header>

          <section v-if="incident.updates.length > 0" class="admin__timeline-section">
            <h4 class="admin__section-label">{{ $t('status.admin.timeline') }}</h4>
            <ol class="admin__timeline">
              <li
                v-for="update in sortedUpdates(incident)"
                :key="update.id"
                class="admin__timeline-item">
                <span class="admin__node" aria-hidden="true" />
                <div class="admin__timeline-content">
                  <form
                    v-if="editingUpdateKey === updateKey(incident.id, update.id)"
                    class="admin__edit-box"
                    @submit.prevent="submitUpdateEdit(incident.id, update.id)">
                    <div class="admin__row">
                      <div class="admin__field">
                        <label class="admin__label" :for="`edit-phase-${update.id}`">
                          {{ $t('status.admin.phase') }}
                        </label>
                        <AppSelect
                          :id="`edit-phase-${update.id}`"
                          :model-value="editUpdateDraft.phase"
                          :options="phaseOptions"
                          @update:model-value="editUpdateDraft.phase = $event as IncidentPhase" />
                      </div>
                    </div>
                    <div class="admin__field">
                      <label class="admin__label" :for="`edit-msg-${update.id}`">
                        {{ $t('status.admin.updateMessage') }}
                      </label>
                      <AppTextarea
                        :id="`edit-msg-${update.id}`"
                        v-model="editUpdateDraft.message"
                        :rows="3" />
                    </div>
                    <div class="admin__inline-actions">
                      <AppButton
                        type="submit"
                        size="sm"
                        :loading="isBusy"
                        :disabled="editUpdateDraft.message.trim().length < 3">
                        <AppIcon name="ph:check-bold" />
                        {{ $t('status.admin.save') }}
                      </AppButton>
                      <AppButton
                        variant="ghost"
                        size="sm"
                        :disabled="isBusy"
                        @click="cancelEditUpdate">
                        <AppIcon name="ph:x" />
                        {{ $t('status.admin.cancel') }}
                      </AppButton>
                    </div>
                  </form>

                  <template v-else>
                    <div class="admin__update-head">
                      <div class="admin__update-meta">
                        <strong>{{ $t(`status.incidents.phase.${update.phase}`) }}</strong>
                        <time :datetime="update.timestamp">
                          {{ formatDateTime(update.timestamp) }}
                        </time>
                      </div>
                      <div class="admin__item-actions">
                        <button
                          type="button"
                          class="admin__icon-btn"
                          :aria-label="$t('status.admin.editUpdate')"
                          :title="$t('status.admin.editUpdate')"
                          @click="startEditUpdate(incident.id, update)">
                          <AppIcon name="ph:pencil-simple" size="0.875rem" />
                        </button>
                        <button
                          v-if="incident.updates.length > 1"
                          type="button"
                          class="admin__icon-btn admin__icon-btn--danger"
                          :aria-label="$t('status.admin.delete')"
                          :title="$t('status.admin.delete')"
                          @click="confirmRemoveUpdate(incident.id, update.id)">
                          <AppIcon name="ph:trash" size="0.875rem" />
                        </button>
                      </div>
                    </div>
                    <p class="admin__update-message">{{ update.message }}</p>
                  </template>
                </div>
              </li>
            </ol>
          </section>

          <div class="admin__divider" />

          <div class="admin__row">
            <div class="admin__field">
              <label class="admin__label" :for="`phase-${incident.id}`">
                {{ $t('status.admin.phase') }}
              </label>
              <AppSelect
                :id="`phase-${incident.id}`"
                :model-value="updateDraftFor(incident.id).phase"
                :options="phaseOptions"
                @update:model-value="updateDraftFor(incident.id).phase = $event as IncidentPhase" />
            </div>
          </div>
          <div class="admin__field">
            <label class="admin__label" :for="`message-${incident.id}`">
              {{ $t('status.admin.updateMessage') }}
            </label>
            <AppTextarea
              :id="`message-${incident.id}`"
              v-model="updateDraftFor(incident.id).message"
              :rows="3" />
          </div>
          <AppButton
            :loading="isBusy"
            :disabled="updateDraftFor(incident.id).message.trim().length < 3"
            @click="submitUpdate(incident.id)">
            <AppIcon name="ph:paper-plane-tilt" />
            {{ $t('status.admin.addUpdate') }}
          </AppButton>
        </article>
      </template>
    </ClientOnly>

    <AppModal
      v-model="confirmOpen"
      :title="pendingConfirm?.title ?? $t('status.admin.confirmTitle')"
      size="sm">
      <p class="admin__confirm-text">{{ pendingConfirm?.message }}</p>
      <template #footer>
        <AppButton variant="ghost" size="sm" @click="confirmOpen = false">
          {{ $t('status.admin.cancel') }}
        </AppButton>
        <AppButton variant="danger" size="sm" :loading="isBusy" @click="runConfirmed">
          <AppIcon name="ph:trash" />
          {{ $t('status.admin.delete') }}
        </AppButton>
      </template>
    </AppModal>
  </div>
</template>

<style scoped lang="scss">
.admin {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  --input-padding-y: 0.5625rem;
  --input-padding-x: var(--space-3);
  --select-padding-y: 0.5625rem;
  --select-padding-x: var(--space-3);
  --textarea-padding-y: 0.5625rem;
  --textarea-padding-x: var(--space-3);
  --input-bg: var(--color-bg);
  --select-bg: var(--color-bg);
  --textarea-bg: var(--color-bg);

  &__card {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
    padding: var(--space-6);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-sm);

    > :deep(.btn) {
      align-self: flex-start;
    }
  }

  &__loading {
    display: grid;
    place-items: center;
    min-height: 16rem;
  }

  &__lock {
    gap: var(--space-4);
    width: 100%;
    max-width: 24rem;
    margin-inline: auto;
    box-shadow: var(--shadow-lg);

    > :deep(.btn) {
      align-self: stretch;
    }
  }

  &__lock-icon {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    margin-inline: auto;
    color: var(--color-text-primary);
    background: var(--color-surface-hover);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
  }

  &__lock-hint {
    margin-bottom: var(--space-1);
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
    text-align: center;
  }

  &__bar {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
  }

  &__bar-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
  }

  &__heading {
    font-size: var(--text-lg);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--tracking-tight);
  }

  &__row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
    gap: var(--space-4);
  }

  &__field {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  &__label {
    font-size: var(--text-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-primary);
  }

  &__incident-head {
    display: flex;
    gap: var(--space-4);
    align-items: flex-start;
    justify-content: space-between;
  }

  &__title-block {
    flex: 1;
    min-width: 0;
  }

  &__title-row {
    display: flex;
    gap: var(--space-2);
    align-items: center;
  }

  &__title-edit {
    flex: 1;
    min-width: 0;
  }

  &__item-actions {
    display: flex;
    flex-shrink: 0;
    gap: 2px;
    align-items: center;
  }

  &__inline-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
  }

  &__icon-btn {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    color: var(--color-text-secondary);
    cursor: pointer;
    background: transparent;
    border: 1px solid transparent;
    border-radius: var(--radius-md);
    transition:
      color var(--transition-fast),
      background var(--transition-fast),
      border-color var(--transition-fast);

    &:hover {
      color: var(--color-text-primary);
      background: var(--color-surface-hover);
      border-color: var(--color-border);
    }

    &--danger:hover {
      color: var(--color-danger);
      background: var(--color-danger-light);
      border-color: color-mix(in srgb, var(--color-danger) 35%, var(--color-border));
    }
  }

  &__incident-title {
    font-size: var(--text-base);
    font-weight: var(--font-weight-semibold);
    overflow-wrap: anywhere;
  }

  &__incident-meta {
    margin-top: 2px;
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
  }

  &__timeline-section {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding-top: var(--space-4);
    border-top: 1px solid var(--color-border);
  }

  &__section-label {
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  &__timeline {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: 0;
    margin: 0;
    list-style: none;
  }

  &__timeline-item {
    position: relative;
    display: flex;
    gap: var(--space-3);

    &:not(:last-child)::before {
      position: absolute;
      top: 1rem;
      bottom: calc(var(--space-4) * -1 + 0.25rem);
      left: 0.21875rem;
      width: 1px;
      content: '';
      background: var(--color-border);
    }
  }

  &__node {
    z-index: 1;
    flex-shrink: 0;
    width: 0.5rem;
    height: 0.5rem;
    margin-top: 0.45rem;
    background: var(--color-surface);
    border: 1.5px solid var(--color-text-secondary);
    border-radius: var(--radius-full);
  }

  &__timeline-content {
    flex: 1;
    min-width: 0;
  }

  &__update-head {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    justify-content: space-between;
  }

  &__update-meta {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-3);
    align-items: baseline;
    font-size: var(--text-sm);

    strong {
      font-weight: var(--font-weight-semibold);
    }

    time {
      font-size: var(--text-xs);
      color: var(--color-text-secondary);
      font-variant-numeric: tabular-nums;
    }
  }

  &__update-message {
    margin-top: 2px;
    font-size: var(--text-sm);
    line-height: var(--leading-relaxed);
    color: var(--color-text-secondary);
    white-space: pre-line;
    overflow-wrap: anywhere;
  }

  &__edit-box {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: var(--space-3);
    background: color-mix(in srgb, var(--color-surface-hover) 50%, transparent);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
  }

  &__divider {
    height: 1px;
    background: var(--color-border);
  }

  &__datetime {
    width: 100%;
    padding: 0.5625rem var(--space-3);
    font-size: var(--text-sm);
    line-height: var(--leading-normal);
    color: var(--color-text-primary);
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    transition:
      border-color var(--transition-base),
      box-shadow var(--transition-base);

    &:focus {
      outline: none;
      border-color: var(--color-border-focus);
      box-shadow: 0 0 0 3px var(--color-ring);
    }
  }

  &__confirm-text {
    font-size: var(--text-sm);
    line-height: var(--leading-relaxed);
    color: var(--color-text-secondary);
  }

  &__lock-sk-field {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    width: 100%;
  }

  &__sk-timeline {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding-top: var(--space-2);
    border-top: 1px solid var(--color-border);
  }

  &__templates {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  &__template-list {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  &__template-btn {
    padding: 0.25rem var(--space-3);
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
    cursor: pointer;
    background: var(--color-surface-hover);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-full);
    transition:
      color var(--transition-fast),
      border-color var(--transition-fast);

    &:hover {
      color: var(--color-text-primary);
      border-color: var(--color-text-secondary);
    }
  }

  &__empty {
    padding: var(--space-5) var(--space-6);
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
    border: 1px dashed var(--color-border);
    border-radius: var(--radius-lg);
  }
}

@media (max-width: 640px) {
  .admin__incident-head {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
