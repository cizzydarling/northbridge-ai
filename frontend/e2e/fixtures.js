import { test as base, expect } from "@playwright/test";
import { guardAPI, isAllowedTestURL } from "./networkGuard";
import process from 'node:process';
import fs from 'node:fs';
import path from 'node:path';

export const test = base.extend({
  page: async ({ page }, provide, testInfo) => {
    // Release acceptance reuses functional journeys without repeating historical galleries.
    if (process.env.NBAI_RELEASE_ACCEPTANCE === 'true' && !testInfo.title.startsWith('Sprint 8')) {
      const screenshot = page.screenshot.bind(page);
      page.screenshot = async options => {
        const name=path.basename(options.path||'');
        if (/^en-1440-(saved-family-overview|forms|library|pro-drafts|pro-review|premium-review|full-assistant-mocked|updates)/.test(name)) {
          const directory='../docs/commercial-experience-v2/sprint-8/screenshots';
          fs.mkdirSync(directory,{recursive:true});
          return screenshot({...options,path:path.join(directory,name)});
        }
        return new Uint8Array();
      };
    }
    await provide(page);
  },
  request: async ({ request }, provide) => {
    await provide(guardAPI(request));
  },
  localOnly: [async ({ context, request }, use) => {
    const externalOrigins = new Set();
    guardAPI(context.request);
    await context.route("**/*", (route) => {
      if (isAllowedTestURL(route.request().url())) return route.continue();
      externalOrigins.add(new URL(route.request().url()).origin);
      return route.abort("blockedbyclient");
    });
    await context.routeWebSocket("**/*", (ws) => {
      if (isAllowedTestURL(ws.url())) return ws.connectToServer();
      externalOrigins.add(new URL(ws.url()).origin);
      ws.close();
    });
    const marker = await request.get("http://127.0.0.1:8010/_test/isolation");
    expect(await marker.json()).toEqual({ environment: "TEST", external_attempts: 0 });
    await request.post("http://127.0.0.1:8010/_test/reset");
    await use();
    expect([...externalOrigins], "Browser tests attempted external requests").toEqual([]);
    const result = await request.get("http://127.0.0.1:8010/_test/isolation");
    expect(await result.json()).toEqual({ environment: "TEST", external_attempts: 0 });
  }, { auto: true }],
});
export { expect };
