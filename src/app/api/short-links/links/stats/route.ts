import type { NextRequest } from "next/server";
import { beAsAdmin, withAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code") ?? "";
  const days = Number(req.nextUrl.searchParams.get("days")) || 30;
  return withAdmin(req, (token) =>
    beAsAdmin(token, `/links/stats?days=${days}&code=${encodeURIComponent(code)}`),
  );
}
