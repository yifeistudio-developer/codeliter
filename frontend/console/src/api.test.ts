import assert from "node:assert/strict";
import test from "node:test";
import { AdminApiError, createAdminApi } from "./api";

test("admin session requests include cookies and use the configured API origin", async () => {
  let requestUrl = "";
  let requestInit: RequestInit | undefined;
  const api = createAdminApi("https://api.example.test", async (input, init) => {
    requestUrl = String(input);
    requestInit = init;
    return Response.json({ authenticated: true });
  });

  await api.login("admin@example.test", "secret");

  assert.equal(requestUrl, "https://api.example.test/api/v1/admin/session");
  assert.equal(requestInit?.credentials, "include");
  assert.equal(requestInit?.method, "POST");
  assert.equal(requestInit?.headers instanceof Headers, true);
  assert.equal(new Headers(requestInit?.headers).get("Content-Type"), "application/json");
  assert.deepEqual(JSON.parse(String(requestInit?.body)), {
    email: "admin@example.test",
    password: "secret",
  });
});

test("admin API errors retain the HTTP status and backend error code", async () => {
  const api = createAdminApi("https://api.example.test", async () =>
    Response.json(
      { error: { code: "INVALID_CREDENTIALS", message: "Invalid credentials" } },
      { status: 401 },
    ),
  );

  await assert.rejects(api.getSession(), (error: unknown) => {
    assert.ok(error instanceof AdminApiError);
    assert.equal(error.status, 401);
    assert.equal(error.code, "INVALID_CREDENTIALS");
    assert.equal(error.message, "Invalid credentials");
    return true;
  });
});

test("admin content lists continue fetching while a page is full", async () => {
  const requestedPages: string[] = [];
  const api = createAdminApi("https://api.example.test", async (input) => {
    const url = new URL(String(input));
    requestedPages.push(url.searchParams.get("index") ?? "");
    const pageIndex = Number(url.searchParams.get("index"));
    return Response.json({
      index: pageIndex,
      size: 100,
      items: pageIndex === 1 ? Array.from({ length: 100 }, (_, index) => ({ index })) : [],
    });
  });

  const items = await api.listNotes();

  assert.equal(items.length, 100);
  assert.deepEqual(requestedPages, ["1", "2"]);
});

test("admin API rejects missing or non-origin configuration", async () => {
  const missing = createAdminApi("");
  await assert.rejects(missing.getSession(), /VITE_API_BASE_URL/);

  const withPath = createAdminApi("https://api.example.test/v1");
  await assert.rejects(withPath.getSession(), /没有路径/);
});
