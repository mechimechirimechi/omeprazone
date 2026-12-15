# 04. Diagram UML, ERD, DFD, Flowchart, dan User Flow

Semua diagram ditulis dalam Mermaid supaya tampil langsung di GitHub dan ikut berubah bersama kode. Sumber setiap diagram adalah kode pada commit `cdcb38c` (15 Desember 2026 WITA); nama berkas disebut di bawah tiap diagram.

Mermaid tidak punya jenis diagram khusus untuk Use Case dan DFD, jadi keduanya digambar dengan `flowchart` memakai notasi yang setara (lihat keterangan di bagian masing-masing).

Daftar isi:
1. [ERD](#1-erd)
2. [Use Case Diagram](#2-use-case-diagram)
3. [Activity Diagram](#3-activity-diagram)
4. [Sequence Diagram](#4-sequence-diagram)
5. [State Machine Diagram](#5-state-machine-diagram)
6. [Flowchart](#6-flowchart)
7. [Class Diagram](#7-class-diagram)
8. [Component Diagram](#8-component-diagram)
9. [Deployment Diagram](#9-deployment-diagram)
10. [User Flow](#10-user-flow)
11. [Data Flow Diagram](#11-data-flow-diagram)

---

## 1. ERD

Sumber: `supabase/migrations/0001_scores.sql`, `0002_auth_progress.sql`, `0003_admin.sql`, `0004_admin_lanjutan.sql`, `0005_kampanye.sql`. Tabel `auth.users` milik Supabase Auth; aplikasi hanya merujuknya.

```mermaid
erDiagram
    AUTH_USERS {
        uuid id PK
    }
    PROFILES {
        uuid id PK, FK "ke auth.users, on delete cascade"
        text username "a-z 0-9 _, 3 sampai 20"
        text username_lower UK
        timestamptz created_at
        timestamptz blocked_at "null jika tidak diblokir"
    }
    PLAYER_PROGRESS {
        uuid user_id PK, FK "ke auth.users, on delete cascade"
        text_array unlocked_recipes "maks 64"
        text_array achievements "maks 32"
        jsonb counters "maks 2048 byte"
        timestamptz updated_at
    }
    SCORES {
        uuid id PK
        text player_name "1 sampai 20"
        text character_id
        text role "kasir, gudang, rawat_inap, vas, packing"
        text difficulty "mudah, sedang, sulit"
        text shift_length "pendek, sedang, penuh"
        integer score "0 sampai 1000000"
        integer served
        integer mistakes
        timestamptz created_at
        uuid user_id FK "ke auth.users, on delete set null"
        text shift_nonce UK "maks 64, tersembunyi dari publik"
    }
    ADMIN_USERS {
        uuid user_id PK, FK "ke auth.users, on delete cascade"
        text catatan "maks 200"
        timestamptz created_at
    }
    ADMIN_AUDIT_LOG {
        bigint id PK
        uuid admin_id FK "ke auth.users, on delete set null"
        text aksi "masuk_admin, blokir_akun, buka_blokir_akun, hapus_skor, ganti_username, reset_password, ekspor_csv"
        text target "maks 64"
        jsonb detail "maks 1024 byte"
        timestamptz created_at
    }
    AUTH_RATE_LIMITS {
        text kunci PK "hash, maks 128"
        timestamptz jendela_mulai
        integer jumlah
    }
    CAMPAIGN_SAVES {
        uuid user_id PK, FK "ke auth.users, on delete cascade"
        jsonb data "null atau maks 4096 byte"
        boolean auto_save "bawaan false"
        timestamptz updated_at
    }

    AUTH_USERS ||--|| PROFILES : "punya"
    AUTH_USERS ||--o| PLAYER_PROGRESS : "punya"
    AUTH_USERS |o--o{ SCORES : "mengirim"
    AUTH_USERS ||--o| ADMIN_USERS : "bisa menjadi"
    AUTH_USERS |o--o{ ADMIN_AUDIT_LOG : "melakukan"
    AUTH_USERS ||--o| CAMPAIGN_SAVES : "menyimpan kampanye"
```

`AUTH_RATE_LIMITS` berdiri sendiri: kuncinya hash dari jenis batas + username/IP/ID akun, bukan kunci asing. Skor lama dari sebelum akun ada boleh tanpa `user_id`.

---

## 2. Use Case Diagram

Sumber: `components/*.tsx`, `app/api/**`. Notasi: aktor digambar sebagai node persegi, use case sebagai node bulat (elips), garis `-.include.->` dan `-.extend.->` mengikuti UML.

```mermaid
flowchart LR
    Tamu["👤 Tamu"]
    Pemain["👤 Pemain terdaftar"]
    Admin["👤 Admin"]
    Supabase[["Supabase (sistem luar)"]]

    Pemain -. "generalisasi" .-> Tamu
    Admin -. "generalisasi" .-> Pemain

    subgraph OmepraZone
        UC1(["Mengatur shift"])
        UC2(["Bermain satu shift"])
        UC3(["Melayani resep / tugas unit"])
        UC4(["Menangani event dan telepon"])
        UC5(["Meracik di Lab Racik"])
        UC6(["Membuka buku resep"])
        UC7(["Melihat rekap, skor, lencana"])
        UC8(["Menyimpan skor lokal"])
        UC9(["Melihat papan peringkat"])
        UC10(["Mengikuti tutorial"])
        UC11(["Mengubah pengaturan"])
        UC12(["Mendaftar akun"])
        UC13(["Masuk / keluar"])
        UC14(["Ganti password"])
        UC15(["Mengirim skor global"])
        UC16(["Sinkron progres resep"])
        UC17(["Masuk mode admin"])
        UC18(["Melihat ringkasan"])
        UC19(["Blokir / buka blokir akun"])
        UC20(["Hapus skor"])
        UC21(["Membaca log admin"])
        UC22(["Menjelajah peta gabungan"])
        UC23(["Menghapus akun sendiri"])
        UC24(["Mengganti username pemain"])
        UC25(["Mereset password pemain"])
        UC26(["Mengekspor skor ke CSV"])
        UC27(["Mengisi nama, opsional membuat akun"])
        UC28(["Bermain kampanye 7 Hari di Apotek"])
        UC29(["Membuka HP dalam game"])
        UC30(["Menghubungi unit lewat HP"])
        UC31(["Menyimpan progres kampanye"])
    end

    Tamu --- UC1 & UC2 & UC9 & UC10 & UC11 & UC12 & UC13 & UC28 & UC29
    Pemain --- UC14 & UC15 & UC16 & UC23 & UC31
    Admin --- UC17 & UC18 & UC19 & UC20 & UC21 & UC24 & UC25 & UC26

    UC2 -. "include" .-> UC3
    UC2 -. "include" .-> UC7
    UC4 -. "extend" .-> UC2
    UC5 -. "extend" .-> UC3
    UC6 -. "extend" .-> UC5
    UC7 -. "include" .-> UC8
    UC15 -. "extend" .-> UC7
    UC18 -. "include" .-> UC17
    UC19 -. "include" .-> UC17
    UC20 -. "include" .-> UC17
    UC21 -. "include" .-> UC17
    UC24 -. "include" .-> UC17
    UC25 -. "include" .-> UC17
    UC26 -. "include" .-> UC17
    UC22 -. "extend" .-> UC2
    UC1 -. "include" .-> UC27
    UC12 -. "extend" .-> UC27
    UC28 -. "include" .-> UC2
    UC29 -. "extend" .-> UC2
    UC30 -. "extend" .-> UC29
    UC31 -. "extend" .-> UC28

    UC12 & UC13 & UC14 & UC15 & UC16 & UC17 & UC23 & UC25 & UC31 --- Supabase
```

---

## 3. Activity Diagram

### 3.1 Satu shift dari menu sampai rekap
Sumber: `lib/store/game-store.ts`, `components/ShiftSetup.tsx`, `components/GameStage.tsx`, `lib/game/engine.ts`, `lib/store/kampanye-store.ts`.

```mermaid
flowchart TD
    Mulai(("●")) --> Muat["Muat aset bertahap"]
    Muat --> Siap{"Tekan SAYA SUDAH SIAP?"}
    Siap -- ya --> Menu["Menu utama"]
    Menu --> Atur["Langkah 1: isi nama (opsional buat akun)"]
    Atur --> Kar["Langkah 2: pilih Doc Susi atau Doc Sensei"]
    Kar --> Tmp["Langkah 3: pilih tempat kerja (menentukan seragam)"]
    Tmp --> Kes["Langkah 4: pilih mode, kesulitan, durasi"]
    Kes --> Tut{"Pilih tutorial?"}
    Tut -- ya --> MainTut["Shift tutorial Kasir (jam berhenti)"]
    Tut -- tidak --> Mode{"Mode 7 Hari di Apotek?"}
    Mode -- ya --> Hari["Pakai aturan hari kampanye: event khusus, jeda event, tingkat efektif"] --> Bersiap
    Mode -- tidak --> Bersiap["Layar Bersiap: karakter berseragam, tugas unit, bilah muat"]
    Bersiap --> Akun{"Sudah masuk akun?"}
    Akun -- ya --> Token["Minta token shift ke server"]
    Akun -- tidak --> Main
    Token --> Main["Bermain: bergerak, interaksi, layani tugas"]
    Main --> Event{"Ada event / telepon?"}
    Event -- ya --> Hub["Staf datang, menelepon, atau pasien bicara langsung; suasana ruangan bisa berubah"] --> Pilih["Pilih keputusan event"] --> Main
    Event -- tidak --> HP{"Buka HP (tombol HP / Q)?"}
    HP -- ya --> AppHP["Game berhenti; pakai aplikasi HP, misalnya Hubungi Unit"] --> Main
    HP -- tidak --> Racik{"Ada pesanan racikan?"}
    Racik -- ya --> Lab["Lab Racik: ambil, takar, campur, kemas"] --> Main
    Racik -- tidak --> Cek{"Tenaga 0, Moral 0, atau Kacau 100?"}
    Cek -- ya --> Selesai["Shift berakhir dini (skor x 0,55)"]
    Cek -- tidak --> Jam{"Jam 17:00?"}
    Jam -- tidak --> Main
    Jam -- ya --> Selesai2["Shift selesai"]
    Selesai --> Rekap
    Selesai2 --> Rekap["Rekap: skor, bintang, lencana baru"]
    Rekap --> Kamp{"Hari kampanye selesai tanpa game over dini?"}
    Kamp -- ya --> CatatHari["Catat hari, buka hari berikutnya; akun: simpan manual atau otomatis"] --> Simpan
    Kamp -- "tidak / shift bebas" --> Simpan{"Simpan skor?"}
    Simpan -- "tamu" --> Lokal["Papan lokal (localStorage)"]
    Simpan -- "akun" --> Global["POST /api/scores dengan token dan rincian"]
    Lokal --> Akhir(("◉"))
    Global --> Akhir
    MainTut -- "tirai transisi" --> Atur
```

### 3.2 Meracik di Lab Racik
Sumber: `lib/game/racik.ts`, `components/LabRacikModal.tsx`.

```mermaid
flowchart TD
    A(("●")) --> B["Pesanan racikan diambil di Kasir / Packing (Packing bisa grosir ×2 atau ×3)"]
    B --> C["Buka Lab Racik"]
    C --> D["Ambil bahan dari rak"]
    D --> E{"Bahan ada di resep?"}
    E -- tidak --> E1["Ditolak, salah ambil +1, kembali ke rak"] --> D
    E -- ya --> F{"Semua bahan terambil?"}
    F -- tidak --> D
    F -- ya --> G["Takar bahan ke-i (langkah 0,5 bagian)"]
    G --> H{"Takaran > 0 lalu konfirmasi?"}
    H -- tidak --> G
    H -- ya --> I{"Masih ada bahan?"}
    I -- ya --> G
    I -- tidak --> J["Campur sampai homogen 100%"]
    J --> K["Pilih wadah sesuai bentuk sediaan"]
    K --> L{"Wadah benar?"}
    L -- tidak --> L1["Salah kemas +1"] --> K
    L -- ya --> M["Pilih etiket"]
    M --> N{"Etiket benar?"}
    N -- tidak --> N1["Salah kemas +1"] --> M
    N -- ya --> O["Nilai racikan: 1 sampai 3 bintang"]
    O --> P["Serahkan, efek ke stat, buka resep / pencapaian"]
    P --> Q(("◉"))
```

---

## 4. Sequence Diagram

### 4.1 Masuk akun
Sumber: `lib/auth/klien.ts`, `lib/auth/rute.ts`, `lib/auth/http.ts`, `lib/auth/sesi.ts`.

```mermaid
sequenceDiagram
    actor P as Pemain
    participant UI as AkunPanel (React)
    participant API as POST /api/auth/login
    participant Rute as lib/auth/rute.ts
    participant DB as Postgres (omz_batas_laju)
    participant SA as Supabase Auth

    P->>UI: isi username + password, tekan Masuk
    UI->>API: fetch JSON (same-origin)
    API->>Rute: tanganiMasuk(req)
    Rute->>Rute: cek Origin, Content-Type, ukuran ≤ 4096 byte, zod
    Rute->>DB: tambah hitungan masuk per IP, baca hitungan gagal per username
    alt melewati batas
        DB-->>Rute: tunggu N detik
        Rute-->>UI: 429 + Retry-After
    else di dalam batas
        Rute->>SA: signInWithPassword(email sintetis, password)
        alt salah
            SA-->>Rute: gagal
            Rute->>DB: tambah hitungan gagal per username
            Rute-->>UI: 401 "Username atau password salah."
        else benar
            SA-->>Rute: token akses + token segar
            Rute->>DB: reset hitungan gagal per username
            Rute->>DB: akun diblokir?
            alt diblokir
                Rute->>SA: cabut sesi baru
                Rute-->>UI: 403 akun diblokir
            else aktif
                Rute->>SA: cabut sesi lama di cookie (cegah fiksasi sesi)
                Rute-->>UI: 200 + Set-Cookie __Host-omz_akses, __Host-omz_segar (HttpOnly)
                UI-->>P: tampil "Masuk sebagai …"
            end
        end
    end
```

### 4.2 Mengirim skor global
Sumber: `components/GameStage.tsx`, `components/ShiftRecapModal.tsx`, `lib/game/leaderboard-client.ts`, `lib/skor/rute.ts`, `lib/skor/token-shift.ts`, `lib/skor/validasi-shift.ts`.

```mermaid
sequenceDiagram
    actor P as Pemain (akun)
    participant GS as GameStage
    participant RM as ShiftRecapModal
    participant LC as leaderboard-client
    participant API as /api/scores
    participant TS as token-shift (HMAC)
    participant VS as validasi-shift
    participant DB as Postgres

    GS->>LC: fetchShiftSessionToken(role, difficulty, length)
    LC->>API: GET ?session=1 (cookie sesi)
    API->>TS: terbitkan token (waktu terbit, nonce acak, unit, kesulitan, durasi) bertanda HMAC-SHA256
    API-->>LC: token shift
    Note over GS: shift dimainkan di engine
    P->>RM: tekan Simpan skor
    RM->>LC: submitLeaderboardScore(skor, sudahMasuk)
    LC->>API: POST JSON + shift_token + rincian
    API->>API: cek sesi, batas laju, zod strict, batas kewajaran
    API->>TS: verifikasi tanda tangan, umur 8 detik s.d. 3 jam, kecocokan unit, kesulitan, durasi
    API->>VS: periksaRincianShift(rincian, umur token)
    VS-->>API: cocok / alasan tolak
    alt token tidak sah
        API-->>LC: 403
    else skor tidak wajar atau rincian tidak cocok dengan hitungan ulang
        API-->>LC: 422
    else sah
        API->>DB: insert scores (nama dari sesi, shift_nonce unik)
        alt nonce sudah dipakai
            DB-->>API: pelanggaran unik
            API-->>LC: 409
        else berhasil
            API-->>LC: 201
            LC-->>RM: tersimpan di papan global
        end
    end
```

### 4.3 Lab Racik di dalam engine
Sumber: `lib/game/engine.ts` (`tanganiAksiLab`, `prosesPeristiwaResep`), `components/LabRacikModal.tsx`, `lib/game/racik.ts`, `lib/game/resep-progress.ts`.

```mermaid
sequenceDiagram
    actor P as Pemain
    participant M as LabRacikModal
    participant E as PharmacyGameEngine
    participant R as racik.ts
    participant RP as resep-progress.ts
    participant API as /api/progress

    P->>E: interaksi stasiun Lab dengan pesanan racikan
    E->>R: buatStateRacik(resep, rak)
    E-->>M: buka modal (snapshot state)
    loop setiap aksi
        P->>M: ambil / takar / aduk / kemas
        M->>E: dispatchModalAction(aksi lab)
        E->>R: reduksiRacik(state, aksi)
        R-->>E: state baru
        E-->>M: snapshot baru
    end
    E->>R: nilaiRacik(ringkasan, kesulitan)
    R-->>E: skor 0..1, bintang 1..3
    E->>E: terapkan efek ke stat, tandai pesanan selesai
    E->>RP: catat resep terbuka dan pencapaian
    RP-->>RP: simpan ke localStorage omz_resep_v1
    opt pemain punya akun
        RP->>API: PUT progres (gabung, hanya bertambah)
    end
```

### 4.4 Mode admin
Sumber: `app/admin/page.tsx`, `components/AdminPanel.tsx`, `lib/admin/rute.ts`, `lib/admin/token-admin.ts`.

```mermaid
sequenceDiagram
    actor A as Admin
    participant UI as /admin (AdminPanel)
    participant API as /api/admin/*
    participant SA as Supabase Auth
    participant DB as Postgres

    A->>UI: buka /admin
    UI->>API: GET /status (cookie sesi)
    API->>DB: omz_is_admin(userId)
    alt bukan admin atau tamu
        API-->>UI: 404
    else admin
        API-->>UI: 200 perlu konfirmasi
        A->>UI: ketik ulang password
        UI->>API: POST /masuk
        API->>SA: verifikasi password
        API->>DB: catat audit masuk_admin
        API-->>UI: Set-Cookie __Host-omz_admin (HMAC, 30 menit, SameSite=Strict)
        A->>UI: blokir akun X
        UI->>API: POST /akun {blokir}
        API->>API: cek cookie admin + batas 120 aksi per menit
        API->>DB: set profiles.blocked_at
        API->>SA: ban akun X di Supabase Auth
        API->>DB: catat audit blokir_akun
        API-->>UI: 200
    end
```

### 4.5 Admin mereset password pemain
Sumber: `lib/admin/rute.ts`, `lib/auth/penyedia-supabase.ts`, `supabase/migrations/0004_admin_lanjutan.sql`.

```mermaid
sequenceDiagram
    actor A as Admin
    participant UI as AdminPanel
    participant API as /api/admin/akun/reset
    participant DB as Postgres
    participant SA as Supabase Auth

    A->>UI: Reset password akun X
    UI->>API: POST {userId}
    API->>API: penjaga mode admin, tolak diri sendiri (422), batas 20 ubah akun per jam
    API->>API: buat password sementara acak
    API->>DB: omz_cabut_sesi(X)
    alt fungsi belum ada atau gagal
        API-->>UI: 503, password tidak diubah
    else sesi tercabut
        API->>SA: ganti password X
        API->>DB: catat audit reset_password (tanpa password)
        API-->>UI: 200 + password sementara (ditampilkan sekali)
    end
```

### 4.6 Menyimpan progres kampanye
Sumber: `lib/store/kampanye-store.ts`, `lib/auth/klien.ts`, `app/api/kampanye/route.ts`, `lib/auth/rute.ts`, `lib/game/kampanye.ts`, `supabase/migrations/0005_kampanye.sql`.

```mermaid
sequenceDiagram
    actor P as Pemain (akun)
    participant KS as kampanye-store
    participant KL as lib/auth/klien.ts
    participant API as PUT /api/kampanye
    participant Rute as lib/auth/rute.ts
    participant DB as Postgres (campaign_saves)

    Note over KS: hari kampanye selesai tanpa game over dini
    alt Simpan Otomatis menyala
        KS->>KL: simpanKampanyeAkun(kampanye, autoSimpan)
    else simpan manual dari rekap atau HP
        P->>KS: tekan Simpan
        KS->>KL: simpanKampanyeAkun(kampanye, autoSimpan)
    end
    KL->>API: fetch JSON + cookie sesi
    API->>Rute: tanganiSimpanKampanye(req)
    Rute->>Rute: cek Origin, Content-Type, ukuran, sesi
    alt tamu
        Rute-->>KL: 401
    else akun
        Rute->>DB: batas laju 20 per akun per menit
        alt melewati batas
            Rute-->>KL: 429
        else di dalam batas
            Rute->>Rute: zod strict lalu normalisasiKampanye (maks 7 hari, nomor hari ditulis ulang)
            alt data tidak sah
                Rute-->>KL: 400
            else sah
                Rute->>DB: upsert baris milik user_id sesi
                Rute-->>KL: 200 + kampanye, autoSimpan, diperbarui, idPemain
                KL-->>KS: status tersimpan
            end
        end
    end
```

---

## 5. State Machine Diagram

### 5.1 Layar aplikasi (`AppScreen`)
Sumber: `lib/store/game-store.ts`, `components/ShiftSetup.tsx`.

```mermaid
stateDiagram-v2
    [*] --> loading
    loading --> menu: aset termuat dan pemain siap
    menu --> setup: MULAI MAIN
    state setup {
        [*] --> nama
        nama --> karakter: Lanjut (nama 1 sampai 20 karakter)
        karakter --> tempat: Lanjut
        tempat --> kesulitan: Lanjut
        kesulitan --> bersiap: Mulai Shift / Mulai Hari n
        tempat --> karakter: Kembali
        karakter --> nama: Kembali
        kesulitan --> tempat: Kembali
    }
    setup --> menu: kembali
    setup --> playing: bilah muat selesai / tutorial
    playing --> setup: rekap ditutup / keluar shift
    playing --> playing: ulangi shift
```

Langkah di dalam `setup` diatur di `components/ShiftSetup.tsx`; `AppScreen` sendiri tetap empat nilai.

### 5.2 Tahap racik (`TahapRacik`)
Sumber: `lib/game/racik.ts` (`reduksiRacik`).

```mermaid
stateDiagram-v2
    [*] --> ambil
    ambil --> ambil: bahan jebakan ditolak / bahan belum lengkap
    ambil --> takar: semua bahan resep terambil
    takar --> takar: ubah takaran / konfirmasi bahan berikut
    takar --> campur: bahan terakhir dikonfirmasi
    campur --> campur: aduk, homogen < 100%
    campur --> kemas: homogen = 100%
    kemas --> kemas: wadah atau etiket salah / baru salah satu benar
    kemas --> selesai: wadah dan etiket benar
    selesai --> [*]
```

### 5.3 Fase pasien Kasir (`PatientPhase`)
Sumber: `lib/game/roles/kasir.ts`.

```mermaid
stateDiagram-v2
    [*] --> arriving
    arriving --> toSeat: kursi kosong didapat
    arriving --> standing: kursi penuh, antre berdiri
    toSeat --> sitting: tiba di kursi
    toSeat --> arriving: kursi tidak lagi tersedia
    sitting --> seated: animasi duduk selesai
    seated --> standing: dipanggil / kesabaran habis
    standing --> toCounter: dipanggil ke loket
    toCounter --> served: tiba di loket
    standing --> leaving: kesabaran habis (walkout)
    served --> leaving: obat diserahkan
    leaving --> [*]
```

### 5.4 Telepon (`StatusTelepon`)
Sumber: `lib/game/phone.ts`.

```mermaid
stateDiagram-v2
    [*] --> diam
    diam --> berdering: mulai (event / peran / tutorial)
    berdering --> angkat: pemain mengangkat
    berdering --> diam: batas dering habis (tidak diangkat)
    angkat --> diangkat: animasi angkat selesai
    diangkat --> menutup: pembicaraan selesai
    menutup --> diam: gagang ditaruh
```

---

## 6. Flowchart

### 6.1 Satu frame game loop
Sumber: `lib/game/engine.ts` (`loop`, `update`).

```mermaid
flowchart TD
    S(["requestAnimationFrame(t)"]) --> DT["dt = min(t − t_sebelum, maxDelta)"]
    DT --> J{"Jeda, shift selesai, atau overlay terbuka?"}
    J -- ya --> H
    J -- tidak --> U1["Majukan jam shift"]
    U1 --> U1a{"Jam ≥ 17:00 dan bukan tutorial?"}
    U1a -- ya --> FS["finishShift(null)"] --> H
    U1a -- tidak --> U2["Kurangi cooldown Pantri"]
    U2 --> U3["Gerak pemain: keyboard / joystick / jalur A*"]
    U3 --> U4["Cari objek interaktif terdekat, proses tombol Aksi"]
    U4 --> U5["Update tutorial, pasien latar, peran, resep, telepon, petunjuk"]
    U5 --> U6["Update event acak"]
    U6 --> U7["Stat pasif"]
    U7 --> GO{"Game over dini?"}
    GO -- ya --> FS2["finishShift(alasan)"] --> H
    GO -- tidak --> U8["Timer toast"]
    U8 --> U9{"Sudah 0,15 detik sejak sinkron HUD?"}
    U9 -- ya --> HUD["Kirim snapshot HUD ke Zustand"] --> H
    U9 -- tidak --> H
    H{"Tab tersembunyi?"} -- ya --> N(["jadwalkan frame berikut tanpa render"])
    H -- tidak --> R["render(): perbarui kamera dan garis bantu, gambar cache lantai + aktor"] --> N
```

### 6.2 Menghitung skor akhir
Sumber: `lib/game/scoring.ts` (`calculateShiftScoreBreakdown`).

```mermaid
flowchart TD
    A(["Masukan: dilayani, jawaban benar, total pertanyaan, kesalahan, stat akhir, kesulitan, durasi, alasan game over"]) --> B["poin = 120 × dilayani + 60 × benar"]
    B --> C{"dilayani ≥ 3 dan kesalahan = 0?"}
    C -- ya --> C1["+ 180 bonus akurasi"] --> D
    C -- tidak --> D["+ 3 × (tenaga + stamina + moral + (100 − kacau))"]
    D --> E["+ 2 × uang − 80 × kesalahan"]
    E --> F["mentah = maks(0, total)"]
    F --> G["× pengali kesulitan (0,8 / 1,0 / 1,5) × pengali durasi (0,75 / 1,0 / 1,35)"]
    G --> H{"Game over dini?"}
    H -- ya --> H1["× 0,55"] --> I
    H -- tidak --> I["bulatkan, batasi ≤ 1.000.000"]
    I --> J{"Game over dini?"}
    J -- ya --> J1{"skor ≥ 750?"}
    J1 -- ya --> K1["1 bintang"]
    J1 -- tidak --> K0["0 bintang"]
    J -- tidak --> L{"skor ≥ 1200?"}
    L -- ya --> K3["3 bintang"]
    L -- tidak --> M{"skor ≥ 750?"}
    M -- ya --> K2["2 bintang"]
    M -- tidak --> N{"skor ≥ 350?"}
    N -- ya --> K1b["1 bintang"]
    N -- tidak --> K0b["0 bintang"]
```

### 6.3 Akses stasiun di ruangan unit lain
Sumber: `periksaAksesStasiun` di `lib/game/peta-dunia.ts`, teks `aksesUnitLain` di `lib/i18n/id.ts`.

```mermaid
flowchart TD
    A(["Pemain berinteraksi dengan stasiun milik unit lain"]) --> B{"Unit pemain punya stasiun berlabel sama?"}
    B -- tidak --> X["Tolak: notifikasi 'Kamu bisa mengakses ini ketika bekerja menjadi {unit}.'"]
    B -- ya --> C{"Pantri, perpustakaan, atau Lab Racik?"}
    C -- ya --> OK["Boleh: dipakai seperti stasiun sendiri"]
    C -- tidak --> D{"Stasiun itu target tugas saat ini?"}
    D -- ya --> OK
    D -- tidak --> X
```

### 6.4 Cara staf NPC menghubungi karakter
Sumber: `caraNpcMenghubungi` di `lib/game/kesadaran-npc.ts`.

```mermaid
flowchart TD
    E(["Event untuk karakter"]) --> T{"Event lewat telepon?"}
    T -- ya --> T1{"Ruang tugas punya telepon?"}
    T1 -- ya --> TEL["telepon"]
    T1 -- tidak --> T2{"Pembicara staf, tidak seruangan, dan ada di ruangan tetangga?"}
    T2 -- ya --> JAUH["datang_jauh (lewat pintu, batas 25 detik)"]
    T2 -- tidak --> LANG["langsung"]
    T -- tidak --> P{"Pembicara pasien?"}
    P -- ya --> LANG
    P -- tidak --> S{"Staf seruangan dan pemain di ruang tugasnya?"}
    S -- ya --> DATANG["datang (menghampiri karakter)"]
    S -- tidak --> T3{"Ruang tugas punya telepon?"}
    T3 -- ya --> TEL
    T3 -- tidak --> T4{"Staf ada di ruangan tetangga?"}
    T4 -- ya --> JAUH
    T4 -- tidak --> LANG
```

### 6.5 Kiriman Gudang dibawa kurir lintas ruangan
Sumber: `lib/game/pasangan-kerja.ts` (`rekanSiap`, `pilihPengantar`), `lib/game/kesadaran-npc.ts`.

```mermaid
flowchart TD
    A(["Kiriman baru untuk Gudang"]) --> B{"Semua sprite Edmin termuat?"}
    B -- ya --> C["Pengantar: Edmin (Ezra tetap bekerja di Unit VAS)"]
    B -- tidak --> D["Pengantar: Ezra (Edmin tidak muncul)"]
    C --> E["Ambil paket di rak Unit VAS"]
    D --> E
    E --> F["Jalan lewat pintu antar ruangan ke Gudang"]
    F --> G["Taruh paket di RECEIVING DOCK"]
    G --> H["Kiriman bisa diperiksa pemain"]
    G --> I["Pengantar pulang ke mejanya di Unit VAS"]
    H --> J(["Selesai"])
    I --> J
```

Setiap staf tepat satu di seluruh peta; kiriman pagi sudah ada di dock saat shift dimulai.

---

## 7. Class Diagram

Sumber: `lib/game/engine.ts`, `lib/game/gameplay-types.ts`, `lib/game/roles/*`, `lib/auth/layanan.ts`, `lib/auth/penyedia-*.ts`. Hanya anggota utama yang digambar.

```mermaid
classDiagram
    class PharmacyGameEngine {
        -canvas
        -stats: ShiftStats
        -clockMinutes: number
        -role: RoleId
        -controller: RoleSessionController
        -phone: Telepon
        +start()
        +stop()
        +setPaused(b)
        +setAnalogMove(x, y)
        +triggerAction()
        +dispatchModalAction(aksi)
        +handlePointerInput(e)
        +syncCanvasResolution()
        -update(dt)
        -render()
        -checkAndHandleGameOver() bool
        -finishShift(alasan)
        -tanganiAksiLab(aksi)
    }
    class RoleSessionController {
        <<interface>>
        +update(dt, walkable, callbacks, seats)
        +onStationInteract(id)
        +onNpcClicked(id)
        +handleModalAction(aksi)
        +getCurrentTaskText() string
        +getActiveModal()
        +getQueuedCount() number
        +getVisualNpcs()
    }
    class KasirController
    class GudangController
    class RawatInapController
    class VasController
    class PackingController
    RoleSessionController <|.. KasirController
    RoleSessionController <|.. GudangController
    RoleSessionController <|.. RawatInapController
    RoleSessionController <|.. VasController
    RoleSessionController <|.. PackingController
    PharmacyGameEngine o-- RoleSessionController : createRoleSessionController()

    class GameStore {
        <<Zustand>>
        +screen: AppScreen
        +hud: snapshot
        +setScreen(s)
    }
    PharmacyGameEngine ..> GameStore : snapshot HUD tiap 0,15 s

    class KampanyeStore {
        <<Zustand>>
        +kampanye: SimpananKampanye
        +autoSimpan: boolean
        +belumDisimpan: boolean
        +simpanSekarang() bool
    }
    class AturanHariKampanye {
        +hari: number
        +pengaliJedaEvent: number
        +pengaliWaktuPilih: number
        +eventTema
        +bobotTema
    }
    PharmacyGameEngine o-- AturanHariKampanye : opsi kampanye (null = shift bebas)
    KampanyeStore ..> AturanHariKampanye : membentuk aturan hari

    class PetaDunia {
        +aktif: RoleId
        +ruang: RuangDunia[]
        +walkable
    }
    class PengaturStaf {
        +update(dt)
        +mintaDatang(event, tokoh)
    }
    class StafHidup {
        +jalur
        +tile()
    }
    PharmacyGameEngine *-- PetaDunia : bangunPetaDunia()
    PharmacyGameEngine *-- PengaturStaf
    PengaturStaf o-- StafHidup
    class PasanganKerja {
        +staf: ezra
        +rekan: edmin
        +unit: vas
    }
    PengaturStaf ..> PasanganKerja : pilihPengantar()
    class PintuRuang {
        +buka(aktorDekat)
        +sudutDaun()
    }
    PharmacyGameEngine *-- PintuRuang : satu per sambungan denah

    class LayananAkun {
        +auth: PenyediaAuth
        +batas: PenyimpanBatasLaju
        +skor: PenyimpanSkor
        +admin: PenyediaAdmin
    }
    class PenyediaAuth {
        <<interface>>
        +daftar()
        +masuk()
        +pengguna(akses)
        +segarkan(segar)
        +keluar(akses, cakupan)
        +gantiPassword()
        +muatProgres()
        +simpanProgres()
        +muatKampanye(userId)
        +simpanKampanye(userId, data, autoSimpan)
        +hapusAkun()
    }
    class PenyimpanBatasLaju {
        <<interface>>
        +periksa(kunci, jendelaDetik, maks, tambah)
        +reset(kunci)
    }
    class PenyimpanSkor {
        <<interface>>
        +daftar(role, difficulty, length, batas)
        +simpan(skor)
        +hapusMilik(userId)
    }
    class PenyediaAdmin {
        <<interface>>
        +adalahAdmin(id)
        +diblokir(id)
        +ringkasan()
        +daftarAkun()
        +aturBlokir()
        +daftarSkor()
        +hapusSkor()
        +gantiUsername()
        +resetPassword()
        +catatAudit()
        +daftarAudit()
    }
    LayananAkun *-- PenyediaAuth
    LayananAkun *-- PenyimpanBatasLaju
    LayananAkun *-- PenyimpanSkor
    LayananAkun *-- PenyediaAdmin
    class PenyediaSupabase
    class PenyediaMemori {
        <<hanya tes>>
    }
    PenyediaAuth <|.. PenyediaSupabase
    PenyediaAuth <|.. PenyediaMemori
```

Nama kelas pengendali peran di diagram adalah sebutan per berkas (`kasir.ts`, `gudang.ts`, dst.); pengendali dibuat oleh pabrik `createRoleSessionController` di `lib/game/roles/index.ts`. `PenyediaSupabase` dan `PenyediaMemori` juga mengisi tiga antarmuka lainnya.

---

## 8. Component Diagram

Sumber: struktur folder `app/`, `components/`, `lib/`.

```mermaid
flowchart LR
    subgraph Browser
        direction TB
        Page["app/page.tsx"] --> GCA["GameClientApp"]
        GCA --> Screens["LoadingScreen, MainMenu, ShiftSetup, MenuModals"]
        GCA --> Stage["GameStage + GameHud + GameplayModals"]
        Stage --> Lab["LabRacikModal, BukuResep"]
        Stage --> Touch["TouchControls, TouchSettingsPanel"]
        Stage --> HP["PonselGame (HP dalam game)"]
        Screens --> KStore["lib/store/kampanye-store.ts"]
        HP --> KStore
        KStore --> KlienAuth
        GCA --> Akun["AkunPanel"]
        GCA --> Tirai["TiraiTransisi, MotionHost"]
        AdminPage["app/admin/page.tsx"] --> AdminPanel["AdminPanel"]
        Stage --> Engine["lib/game/engine.ts"]
        Engine --> Domain["roles, racik, scoring, stats, pathfinding, peta-dunia, kesadaran-npc, pasangan-kerja, pintu-ruang, tembok-ruang, suasana, kampanye, potret, kahoca, cahaya, shadows, kamera, pemandu, events, phone"]
        Engine --> Store["lib/store (Zustand)"]
        Screens --> Store
        Akun --> KlienAuth["lib/auth/klien.ts"]
        Stage --> KlienSkor["lib/game/leaderboard-client.ts"]
        AdminPanel --> KlienAdmin["lib/admin/klien.ts"]
        SW["public/sw.js"]
    end

    subgraph Server["Server Next.js (Vercel)"]
        direction TB
        Proxy["proxy.ts (CSP nonce)"]
        RAuth["app/api/auth/*"] --> LAuth["lib/auth (rute, http, sesi, aturan, skema)"]
        RSkor["app/api/scores"] --> LSkor["lib/skor (rute, token-shift, validasi-shift)"]
        RProg["app/api/progress"] --> LAuth
        RKamp["app/api/kampanye"] --> LAuth
        RAdmin["app/api/admin/*"] --> LAdmin["lib/admin (rute, token-admin, csv)"]
        LAuth --> Layanan["LayananAkun"]
        LSkor --> Layanan
        LAdmin --> Layanan
        Layanan --> PSup["penyedia-supabase"]
    end

    subgraph Supabase
        SAuth["Auth"]
        PG[("Postgres + RLS")]
    end

    KlienAuth -- "HTTPS JSON" --> RAuth
    KlienAuth --> RProg
    KlienAuth --> RKamp
    KlienSkor --> RSkor
    KlienAdmin --> RAdmin
    PSup --> SAuth
    PSup --> PG
```

---

## 9. Deployment Diagram

Sumber: `README.md` (bagian Deploy), `next.config.ts`, `public/sw.js`, `app/manifest.ts`.

```mermaid
flowchart TB
    subgraph Perangkat["«device» PC / ponsel / tablet"]
        subgraph Browser["«execution environment» Browser"]
            App["«artifact» bundle Next.js (React + engine kanvas)"]
            SW["«artifact» service worker omeprazone-pwa-v6"]
            LS[("«store» localStorage")]
            Cookie[("«store» cookie __Host- HttpOnly")]
        end
    end

    subgraph Vercel["«node» Vercel"]
        CDN["«execution environment» Edge / CDN: aset statis, cache"]
        Fn["«execution environment» Fungsi Node.js: halaman dinamis, proxy.ts, /api/*"]
    end

    subgraph SupabaseCloud["«node» Supabase"]
        GoTrue["«service» Supabase Auth"]
        Postgres[("«database» PostgreSQL + RLS")]
    end

    Browser -- "HTTPS" --> CDN
    Browser -- "HTTPS JSON + cookie" --> Fn
    Fn -- "HTTPS (service role, hanya server)" --> GoTrue
    Fn -- "HTTPS PostgREST / RPC" --> Postgres
```

Domain produksi: `https://www.dakusaido.web.id`, cadangan `https://omeprazone.vercel.app` (README).

---

## 10. User Flow

Sumber: `components/*.tsx`, `lib/i18n/id.ts`. Kotak bulat adalah layar, belah ketupat adalah keputusan pemain.

```mermaid
flowchart TD
    L(["Layar muat"]) -->|SAYA SUDAH SIAP!| M(["Menu utama"])
    M -->|Cara Main| CM(["Buku cara main"]) --> M
    M -->|Papan Peringkat| PP(["Papan peringkat"]) --> M
    M -->|Lencana| LC(["Koleksi lencana"]) --> M
    M -->|Pengaturan| PG(["Pengaturan suara dan petunjuk"]) --> M
    M -->|Akun| AK(["Dialog akun"])
    AK --> AKP{"Punya akun?"}
    AKP -- sudah, ingin berhenti --> HA(["Hapus akun: password + ketik HAPUS"]) --> M
    AKP -- belum --> DF(["Form Daftar"]) --> M
    AKP -- sudah --> MS(["Form Masuk"]) --> M
    M -->|MULAI MAIN| ST(["Atur shift: Nama"])
    ST -->|Lanjut| SK(["Karakter"]) -->|Lanjut| STP(["Tempat Kerja"]) -->|Lanjut| SKS(["Kesulitan: Shift Bebas / 7 Hari di Apotek"])
    SKS --> TQ{"Tutorial?"}
    TQ -- ya --> TU(["Shift tutorial"]) -->|tirai transisi| ST
    TQ -- tidak --> BS(["Bersiap"]) -->|bilah muat selesai| PL(["Bermain"])
    PL -->|HP / Q| HPL(["HP: Hubungi Unit, Catatan, Agenda, Simpan, dll."]) --> PL
    PL -->|Esc / P / Jeda| JD(["Jeda"]) --> PL
    PL -->|R| BR(["Buku resep"]) --> PL
    PL -->|stasiun Lab| LB(["Lab Racik"]) --> PL
    PL -->|lewat pintu| RL(["Ruangan unit lain"]) --> PL
    PL -->|shift berakhir| RK(["Rekap shift"])
    RK -->|Simpan skor| RK
    RK -->|"Simpan progres (kampanye, akun)"| RK
    RK -->|Lanjut ke Hari n / Ulangi Hari n| SKS
    RK -->|Main lagi| ST
    RK -->|Menu| M
    AD(["/admin"]) --> ADQ{"Admin?"}
    ADQ -- tidak --> NF(["404"])
    ADQ -- ya --> KP(["Konfirmasi password"]) --> PA(["Panel admin: Ringkasan, Akun (blokir, ganti username, reset password), Skor (hapus, ekspor CSV), Log"])
```

---

## 11. Data Flow Diagram

Notasi Yourdon/DeMarco dengan `flowchart`: entitas luar = persegi, proses = bulat, penyimpanan data = silinder bernomor D.

### 11.1 DFD level 0 (diagram konteks)

```mermaid
flowchart LR
    T["Tamu"]
    P["Pemain terdaftar"]
    A["Admin"]
    S["Supabase Auth"]
    Sys(("0. Sistem OmepraZone"))

    T -- "input gerak, aksi, pengaturan" --> Sys
    Sys -- "tampilan game, rekap, papan peringkat" --> T
    P -- "username, password, skor dan rincian, progres resep, progres kampanye, permintaan hapus akun" --> Sys
    Sys -- "status sesi, papan global, progres, simpanan kampanye, ID pemain" --> P
    A -- "konfirmasi password, perintah blokir, ganti username, reset password, hapus skor, ekspor" --> Sys
    Sys -- "ringkasan, daftar akun, daftar skor, log, berkas CSV, password sementara" --> A
    Sys -- "kredensial, permintaan token" --> S
    S -- "token sesi, identitas pengguna" --> Sys
```

### 11.2 DFD level 1

```mermaid
flowchart TB
    T["Tamu / Pemain"]
    A["Admin"]
    SA["Supabase Auth"]

    P1(("1.0 Jalankan shift"))
    P2(("2.0 Racik dan kelola resep"))
    P3(("3.0 Hitung skor dan lencana"))
    P4(("4.0 Kelola akun dan sesi"))
    P5(("5.0 Kelola papan peringkat"))
    P6(("6.0 Kelola admin"))

    D1[("D1 localStorage")]
    D2[("D2 scores")]
    D3[("D3 profiles")]
    D4[("D4 player_progress")]
    D5[("D5 auth_rate_limits")]
    D6[("D6 admin_users")]
    D7[("D7 admin_audit_log")]
    D8[("D8 campaign_saves")]

    T -- "input, pilihan shift" --> P1
    P1 -- "tampilan, modal" --> T
    P1 -- "pesanan racikan" --> P2
    T -- "aksi racik" --> P2
    P2 -- "bintang, efek stat" --> P1
    P2 -- "resep terbuka" --> D1
    P2 -- "progres resep (akun)" --> P4
    P1 -- "hasil shift" --> P3
    P3 -- "skor, bintang, lencana" --> T
    P3 -- "skor terbaik, lencana" --> D1
    P3 -- "skor" --> P5
    P5 -- "skor tamu" --> D1
    T -- "username, password" --> P4
    P4 -- "kredensial" --> SA
    SA -- "token" --> P4
    P4 -- "cookie sesi" --> T
    P4 <-- "hitungan batas" --> D5
    P4 <-- "username, blokir" --> D3
    P4 <-- "progres" --> D4
    P1 -- "hari kampanye selesai" --> P4
    P4 <-- "simpanan kampanye, simpan otomatis" --> D8
    P1 -- "catatan HP" --> D1
    P4 -- "hapus akun (cascade)" --> D2
    P4 -- "hapus akun (cascade)" --> D8
    P4 -- "identitas sesi" --> P5
    P5 <-- "skor akun, Top 20" --> D2
    P5 -- "papan peringkat" --> T
    A -- "perintah admin" --> P6
    P6 -- "ringkasan, daftar" --> A
    P6 -- "cek peran" --> D6
    P6 <-- "blokir, ganti username" --> D3
    P6 -- "reset password" --> SA
    P6 -- "CSV skor" --> A
    P6 <-- "hapus / saring skor" --> D2
    P6 -- "catat aksi" --> D7
    P6 <-- "batas aksi" --> D5
```
