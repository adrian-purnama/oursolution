import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  cloudflareTunnelId,
  dokployStage,
  isDevelopmentBuild,
  midtransNotificationUrl,
  positiveNumber,
} from "./env";

describe("midtransNotificationUrl", () => {
  it("builds the URL from the backend's public URL", () => {
    assert.equal(
      midtransNotificationUrl(undefined, "https://api.example.com"),
      "https://api.example.com/payments/midtrans/notification",
    );
  });

  it("lets MIDTRANS_NOTIFICATION_URL win", () => {
    assert.equal(
      midtransNotificationUrl(
        " https://hooks.example.com/midtrans ",
        "https://api.example.com",
      ),
      "https://hooks.example.com/midtrans",
    );
  });

  it("sends nothing for an address Midtrans cannot reach", () => {
    assert.equal(midtransNotificationUrl(undefined, "http://localhost:8000"), null);
    assert.equal(midtransNotificationUrl(undefined, "http://127.0.0.1:8000"), null);
    assert.equal(midtransNotificationUrl(undefined, "http://api.localhost"), null);
    assert.equal(midtransNotificationUrl("", null), null);
  });
});

describe("isDevelopmentBuild", () => {
  it("accepts development, dev and suffixed variants", () => {
    for (const name of [
      "development",
      "DEVELOPMENT",
      "dev",
      "development-fedier",
      "Development-Fedier",
      "dev-api",
      "development_two",
    ]) {
      assert.equal(isDevelopmentBuild(name), true, name);
    }
  });

  it("rejects everything else", () => {
    for (const name of [
      "production",
      "staging",
      "developmentfedier",
      "development-",
      "devops",
      "prod-development",
    ]) {
      assert.equal(isDevelopmentBuild(name), false, name);
    }
  });
});

describe("dokployStage", () => {
  it("lets only a production build into production", () => {
    for (const name of ["production", "Production", "prod", "prod-fedier"]) {
      assert.equal(dokployStage(name), "production", name);
    }
    for (const name of [
      "development",
      "development-fedier",
      "uat",
      "test",
      "productions",
      "pre-production",
    ]) {
      assert.equal(dokployStage(name), "testing", name);
    }
  });
});

describe("cloudflareTunnelId", () => {
  const id = "83a32c25-073c-4231-ba4f-803d4b667325";

  it("takes a UUID, or the ID inside a tunnel token", () => {
    assert.equal(cloudflareTunnelId(` ${id.toUpperCase()} `), id);
    const token = Buffer.from(
      JSON.stringify({ a: "account", t: id, s: "secret" }),
    ).toString("base64");
    assert.equal(cloudflareTunnelId(token), id);
  });

  it("is null when unset or unreadable", () => {
    assert.equal(cloudflareTunnelId(undefined), null);
    assert.equal(cloudflareTunnelId("not-a-tunnel"), null);
  });
});

describe("positiveNumber", () => {
  it("reads a positive number, decimals included", () => {
    assert.equal(positiveNumber("16250"), 16250);
    assert.equal(positiveNumber(" 16250.5 "), 16250.5);
  });

  it("is null when unset or not positive", () => {
    assert.equal(positiveNumber(undefined), null);
    assert.equal(positiveNumber(""), null);
    assert.equal(positiveNumber("0"), null);
    assert.equal(positiveNumber("abc"), null);
  });
});
