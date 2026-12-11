
import http from "node:http";

const PORT = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200);
    return res.end(JSON.stringify({
      status: "online",
      app: "FELIX AI CONTENT CREATOR"
    }));
  }

  if (req.method === "POST" && req.url === "/api/generate") {
    let body = "";

    for await (const chunk of req) {
      body += chunk;
      if (body.length > 100000) {
        res.writeHead(413);
        return res.end(JSON.stringify({
          error: "Request too large"
        }));
      }
    }

    try {
      const data = JSON.parse(body);

      if (!data.prompt || typeof data.prompt !== "string") {
        res.writeHead(400);
        return res.end(JSON.stringify({
          error: "Please provide a prompt."
        }));
      }

      res.writeHead(501);
      return res.end(JSON.stringify({
        message: "Backend is running. AI generation is not connected yet."
      }));

    } catch {
      res.writeHead(400);
      return res.end(JSON.stringify({
        error: "Invalid JSON."
      }));
    }
  }

  res.writeHead(404);
  res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`FELIX AI backend running on port ${PORT}`);
});
