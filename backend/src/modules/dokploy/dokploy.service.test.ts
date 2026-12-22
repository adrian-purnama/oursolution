import assert from "node:assert/strict";
import { describe, it, type TestContext } from "node:test";
import { dokployUrl, env } from "../../environment/env";
import {
  containersOutcome,
  containersState,
  deploymentOutcome,
  dokployService,
  isInStage,
  parseDokployProjects,
  parseProjectResources,
  pickEnvironment,
} from "./dokploy.service";

describe("parseDokployProjects", () => {
  it("keeps id, name and description, sorted by name", () => {
    const projects = parseDokployProjects([
      { projectId: "b", name: "materio", description: null, environments: [] },
      { projectId: "a", name: "answr", description: "Plug & Chat" },
      { name: "no id" },
      "junk",
    ]);
    assert.deepEqual(projects, [
      { id: "a", name: "answr", description: "Plug & Chat" },
      { id: "b", name: "materio", description: "" },
    ]);
  });

  it("rejects an answer that is not a list", () => {
    assert.throws(() => parseDokployProjects({ message: "Unauthorized" }));
  });
});

describe("dokployUrl", () => {
  it("drops a trailing slash or /api and treats empty as unset", () => {
    assert.equal(dokployUrl("https://d.example.com/"), "https://d.example.com");
    assert.equal(
      dokployUrl(" https://d.example.com/api/ "),
      "https://d.example.com",
    );
    assert.equal(dokployUrl(""), null);
    assert.equal(dokployUrl(undefined), null);
  });
});

describe("pickEnvironment", () => {
  const project = {
    environments: [
      {
        environmentId: "e1",
        name: "test",
        compose: [{ composeId: "c9", name: "n8n-al", appName: "n8n-al-1" }],
      },
      {
        environmentId: "e2",
        name: "production",
        isDefault: true,
        compose: [{ composeId: "c1", name: "n8n-jo", appName: "n8n-jo-ab12" }],
      },
    ],
  };

  it("gives each stage its own environment, knowing the other's names", () => {
    assert.deepEqual(pickEnvironment(project, "production"), {
      environmentId: "e2",
      composes: [{ composeId: "c1", name: "n8n-jo", appName: "n8n-jo-ab12" }],
      elsewhere: [{ name: "n8n-al", environment: "test" }],
    });
    assert.deepEqual(pickEnvironment(project, "testing"), {
      environmentId: "e1",
      composes: [{ composeId: "c9", name: "n8n-al", appName: "n8n-al-1" }],
      elsewhere: [{ name: "n8n-jo", environment: "production" }],
    });
  });

  it("never falls back to the other stage", () => {
    const [test, production] = project.environments;
    assert.equal(
      pickEnvironment({ environments: [production] }, "testing"),
      null,
    );
    assert.equal(pickEnvironment({ environments: [test] }, "production"), null);
    assert.equal(pickEnvironment({ environments: [] }, "production"), null);
  });

  it("keeps production out of testing only, and testing in testing only", () => {
    assert.equal(isInStage("production", "testing"), false);
    assert.equal(isInStage("staging", "testing"), false);
    assert.equal(isInStage("Testing", "testing"), true);
    assert.equal(isInStage("testing", "production"), false);
    assert.equal(isInStage("production", "production"), true);
  });
});

describe("a testing build", () => {
  /** Answers like Dokploy; returns every change that was asked for. */
  function dokploy(t: TestContext, composeEnvironment: string) {
    const before = {
      dokployUrl: env.dokployUrl,
      dokployApiKey: env.dokployApiKey,
      dokployStage: env.dokployStage,
    };
    Object.assign(env, {
      dokployUrl: "https://d.example.com",
      dokployApiKey: "key",
      dokployStage: "testing",
    });
    t.after(() => Object.assign(env, before));
    const environments: object[] = [
      {
        environmentId: "e1",
        name: "production",
        isDefault: true,
        compose: [{ composeId: "c1", name: "n8n-jo", appName: "x" }],
      },
    ];
    const changes: string[] = [];
    t.mock.method(
      globalThis,
      "fetch",
      async (url: string, init: { method: string }) => {
        const path = new URL(url).pathname.replace("/api/", "");
        if (init.method === "POST") changes.push(path);
        if (path === "environment.create") {
          environments.push({ environmentId: "e2", name: "testing" });
        }
        if (path === "project.one") return Response.json({ environments });
        if (path.endsWith(".one")) {
          return Response.json({ environment: { name: composeEnvironment } });
        }
        return Response.json([]);
      },
    );
    return changes;
  }

  it("makes the testing environment once, then uses it", async (t) => {
    const changes = dokploy(t, "testing");
    const [first, second] = await Promise.all([
      dokployService.getEnvironment("p"),
      dokployService.getEnvironment("p"),
    ]);
    assert.equal(first.environmentId, "e2");
    assert.equal(second.environmentId, "e2");
    assert.deepEqual(first.elsewhere, [
      { name: "n8n-jo", environment: "production" },
    ]);
    await dokployService.getEnvironment("p");
    assert.deepEqual(changes, ["environment.create"]);
  });

  it("changes nothing in production", async (t) => {
    const changes = dokploy(t, "production");
    const refused = /only controls testing/;
    for (const change of [
      () => dokployService.updateCompose("c1", { composeFile: "", env: "" }),
      () => dokployService.syncDomains("c1", []),
      () => dokployService.deployAndWait("c1", "x"),
      () => dokployService.stopCompose("c1", "x"),
      () => dokployService.startCompose("c1", "x"),
      () => dokployService.deleteCompose("c1"),
      () => dokployService.setResource("compose", "c1", false),
    ]) {
      await assert.rejects(change(), refused);
    }
    assert.deepEqual(changes, []);
    assert.equal(await dokployService.outsideStage("c1"), "production");
  });

  it("changes what is in testing", async (t) => {
    const changes = dokploy(t, "testing");
    await dokployService.stopCompose("c1", "x");
    assert.deepEqual(changes, ["compose.stop"]);
    assert.equal(await dokployService.outsideStage("c1"), null);
  });
});

