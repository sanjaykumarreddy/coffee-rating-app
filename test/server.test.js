const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const { createServer } = require("../server");

function request(server, method, pathname) {
  return new Promise((resolve, reject) => {
    const address = server.address();
    const req = require("node:http").request(
      {
        host: "127.0.0.1",
        port: address.port,
        method,
        path: pathname
      },
      (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          body += chunk;
        });
        response.on("end", () => {
          resolve({ status: response.statusCode, body, headers: response.headers });
        });
      }
    );
    req.on("error", reject);
    req.end();
  });
}

test("items persist and unknown items return 404", async (t) => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "coffee-app-"));
  const dbPath = path.join(tempDir, "test.db");
  const server = createServer(dbPath);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  const initial = await request(server, "GET", "/items");
  assert.equal(initial.status, 200);
  const items = JSON.parse(initial.body);
  assert.ok(items.length >= 4);

  const vote = await request(server, "POST", `/items/${items[0].id}/vote`);
  assert.equal(vote.status, 200);
  assert.equal(JSON.parse(vote.body).votes, items[0].votes + 1);

  const missing = await request(server, "POST", "/items/999999/vote");
  assert.equal(missing.status, 404);
});
