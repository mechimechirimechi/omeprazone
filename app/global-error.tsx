"use client";

// Cadangan terakhir bila galat terjadi di luar PenjagaGalat (mis. di tata letak akar),
// menggantikan halaman bawaan "This page couldn't load" yang berbahasa Inggris.
export default function GalatGlobal({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="id">
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", background: "#D5C9B1", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: 360, margin: 16, padding: 16, border: "3px solid #1c2a6b", background: "#fff8e7", color: "#1c2a6b", boxShadow: "6px 6px 0 #1c2a6b" }}>
          <h1 style={{ fontSize: 18, margin: "0 0 8px" }}>Ada yang macet</h1>
          <p style={{ fontSize: 14, margin: "0 0 16px" }}>Halaman gagal dimuat. Coba lagi atau muat ulang game.</p>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" onClick={() => reset()} style={{ flex: 1, minHeight: 44, border: "2px solid #1c2a6b", background: "#ffd35c", fontWeight: 700 }}>
              Coba lagi
            </button>
            <button type="button" onClick={() => window.location.reload()} style={{ flex: 1, minHeight: 44, border: "2px solid #1c2a6b", background: "#fff", fontWeight: 700 }}>
              Muat ulang
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
