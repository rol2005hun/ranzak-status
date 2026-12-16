const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif']);

const MAX_ICON_BYTES = 2 * 1024 * 1024;

export interface ImgurUploadResponse {
  success: boolean;
  status?: number;
  data?: {
    link?: string;
    error?: string;
  };
}

export function validateIconFile(mimeType: string | undefined, byteLength: number): string | null {
  if (!mimeType || !ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())) {
    return 'Unsupported image format';
  }
  if (byteLength <= 0 || byteLength > MAX_ICON_BYTES) {
    return 'Image must be smaller than 2 MB';
  }
  return null;
}

export async function uploadImageToImgur(buffer: Buffer, clientId: string): Promise<string> {
  const response = await fetch('https://api.imgur.com/3/image', {
    method: 'POST',
    headers: {
      authorization: `Client-ID ${clientId}`,
      'content-type': 'application/json'
    },
    signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({
      image: buffer.toString('base64'),
      type: 'base64'
    })
  });

  const rawBody = await response.text();
  if (!response.ok) {
    let reason = rawBody.slice(0, 200);
    try {
      const parsed = JSON.parse(rawBody) as ImgurUploadResponse;
      if (parsed.data?.error) reason = parsed.data.error;
    } catch {
      reason = rawBody.slice(0, 200);
    }
    throw createError({
      statusCode: 502,
      statusMessage: `Imgur (${response.status}): ${reason}`
    });
  }

  let payload: ImgurUploadResponse;
  try {
    payload = JSON.parse(rawBody) as ImgurUploadResponse;
  } catch {
    console.error('Imgur returned non-JSON response:', rawBody);
    throw createError({
      statusCode: 502,
      statusMessage: 'Imgur returned an invalid response'
    });
  }

  const link = payload.data?.link;
  if (!payload.success || !link) {
    console.error('Imgur upload rejected:', payload);
    throw createError({
      statusCode: 502,
      statusMessage: payload.data?.error ?? 'Imgur did not return an image URL'
    });
  }
  return link;
}
