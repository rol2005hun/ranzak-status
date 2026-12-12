<script setup lang="ts">
import type {
  IncidentPhase,
  IncidentSeverity,
  ServiceSummary,
  Incident
} from '../types/status.types';

interface Props {
  services: ServiceSummary[];
  incidents: Incident[];
}

const props = defineProps<Props>();
const emit = defineEmits<{ changed: [] }>();

const { t } = useI18n();
const toast = useToast();
const admin = useStatusAdmin();
const { formatDateTime } = useStatusFormat();

const tokenInput = ref('');
const unlockError = ref('');
const isBusy = ref(false);

const draft = reactive({
  serviceId: '',
  severity: 'outage' as IncidentSeverity,
  title: '',
  message: ''
});

const updateDrafts = reactive<Record<string, { phase: IncidentPhase; message: string }>>({});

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
  },
  { immediate: true }
);

function updateDraftFor(id: string): { phase: IncidentPhase; message: string } {
  return (updateDrafts[id] ??= { phase: 'monitoring', message: '' });
}

function serviceName(id: string): string {
  return props.services.find((service) => service.id === id)?.name ?? id;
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

function submitUpdate(id: string): Promise<void> {
  return guarded(async () => {
    const form = updateDraftFor(id);
    await admin.addUpdate(id, { phase: form.phase, message: form.message });
    form.message = '';
    toast.success(t('status.admin.updatePosted'));
  });
}

function removeIncident(id: string): Promise<void> {
  if (!window.confirm(t('status.admin.confirmDelete'))) return Promise.resolve();
  return guarded(async () => {
    await admin.removeIncident(id);
    toast.success(t('status.admin.deleted'));
  });
}
</script>

<template>
  <div class="admin">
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
        <AppButton variant="ghost" @click="admin.lock">
          <AppIcon name="ph:lock-key" />
          {{ $t('status.admin.signOut') }}
        </AppButton>
      </div>

      <form class="admin__card" @submit.prevent="submitIncident">
        <h2 class="admin__heading">{{ $t('status.admin.newIncident') }}</h2>
        <div class="admin__row">
          <div class="admin__field">
            <label class="admin__label" for="incident-service">
              {{ $t('status.admin.service') }}
            </label>
            <AppSelect id="incident-service" v-model="draft.serviceId" :options="serviceOptions" />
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
          :disabled="draft.title.length < 3 || draft.message.length < 3">
          <AppIcon name="ph:megaphone" />
          {{ $t('status.admin.create') }}
        </AppButton>
      </form>

      <p v-if="props.incidents.length === 0" class="admin__empty">{{ $t('status.admin.empty') }}</p>

      <article v-for="incident in props.incidents" :key="incident.id" class="admin__card">
        <header class="admin__incident-head">
          <div>
            <h3 class="admin__incident-title">{{ incident.title }}</h3>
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
            @click="removeIncident(incident.id)">
            <AppIcon name="ph:trash" />
            {{ $t('status.admin.delete') }}
          </AppButton>
        </header>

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
          :disabled="updateDraftFor(incident.id).message.length < 3"
          @click="submitUpdate(incident.id)">
          <AppIcon name="ph:paper-plane-tilt" />
          {{ $t('status.admin.addUpdate') }}
        </AppButton>
      </article>
    </template>
  </div>
</template>

<style scoped lang="scss">
.admin {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);

  &__card {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: var(--space-6);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
  }

  &__lock {
    width: 100%;
    max-width: 26rem;
    margin-inline: auto;
    text-align: center;
    background:
      radial-gradient(
        ellipse at 50% 0%,
        hsl(var(--color-primary-h) var(--color-primary-s) var(--color-primary-l) / 0.18),
        transparent 70%
      ),
      var(--color-surface);
    box-shadow: var(--shadow-xl);

    .admin__label {
      text-align: left;
    }
  }

  &__lock-icon {
    display: grid;
    place-items: center;
    width: 3.5rem;
    height: 3.5rem;
    margin-inline: auto;
    color: var(--color-primary-foreground);
    background: linear-gradient(
      135deg,
      var(--color-primary),
      hsl(calc(var(--color-primary-h) + 60) 80% 60%)
    );
    border-radius: var(--radius-xl);
    box-shadow: 0 0 2rem -0.5rem var(--color-primary);
  }

  &__lock-hint {
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }

  &__bar {
    display: flex;
    justify-content: flex-end;
  }

  &__heading {
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: var(--font-weight-semibold);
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
    color: var(--color-text-secondary);
  }

  &__incident-head {
    display: flex;
    gap: var(--space-4);
    align-items: flex-start;
    justify-content: space-between;
  }

  &__incident-title {
    font-family: var(--font-display);
    font-size: var(--text-lg);
    font-weight: var(--font-weight-semibold);
  }

  &__incident-meta {
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
  }

  &__empty {
    color: var(--color-text-secondary);
  }
}
</style>
