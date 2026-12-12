import type { NextRequest } from "next/server";
import { denganLayanan, tanganiMasuk } from "@/lib/auth/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tangani = denganLayanan(tanganiMasuk);

export function POST(req: NextRequest) {
  return tangani(req);
}
