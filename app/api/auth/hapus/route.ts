import type { NextRequest } from "next/server";
import { denganLayanan, tanganiHapusAkun } from "@/lib/auth/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tangani = denganLayanan(tanganiHapusAkun);

export function POST(req: NextRequest) {
  return tangani(req);
}
