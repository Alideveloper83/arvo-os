import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import handler from "../.output/server/index.mjs";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicRoot = path.join(projectRoot, ".output", "public");
const requestedPort = process.argv.find((argument) => argument.startsWith("--port="))?.split("=", 2)[1]
  ?? (process.argv.includes("--port") ? process.argv[process.argv.indexOf("--port") + 1] : undefined);
const port = Number(process.env.PORT || requestedPort || 4173);

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

async function assetFetch(request) {
  const url = new URL(request.url);
  const relativePath = decodeURIComponent(url.pathname).replace(/^\/+/, "");
  const filePath = path.resolve(publicRoot, relativePath);
  const publicPrefix = `${publicRoot}${path.sep}`;

  if (filePath !== publicRoot && !filePath.startsWith(publicPrefix)) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const body = await fs.readFile(filePath);
    const extension = path.extname(filePath).toLowerCase();
    return new Response(request.method === "HEAD" ? null : body, {
      headers: { "content-type": contentTypes[extension] || "application/octet-stream" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

const assets = { fetch: assetFetch };

function requestBody(request) {
  return request.method === "GET" || request.method === "HEAD" ? undefined : request;
}

const server = http.createServer(async (nodeRequest, nodeResponse) => {
  try {
    const url = new URL(nodeRequest.url || "/", `http://${nodeRequest.headers.host || `127.0.0.1:${port}`}`);
    const headers = new Headers();
    for (const [name, value] of Object.entries(nodeRequest.headers)) {
      if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(", ") : value);
    }

    const request = new Request(url, {
      method: nodeRequest.method,
      headers,
      body: requestBody(nodeRequest),
      duplex: "half",
    });
    const response = await handler.fetch(request, { ASSETS: assets });

    nodeResponse.writeHead(response.status, Object.fromEntries(response.headers));
    nodeResponse.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    nodeResponse.statusCode = 500;
    nodeResponse.end(error instanceof Error ? error.stack || error.message : String(error));
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Built ArVO preview: http://127.0.0.1:${port}`);
});
