import type { NextRequest } from "next/server";
import { denganLayananAdmin, tanganiMasukAdmin } from "@/lib/admin/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tanganiPost = denganLayananAdmin(tanganiMasukAdmin);

export function POST(req: NextRequest) {
  return tanganiPost(req);
}
