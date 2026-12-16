<script setup lang="ts">
import type { MonitorConfig, ServiceGroup, ServiceSummary } from '../types/status.types';

interface Props {
  services: ServiceSummary[];
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), { loading: false });
const emit = defineEmits<{
  changed: [];
  confirm: [title: string, message: string, action: () => Promise<void>];
}>();

const { t } = useI18n();
const toast = useToast();
const admin = useStatusAdmin();

const monitors = ref<MonitorConfig[]>([]);
const isBusy = ref(false);
const isUploading = ref(false);
const showCreateForm = ref(false);
const editingId = ref<string | null>(null);
const createFileRef = ref<HTMLInputElement | null>(null);
const editFileRef = ref<HTMLInputElement[] | HTMLInputElement | null>(null);

function openCreateFilePicker(): void {
  createFileRef.value?.click();
}

function openEditFilePicker(): void {
  const el = Array.isArray(editFileRef.value) ? editFileRef.value[0] : editFileRef.value;
  el?.click();
}

const ICONIFY_PATTERN = /^[a-z0-9-]+:[a-z0-9-]+$/i;

function isImageIcon(icon: string): boolean {
  return icon.startsWith('https://') || icon.startsWith('http://');
}

function isIconifyIcon(icon: string): boolean {
  return ICONIFY_PATTERN.test(icon.trim());
}

function isValidIcon(icon: string): boolean {
  const trimmed = icon.trim();
  return isImageIcon(trimmed) || isIconifyIcon(trimmed);
}

const IMGUR_SUPPORTED_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif']);

async function normalizeIconForUpload(file: File): Promise<File> {
  if (IMGUR_SUPPORTED_TYPES.has(file.type.toLowerCase())) {
    return file;
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = objectUrl;
    });
    const width = Math.max(128, img.naturalWidth || 256);
    const height = Math.max(128, img.naturalHeight || 256);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((result) => resolve(result), 'image/png')
    );
    if (!blob) return file;
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'icon';
    return new File([blob], `${baseName}.png`, { type: 'image/png' });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function handleIconFile(event: Event, target: 'create' | 'edit'): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;

  isUploading.value = true;
  try {
    const uploadable = await normalizeIconForUpload(file);
    const url = await admin.uploadIcon(uploadable);
    if (target === 'create') {
      createDraft.icon = url;
    } else {
      editDraft.icon = url;
    }
    toast.success(t('status.monitors.uploadSuccess'));
  } catch (error: unknown) {
    const err = error as {
      data?: { statusMessage?: string; message?: string };
      statusMessage?: string;
      message?: string;
    };
    const detail = err.data?.statusMessage ?? err.statusMessage ?? err.data?.message ?? err.message;
    toast.danger(detail || t('status.monitors.uploadError'));
  } finally {
    isUploading.value = false;
  }
}

const createDraft = reactive({
  id: '',
  name: '',
  url: '',
  description: '',
  icon: '',
  group: 'apps' as ServiceGroup,
  slowThresholdMs: '2000',
  failuresBeforeIncident: '3'
});

const editDraft = reactive({
  name: '',
  url: '',
  description: '',
  icon: '',
  group: 'apps' as ServiceGroup,
  slowThresholdMs: '2000',
  failuresBeforeIncident: '3'
});

const groupOptions = computed(() =>
  (['core', 'apps', 'archive'] as const).map((value) => ({
    label: t(`status.groups.${value}`),
    value
  }))
);

const displayedMonitors = computed<MonitorConfig[]>(() => {
  if (monitors.value.length > 0) return monitors.value;
  return props.services.map((service) => ({
    id: service.id,
    name: service.name,
    url: service.url,
    description: service.description,
    icon: service.icon,
    group: service.group,
    paused: service.paused,
    slowThresholdMs: service.slowThresholdMs,
    failuresBeforeIncident: service.failuresBeforeIncident
  }));
});

