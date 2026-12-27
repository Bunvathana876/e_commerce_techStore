import assert from "node:assert/strict";
import net from "node:net";
import { describe, it } from "node:test";
import {
  parseLauncherArgs,
  probePort,
  resolveAvailablePort,
} from "../../../scripts/run-next.mjs";
import { isAllowlistedOrigin } from "../auth.ts";

function listenOnLoopback() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen({ port: 0, host: "127.0.0.1", exclusive: true }, () => {
      const addr = server.address();
      resolve({
        server,
        port: typeof addr === "object" && addr ? addr.port : 0,
      });
    });
  });
}

function closeServer(server) {
  return new Promise((resolve) => server.close(() => resolve()));
}

describe("Storefront multi-interface port launcher", () => {
  it("detects a 127.0.0.1 loopback listener that would shadow wildcard 0.0.0.0", async () => {
    const { server, port } = await listenOnLoopback();
    try {
      const status = await probePort(port);
      assert.equal(status.available, false);
      assert.equal(status.busyHost, "127.0.0.1");
      assert.equal(status.code, "EADDRINUSE");
    } finally {
      await closeServer(server);
    }
  });

  it("relocates past reserved sibling port 3001 to 3002 when 3000 is occupied", async () => {
    const result = await resolveAvailablePort(3000, {
      skipPorts: [3001],
      probeFn: async (candidate) =>
        candidate === 3000
          ? { available: false, busyHost: "127.0.0.1", code: "EADDRINUSE" }
          : { available: true, busyHost: null, code: null },
    });

    assert.equal(result.relocated, true);
    assert.equal(result.port, 3002);
    assert.equal(result.conflict?.requestedPort, 3000);
    assert.equal(result.conflict?.busyHost, "127.0.0.1");
  });

  it("keeps preferred port 3000 when all interfaces are free", async () => {
    const result = await resolveAvailablePort(3000, {
      skipPorts: [3001],
      probeFn: async () => ({ available: true, busyHost: null, code: null }),
    });

    assert.equal(result.relocated, false);
    assert.equal(result.port, 3000);
    assert.equal(result.conflict, null);
  });

  it("parses Docker PORT/HOSTNAME env vars and CLI overrides cleanly", () => {
    const dockerCfg = parseLauncherArgs(
      ["dev", "--app-name", "Blue Panda Storefront", "--default-port", "3000", "--skip-ports", "3001"],
      { PORT: "3000", HOSTNAME: "0.0.0.0" }
    );
    assert.equal(dockerCfg.mode, "dev");
    assert.equal(dockerCfg.preferredPort, 3000);
    assert.equal(dockerCfg.hostname, "0.0.0.0");
    assert.equal(dockerCfg.skipPorts.has(3001), true);

    const overrideCfg = parseLauncherArgs(
      ["dev", "--default-port", "3000", "-p", "3005", "--turbo"],
      {}
    );
    assert.equal(overrideCfg.preferredPort, 3005);
    assert.equal(overrideCfg.hostname, null);
    assert.deepEqual(overrideCfg.nextArgs, ["--turbo"]);
  });

  it("allowlists relocated local storefront origins 3002 and 3003", () => {
    assert.equal(isAllowlistedOrigin("http://localhost:3002"), true);
    assert.equal(isAllowlistedOrigin("http://127.0.0.1:3002"), true);
    assert.equal(isAllowlistedOrigin("http://localhost:3003"), true);
  });
});
