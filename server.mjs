import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer, request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const host = "127.0.0.1";
const dist = new URL("./dist/", import.meta.url);
const assets = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/ui.css", ["ui.css", "text/css; charset=utf-8"]],
  ["/admin.css", ["admin.css", "text/css; charset=utf-8"]],
  ["/atelier.css", ["atelier.css", "text/css; charset=utf-8"]],
  ["/assets/continuum.svg", ["assets/continuum.svg", "image/svg+xml"]],
  ["/assets/care-orbit.svg", ["assets/care-orbit.svg", "image/svg+xml"]],
  [
    "/assets/vazirmatn-arabic-wght-normal.woff2",
    ["assets/vazirmatn-arabic-wght-normal.woff2", "font/woff2"],
  ],
  [
    "/assets/vazirmatn-latin-wght-normal.woff2",
    ["assets/vazirmatn-latin-wght-normal.woff2", "font/woff2"],
  ],
]);

function reply(res, status, message) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(JSON.stringify({ message }));
}

export function frontendPort() {
  const port = Number(process.env.FRONT_PORT || 5173);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("FRONT_PORT must be between 1 and 65535");
  return port;
}

// Both Vite's development server and the local dist server use this proxy.
export function createLocalProxy(apiUrl) {
  const upstream = new URL(apiUrl);
  if (
    !["http:", "https:"].includes(upstream.protocol) ||
    (upstream.protocol === "http:" &&
      !["localhost", "127.0.0.1", "[::1]"].includes(upstream.hostname)) ||
    upstream.username ||
    upstream.password ||
    upstream.pathname !== "/" ||
    upstream.search ||
    upstream.hash
  ) {
    throw new Error(
      "API_URL must be an HTTPS origin, or HTTP on loopback (e.g. http://localhost:5080)",
    );
  }
  const send = upstream.protocol === "https:" ? httpsRequest : httpRequest;
  return (req, res, next) => {
    res.setHeader("x-content-type-options", "nosniff");
    res.setHeader("referrer-policy", "no-referrer");
    const localPort = req.socket.localPort;
    const localHosts = [`${host}:${localPort}`, `localhost:${localPort}`];
    if (
      !localHosts.includes(req.headers.host) ||
      (req.headers.origin &&
        req.headers.origin !== `http://${req.headers.host}`)
    ) {
      return reply(res, 403, "Local same-origin requests only.");
    }
    if (
      !req.url?.startsWith("/") ||
      req.url.startsWith("//") ||
      /[\\#\s]|%(?:2f|5c)/i.test(req.url.split("?")[0])
    ) {
      return reply(res, 400, "Invalid request path.");
    }
    const url = new URL(req.url, `http://${host}`);
    const isApi = url.pathname.startsWith("/api/");
    const isImage = url.pathname.startsWith("/images/products/");
    const readOnly = req.method === "GET" || req.method === "HEAD";
    if (isApi || isImage) {
      if (!readOnly && !(isApi && ["POST", "PUT"].includes(req.method)))
        return reply(res, 405, "Method not allowed.");
      const allowedHeaders = isApi
        ? ["authorization", "accept", "content-type", "content-length"]
        : ["accept"];
      const headers = Object.fromEntries(
        allowedHeaders.flatMap((key) =>
          req.headers[key] === undefined ? [] : [[key, req.headers[key]]],
        ),
      );
      const proxy = send(
        upstream,
        {
          path: url.pathname + url.search,
          method: req.method,
          headers,
          timeout: 30000,
        },
        (result) => {
          if (
            result.statusCode >= 300 &&
            result.statusCode < 400 &&
            result.statusCode !== 304
          ) {
            result.resume();
            return reply(
              res,
              502,
              "The API returned a redirect. Set API_URL to the final server origin.",
            );
          }
          res.statusCode = result.statusCode;
          res.setHeader("cache-control", "no-store");
          for (const key of [
            "content-type",
            "content-length",
            "content-encoding",
            "www-authenticate",
          ]) {
            if (result.headers[key] !== undefined)
              res.setHeader(key, result.headers[key]);
          }
          result.on("error", () => res.destroy());
          result.pipe(res);
        },
      );
      proxy.on("timeout", () => proxy.destroy(new Error("API timeout")));
      proxy.on("error", () => {
        if (res.destroyed) return;
        if (res.headersSent) res.destroy();
        else
          reply(
            res,
            502,
            "The API is unavailable. Check API_URL and the backend process.",
          );
      });
      res.on("close", () => {
        if (!res.writableFinished) proxy.destroy();
      });
      req.on("error", () => proxy.destroy());
      req.pipe(proxy);
      return;
    }
    return next(url.pathname, readOnly);
  };
}

export function createFrontServer(apiUrl) {
  const proxy = createLocalProxy(apiUrl);
  return createServer((req, res) => {
    res.setHeader(
      "content-security-policy",
      "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    );
    proxy(req, res, (pathname, readOnly) => serveDist(res, pathname, readOnly, req.method === "HEAD"));
  });
}

async function serveDist(res, pathname, readOnly, isHead) {
  const bundle = /^\/assets\/[a-zA-Z0-9_-]+-[a-zA-Z0-9_-]{8}\.(js|css)$/.exec(pathname);
  const asset = assets.get(pathname) ?? (bundle && [pathname.slice(1),
    bundle[1] === "js" ? "text/javascript; charset=utf-8" : "text/css; charset=utf-8"]);
  if (!asset) return reply(res, 404, "Page not found.");
  if (!readOnly) return reply(res, 405, "Method not allowed.");
  try {
    const bytes = await readFile(new URL(asset[0], dist));
    res.writeHead(200, {
      "content-type": asset[1],
      "content-length": bytes.length,
      "cache-control": "no-store",
    });
    res.end(isHead ? undefined : bytes);
  } catch (error) {
    if (error.code === "ENOENT") return reply(res, 404, "Asset not found.");
    reply(res, 500, "Unable to read the frontend asset.");
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  if (!existsSync(new URL("index.html", dist)))
    throw new Error("The React build is missing. Run npm run build before npm start.");
  const port = frontendPort();
  const apiUrl = process.env.API_URL || "http://localhost:5080";
  const server = createFrontServer(apiUrl);
  server.on("error", (error) => {
    console.error(`Frontend could not start: ${error.message}`);
    process.exitCode = 1;
  });
  server.listen(port, host, () => {
    console.log(`Frontend: http://${host}:${port}/`);
    console.log(`API:      ${new URL(apiUrl).origin}`);
  });
}