describe("deploymentOutcome", () => {
  const since = new Date("2026-11-10T10:00:00Z");

  it("waits until the deployment started now is listed and finished", () => {
    const old = { status: "error", createdAt: "2026-11-09T10:00:00Z" };
    assert.deepEqual(deploymentOutcome([old], since), { status: "pending" });
    assert.deepEqual(
      deploymentOutcome(
        [old, { status: "running", createdAt: "2026-11-10T10:00:03Z" }],
        since,
      ),
      { status: "pending" },
    );
    assert.deepEqual(
      deploymentOutcome(
        [{ status: "done", createdAt: "2026-11-10T10:00:03Z" }],
        since,
      ),
      { status: "done" },
    );
  });

  it("passes on Dokploy's reason for a failure", () => {
    assert.deepEqual(
      deploymentOutcome(
        [
          {
            status: "error",
            errorMessage: "pull access denied",
            createdAt: "2026-11-10T10:00:03Z",
          },
        ],
        since,
      ),
      { status: "error", message: "pull access denied" },
    );
  });
});

describe("containersState", () => {
  const up = { name: "n8n-1", state: "running", status: "Up 3 hours" };

  it("is running while containers are up, one-off jobs aside", () => {
    assert.equal(containersState([up]), "running");
    assert.equal(
      containersState([
        up,
        {
          name: "migrate-1",
          state: "exited",
          status: "Exited (0) 3 hours ago",
        },
      ]),
      "running",
    );
  });

  it("is stopped when nothing runs, whatever the exit codes", () => {
    assert.equal(containersState([]), "stopped");
    assert.equal(containersState("junk"), "stopped");
    assert.equal(
      containersState([
        { name: "n8n-1", state: "exited", status: "Exited (137) 1 minute ago" },
      ]),
      "stopped",
    );
  });

  it("is degraded when part of it died or keeps restarting", () => {
    assert.equal(
      containersState([
        up,
        { name: "db-1", state: "exited", status: "Exited (1) 1 minute ago" },
      ]),
      "degraded",
    );
    assert.equal(
      containersState([up, { name: "db-1", state: "dead" }]),
      "degraded",
    );
    assert.equal(
      containersState([{ name: "n8n-1", state: "restarting" }]),
      "degraded",
    );
  });
});

describe("containersOutcome", () => {
  it("is done only when every container exited with code 0", () => {
    assert.deepEqual(containersOutcome([]), { status: "missing" });
    assert.deepEqual(
      containersOutcome([{ name: "wipe-1", state: "running", status: "Up" }]),
      { status: "running" },
    );
    assert.deepEqual(
      containersOutcome([
        { name: "wipe-1", state: "exited", status: "Exited (0) 2 seconds ago" },
      ]),
      { status: "done" },
    );
  });

  it("fails on a non-zero or unknown exit code", () => {
    assert.equal(
      containersOutcome([
        { name: "wipe-1", state: "exited", status: "Exited (1) 2 seconds ago" },
      ]).status,
      "error",
    );
    assert.equal(
      containersOutcome([{ name: "wipe-1", state: "exited" }]).status,
      "error",
    );
  });
});

describe("parseProjectResources", () => {
  it("lists apps, composes and databases of every environment", () => {
    const project = parseProjectResources({
      projectId: "p",
      name: "skc",
      environments: [
        {
          name: "production",
          applications: [
            { applicationId: "a", name: "BE", applicationStatus: "done" },
            { applicationId: "b", name: "landing", applicationStatus: "error" },
          ],
          compose: [{ composeId: "c", name: "n8n", composeStatus: "running" }],
          mongo: [{ mongoId: "m", name: "DB", applicationStatus: "idle" }],
        },
        { name: "uat", applications: [], redis: [{ name: "no id" }] },
      ],
    });
    assert.deepEqual(
      project?.resources.map((item) => [item.type, item.id, item.state]),
      [
        ["application", "a", "on"],
        ["application", "b", "failed"],
        ["compose", "c", "busy"],
        ["mongo", "m", "off"],
      ],
    );
    assert.equal(parseProjectResources(null), null);
  });
});
