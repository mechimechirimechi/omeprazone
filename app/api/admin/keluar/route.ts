import type { NextRequest } from "next/server";
import { denganLayananAdmin, tanganiKeluarAdmin } from "@/lib/admin/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tanganiPost = denganLayananAdmin(tanganiKeluarAdmin);

export function POST(req: NextRequest) {
  return tanganiPost(req);
}
