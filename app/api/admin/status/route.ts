import type { NextRequest } from "next/server";
import { denganLayananAdmin, tanganiStatusAdmin } from "@/lib/admin/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tanganiGet = denganLayananAdmin(tanganiStatusAdmin);

export function GET(req: NextRequest) {
  return tanganiGet(req);
}
