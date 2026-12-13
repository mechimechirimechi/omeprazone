import type { NextRequest } from "next/server";
import { denganLayanan, tanganiKeluar } from "@/lib/auth/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tangani = denganLayanan(tanganiKeluar);

export function POST(req: NextRequest) {
  return tangani(req);
}