async function loadMonitors(): Promise<void> {
  if (!admin.isUnlocked.value) return;
  try {
    monitors.value = await admin.fetchMonitors();
  } catch {
    monitors.value = [];
  }
}

watch(
  () => admin.isUnlocked.value,
  (unlocked) => {
    if (unlocked) void loadMonitors();
  },
  { immediate: true }
);

function parseOptionalInt(raw: string): number | undefined {
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : undefined;
}

async function submitCreate(): Promise<void> {
  isBusy.value = true;
  try {
    await admin.createMonitor({
      id: createDraft.id.trim().toLowerCase(),
      name: createDraft.name.trim(),
      url: createDraft.url.trim(),
      description: createDraft.description.trim(),
      icon: createDraft.icon.trim(),
      group: createDraft.group,
      slowThresholdMs: parseOptionalInt(createDraft.slowThresholdMs),
      failuresBeforeIncident: parseOptionalInt(createDraft.failuresBeforeIncident)
    });
    createDraft.id = '';
    createDraft.name = '';
    createDraft.url = '';
    createDraft.description = '';
    createDraft.icon = '';
    showCreateForm.value = false;
    await loadMonitors();
    emit('changed');
    toast.success(t('status.monitors.created'));
  } catch {
    toast.danger(t('status.admin.failed'));
  } finally {
    isBusy.value = false;
  }
}

const editSnapshot = ref('');
const unsavedModalOpen = ref(false);
const pendingDiscardAction = ref<(() => void) | null>(null);

function serializeEditDraft(): string {
  return JSON.stringify({
    name: editDraft.name,
    url: editDraft.url,
    description: editDraft.description,
    icon: editDraft.icon,
    group: editDraft.group,
    slowThresholdMs: editDraft.slowThresholdMs,
    failuresBeforeIncident: editDraft.failuresBeforeIncident
  });
}

const hasUnsavedChanges = computed(
  () => editingId.value !== null && serializeEditDraft() !== editSnapshot.value
);

function startEdit(monitor: MonitorConfig): void {
  editingId.value = monitor.id;
  editDraft.name = monitor.name;
  editDraft.url = monitor.url;
  editDraft.description = monitor.description;
  editDraft.icon = monitor.icon;
  editDraft.group = monitor.group;
  editDraft.slowThresholdMs = String(monitor.slowThresholdMs ?? 2000);
  editDraft.failuresBeforeIncident = String(monitor.failuresBeforeIncident ?? 3);
  editSnapshot.value = serializeEditDraft();
}

function requestDiscard(action: () => void): void {
  if (!hasUnsavedChanges.value) {
    action();
    return;
  }
  pendingDiscardAction.value = action;
  unsavedModalOpen.value = true;
}

function confirmDiscard(): void {
  const action = pendingDiscardAction.value;
  unsavedModalOpen.value = false;
  pendingDiscardAction.value = null;
  action?.();
}

function cancelDiscard(): void {
  unsavedModalOpen.value = false;
  pendingDiscardAction.value = null;
}

function toggleEdit(monitor: MonitorConfig): void {
  if (editingId.value === monitor.id) {
    requestDiscard(() => {
      editingId.value = null;
    });
    return;
  }
  if (editingId.value !== null) {
    requestDiscard(() => {
      startEdit(monitor);
    });
    return;
  }
  startEdit(monitor);
}

function cancelEdit(): void {
  requestDiscard(() => {
    editingId.value = null;
  });
}

const router = useRouter();

onBeforeRouteLeave((to) => {
  if (!hasUnsavedChanges.value) return true;
  requestDiscard(() => {
    editingId.value = null;
    void router.push(to.fullPath);
  });
  return false;
});

function handleBeforeUnload(event: BeforeUnloadEvent): void {
  if (!hasUnsavedChanges.value) return;
  event.preventDefault();
}

onMounted(() => {
  window.addEventListener('beforeunload', handleBeforeUnload);
});

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload);
});

