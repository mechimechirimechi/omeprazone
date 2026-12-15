/**
 * Skrip layar pembuka statis (`app/route.ts`): tanpa React supaya halaman pertama siap dipakai
 * di bawah 1 detik. Menjalankan diorama lobi yang sama dengan game, mengganti tips Doc Susi,
 * lalu saat SAYA SUDAH SIAP ditekan menampilkan bar memuat dan pindah ke halaman game (/main).
 * Kode game diunduh diam-diam di latar sejak sentuhan pertama agar jeda sesudah SIAP pendek.
 */
import { mulaiDiorama } from "@/lib/game/diorama-lobi";
import { KUNCI_DARI_PEMBUKA } from "@/lib/pembuka/sinyal";

const alas = document.getElementById("diorama-alas") as HTMLCanvasElement | null;
const anim = document.getElementById("diorama-anim") as HTMLCanvasElement | null;
// Resolusi kanvas dibatasi 1× di pembuka: seni piksel tetap tajam (diperbesar tanpa haluskan),
// sedangkan kerja menggambar dan unggahan ke GPU jauh lebih ringan di HP.
if (alas && anim) mulaiDiorama(anim, alas, () => "splash", { batasDpr: 1 });

// Tips Doc Susi: klik panel untuk tip berikutnya, ganti sendiri tiap 4,5 detik.
const tombolTip = document.getElementById("tombol-tip");
const teksTip = document.getElementById("teks-tip");
const nomorTip = document.getElementById("nomor-tip");
let daftarTip: string[] = [];
try {
  daftarTip = JSON.parse(tombolTip?.getAttribute("data-tips") ?? "[]") as string[];
} catch {
  daftarTip = [];
}
let indeksTip = 0;
const gantiTip = () => {
  if (!teksTip || daftarTip.length === 0) return;
  indeksTip = (indeksTip + 1) % daftarTip.length;
  teksTip.textContent = daftarTip[indeksTip] ?? "";
  if (nomorTip) nomorTip.textContent = `${indeksTip + 1}/${daftarTip.length}`;
};
let jamTip = window.setInterval(gantiTip, 4500);
tombolTip?.addEventListener("click", () => {
  gantiTip();
  window.clearInterval(jamTip);
  jamTip = window.setInterval(gantiTip, 4500);
});

// Tombol SIAP → bar memuat → halaman game. Tanpa JS tautannya tetap berfungsi biasa.
const siap = document.getElementById("tombol-siap") as HTMLAnchorElement | null;
const memuat = document.getElementById("panel-memuat");
let berangkat = false;
const masukGame = () => {
  if (!siap || berangkat) return;
  berangkat = true;
  try {
    window.sessionStorage.setItem(KUNCI_DARI_PEMBUKA, String(Date.now()));
  } catch {
    // tanpa sessionStorage pemain cukup menekan SIAP sekali lagi di halaman game
  }
  siap.hidden = true;
  if (memuat) memuat.hidden = false;
  // Beri satu frame agar bar memuat sempat tergambar sebelum browser pindah halaman.
  window.requestAnimationFrame(() => {
    window.setTimeout(() => window.location.assign(siap.href), 0);
  });
};
siap?.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  masukGame();
});
window.addEventListener("keydown", (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === "Enter" || e.code === "NumpadEnter" || e.code === "Space") {
    e.preventDefault();
    masukGame();
  }
});
// Kembali lewat tombol Back (bfcache): tampilkan lagi tombol SIAP.
window.addEventListener("pageshow", (e) => {
  if (!e.persisted) return;
  berangkat = false;
  if (siap) siap.hidden = false;
  if (memuat) memuat.hidden = true;
});

// Unduh diam-diam kode halaman game, supaya jeda sesudah SIAP pendek.
const unduhKodeGame = () => {
  if (!siap || berangkat) return;
  const sambungan = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (sambungan?.saveData) return;
  void fetch(siap.href, { credentials: "same-origin" })
    .then((r) => (r.ok ? r.text() : ""))
    .then((html) => {
      const sudah = new Set<string>();
      for (const m of html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+\.(js|css|woff2))"/g)) {
        const url = m[1]!;
        if (sudah.has(url)) continue;
        sudah.add(url);
        const l = document.createElement("link");
        l.rel = "prefetch";
        l.as = m[2] === "js" ? "script" : m[2] === "css" ? "style" : "font";
        if (l.as === "font") l.crossOrigin = "anonymous";
        l.href = url;
        document.head.appendChild(l);
      }
    })
    .catch(() => {});
};
// Mulai mengunduh saat pemain pertama kali menyentuh/menekan apa pun, atau setelah 8 detik.
// Tidak langsung saat halaman tampil, supaya unduhan tidak berebut jaringan dengan gambar
// diorama di HP yang lambat.
let unduhDijadwalkan = false;
const jadwalkanUnduh = () => {
  if (unduhDijadwalkan) return;
  unduhDijadwalkan = true;
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(unduhKodeGame, { timeout: 1000 });
  } else {
    window.setTimeout(unduhKodeGame, 0);
  }
};
for (const jenis of ["pointerdown", "keydown", "touchstart"] as const) {
  window.addEventListener(jenis, jadwalkanUnduh, { once: true, passive: true });
}
siap?.addEventListener("pointerenter", jadwalkanUnduh, { once: true });
siap?.addEventListener("focus", jadwalkanUnduh, { once: true });
window.setTimeout(jadwalkanUnduh, 8000);
