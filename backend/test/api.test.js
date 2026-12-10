import test, { before, after } from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-only-secret-with-at-least-32-characters";
process.env.CLIENT_ORIGIN = "http://localhost:4200";
const { default: app } = await import("../src/server.js");
let server;
let root;
before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  root = `http://127.0.0.1:${server.address().port}`;
});
after(async () => new Promise((resolve) => server.close(resolve)));

async function login(email = "analyst@test.com", password = "demo123") {
  const response = await fetch(`${root}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return { response, body: await response.json() };
}

test("health endpoint is public", async () => {
  const response = await fetch(`${root}/api/health`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status, "ok");
});

test("login rejects invalid credentials and issues analyst token", async () => {
  const invalid = await login("analyst@test.com", "wrong");
  assert.equal(invalid.response.status, 401);
  const valid = await login();
  assert.equal(valid.response.status, 200);
  assert.equal(valid.body.user.role, "analyst");
});

test("analyst sees only assigned borrowers and internal fields are omitted", async () => {
  const { body } = await login();
  const response = await fetch(`${root}/api/borrowers`, {
    headers: { authorization: `Bearer ${body.token}` },
  });
  assert.equal(response.status, 200);
  const rows = await response.json();
  assert.ok(rows.length > 0);
  assert.ok(
    rows.every(
      (row) => !("assignedAnalyst" in row) && !("transactions" in row),
    ),
  );
  assert.ok(rows.every((row) => row.id !== "B126"));
});

test("borrower cannot list portfolio or read another borrower's record", async () => {
  const { body } = await login("borrower@test.com");
  const headers = { authorization: `Bearer ${body.token}` };
  assert.equal((await fetch(`${root}/api/borrowers`, { headers })).status, 403);
  assert.equal(
    (await fetch(`${root}/api/borrowers/B124`, { headers })).status,
    403,
  );
  assert.equal(
    (await fetch(`${root}/api/borrowers/B123`, { headers })).status,
    200,
  );
});

test("missing and invalid bearer tokens are rejected", async () => {
  assert.equal((await fetch(`${root}/api/dashboard/summary`)).status, 401);
  assert.equal(
    (
      await fetch(`${root}/api/dashboard/summary`, {
        headers: { authorization: "Bearer not-a-token" },
      })
    ).status,
    401,
  );
});

test("missed-EMI simulation does not mutate original data", async () => {
  const { body } = await login();
  const headers = {
    authorization: `Bearer ${body.token}`,
    "content-type": "application/json",
  };
  const before = await (
    await fetch(`${root}/api/borrowers/B123`, { headers })
  ).json();
  const simulation = await (
    await fetch(`${root}/api/borrowers/B123/simulate-missed-emi`, {
      method: "POST",
      headers,
      body: "{}",
    })
  ).json();
  const after = await (
    await fetch(`${root}/api/borrowers/B123`, { headers })
  ).json();
  assert.equal(simulation.message.includes("not changed"), true);
  assert.equal(before.risk.score, after.risk.score);
});
