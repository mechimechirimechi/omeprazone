import type { NextRequest } from "next/server";
import { denganLayananAdmin, tanganiRingkasanAdmin } from "@/lib/admin/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tanganiGet = denganLayananAdmin(tanganiRingkasanAdmin);

export function GET(req: NextRequest) {
  return tanganiGet(req);
}
