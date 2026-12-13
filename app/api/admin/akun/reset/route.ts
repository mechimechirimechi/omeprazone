import type { NextRequest } from "next/server";
import { denganLayananAdmin, tanganiResetPasswordAdmin } from "@/lib/admin/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tangani = denganLayananAdmin(tanganiResetPasswordAdmin);

export function POST(req: NextRequest) {
  return tangani(req);
}
