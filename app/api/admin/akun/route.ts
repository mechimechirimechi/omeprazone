import type { NextRequest } from "next/server";
import {
  denganLayananAdmin,
  tanganiDaftarAkunAdmin,
  tanganiBlokirAkunAdmin,
} from "@/lib/admin/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tanganiGet = denganLayananAdmin(tanganiDaftarAkunAdmin);
const tanganiPost = denganLayananAdmin(tanganiBlokirAkunAdmin);

export function GET(req: NextRequest) {
  return tanganiGet(req);
}

export function POST(req: NextRequest) {
  return tanganiPost(req);
}
