"use client";

import { JOYSTICK_BALANCE } from "@/lib/game/balance";
import {
  type ModeKontrolSentuh,
  type SisiJoystick,
  type UkuranJoystick,
  useKontrolSentuh,
} from "@/lib/store/kontrol-sentuh-store";
import { ambilTeks } from "@/lib/teks";
import { PixelButton, PixelIcon } from "./ui/PixelUI";

function Baris<T extends string>({
  label,
  nilai,
  pilihan,
  onPilih,
}: {
  label: string;
  nilai: T;
  pilihan: readonly { id: T; label: string }[];
  onPilih: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-sm font-bold text-[var(--px-ink)]">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {pilihan.map((p) => (
          <PixelButton
            key={p.id}
            variant="secondary"
            selected={nilai === p.id}
            onClick={() => onPilih(p.id)}
            className="min-h-11 text-sm"
          >
            <span>{p.label}</span>
          </PixelButton>
        ))}
      </div>
    </div>
  );
}

/** Pengaturan kontrol sentuh: tampil, ukuran, transparansi, sisi joystick, getaran. */
export function TouchSettingsPanel() {
  const t = ambilTeks().sentuh;
  const s = useKontrolSentuh();
  const langkah = 0.1;
  return (
    <div className="px-inset space-y-2.5 p-3" data-ui="pengaturan-sentuh">
      <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--px-slate-shad)]">
        <PixelIcon name="play" size={16} />
        <span>{t.judulPengaturan}</span>
      </div>
      <Baris<ModeKontrolSentuh>
        label={t.mode}
        nilai={s.mode}
        pilihan={[
          { id: "otomatis", label: t.modeOtomatis },
          { id: "aktif", label: t.modeAktif },
          { id: "mati", label: t.modeMati },
        ]}
        onPilih={(mode) => s.atur({ mode })}
      />
      <Baris<UkuranJoystick>
        label={t.ukuran}
        nilai={s.ukuran}
        pilihan={[
          { id: "kecil", label: t.ukuranKecil },
          { id: "sedang", label: t.ukuranSedang },
          { id: "besar", label: t.ukuranBesar },
        ]}
        onPilih={(ukuran) => s.atur({ ukuran })}
      />
      <Baris<SisiJoystick>
        label={t.sisi}
        nilai={s.sisi}
        pilihan={[
          { id: "kiri", label: t.sisiKiri },
          { id: "kanan", label: t.sisiKanan },
        ]}
        onPilih={(sisi) => s.atur({ sisi })}
      />
      <Baris<"ya" | "tidak">
        label={t.getar}
        nilai={s.getar ? "ya" : "tidak"}
        pilihan={[
          { id: "ya", label: t.getarHidup },
          { id: "tidak", label: t.getarMati },
        ]}
        onPilih={(v) => s.atur({ getar: v === "ya" })}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-bold text-[var(--px-ink)]">{t.opasitas}</span>
        <div className="flex items-center gap-1.5">
          <PixelButton
            variant="secondary"
            aria-label={`${t.opasitas} −`}
            disabled={s.opasitas <= JOYSTICK_BALANCE.minOpacity + 0.001}
            onClick={() => s.atur({ opasitas: Math.round((s.opasitas - langkah) * 10) / 10 })}
            className="min-h-11 min-w-11 text-sm"
          >
            <span>−</span>
          </PixelButton>
          <span className="font-pixel-num w-12 text-center text-sm font-bold text-[var(--px-ink)]">
            {Math.round(s.opasitas * 100)}%
          </span>
          <PixelButton
            variant="secondary"
            aria-label={`${t.opasitas} +`}
            disabled={s.opasitas >= JOYSTICK_BALANCE.maxOpacity - 0.001}
            onClick={() => s.atur({ opasitas: Math.round((s.opasitas + langkah) * 10) / 10 })}
            className="min-h-11 min-w-11 text-sm"
          >
            <span>+</span>
          </PixelButton>
        </div>
      </div>
      <p className="text-sm leading-relaxed text-[var(--px-ink-muted)]">{t.catatanOtomatis}</p>
    </div>
  );
}
