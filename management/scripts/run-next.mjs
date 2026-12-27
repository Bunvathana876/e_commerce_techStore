#!/usr/bin/env node
import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PROBE_HOSTS = ["127.0.0.1", "::1", "0.0.0.0", "::"];
const IGNORED_ADDR_CODES = new Set(["EAFNOSUPPORT", "EADDRNOTAVAIL"]);

export function isPortFreeOnHost(port, host) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.once("error", (err) => {
      const code = err && typeof err === "object" ? err.code : undefined;
      if (code && IGNORED_ADDR_CODES.has(code)) {
        resolve({ free: true, skipped: true });
        return;
      }
      resolve({ free: false, code: code || "ERROR" });
    });
    server.listen({ port, host, exclusive: true }, () => {
      server.close(() => resolve({ free: true }));
    });
  });
}

export async function probePort(port, hosts = PROBE_HOSTS) {
  for (const host of hosts) {
    const res = await isPortFreeOnHost(port, host);
    if (!res.free) {
      return { available: false, busyHost: host, code: res.code };
    }
  }
  return { available: true, busyHost: null, code: null };
}

export async function resolveAvailablePort(preferredPort, options = {}) {
  const skipPorts = new Set(options.skipPorts || []);
  const maxAttempts = options.maxAttempts ?? 25;
  const probe = options.probeFn || probePort;

  const initial = await probe(preferredPort);
  if (initial.available) {
    return {
      port: preferredPort,
      relocated: false,
      conflict: null,
    };
  }

  for (let offset = 1; offset <= maxAttempts; offset += 1) {
    const candidate = preferredPort + offset;
    if (skipPorts.has(candidate)) continue;
    const check = await probe(candidate);
    if (check.available) {
      return {
        port: candidate,
        relocated: true,
        conflict: {
          requestedPort: preferredPort,
          busyHost: initial.busyHost,
          code: initial.code,
        },
      };
    }
  }

  throw new Error(
    `Unable to find an open port starting from ${preferredPort} after ${maxAttempts} attempts.`
  );
}

export function parseLauncherArgs(argv, env = process.env) {
  const [mode = "dev", ...rest] = argv;
  let appName = "Next.js App";
  let defaultPort = 3001;
  let explicitPort = null;
  let explicitHost = null;
  const skipPorts = new Set();
  const nextArgs = [];

  for (let i = 0; i < rest.length; i += 1) {
    const arg = rest[i];
    if (arg === "--app-name" && rest[i + 1]) {
      appName = rest[++i];
    } else if (arg === "--default-port" && rest[i + 1]) {
      defaultPort = Number.parseInt(rest[++i], 10);
    } else if (arg === "--skip-ports" && rest[i + 1]) {
      for (const part of rest[++i].split(",")) {
        const parsed = Number.parseInt(part.trim(), 10);
        if (Number.isFinite(parsed)) skipPorts.add(parsed);
      }
    } else if ((arg === "-p" || arg === "--port") && rest[i + 1]) {
      explicitPort = Number.parseInt(rest[++i], 10);
    } else if (arg.startsWith("--port=")) {
      explicitPort = Number.parseInt(arg.slice("--port=".length), 10);
    } else if ((arg === "-H" || arg === "--hostname") && rest[i + 1]) {
      explicitHost = rest[++i];
    } else if (arg.startsWith("--hostname=")) {
      explicitHost = arg.slice("--hostname=".length);
    } else {
      nextArgs.push(arg);
    }
  }

  const envPort = env.PORT ? Number.parseInt(env.PORT, 10) : null;
  const preferredPort =
    (Number.isFinite(explicitPort) ? explicitPort : null) ??
    (Number.isFinite(envPort) ? envPort : null) ??
    defaultPort;

  const hostname = explicitHost ?? (env.HOSTNAME ? env.HOSTNAME.trim() : null);
  const strictPort = env.STRICT_PORT === "true" || env.STRICT_PORT === "1";

  return {
    mode,
    appName,
    preferredPort,
    hostname: hostname || null,
    skipPorts,
    strictPort,
    nextArgs,
  };
}

async function main() {
  const config = parseLauncherArgs(process.argv.slice(2), process.env);

  if (config.strictPort) {
    const check = await probePort(config.preferredPort);
    if (!check.available) {
      console.error(
        `Error: Port ${config.preferredPort} is already in use on ${check.busyHost} (${check.code}).`
      );
      process.exit(1);
    }
  }

  const resolution = await resolveAvailablePort(config.preferredPort, {
    skipPorts: config.skipPorts,
  });

  if (resolution.relocated && resolution.conflict) {
    const { requestedPort, busyHost } = resolution.conflict;
    console.warn(
      `\n⚠ Port ${requestedPort} is already in use on ${busyHost} — http://localhost:${requestedPort} is currently served by another app or container.\n` +
        `→ Starting ${config.appName} on http://localhost:${resolution.port} instead.\n` +
        `  Tip: Stop the other service on port ${requestedPort} if you want ${config.appName} on http://localhost:${requestedPort}.\n`
    );
  }

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const binName = process.platform === "win32" ? "next.cmd" : "next";
  const nextBin = path.resolve(__dirname, "..", "node_modules", ".bin", binName);

  const cliArgs = [config.mode];
  if (config.hostname) {
    cliArgs.push("-H", config.hostname);
  }
  cliArgs.push("-p", String(resolution.port), ...config.nextArgs);

  const child = spawn(nextBin, cliArgs, {
    stdio: "inherit",
    env: {
      ...process.env,
      PORT: String(resolution.port),
    },
  });

  for (const sig of ["SIGINT", "SIGTERM"]) {
    process.on(sig, () => {
      if (!child.killed) child.kill(sig);
    });
  }

  child.on("exit", (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 0);
  });
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
