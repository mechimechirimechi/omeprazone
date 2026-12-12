import type { NextRequest } from "next/server";
import { denganLayanan, tanganiDaftar } from "@/lib/auth/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tangani = denganLayanan(tanganiDaftar);

export function POST(req: NextRequest) {
  return tangani(req);
}
