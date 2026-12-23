import { defineConfig } from 'vitest/config';

// The Bay kit and generator tests build whole towns (some take 20 to 80 s alone on a small machine) and a full run puts one worker per core on them,
// so the timeouts are generous on purpose (#201): a test only fails on a real hang, never because the machine was busy.
export default defineConfig({ test: { setupFiles: ['src/theme/testsetup.ts'], testTimeout: 300_000, hookTimeout: 300_000 } });
