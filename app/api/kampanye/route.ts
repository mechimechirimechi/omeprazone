import type { NextRequest } from "next/server";
import { denganLayanan, tanganiMuatKampanye, tanganiSimpanKampanye } from "@/lib/auth/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const muat = denganLayanan(tanganiMuatKampanye);
const simpan = denganLayanan(tanganiSimpanKampanye);

export function GET(req: NextRequest) {
  return muat(req);
}

export function PUT(req: NextRequest) {
  return simpan(req);
}