async function submitEdit(id: string): Promise<void> {
  isBusy.value = true;
  try {
    const iconValue = editDraft.icon.trim();
    await admin.updateMonitor(id, {
      name: editDraft.name.trim(),
      url: editDraft.url.trim(),
      description: editDraft.description.trim(),
      ...(isValidIcon(iconValue) ? { icon: iconValue } : {}),
      group: editDraft.group,
      slowThresholdMs: parseOptionalInt(editDraft.slowThresholdMs),
      failuresBeforeIncident: parseOptionalInt(editDraft.failuresBeforeIncident)
    });
    editingId.value = null;
    await loadMonitors();
    emit('changed');
    toast.success(t('status.monitors.updated'));
  } catch {
    toast.danger(t('status.admin.failed'));
  } finally {
    isBusy.value = false;
  }
}

async function togglePaused(monitor: MonitorConfig): Promise<void> {
  isBusy.value = true;
  try {
    await admin.updateMonitor(monitor.id, { paused: !monitor.paused });
    await loadMonitors();
    emit('changed');
    toast.success(t('status.monitors.updated'));
  } catch {
    toast.danger(t('status.admin.failed'));
  } finally {
    isBusy.value = false;
  }
}

function confirmDelete(id: string): void {
  emit('confirm', t('status.admin.confirmTitle'), t('status.monitors.confirmDelete'), async () => {
    isBusy.value = true;
    try {
      await admin.removeMonitor(id);
      await loadMonitors();
      emit('changed');
      toast.success(t('status.monitors.deleted'));
    } catch {
      toast.danger(t('status.admin.failed'));
    } finally {
      isBusy.value = false;
    }
  });
}
</script>

