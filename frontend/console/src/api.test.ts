import assert from "node:assert/strict";
import test from "node:test";
import { AdminApiError, createAdminApi } from "./api";

test("admin session requests include cookies and use the configured API origin", async () => {
  let requestUrl = "";
  let requestInit: RequestInit | undefined;
  const api = createAdminApi("https://api.example.test", async (input, init) => {
    requestUrl = String(input);
    requestInit = init;
    return Response.json({ code: 200, data: { authenticated: true }, trace_id: "req-1" });
  });

  assert.deepEqual(await api.login("admin@example.test", "secret"), { authenticated: true });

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
      { code: 1031, msg: "Invalid credentials", trace_id: "req-1" },
      { status: 401 },
    ),
  );

  await assert.rejects(api.getSession(), (error: unknown) => {
    assert.ok(error instanceof AdminApiError);
    assert.equal(error.status, 401);
    assert.equal(error.code, "1031");
    assert.equal(error.message, "Invalid credentials");
    return true;
  });
});

test("admin API unwraps successful create responses with HTTP 201", async () => {
  const created = { slug: "first-note", title: "First note" };
  const api = createAdminApi("https://api.example.test", async () =>
    Response.json(
      { code: 201, data: created, trace_id: "req-1" },
      { status: 201 },
    ),
  );

  assert.deepEqual(
    await api.createNote({
      slug: "first-note",
      title: "First note",
      summary: "Summary",
      bodyMarkdown: "Body",
    }),
    created,
  );
});

test("admin content lists continue fetching while a page is full", async () => {
  const requestedPages: string[] = [];
  const api = createAdminApi("https://api.example.test", async (input) => {
    const url = new URL(String(input));
    requestedPages.push(url.searchParams.get("index") ?? "");
    const pageIndex = Number(url.searchParams.get("index"));
    return Response.json({
      code: 200,
      data: {
        index: pageIndex,
        size: 100,
        items: pageIndex === 1 ? Array.from({ length: 100 }, (_, index) => ({ index })) : [],
      },
      trace_id: "req-1",
    });
  });

  const items = await api.listNotes();

  assert.equal(items.length, 100);
  assert.deepEqual(requestedPages, ["1", "2"]);
});

test("admin API exposes paginated category and tag management requests", async () => {
  const requests: { url: string; method: string }[] = [];
  const api = createAdminApi("https://api.example.test", async (input, init) => {
    const url = String(input);
    requests.push({ url, method: init?.method ?? "GET" });
    const data = new URL(url).search
      ? { items: [], index: 1, size: 100 }
      : {};
    return Response.json({ code: 200, data });
  });

  await api.listCategories();
  await api.createCategory({ name: "Backend", slug: "backend" });
  await api.updateCategory("category-id", { name: "Server", slug: "server" });
  await api.deleteCategory("category-id");
  await api.listTags();
  await api.createTag({ name: "TypeScript", slug: "typescript" });
  await api.updateTag("tag-id", { name: "TS", slug: "ts" });
  await api.deleteTag("tag-id");

  assert.deepEqual(requests.map(({ url, method }) => {
    const parsedUrl = new URL(url);
    return [parsedUrl.pathname + parsedUrl.search, method];
  }), [
    ["/api/v1/admin/categories?index=1&size=100", "GET"],
    ["/api/v1/admin/categories", "POST"],
    ["/api/v1/admin/categories/category-id", "PATCH"],
    ["/api/v1/admin/categories/category-id", "DELETE"],
    ["/api/v1/admin/tags?index=1&size=100", "GET"],
    ["/api/v1/admin/tags", "POST"],
    ["/api/v1/admin/tags/tag-id", "PATCH"],
    ["/api/v1/admin/tags/tag-id", "DELETE"],
  ]);
});

test("admin API rejects missing or non-origin configuration", async () => {
  const missing = createAdminApi("");
  await assert.rejects(missing.getSession(), /VITE_API_BASE_URL/);

  const withPath = createAdminApi("https://api.example.test/v1");
  await assert.rejects(withPath.getSession(), /没有路径/);
});
