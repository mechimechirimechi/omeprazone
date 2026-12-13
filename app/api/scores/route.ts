import type { NextRequest } from "next/server";
import { tanganiAmbilSkor, tanganiKirimSkor } from "@/lib/skor/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  return tanganiAmbilSkor(req);
}

export function POST(req: NextRequest) {
  return tanganiKirimSkor(req);
}