<template>
  <section class="monitors">
    <div class="monitors__head">
      <h2 class="monitors__title">{{ $t('status.monitors.title') }}</h2>
      <AppButton variant="secondary" size="sm" @click="showCreateForm = !showCreateForm">
        <AppIcon :name="showCreateForm ? 'ph:x' : 'ph:plus'" />
        {{ $t(showCreateForm ? 'status.admin.cancel' : 'status.monitors.addTitle') }}
      </AppButton>
    </div>

    <form v-if="showCreateForm" class="monitors__card" @submit.prevent="submitCreate">
      <div class="monitors__grid">
        <div class="monitors__field">
          <label class="monitors__label" for="mon-id">{{ $t('status.monitors.id') }}</label>
          <AppInput id="mon-id" v-model="createDraft.id" placeholder="my-service" />
        </div>
        <div class="monitors__field">
          <label class="monitors__label" for="mon-name">{{ $t('status.monitors.name') }}</label>
          <AppInput id="mon-name" v-model="createDraft.name" placeholder="My Service" />
        </div>
        <div class="monitors__field">
          <label class="monitors__label" for="mon-url">{{ $t('status.monitors.url') }}</label>
          <AppInput
            id="mon-url"
            v-model="createDraft.url"
            type="url"
            placeholder="https://app.ranzak.dev" />
        </div>
        <div class="monitors__field">
          <label class="monitors__label" for="mon-desc">
            {{ $t('status.monitors.description') }}
          </label>
          <AppInput id="mon-desc" v-model="createDraft.description" placeholder="app.ranzak.dev" />
        </div>
        <div class="monitors__field">
          <label class="monitors__label" for="mon-icon">{{ $t('status.monitors.icon') }}</label>
          <div class="monitors__icon-input">
            <img
              v-if="isImageIcon(createDraft.icon)"
              :src="createDraft.icon"
              alt=""
              class="monitors__icon-preview" />
            <span v-else-if="isIconifyIcon(createDraft.icon)" class="monitors__icon-preview-box">
              <AppIcon :name="createDraft.icon.trim()" size="1rem" />
            </span>
            <AppInput
              id="mon-icon"
              v-model="createDraft.icon"
              placeholder="https://i.imgur.com/... / ph:stack" />
            <input
              ref="createFileRef"
              type="file"
              accept="image/*"
              class="monitors__file-input"
              @change="handleIconFile($event, 'create')" />
            <AppButton
              variant="secondary"
              size="sm"
              :loading="isUploading"
              @click="openCreateFilePicker">
              <AppIcon name="ph:upload-simple" />
              {{ $t('status.monitors.uploadIcon') }}
            </AppButton>
          </div>
        </div>
        <div class="monitors__field">
          <label class="monitors__label" for="mon-group">{{ $t('status.monitors.group') }}</label>
          <AppSelect
            id="mon-group"
            :model-value="createDraft.group"
            :options="groupOptions"
            @update:model-value="createDraft.group = $event as ServiceGroup" />
        </div>
        <div class="monitors__field">
          <label class="monitors__label" for="mon-slow">
            {{ $t('status.monitors.slowThreshold') }}
          </label>
          <AppInput id="mon-slow" v-model="createDraft.slowThresholdMs" type="number" />
        </div>
        <div class="monitors__field">
          <label class="monitors__label" for="mon-fail">
            {{ $t('status.monitors.failuresThreshold') }}
          </label>
          <AppInput id="mon-fail" v-model="createDraft.failuresBeforeIncident" type="number" />
        </div>
      </div>
      <AppButton
        type="submit"
        size="sm"
        :loading="isBusy"
        :disabled="
          createDraft.id.trim().length < 2 ||
          createDraft.name.trim().length < 1 ||
          createDraft.url.trim().length < 8 ||
          !isValidIcon(createDraft.icon)
        ">
        {{ $t('status.monitors.create') }}
      </AppButton>
    </form>

    <div
      v-if="props.loading && displayedMonitors.length === 0"
      class="monitors__list"
      aria-hidden="true">
      <div v-for="n in 4" :key="n" class="monitors__row">
        <div class="monitors__row-top">
          <div class="monitors__row-lead">
            <AppSkeleton width="2.125rem" height="2.125rem" radius="md" />
            <div class="monitors__info">
              <div class="monitors__name-row">
                <AppSkeleton variant="text" width="7.5rem" height="0.95rem" />
                <AppSkeleton variant="pill" width="3rem" height="1rem" />
              </div>
              <AppSkeleton variant="text" width="14rem" height="0.75rem" />
            </div>
          </div>
          <div class="monitors__actions">
            <AppSkeleton width="4.25rem" height="2rem" radius="md" />
            <AppSkeleton width="2rem" height="2rem" radius="md" />
            <AppSkeleton width="2rem" height="2rem" radius="md" />
          </div>
        </div>
      </div>
    </div>

    <div v-else class="monitors__list">
      <article
        v-for="item in displayedMonitors"
        :key="item.id"
        class="monitors__row"
        :class="{ 'monitors__row--editing': editingId === item.id }">
        <div class="monitors__row-top">
          <div class="monitors__row-lead">
            <span
              class="monitors__row-icon"
              :class="{ 'monitors__row-icon--missing': !isValidIcon(item.icon) }"
              aria-hidden="true">
              <img
                v-if="isImageIcon(item.icon)"
                :src="item.icon"
                :alt="item.name"
                class="monitors__row-img" />
              <AppIcon v-else-if="isIconifyIcon(item.icon)" :name="item.icon.trim()" size="1rem" />
              <AppIcon v-else name="ph:cube" size="1rem" />
            </span>
            <div class="monitors__info">
              <div class="monitors__name-row">
                <strong>{{ item.name }}</strong>
                <span class="monitors__tag">{{ $t(`status.groups.${item.group}`) }}</span>
                <span v-if="item.paused" class="monitors__tag monitors__tag--paused">
                  {{ $t('status.monitors.pausedBadge') }}
                </span>
              </div>
              <span class="monitors__meta">
                {{ item.url }} · {{ item.slowThresholdMs ?? 2000 }} ms ·
                {{ item.failuresBeforeIncident ?? 3 }}x
              </span>
            </div>
          </div>

          <div class="monitors__actions">
            <AppButton variant="secondary" size="sm" :disabled="isBusy" @click="togglePaused(item)">
              {{ $t(item.paused ? 'status.monitors.resume' : 'status.monitors.pause') }}
            </AppButton>
            <button
              type="button"
              class="monitors__icon-btn"
              :class="{ 'monitors__icon-btn--active': editingId === item.id }"
              :aria-expanded="editingId === item.id"
              :aria-label="$t('status.monitors.edit')"
              @click="toggleEdit(item)">
              <AppIcon name="ph:pencil-simple" size="0.9rem" />
            </button>
            <button
              type="button"
              class="monitors__icon-btn monitors__icon-btn--danger"
              :aria-label="$t('status.admin.delete')"
              @click="confirmDelete(item.id)">
              <AppIcon name="ph:trash" size="0.9rem" />
            </button>
          </div>
        </div>

        <form
          v-if="editingId === item.id"
          class="monitors__edit"
          @submit.prevent="submitEdit(item.id)">
          <div class="monitors__grid">
            <div class="monitors__field">
              <label class="monitors__label">{{ $t('status.monitors.name') }}</label>
              <AppInput v-model="editDraft.name" />
            </div>
            <div class="monitors__field">
              <label class="monitors__label">{{ $t('status.monitors.url') }}</label>
              <AppInput v-model="editDraft.url" type="url" />
            </div>
            <div class="monitors__field">
              <label class="monitors__label">{{ $t('status.monitors.description') }}</label>
              <AppInput v-model="editDraft.description" />
            </div>
            <div class="monitors__field">
              <label class="monitors__label">{{ $t('status.monitors.icon') }}</label>
              <div class="monitors__icon-input">
                <img
                  v-if="isImageIcon(editDraft.icon)"
                  :src="editDraft.icon"
                  alt=""
                  class="monitors__icon-preview" />
                <span v-else-if="isIconifyIcon(editDraft.icon)" class="monitors__icon-preview-box">
                  <AppIcon :name="editDraft.icon.trim()" size="1rem" />
                </span>
                <AppInput
                  v-model="editDraft.icon"
                  placeholder="https://i.imgur.com/... / ph:stack" />
                <input
                  ref="editFileRef"
                  type="file"
                  accept="image/*"
                  class="monitors__file-input"
                  @change="handleIconFile($event, 'edit')" />
                <AppButton
                  variant="secondary"
                  size="sm"
                  :loading="isUploading"
                  @click="openEditFilePicker">
                  <AppIcon name="ph:upload-simple" />
                  {{ $t('status.monitors.uploadIcon') }}
                </AppButton>
              </div>
            </div>
            <div class="monitors__field">
              <label class="monitors__label">{{ $t('status.monitors.group') }}</label>
              <AppSelect
                :model-value="editDraft.group"
                :options="groupOptions"
                @update:model-value="editDraft.group = $event as ServiceGroup" />
            </div>
            <div class="monitors__field">
              <label class="monitors__label">{{ $t('status.monitors.slowThreshold') }}</label>
              <AppInput v-model="editDraft.slowThresholdMs" type="number" />
            </div>
            <div class="monitors__field">
              <label class="monitors__label">{{ $t('status.monitors.failuresThreshold') }}</label>
              <AppInput v-model="editDraft.failuresBeforeIncident" type="number" />
            </div>
          </div>
          <div class="monitors__actions">
            <AppButton
              type="submit"
              size="sm"
              :loading="isBusy"
              :disabled="editDraft.name.trim().length < 1 || editDraft.url.trim().length < 8">
              {{ $t('status.admin.save') }}
            </AppButton>
            <AppButton variant="ghost" size="sm" :disabled="isBusy" @click="cancelEdit">
              {{ $t('status.admin.cancel') }}
            </AppButton>
          </div>
        </form>
      </article>
    </div>

    <AppModal v-model="unsavedModalOpen" :title="$t('status.monitors.unsavedTitle')" size="sm">
      <p class="monitors__modal-text">{{ $t('status.monitors.unsavedMessage') }}</p>
      <template #footer>
        <AppButton variant="ghost" size="sm" @click="cancelDiscard">
          {{ $t('status.monitors.keepEditing') }}
        </AppButton>
        <AppButton variant="danger" size="sm" @click="confirmDiscard">
          {{ $t('status.monitors.discard') }}
        </AppButton>
      </template>
    </AppModal>
  </section>
