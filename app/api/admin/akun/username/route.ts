import type { NextRequest } from "next/server";
import { denganLayananAdmin, tanganiGantiUsernameAdmin } from "@/lib/admin/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tangani = denganLayananAdmin(tanganiGantiUsernameAdmin);

export function POST(req: NextRequest) {
  return tangani(req);
}
