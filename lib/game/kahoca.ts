import type { RandomGameEvent } from "./events";

/**
 * Kahoca selalu ceria: di cutscene ia bertanya dengan nada penasaran dan senang, dan teks
 * game tidak pernah menggambarkannya marah atau sedih. Varian ini hanya mengganti teks;
 * id event, id pilihan, dan efek stat tetap sama dengan event aslinya.
 */
type VarianTeksEvent = {
  title: string;
  description: string;
  choices: Readonly<Record<string, { label?: string; outcomeToast?: string }>>;
};

export const VARIAN_EVENT_KAHOCA: Readonly<Record<string, VarianTeksEvent>> = {
  angry_patient: {
    title: "Kahoca Penasaran dengan Antrean",
    description:
      "Kahoca melongok ke loket sambil tersenyum lebar: \"Halo! Aku penasaran, giliranku kira-kira masih berapa lama ya? Seru juga lihat apotek seramai ini!\"",
    choices: {
      calm_empathy: {
        label: "Sapa Kahoca dengan ramah & jelaskan estimasi dispensing",
        outcomeToast: "Kahoca mengangguk senang mendengar penjelasanmu.",
      },
      call_colleague: {
        outcomeToast: "Rekan membantu mengurai antrean, Kahoca bertepuk tangan kecil.",
      },
      ignore_focus: {
        outcomeToast:
          "Kahoca menunggu sambil bersenandung, tapi antrean di ruang tunggu makin padat.",
      },
    },
  },
  incomplete_rx_signature: {
    title: "Kahoca Bertanya soal Resepnya",
    description:
      "Kahoca menyodorkan lembar Prescription (Rx) sambil bertanya riang: \"Aku penasaran, kenapa kolom paraf dokter dan berat badannya masih kosong ya?\"",
    choices: {
      intervene_doctor: {
        outcomeToast: "Dokter melengkapi data, Kahoca senang belajar hal baru darimu!",
      },
    },
  },
};

/** Ganti teks event dengan versi Kahoca yang penasaran & senang bila Kahoca pembicaranya. */
export function teksEventUntukPembicara(
  ev: RandomGameEvent,
  pembicara: string,
): RandomGameEvent {
  if (pembicara !== "kahoca") return ev;
  const varian = VARIAN_EVENT_KAHOCA[ev.id];
  if (!varian) return ev;
  return {
    ...ev,
    title: varian.title,
    description: varian.description,
    choices: ev.choices.map((c) => {
      const ganti = varian.choices[c.id];
      return ganti
        ? {
            ...c,
            label: ganti.label ?? c.label,
            outcomeToast: ganti.outcomeToast ?? c.outcomeToast,
          }
        : c;
    }),
  };
}

/** Nama tampil Kahoca, dipakai peran yang hanya menyimpan nama pasien. */
export const NAMA_KAHOCA = "Kahoca";

export function adalahKahoca(namaPasien: string | null | undefined): boolean {
  return namaPasien === NAMA_KAHOCA;
}
