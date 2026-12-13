import type { NextRequest } from "next/server";
import { denganLayanan, tanganiSaya } from "@/lib/auth/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tangani = denganLayanan(tanganiSaya);

export function GET(req: NextRequest) {
  return tangani(req);
}