</template>

<style scoped lang="scss">
.monitors {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);

  &__head {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
    justify-content: space-between;
  }

  &__title {
    font-size: var(--text-base);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--tracking-tight);
  }

  &__card,
  &__list {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: var(--space-4) var(--space-5);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-sm);
  }

  &__list {
    gap: 0;
    padding: 0;
    overflow: hidden;
  }

  &__row {
    display: flex;
    flex-direction: column;
    gap: 0;
    padding: var(--space-3) var(--space-5);

    & + & {
      border-top: 1px solid var(--color-border);
    }

    &--editing {
      background: color-mix(in srgb, var(--color-primary) 3%, var(--color-surface));
    }
  }

  &__row-top {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
  }

  &__edit {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    width: 100%;
    padding-top: var(--space-4);
    margin-top: var(--space-3);
    border-top: 1px dashed var(--color-border);
  }

  &__modal-text {
    font-size: var(--text-sm);
    line-height: var(--leading-relaxed);
    color: var(--color-text-secondary);
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
  }

  &__field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  &__icon-input {
    display: flex;
    gap: var(--space-2);
    align-items: center;

    :deep(.input-wrapper) {
      flex: 1;
      min-width: 0;
    }
  }

  &__icon-preview {
    flex-shrink: 0;
    width: 1.875rem;
    height: 1.875rem;
    object-fit: contain;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
  }

  &__icon-preview-box {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 1.875rem;
    height: 1.875rem;
    color: var(--color-text-primary);
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
  }

  &__file-input {
    display: none;
  }

  &__label {
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
  }

  &__info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  &__row-lead {
    display: flex;
    flex: 1;
    gap: var(--space-3);
    align-items: center;
    min-width: 0;
  }

  &__row-icon {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 2.125rem;
    height: 2.125rem;
    overflow: hidden;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);

    &--missing {
      color: var(--color-warning);
      border-style: dashed;
      border-color: color-mix(in srgb, var(--color-warning) 50%, var(--color-border));
    }
  }

  &__row-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  &__name-row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
    font-size: var(--text-sm);
  }

  &__tag {
    padding: 1px var(--space-2);
    font-size: var(--text-2xs);
    color: var(--color-text-secondary);
    background: var(--color-surface-hover);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-full);

    &--paused {
      color: var(--color-warning);
      border-color: color-mix(in srgb, var(--color-warning) 45%, var(--color-border));
    }
  }

  &__meta {
    overflow: hidden;
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    color: var(--color-text-secondary);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__actions {
    display: flex;
    gap: var(--space-2);
    align-items: center;
  }

  &__icon-btn {
    display: inline-grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    color: var(--color-text-secondary);
    cursor: pointer;
    background: transparent;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);

    &:hover {
      color: var(--color-text-primary);
      background: var(--color-surface-hover);
    }

    &--active {
      color: var(--color-primary);
      background: color-mix(in srgb, var(--color-primary) 10%, transparent);
      border-color: color-mix(in srgb, var(--color-primary) 45%, var(--color-border));
    }

    &--danger:hover {
      color: var(--color-danger);
      border-color: color-mix(in srgb, var(--color-danger) 45%, var(--color-border));
    }
  }
}

@media (max-width: 639px) {
  .monitors__grid {
    grid-template-columns: 1fr;
  }
}
</style>
