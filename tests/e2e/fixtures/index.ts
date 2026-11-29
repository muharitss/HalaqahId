import { test as base, Browser, BrowserContextOptions, Page } from '@playwright/test';
import fs from 'fs';
import { STORAGE_STATE, TEST_USERS } from './test-users';

const API_BASE = process.env.VITE_API_URL || 'http://localhost:3000/api';

async function createIsolatedRoleContext(
  browser: Browser,
  contextOptions: BrowserContextOptions,
  credentials: { email: string; password: string },
  fallbackStoragePath?: string
) {
  const context = await browser.newContext({ ...contextOptions });
  try {
    const res = await context.request.post(`${API_BASE}/halaqah/auth/login`, {
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-slug': TEST_USERS.tenant.slug,
      },
      data: {
        email: credentials.email,
        password: credentials.password,
      },
    });
    if (res.ok()) {
      return context;
    }
  } catch {
    // Fall back to storageState below if API login call fails
  }
  await context.close();
  const storageState =
    fallbackStoragePath && fs.existsSync(fallbackStoragePath) ? fallbackStoragePath : undefined;
  return browser.newContext({
    ...contextOptions,
    ...(storageState ? { storageState } : {}),
  });
}

export type CustomRoleFixtures = {
  adminPage: Page;
  muhafizPage: Page;
  waliPage: Page;
  publicPage: Page;
};

export const test = base.extend<CustomRoleFixtures>({
  adminPage: async ({ browser, contextOptions }, use) => {
    const context = await createIsolatedRoleContext(
      browser,
      contextOptions,
      TEST_USERS.admin,
      STORAGE_STATE.admin
    );
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
  muhafizPage: async ({ browser, contextOptions }, use) => {
    const context = await createIsolatedRoleContext(
      browser,
      contextOptions,
      TEST_USERS.muhafiz,
      STORAGE_STATE.muhafiz
    );
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
  waliPage: async ({ browser, contextOptions }, use) => {
    const storageState = fs.existsSync(STORAGE_STATE.wali) ? STORAGE_STATE.wali : undefined;
    const context = await browser.newContext({
      ...contextOptions,
      ...(storageState ? { storageState } : {}),
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
  publicPage: async ({ browser, contextOptions }, use) => {
    const context = await browser.newContext({
      ...contextOptions,
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
});

export { expect } from '@playwright/test';
export * from './test-users';
