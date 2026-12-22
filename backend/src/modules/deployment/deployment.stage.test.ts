import assert from "node:assert/strict";
import { after, afterEach, before, describe, it } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose, { Types } from "mongoose";
import { env } from "../../environment/env";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { DeploymentRunModel } from "../../models/deploymentRun/deploymentRun.model";
import { ProductModel } from "../../models/product/product.model";
import { UserModel } from "../../models/user/user.model";
import { UserProductPeriodModel } from "../../models/userProductPeriod/userProductPeriod.model";
import { cloudflareService } from "../cloudflare/cloudflare.service";
import { dokployService } from "../dokploy/dokploy.service";
import { mailer } from "../mail/mail.service";
import { deploymentService, OutsideStageError } from "./deployment.service";

const DAY = 24 * 60 * 60 * 1000;
let mongo: MongoMemoryServer;
const original = {
  deployDomain: env.deployDomain,
  uptimeKumaUrl: env.uptimeKumaUrl,
  sendDeploymentFailure: mailer.sendDeploymentFailure,
};

before(async () => {
  Object.assign(env, { deployDomain: "example.com", uptimeKumaUrl: null });
  mailer.sendDeploymentFailure = async () => true;
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "deployment-stage-test" });
  await Promise.all([DeploymentModel.init(), UserModel.init()]);
});

after(async () => {
  Object.assign(env, {
    deployDomain: original.deployDomain,
    uptimeKumaUrl: original.uptimeKumaUrl,
  });
  mailer.sendDeploymentFailure = original.sendDeploymentFailure;
  await mongoose.disconnect();
  await mongo.stop();
});

afterEach(async () => {
  await Promise.all([
    DeploymentModel.deleteMany({}),
    DeploymentRunModel.deleteMany({}),
    ProductModel.deleteMany({}),
    UserProductPeriodModel.deleteMany({}),
    UserModel.collection.deleteMany({}),
  ]);
});

async function service(
  name: string,
  options: { paid: boolean; composeId: string | null },
) {
  const userId = new Types.ObjectId();
  await UserModel.collection.insertOne({
    _id: userId,
    email: `${name}@example.com`,
    deployUsername: name,
  });
  const product = await ProductModel.create({
    name: `App for ${name}`,
    kind: "subscription",
    color: "#000000",
    priceIdr: 1,
    durationDays: 30,
    deployment: {
      type: "dockerCompose",
      projectId: "project",
      name: "app-${USERNAME}",
      composeFile: "services:\n  app:\n    image: example/app:1",
      variables: [],
      domains: [{ serviceName: "app", subdomain: "app-${USERNAME}", port: 80 }],
      commands: [],
    },
  });
  if (options.paid) {
    await UserProductPeriodModel.create({
      userId,
      productId: product._id,
      startsAt: new Date(Date.now() - DAY),
      endsAt: new Date(Date.now() + DAY),
      source: "checkout",
    });
  }
  const deployment = await DeploymentModel.create({
    userId,
    productId: product._id,
    state: options.composeId ? "running" : "notDeployed",
    dokploy: options.composeId
      ? {
          projectId: "project",
          environmentId: "e",
          composeId: options.composeId,
          appName: options.composeId,
        }
      : null,
  });
  return {
    id: deployment.id as string,
    userId: userId.toString(),
    productId: product.id as string,
  };
}

/** Waits until no run is going. */
async function settled(id: string) {
  for (let i = 0; i < 200; i++) {
    const run = await DeploymentRunModel.findOne({ deploymentId: id })
      .sort({ _id: -1 })
      .exec();
    if (run && run.status !== "running") return run;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error("The run did not finish");
}

describe("a service in another build's Dokploy environment", () => {
  it("is refused before anything changes", async (t) => {
    t.mock.method(dokployService, "outsideStage", async () => "production");
    const stop = t.mock.method(dokployService, "stopCompose", async () => {});
    const { id, userId, productId } = await service("jo", {
      paid: true,
      composeId: "live",
    });
    for (const action of ["turnOff", "restart", "redeploy"] as const) {
      await assert.rejects(
        deploymentService.start(userId, productId, action, userId, "customer"),
        OutsideStageError,
      );
    }
    assert.equal((await DeploymentModel.findById(id))?.state, "running");
    assert.equal(await DeploymentRunModel.countDocuments(), 0);
    assert.equal(stop.mock.callCount(), 0);
  });

  it("is skipped by the sweep, which goes on with the rest", async (t) => {
    t.mock.method(dokployService, "outsideStage", async (id: string) =>
      id === "live" ? "production" : null,
    );
    t.mock.method(dokployService, "composeExists", async () => true);
    const stop = t.mock.method(dokployService, "stopCompose", async () => {});
    const live = await service("jo", { paid: false, composeId: "live" });
    const ours = await service("al", { paid: false, composeId: "ours" });

    assert.equal(await deploymentService.turnOffLapsed(), 1);
    await settled(ours.id);
    assert.deepEqual(
      stop.mock.calls.map((call) => call.arguments[0]),
      ["ours"],
    );
    assert.equal((await DeploymentModel.findById(live.id))?.state, "running");
  });

  it("keeps its name, folders and address to itself", async (t) => {
    t.mock.method(dokployService, "getEnvironment", async () => ({
      environmentId: "e2",
      composes: [],
      elsewhere: [{ name: "app-jo", environment: "production" }],
    }));
    const create = t.mock.method(dokployService, "createCompose", async () => {
      throw new Error("must not be made");
    });
    t.mock.method(cloudflareService, "checkAvailable", async () => undefined);
    const { id, userId, productId } = await service("jo", {
      paid: true,
      composeId: null,
    });
    await deploymentService.start(userId, productId, "deploy", userId, "admin");
    const run = await settled(id);
    assert.equal(run.status, "failed");
    assert.match(
      run.steps.map((step) => step.error ?? "").join(" "),
      /"app-jo" in its "production" environment/,
    );
    assert.equal(create.mock.callCount(), 0);
  });
});
