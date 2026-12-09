import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { proxyApiRequest, shouldProxyBackendApi } from "@/lib/backend-api-proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ path: string[] }> };

async function handle(request: NextRequest, _context: RouteContext) {
  if (!shouldProxyBackendApi(request.nextUrl.pathname)) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }

  return proxyApiRequest(request);
}

export const GET = handle;
export const HEAD = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const OPTIONS = handle;