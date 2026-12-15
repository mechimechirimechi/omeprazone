import { mulaiDiorama } from "@/lib/game/diorama-lobi";
const a = document.getElementById("diorama-alas") as HTMLCanvasElement | null;
const k = document.getElementById("diorama-anim") as HTMLCanvasElement | null;
if (a && k) mulaiDiorama(k, a, () => "splash");
