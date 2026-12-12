import tls from 'node:tls';

import type { SslInfo } from '~~/app/features/status/types/status.types';

const SSL_TIMEOUT_MS = 4_000;
const SSL_CACHE_TTL_MS = 6 * 3_600_000;

const sslCache = new Map<string, { value: SslInfo | null; expiresAt: number }>();

export function inspectSsl(urlString: string): Promise<SslInfo | null> {
  const cached = sslCache.get(urlString);
  if (cached && cached.expiresAt > Date.now()) {
    return Promise.resolve(cached.value);
  }
  let hostname = '';
  let port = 443;
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== 'https:') return Promise.resolve(null);
    hostname = parsed.hostname;
    port = parsed.port ? Number(parsed.port) : 443;
  } catch {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: SslInfo | null): void => {
      if (settled) return;
      settled = true;
      sslCache.set(urlString, { value, expiresAt: Date.now() + SSL_CACHE_TTL_MS });
      socket.destroy();
      resolve(value);
    };

    const socket = tls.connect({
      host: hostname,
      port,
      servername: hostname,
      rejectUnauthorized: false
    });

    socket.setTimeout(SSL_TIMEOUT_MS);

    socket.once('secureConnect', () => {
      const cert = socket.getPeerCertificate();
      if (!cert || !cert.valid_to) {
        finish(null);
        return;
      }
      const validToDate = new Date(cert.valid_to);
      if (Number.isNaN(validToDate.getTime())) {
        finish(null);
        return;
      }
      const daysRemaining = Math.floor((validToDate.getTime() - Date.now()) / 86_400_000);
      const rawIssuer = cert.issuer?.O ?? cert.issuer?.CN ?? null;
      finish({
        valid: socket.authorized && daysRemaining >= 0,
        issuer: Array.isArray(rawIssuer) ? (rawIssuer[0] ?? null) : rawIssuer,
        validTo: validToDate.toISOString(),
        daysRemaining
      });
    });

    socket.once('timeout', () => finish(null));
    socket.once('error', () => finish(null));
  });
}
