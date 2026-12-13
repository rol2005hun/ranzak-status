interface TranslateResponse {
  translations: Record<string, string>;
}

const inflight = new Set<string>();

export function useAutoTranslate() {
  const { locale } = useI18n();
  const cache = useState<Record<string, string>>('status-translations', () => ({}));

  function keyFor(target: string, text: string): string {
    return `${target}:${text}`;
  }

  function translated(text: string): string {
    if (locale.value === 'en' || !text.trim()) return text;
    return cache.value[keyFor(locale.value, text)] ?? text;
  }

  async function requestTranslations(texts: string[]): Promise<void> {
    const target = locale.value;
    if (!import.meta.client || target === 'en') return;

    const missing = [...new Set(texts)]
      .map((text) => text.trim())
      .filter((text) => {
        if (!text) return false;
        const key = keyFor(target, text);
        return cache.value[key] === undefined && !inflight.has(key);
      });

    if (missing.length === 0) return;
    for (const text of missing) inflight.add(keyFor(target, text));

    try {
      const response = await $fetch<TranslateResponse>('/api/translate', {
        method: 'POST',
        body: { target, texts: missing }
      });
      const next: Record<string, string> = { ...cache.value };
      for (const [source, value] of Object.entries(response.translations)) {
        next[keyFor(target, source)] = value;
      }
      cache.value = next;
    } catch {
      return;
    } finally {
      for (const text of missing) inflight.delete(keyFor(target, text));
    }
  }

  return { translated, requestTranslations };
}
