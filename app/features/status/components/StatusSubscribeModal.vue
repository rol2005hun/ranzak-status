<script setup lang="ts">
interface Props {
  modelValue: boolean;
}

const props = defineProps<Props>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

const { t } = useI18n();
const toast = useToast();

const webhookUrl = ref('');
const webhookError = ref('');
const isSubmitting = ref(false);
const copiedWidget = ref(false);
const copiedBadge = ref(false);

const badgeImageUrl = '/api/badge/overall.svg';
const badgeSnippet = '![ranzak.dev status](https://status.ranzak.dev/api/badge/overall.svg)';
const widgetSnippet =
  '<div data-ranzak-status></div>\n<script src="https://status.ranzak.dev/api/widget.js" async><\/script>';

async function submitWebhook(): Promise<void> {
  webhookError.value = '';
  isSubmitting.value = true;
  try {
    await $fetch('/api/webhooks', {
      method: 'POST',
      body: { url: webhookUrl.value }
    });
    webhookUrl.value = '';
    toast.success(t('status.subscribe.webhookSuccess'));
  } catch {
    webhookError.value = t('status.subscribe.webhookError');
  } finally {
    isSubmitting.value = false;
  }
}

async function copyText(text: string, which: 'widget' | 'badge'): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    if (which === 'widget') {
      copiedWidget.value = true;
      setTimeout(() => {
        copiedWidget.value = false;
      }, 2000);
    } else {
      copiedBadge.value = true;
      setTimeout(() => {
        copiedBadge.value = false;
      }, 2000);
    }
  } catch {
    copiedWidget.value = false;
    copiedBadge.value = false;
  }
}
</script>

<template>
  <AppModal
    :model-value="props.modelValue"
    :title="$t('status.subscribe.title')"
    size="md"
    @update:model-value="emit('update:modelValue', $event)">
    <div class="sub">
      <section class="sub__section">
        <h3 class="sub__title">
          <AppIcon name="ph:rss" size="0.95rem" />
          {{ $t('status.subscribe.rssTitle') }}
        </h3>
        <p class="sub__hint">{{ $t('status.subscribe.rssHint') }}</p>
        <a href="/api/feed.xml" target="_blank" rel="noopener noreferrer" class="sub__rss-link">
          <code>/api/feed.xml</code>
          <AppIcon name="ph:arrow-up-right" size="0.85rem" />
        </a>
      </section>

      <section class="sub__section">
        <h3 class="sub__title">
          <AppIcon name="ph:bell" size="0.95rem" />
          {{ $t('status.subscribe.webhookTitle') }}
        </h3>
        <p class="sub__hint">{{ $t('status.subscribe.webhookHint') }}</p>
        <form class="sub__form" @submit.prevent="submitWebhook">
          <AppInput
            v-model="webhookUrl"
            type="url"
            :placeholder="$t('status.subscribe.webhookPlaceholder')"
            :error="webhookError || undefined" />
          <AppButton type="submit" size="sm" :loading="isSubmitting" :disabled="!webhookUrl.trim()">
            {{ $t('status.subscribe.webhookSubmit') }}
          </AppButton>
        </form>
      </section>

      <section class="sub__section">
        <h3 class="sub__title">
          <AppIcon name="ph:code" size="0.95rem" />
          {{ $t('status.subscribe.badgeTitle') }}
        </h3>
        <img :src="badgeImageUrl" alt="ranzak.dev status badge" class="sub__badge" />
        <div class="sub__code-row">
          <code class="sub__code">{{ badgeSnippet }}</code>
          <button type="button" class="sub__copy" @click="copyText(badgeSnippet, 'badge')">
            <AppIcon :name="copiedBadge ? 'ph:check' : 'ph:copy'" size="0.875rem" />
            <span>{{ $t(copiedBadge ? 'status.detail.copied' : 'status.detail.copy') }}</span>
          </button>
        </div>
      </section>

      <section class="sub__section">
        <h3 class="sub__title">{{ $t('status.subscribe.widgetTitle') }}</h3>
        <p class="sub__hint">{{ $t('status.subscribe.widgetHint') }}</p>
        <div class="sub__code-row">
          <code class="sub__code">{{ widgetSnippet }}</code>
          <button type="button" class="sub__copy" @click="copyText(widgetSnippet, 'widget')">
            <AppIcon :name="copiedWidget ? 'ph:check' : 'ph:copy'" size="0.875rem" />
            <span>{{ $t(copiedWidget ? 'status.detail.copied' : 'status.detail.copy') }}</span>
          </button>
        </div>
      </section>
    </div>
  </AppModal>
</template>

<style scoped lang="scss">
.sub {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);

  &__section {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  &__title {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
    font-size: var(--text-sm);
    font-weight: var(--font-weight-semibold);
  }

  &__hint {
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
  }

  &__rss-link {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
    align-self: flex-start;
    padding: var(--space-2) var(--space-3);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--color-text-primary);
    text-decoration: none;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);

    &:hover {
      border-color: var(--color-text-secondary);
    }
  }

  &__form {
    display: flex;
    gap: var(--space-2);
    align-items: flex-start;

    :deep(.input-wrapper) {
      flex: 1;
    }
  }

  &__badge {
    align-self: flex-start;
    height: 20px;
  }

  &__code-row {
    display: flex;
    gap: var(--space-2);
    align-items: center;
  }

  &__code {
    flex: 1;
    min-width: 0;
    padding: var(--space-2) var(--space-3);
    overflow: hidden;
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--color-text-secondary);
    text-overflow: ellipsis;
    white-space: nowrap;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
  }

  &__copy {
    display: inline-flex;
    flex-shrink: 0;
    gap: var(--space-1);
    align-items: center;
    padding: var(--space-2) var(--space-3);
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-primary);
    cursor: pointer;
    background: var(--color-surface-hover);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);

    &:hover {
      border-color: var(--color-text-secondary);
    }
  }
}
</style>
