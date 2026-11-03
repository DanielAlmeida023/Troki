import { createServer } from 'node:http';
import type { User } from '../../src/modules/auth/domain/identity.js';
interface TestPayload {
  [key: string]: unknown;
  id: string;
  nonce: string;
  csrfToken: string;
  user: User;
  sizeBytes: number;
  url: string;
  data: Array<Record<string, unknown>>;
  total: number;
  unit_price_tl: number;
  scenarios: unknown[];
}
export function testClient(handler: (req: Request) => Promise<Response>) {
  return {
    async inject(input: {
      method?: string;
      url: string;
      headers?: Record<string, string>;
      payload?: unknown;
    }) {
      const headers = new Headers(input.headers);
      let body: BodyInit | undefined;
      if (input.payload !== undefined) {
        if (Buffer.isBuffer(input.payload)) body = new Uint8Array(input.payload);
        else {
          headers.set('content-type', 'application/json');
          body = JSON.stringify(input.payload);
        }
      }
      const response = await handler(
        new Request(new URL(input.url, 'http://localhost:3000'), {
          method: input.method ?? 'GET',
          headers,
          body,
        }),
      );
      const rawPayload = Buffer.from(await response.arrayBuffer());
      return {
        statusCode: response.status,
        body: rawPayload.toString(),
        rawPayload,
        headers: Object.fromEntries(response.headers),
        json: () => JSON.parse(rawPayload.toString()) as TestPayload,
        cookies: response.headers.getSetCookie().map((cookie) => {
          const pair = cookie.split(';')[0]!;
          const pos = pair.indexOf('=');
          return { name: pair.slice(0, pos), value: decodeURIComponent(pair.slice(pos + 1)) };
        }),
      };
    },
    async close() {
      /* Web handlers have no listening socket. */
    },
  };
}
// Only for testing Web handlers over TCP; production is served exclusively by Next.js.
export async function serveTestHandler(handler: (request: Request) => Promise<Response>) {
  const server = createServer(async (req, res) => {
    const parts: Buffer[] = [];
    for await (const part of req) parts.push(Buffer.from(part as Uint8Array));
    const response = await handler(
      new Request(`http://127.0.0.1${req.url}`, {
        method: req.method,
        headers: req.headers as Record<string, string>,
        body: parts.length ? Buffer.concat(parts) : undefined,
      }),
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No test address');
  return {
    address: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      ),
  };
}
