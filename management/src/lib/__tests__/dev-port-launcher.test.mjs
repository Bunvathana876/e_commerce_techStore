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

describe("Management multi-interface port launcher", () => {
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

  it("relocates past reserved sibling port 3000 and occupied 3001 to 3002", async () => {
    const result = await resolveAvailablePort(3001, {
      skipPorts: [3000],
      probeFn: async (candidate) =>
        candidate === 3001
          ? { available: false, busyHost: "127.0.0.1", code: "EADDRINUSE" }
          : { available: true, busyHost: null, code: null },
    });

    assert.equal(result.relocated, true);
    assert.equal(result.port, 3002);
    assert.equal(result.conflict?.requestedPort, 3001);
    assert.equal(result.conflict?.busyHost, "127.0.0.1");
  });

  it("keeps preferred port 3001 when all interfaces are free", async () => {
    const result = await resolveAvailablePort(3001, {
      skipPorts: [3000],
      probeFn: async () => ({ available: true, busyHost: null, code: null }),
    });

    assert.equal(result.relocated, false);
    assert.equal(result.port, 3001);
    assert.equal(result.conflict, null);
  });

  it("parses Docker PORT/HOSTNAME env vars and STRICT_PORT cleanly", () => {
    const dockerCfg = parseLauncherArgs(
      ["dev", "--app-name", "Blue Panda Management", "--default-port", "3001", "--skip-ports", "3000"],
      { PORT: "3001", HOSTNAME: "0.0.0.0", STRICT_PORT: "true" }
    );
    assert.equal(dockerCfg.mode, "dev");
    assert.equal(dockerCfg.preferredPort, 3001);
    assert.equal(dockerCfg.hostname, "0.0.0.0");
    assert.equal(dockerCfg.strictPort, true);
    assert.equal(dockerCfg.skipPorts.has(3000), true);
  });

  it("allowlists relocated local origins 3002 and 3003 in non-production", () => {
    assert.equal(isAllowlistedOrigin("http://localhost:3002"), true);
    assert.equal(isAllowlistedOrigin("http://127.0.0.1:3002"), true);
    assert.equal(isAllowlistedOrigin("http://localhost:3003"), true);
  });
});
