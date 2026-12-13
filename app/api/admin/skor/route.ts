import type { NextRequest } from "next/server";
import {
  denganLayananAdmin,
  tanganiDaftarSkorAdmin,
  tanganiHapusSkorAdmin,
} from "@/lib/admin/rute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tanganiGet = denganLayananAdmin(tanganiDaftarSkorAdmin);
const tanganiPost = denganLayananAdmin(tanganiHapusSkorAdmin);

export function GET(req: NextRequest) {
  return tanganiGet(req);
}

export function POST(req: NextRequest) {
  return tanganiPost(req);
}
