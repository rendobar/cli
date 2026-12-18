import { describe, it, expect, afterEach, spyOn } from "bun:test";
import type { RendobarClient } from "@rendobar/sdk";
import { createCliClient } from "../lib/client.js";
import { waitForJob } from "../lib/progress.js";

const RealWebSocket = globalThis.WebSocket;
afterEach(() => { globalThis.WebSocket = RealWebSocket; });

describe("waitForJob", () => {
  it("sends an OAuth token to the realtime route as a Bearer header, not in the URL", async () => {
    const opened: { url: string; init: unknown }[] = [];
    class FakeSocket extends EventTarget {
      readyState = 0;
      constructor(url: string, init?: unknown) { super(); opened.push({ url, init }); }
      send() {}
      close() { this.readyState = 3; }
    }
    globalThis.WebSocket = FakeSocket as unknown as typeof WebSocket;

    const client = createCliClient({ accessToken: "oauth_token_123", baseUrl: "https://api.test" });
    const controller = new AbortController();
    const waiting = waitForJob({ jobId: "job_1", client, signal: controller.signal });
    for (let i = 0; i < 50 && opened.length === 0; i++) await new Promise((r) => setTimeout(r, 10));
    controller.abort();
    await waiting.catch(() => undefined);

    expect(opened[0]?.url).toBe("wss://api.test/events/ws/job/job_1");
    expect(opened[0]?.init).toMatchObject({ headers: { Authorization: "Bearer oauth_token_123" } });
  });

  it("falls back to jobs.wait without leaving a timer behind when realtime cannot start", async () => {
    const job = { id: "job_1", status: "complete", terminal: true };
    const client = {
      realtime: { subscribeJob: () => { throw new Error("no WebSocket"); } },
      jobs: { wait: async () => job },
    } as unknown as RendobarClient;
    const timers = spyOn(globalThis, "setTimeout");

    const result = await waitForJob({ jobId: "job_1", client });

    expect(result.status).toBe("complete");
    expect(timers).not.toHaveBeenCalled();
    timers.mockRestore();
  });
});
