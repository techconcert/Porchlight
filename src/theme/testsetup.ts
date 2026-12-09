// Vitest setup: tests run in the Bay (the free world), loaded the same way the page loads it.
import { setTheme } from './index';
import { bayTheme } from './bay';

setTheme(bayTheme);
