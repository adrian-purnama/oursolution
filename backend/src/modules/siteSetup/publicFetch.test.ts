import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lookupVia } from "./publicFetch";

describe("lookupVia", () => {
  const fallback = (
    _host: string,
    _options: object,
    callback: (error: null, address: string, family: number) => void,
  ) => callback(null, "10.0.0.1", 4);

  it("answers from the first resolver", (_, done) => {
    const lookup = lookupVia(
      (_host, cb) => cb(null, ["1.2.3.4", "5.6.7.8"]),
      fallback,
    );
    lookup("site.example.com", {}, (error, address, family) => {
      assert.equal(error, null);
      assert.equal(address, "1.2.3.4");
      assert.equal(family, 4);
      done();
    });
  });

  it("gives every address when asked for all", (_, done) => {
    const lookup = lookupVia(
      (_host, cb) => cb(null, ["1.2.3.4", "5.6.7.8"]),
      fallback,
    );
    lookup("site.example.com", { all: true }, (error, addresses) => {
      assert.equal(error, null);
      assert.deepEqual(addresses, [
        { address: "1.2.3.4", family: 4 },
        { address: "5.6.7.8", family: 4 },
      ]);
      done();
    });
  });

  it("falls back to the system lookup when that resolver fails", (_, done) => {
    const failing = (
      _host: string,
      cb: (error: NodeJS.ErrnoException, a: string[]) => void,
    ) => cb(Object.assign(new Error("timeout"), { code: "ETIMEOUT" }), []);
    const lookup = lookupVia(failing, fallback);
    lookup("site.example.com", {}, (error, address) => {
      assert.equal(error, null);
      assert.equal(address, "10.0.0.1");
      done();
    });
  });
});
