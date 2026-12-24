import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import {
  monitorPayload,
  summarizeBeats,
  UptimeKumaService,
} from "./uptimeKuma.service";

describe("summarizeBeats", () => {
  it("is pending with nothing to show before the first check", () => {
    assert.deepEqual(summarizeBeats([]), {
      state: "pending",
      uptime: null,
      responseMs: null,
      checkedAt: null,
      beats: [],
    });
  });

  it("takes the state from the latest check and averages the rest", () => {
    const status = summarizeBeats([
      { status: 1, time: "2026-11-11 10:00:00.000", ping: 100 },
      { status: 0, time: "2026-11-11 10:01:00.000", ping: null },
      { status: 2, time: "2026-11-11 10:02:00.000", ping: null },
      { status: 1, time: "2026-11-11 10:03:00.000", ping: 200 },
    ]);
    assert.equal(status.state, "up");
    // Pending checks count neither as up nor as down.
    assert.equal(status.uptime, 2 / 3);
    assert.equal(status.responseMs, 150);
    assert.equal(status.checkedAt, "2026-11-11T10:03:00.000Z");
    assert.deepEqual(
      status.beats.map((beat) => beat.state),
      ["up", "down", "pending", "up"],
    );
  });

  it("skips rows it cannot read and keeps only the latest checks", () => {
    const rows: unknown[] = [null, { status: 9, time: "x" }];
    for (let minute = 0; minute < 40; minute++) {
      rows.push({
        status: 0,
        time: `2026-11-11 10:${String(minute).padStart(2, "0")}:00.000`,
        ping: null,
      });
    }
    const status = summarizeBeats(rows);
    assert.equal(status.state, "down");
    assert.equal(status.uptime, 0);
    assert.equal(status.responseMs, null);
    assert.equal(status.beats.length, 30);
    assert.equal(status.beats.at(-1)?.at, "2026-11-11T10:39:00.000Z");
  });
});

describe("monitorPayload", () => {
  it("checks the host over https", () => {
    const payload = monitorPayload("n8n-jo.example.com", 2);
    assert.equal(payload.url, "https://n8n-jo.example.com");
    assert.equal(payload.name, "n8n-jo.example.com");
  });

  it("sends version 2's columns only to version 2", () => {
    assert.ok("conditions" in monitorPayload("a.example.com", 2));
    assert.equal(
      monitorPayload("Client - API", 2, "http://10.0.0.5/health").url,
      "http://10.0.0.5/health",
    );
    assert.ok(!("conditions" in monitorPayload("a.example.com", 1)));
    assert.ok(!("rabbitmqNodes" in monitorPayload("a.example.com", 1)));
  });
});

describe("status", () => {
  afterEach(() => mock.restoreAll());

  const BEAT = { status: 1, time: "2026-11-11 10:00:00.000", ping: 100 };

  /** A service whose Kuma answers only when the test says so. */
  function withKuma() {
    const service = new UptimeKumaService();
    const answers: {
      resolve: (reply: unknown) => void;
      reject: (error: Error) => void;
    }[] = [];
    const internals = service as unknown as {
      call: (event: string) => Promise<unknown>;
    };
    mock.method(
      internals,
      "call",
      () => new Promise((resolve, reject) => answers.push({ resolve, reject })),
    );
    return { service, answers };
  }

  const settle = () => new Promise((resolve) => setImmediate(resolve));

  it("answers at once and asks Kuma only once meanwhile", async () => {
    const { service, answers } = withKuma();
    assert.equal(service.status(1), null);
    assert.equal(service.status(1), null);
    assert.equal(answers.length, 1);

    answers[0].resolve({ ok: true, data: [BEAT] });
    await settle();
    assert.equal(service.status(1)?.state, "up");
    assert.equal(answers.length, 1);
  });

  it("gives the old status while a new one is asked for", async () => {
    let now = 1_000_000;
    mock.method(Date, "now", () => now);
    const { service, answers } = withKuma();
    service.status(1);
    answers[0].resolve({ ok: true, data: [BEAT] });
    await settle();

    now += 60_000;
    assert.equal(service.status(1)?.state, "up");
    assert.equal(answers.length, 2);
    answers[1].resolve({ ok: true, data: [{ ...BEAT, status: 0 }] });
    await settle();
    assert.equal(service.status(1)?.state, "down");
  });

  it("shows no status after Kuma fails, and does not ask again at once", async () => {
    const { service, answers } = withKuma();
    service.status(1);
    answers[0].reject(new Error("unreachable"));
    await settle();
    assert.equal(service.status(1), null);
    assert.equal(answers.length, 1);
  });
});
