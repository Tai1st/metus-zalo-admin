import type { NextRequest } from "next/server";
import { beAsAdminRaw, withAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const qs = req.nextUrl.search;
  const buf = await req.arrayBuffer();
  return withAdmin(req, (token) =>
    beAsAdminRaw(token, `/admin/extension/upload${qs}`, buf),
  );
}
