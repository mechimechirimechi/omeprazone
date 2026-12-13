import type { NextRequest } from "next/server";
import { denganLayanan, tanganiGantiPassword } from "@/lib/auth/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tangani = denganLayanan(tanganiGantiPassword);

export function POST(req: NextRequest) {
  return tangani(req);
}
