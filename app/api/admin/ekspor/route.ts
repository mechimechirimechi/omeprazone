import type { NextRequest } from "next/server";
import { denganLayananAdmin, tanganiEksporSkorAdmin } from "@/lib/admin/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tangani = denganLayananAdmin(tanganiEksporSkorAdmin);

export function GET(req: NextRequest) {
  return tangani(req);
}
