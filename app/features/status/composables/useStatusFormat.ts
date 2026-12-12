export function useStatusFormat() {
  const { t, locale } = useI18n();
  const now = useState<number>('status-now', () => Date.now());
  let timer: ReturnType<typeof setInterval> | null = null;

  onMounted(() => {
    now.value = Date.now();
    timer = setInterval(() => {
      now.value = Date.now();
    }, 1000);
  });

  onUnmounted(() => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  });

  function formatDateTime(iso: string): string {
    return new Intl.DateTimeFormat(locale.value, {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(new Date(iso));
  }

  function formatTime(iso: string): string {
    return new Intl.DateTimeFormat(locale.value, {
      timeStyle: 'medium'
    }).format(new Date(iso));
  }

  function formatDate(iso: string): string {
    return new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium' }).format(new Date(iso));
  }

  function formatDuration(fromIso: string, toIso: string | null): string {
    const end = toIso ? new Date(toIso).getTime() : now.value;
    const totalMinutes = Math.max(0, Math.round((end - new Date(fromIso).getTime()) / 60_000));
    if (totalMinutes < 1) return t('status.time.durationSeconds');
    if (totalMinutes < 60) return t('status.time.durationMinutes', { count: totalMinutes });
    const hours = Math.floor(totalMinutes / 60);
    if (hours < 24) {
      return t('status.time.durationHours', { hours, minutes: totalMinutes % 60 });
    }
    return t('status.time.durationDays', { days: Math.floor(hours / 24), hours: hours % 24 });
  }

  function formatRelative(iso: string): string {
    const diffSeconds = Math.round((new Date(iso).getTime() - now.value) / 1000);
    if (Math.abs(diffSeconds) < 5) return t('status.time.justNow');
    const formatter = new Intl.RelativeTimeFormat(locale.value, { numeric: 'auto' });
    if (Math.abs(diffSeconds) < 60) return formatter.format(diffSeconds, 'second');
    const minutes = Math.round(diffSeconds / 60);
    if (Math.abs(minutes) < 60) return formatter.format(minutes, 'minute');
    const hours = Math.round(minutes / 60);
    if (Math.abs(hours) < 24) return formatter.format(hours, 'hour');
    return formatter.format(Math.round(hours / 24), 'day');
  }

  function formatPercent(value: number | null): string {
    if (value === null) return t('status.service.noLatency');
    return `${value >= 99.995 ? '100' : value.toFixed(2)}%`;
  }

  function formatUptime(value: number | null): string {
    if (value === null) return t('status.service.noUptime');
    const rounded = value >= 99.995 ? '100' : value.toFixed(2);
    return t('status.service.uptime', { value: rounded });
  }

  return {
    formatDateTime,
    formatDate,
    formatTime,
    formatDuration,
    formatRelative,
    formatUptime,
    formatPercent
  };
}
