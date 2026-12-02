const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const app = require("../src/app");

function request(server, method, path, body = null) {
  return new Promise((resolve, reject) => {
    const address = server.address();
    const payload = body ? JSON.stringify(body) : null;

    const req = http.request(
      {
        hostname: "127.0.0.1",
        port: address.port,
        path,
        method,
        headers: payload
          ? {
              "Content-Type": "application/json",
              "Content-Length": Buffer.byteLength(payload)
            }
          : {}
      },
      (res) => {
        let raw = "";
        res.on("data", (chunk) => (raw += chunk));
        res.on("end", () => {
          resolve({
            status: res.statusCode,
            body: raw ? JSON.parse(raw) : null
          });
        });
      }
    );

    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test("GET /health mengembalikan status ok", async () => {
  const server = app.listen(0);
  try {
    const res = await request(server, "GET", "/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.status, "ok");
  } finally {
    server.close();
  }
});

test("GET /api/notes mengembalikan daftar catatan", async () => {
  const server = app.listen(0);
  try {
    const res = await request(server, "GET", "/api/notes");
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.data));
  } finally {
    server.close();
  }
});
