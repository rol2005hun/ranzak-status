import { CHECK_INTERVAL_MS } from '~~/server/utils/monitors';
import { runAllChecks } from '~~/server/utils/statusStore';

export default defineNitroPlugin(() => {
  if (process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME) return;

  let running = false;

  async function tick(): Promise<void> {
    if (running) return;
    running = true;
    try {
      await runAllChecks();
    } catch (error: unknown) {
      console.error('[status] check cycle failed', error);
    } finally {
      running = false;
    }
  }

  setTimeout(tick, 2_000);
  setInterval(tick, CHECK_INTERVAL_MS);
});
