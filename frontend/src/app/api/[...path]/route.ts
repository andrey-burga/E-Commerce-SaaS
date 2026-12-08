import http from 'http';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailers',
  'transfer-encoding',
  'upgrade',
  'content-encoding',
]);

declare global {
  var __expressInternalServerPromise: Promise<number> | undefined;
}

function getInternalExpressPort(): Promise<number> {
  if (!globalThis.__expressInternalServerPromise) {
    globalThis.__expressInternalServerPromise = (async () => {
      const { app } = await import('ecommerce-saas-backend');
      return new Promise<number>((resolve, reject) => {
        const server = http.createServer(app);
        server.on('error', (err) => {
          globalThis.__expressInternalServerPromise = undefined;
          reject(err);
        });
        server.listen(0, '127.0.0.1', () => {
          const address = server.address();
          if (!address || typeof address === 'string') {
            globalThis.__expressInternalServerPromise = undefined;
            reject(new Error('Failed to bind internal Express bridge port'));
            return;
          }
          resolve(address.port);
        });
      });
    })();
  }
  return globalThis.__expressInternalServerPromise;
}

async function handleProxyRequest(req: NextRequest): Promise<NextResponse> {
  try {
    const port = await getInternalExpressPort();
    const url = new URL(req.url);
    const targetPath = `${url.pathname}${url.search}`;

    const forwardHeaders: Record<string, string> = {};
    req.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (!HOP_BY_HOP_HEADERS.has(lower) && lower !== 'host' && lower !== 'content-length') {
        forwardHeaders[key] = value;
      }
    });

    const originalHost = req.headers.get('x-forwarded-host') || req.headers.get('host');
    if (originalHost) {
      forwardHeaders['x-forwarded-host'] = originalHost;
    }
    const originalProto = req.headers.get('x-forwarded-proto') || url.protocol.replace(':', '');
    if (originalProto) {
      forwardHeaders['x-forwarded-proto'] = originalProto;
    }

    const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
    const bodyBuffer = hasBody ? Buffer.from(await req.arrayBuffer()) : undefined;
    if (bodyBuffer && bodyBuffer.length > 0) {
      forwardHeaders['content-length'] = String(bodyBuffer.length);
    }

    const result = await new Promise<{
      status: number;
      headers: http.IncomingHttpHeaders;
      body: Buffer;
    }>((resolve, reject) => {
      const proxyReq = http.request(
        {
          hostname: '127.0.0.1',
          port,
          path: targetPath,
          method: req.method,
          headers: forwardHeaders,
        },
        (proxyRes) => {
          const chunks: Buffer[] = [];
          proxyRes.on('data', (chunk: Buffer) => chunks.push(chunk));
          proxyRes.on('end', () => {
            resolve({
              status: proxyRes.statusCode ?? 500,
              headers: proxyRes.headers,
              body: Buffer.concat(chunks),
            });
          });
          proxyRes.on('error', reject);
        }
      );

      proxyReq.on('error', reject);
      if (bodyBuffer && bodyBuffer.length > 0) {
        proxyReq.write(bodyBuffer);
      }
      proxyReq.end();
    });

    const responseHeaders = new Headers();
    for (const [key, value] of Object.entries(result.headers)) {
      if (!value || HOP_BY_HOP_HEADERS.has(key.toLowerCase())) continue;
      if (Array.isArray(value)) {
        for (const v of value) {
          responseHeaders.append(key, v);
        }
      } else {
        responseHeaders.set(key, value);
      }
    }

    const isNullBodyStatus = result.status === 204 || result.status === 304 || req.method === 'HEAD';
    return new NextResponse(isNullBodyStatus ? null : new Uint8Array(result.body), {
      status: result.status,
      headers: responseHeaders,
    });
  } catch (err) {
    console.error('[API Bridge Error]', err);
    return NextResponse.json(
      {
        success: false,
        error: {
          message: err instanceof Error ? err.message : 'Error interno del puente API',
          code: 'API_BRIDGE_ERROR',
        },
      },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  return handleProxyRequest(req);
}

export async function POST(req: NextRequest) {
  return handleProxyRequest(req);
}

export async function PUT(req: NextRequest) {
  return handleProxyRequest(req);
}

export async function PATCH(req: NextRequest) {
  return handleProxyRequest(req);
}

export async function DELETE(req: NextRequest) {
  return handleProxyRequest(req);
}

export async function OPTIONS(req: NextRequest) {
  return handleProxyRequest(req);
}
