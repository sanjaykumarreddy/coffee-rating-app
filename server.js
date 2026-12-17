const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const publicDir = path.join(__dirname, "public");
const dataDir = path.join(__dirname, "data");
const dbPath = process.env.DB_PATH || path.join(dataDir, "coffee.db");

function ensureDatabase(databaseFile) {
  fs.mkdirSync(path.dirname(databaseFile), { recursive: true });
  const db = new DatabaseSync(databaseFile);

  db.exec(`
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      votes INTEGER NOT NULL DEFAULT 0
    )
  `);

  const count = db.prepare("SELECT COUNT(*) AS count FROM items").get().count;
  if (count === 0) {
    const insert = db.prepare(
      "INSERT INTO items (name, description, votes) VALUES (?, ?, ?)"
    );
    const seedItems = [
      ["Midnight Espresso", "Bold, dark chocolate, and caramel", 0],
      ["Honey Process", "Sweet citrus and wildflower honey", 0],
      ["Kenya AA", "Bright berry acidity with a crisp finish", 0],
      ["Colombian Single Origin", "Smooth, balanced, and nutty", 0],
      ["Ethiopian Yirgacheffe", "Floral, tea-like, and delicately fruity", 0],
      ["Cinnamon Flat White", "Velvety milk with warm spice", 0]
    ];
    for (const item of seedItems) {
      insert.run(...item);
    }
  }

  return db;
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  response.end(JSON.stringify(payload));
}

function createServer(databaseFile = dbPath) {
  const db = ensureDatabase(databaseFile);

  const server = http.createServer((request, response) => {
    const requestUrl = new URL(request.url, "http://localhost");

    if (request.method === "GET" && requestUrl.pathname === "/items") {
      const items = db
        .prepare("SELECT id, name, description, votes FROM items ORDER BY votes DESC, id ASC")
        .all();
      sendJson(response, 200, items);
      return;
    }

    const voteMatch = requestUrl.pathname.match(/^\/items\/(\d+)\/vote$/);
    if (request.method === "POST" && voteMatch) {
      const id = Number(voteMatch[1]);
      const updated = db
        .prepare("UPDATE items SET votes = votes + 1 WHERE id = ?")
        .run(id);

      if (updated.changes === 0) {
        sendJson(response, 404, { error: "Item not found" });
        return;
      }

      const item = db
        .prepare("SELECT id, name, description, votes FROM items WHERE id = ?")
        .get(id);
      sendJson(response, 200, item);
      return;
    }

    if (request.method === "GET") {
      const relativePath =
        requestUrl.pathname === "/" ? "index.html" : requestUrl.pathname.slice(1);
      const filePath = path.resolve(publicDir, relativePath);

      if (!filePath.startsWith(publicDir + path.sep)) {
        sendJson(response, 403, { error: "Forbidden" });
        return;
      }

      fs.readFile(filePath, (error, content) => {
        if (error) {
          sendJson(response, 404, { error: "Not found" });
          return;
        }

        const mimeTypes = {
          ".html": "text/html; charset=utf-8",
          ".css": "text/css; charset=utf-8",
          ".js": "text/javascript; charset=utf-8"
        };
        response.writeHead(200, {
          "Content-Type": mimeTypes[path.extname(filePath)] || "application/octet-stream"
        });
        response.end(content);
      });
      return;
    }

    sendJson(response, 404, { error: "Not found" });
  });

  server.on("close", () => db.close());
  return server;
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const server = createServer();
  server.listen(port, () => {
    console.log(`Coffee Rating App listening on http://localhost:${port}`);
  });
}

module.exports = { createServer, ensureDatabase };
