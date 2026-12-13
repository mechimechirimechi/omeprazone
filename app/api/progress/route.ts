import type { NextRequest } from "next/server";
import { denganLayanan, tanganiMuatProgres, tanganiSimpanProgres } from "@/lib/auth/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const muat = denganLayanan(tanganiMuatProgres);
const simpan = denganLayanan(tanganiSimpanProgres);

export function GET(req: NextRequest) {
  return muat(req);
}

export function PUT(req: NextRequest) {
  return simpan(req);
}
