import assert from "node:assert/strict";
import test from "node:test";
import { loadConfig } from "./env.js";

const validEnv: NodeJS.ProcessEnv = {
  MONGODB_URI: "mongodb://localhost:27017",
  MONGODB_DB: "codeliter",
  ADMIN_EMAIL: "admin@example.com",
  ADMIN_PASSWORD_HASH: `${"a".repeat(22)}:${"b".repeat(86)}`,
};

test("loadConfig defaults to listening on all interfaces", () => {
  assert.equal(loadConfig(validEnv).host, "0.0.0.0");
});

test("loadConfig uses the configured host", () => {
  assert.equal(loadConfig({ ...validEnv, HOST: "127.0.0.1" }).host, "127.0.0.1");
});

test("loadConfig validates and preserves the public origin", () => {
  const config = loadConfig({
    ...validEnv,
    ADMIN_ORIGIN: "https://console.codeliter.me",
    PUBLIC_ORIGIN: "https://codeliter.me",
  });
  assert.equal(config.adminOrigin, "https://console.codeliter.me");
  assert.equal(config.publicOrigin, "https://codeliter.me");
  assert.throws(
    () => loadConfig({ ...validEnv, PUBLIC_ORIGIN: "https://codeliter.me/path" }),
    /PUBLIC_ORIGIN must be an HTTP\(S\) origin without a path/,
  );
});
