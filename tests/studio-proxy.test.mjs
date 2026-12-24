import test from "node:test";
import assert from "node:assert/strict";
import { proxyStudio } from "../functions/_lib/studio-proxy.js";

test("returns a clear 503 when the account service binding is missing", async () => {
  const request = new Request("https://studio.example/api/studio/auth/me");
  const response = await proxyStudio({ request, env: {} }, "/api/me", ["GET"]);
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /STUDIO_API/);
});

test("rejects state-changing requests from a different origin", async () => {
  let called = false;
  const request = new Request("https://studio.example/api/studio/auth/login", {
    method: "POST",
    headers: {
      Origin: "https://attacker.example",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "username=test&password=not-a-real-password",
  });
  const response = await proxyStudio({
    request,
    env: { STUDIO_API: { fetch: async () => { called = true; return new Response(); } } },
  }, "/login", ["POST"]);
  assert.equal(response.status, 403);
  assert.equal(called, false);
});

test("forwards the signed-in browser request and preserves the session cookie redirect", async () => {
  let forwarded;
  const request = new Request("https://studio.example/api/studio/auth/login", {
    method: "POST",
    headers: {
      Origin: "https://studio.example",
      Cookie: "nasamat.sid=opaque-session",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "username=creator&password=long-enough-password",
  });
  const response = await proxyStudio({
    request,
    env: {
      STUDIO_API: {
        fetch: async (upstream) => {
          forwarded = upstream;
          return new Response(null, {
            status: 303,
            headers: {
              Location: "/dashboard",
              "Set-Cookie": "nasamat.sid=opaque-session; Path=/; HttpOnly; Secure; SameSite=Lax",
            },
          });
        },
      },
    },
  }, "/login", ["POST"]);

  assert.equal(forwarded.url, "https://studio.example/login");
  assert.equal(forwarded.method, "POST");
  assert.equal(forwarded.headers.get("cookie"), "nasamat.sid=opaque-session");
  assert.equal(forwarded.redirect, "manual");
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "/dashboard");
  assert.match(response.headers.get("set-cookie") || "", /HttpOnly/);
});

test("rejects methods not explicitly allowed by a route", async () => {
  const request = new Request("https://studio.example/api/studio/settings", { method: "POST" });
  const response = await proxyStudio({
    request,
    env: { STUDIO_API: { fetch: async () => new Response() } },
  }, "/api/studio/settings", ["GET", "PUT"]);
  assert.equal(response.status, 405);
});
