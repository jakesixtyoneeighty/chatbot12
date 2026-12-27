// Loopback stand-in for the Blob control API. The real SDK builds the signed
// URLs. Keep only metadata here and let browser tests stub the private CDN.
import { createServer } from "node:http";
import { json } from "node:stream/consumers";

const uploads = new Map();
const grants = new Map();

createServer(async (request, response) => {
  const { pathname, searchParams } = new URL(request.url, process.env.BLOB_URL);
  const send = (status, body) => {
    response.writeHead(status, {
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "PUT, OPTIONS",
      "Access-Control-Allow-Origin": process.env.APP_URL,
      "Content-Type": "application/json",
    });
    response.end(JSON.stringify(body));
  };
  if (request.method === "OPTIONS" || pathname === "/ping") {
    return send(200, {});
  }

  if (request.method === "PUT") {
    const scope = grants.get(searchParams.get("vercel-blob-delegation"));
    const key = searchParams.get("pathname");
    const contentType = request.headers["x-content-type"];
    let size = 0;
    try {
      for await (const chunk of request) {
        size += chunk.length;
      }
    } catch {
      // A navigation can cancel an upload while the mock is reading it.
      return response.destroy();
    }
    if (
      !scope?.operations?.includes("put") ||
      scope.pathname !== key ||
      scope.validUntil < Date.now() ||
      !searchParams.has("vercel-blob-signature") ||
      request.headers["x-vercel-blob-access"] !== "private" ||
      !scope.allowedContentTypes?.includes(contentType) ||
      size > scope.maximumSizeInBytes ||
      uploads.has(key)
    ) {
      return send(403, { error: { code: "forbidden" } });
    }
    const url = `https://testuploads.private.blob.vercel-storage.com/${key}`;
    const blob = { contentType, pathname: key, size, url };
    uploads.set(key, blob);
    return send(200, blob);
  }

  if (
    request.headers.authorization !== `Bearer ${process.env.TEST_IDENTITY}` ||
    request.headers["x-vercel-blob-store-id"] !== "testuploads"
  ) {
    return send(403, { error: { code: "forbidden" } });
  }
  if (request.method === "POST" && pathname === "/signed-token") {
    const body = await json(request).catch(() => null);
    if (!body) {
      return send(400, { error: { code: "bad_request" } });
    }
    const scope = { ...body, storeId: "testuploads" };
    const payload = Buffer.from(JSON.stringify(scope)).toString("base64url");
    const delegationToken = `${payload}.test`;
    grants.set(delegationToken, scope);
    return send(200, {
      clientSigningToken: "test-only",
      delegationToken,
      validUntil: scope.validUntil,
    });
  }

  // The SDK's head(pathname) uses GET with a url query parameter.
  const blob = uploads.get(searchParams.get("url"));
  return blob ? send(200, blob) : send(404, { error: { code: "not_found" } });
}).listen(Number(new URL(process.env.BLOB_URL).port), "127.0.0.1");
