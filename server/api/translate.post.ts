import { z } from 'zod';

const SUPPORTED_TARGETS = [
  'de',
  'it',
  'hu',
  'zh',
  'ja',
  'ru',
  'es',
  'fr',
  'pt',
  'ko',
  'tr',
  'pl',
  'nl'
] as const;

const translateSchema = z.object({
  target: z.enum(SUPPORTED_TARGETS),
  texts: z.array(z.string().min(1).max(2000)).min(1).max(30)
});

interface MyMemoryResponse {
  responseStatus?: number;
  responseData?: {
    translatedText?: string;
  };
}

const translationCache = new Map<string, string>();
const MAX_CACHE_SIZE = 1000;

function cacheKey(target: string, text: string): string {
  return `${target}:${text}`;
}

function setCached(key: string, value: string): void {
  if (translationCache.size >= MAX_CACHE_SIZE) {
    const firstKey = translationCache.keys().next().value;
    if (firstKey !== undefined) translationCache.delete(firstKey);
  }
  translationCache.set(key, value);
}

async function translateOne(text: string, target: string): Promise<string> {
  const key = cacheKey(target, text);
  const cached = translationCache.get(key);
  if (cached !== undefined) return cached;

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${encodeURIComponent(target)}`;
    const response = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(5_000)
    });
    if (!response.ok) return text;
    const data = (await response.json()) as MyMemoryResponse;
    const translated = data.responseData?.translatedText?.trim();
    if (data.responseStatus !== 200 || !translated) return text;
    setCached(key, translated);
    return translated;
  } catch {
    return text;
  }
}

export default defineEventHandler(async (event) => {
  const parsed = translateSchema.safeParse(await readBody(event));
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid translate payload' });
  }

  const { target, texts } = parsed.data;
  const unique = [...new Set(texts)];
  const results = await Promise.all(
    unique.map(async (text) => [text, await translateOne(text, target)] as const)
  );

  return { translations: Object.fromEntries(results) };
});
