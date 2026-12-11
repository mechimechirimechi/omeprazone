// Ini untuk tujuan edukasi, bukan nasihat medis.

export interface DrugEntry {
  id: string;
  nameWithStrength: string;
  therapeuticClass: string;
  boxColorIndex: 0 | 1 | 2 | 3 | 4 | 5;
  boxBandHex: string;
  lookAlikeTrapId: string;
  requiresColdChain: boolean;
  unitDose24h: number;
  dosageInstruction: {
    id: string;
    en: string;
  };
  question: {
    id: string;
    en: string;
  };
  correctAnswer: {
    id: string;
    en: string;
  };
  wrongAnswers: {
    id: [string, string];
    en: [string, string];
  };
}

// Definisi penuh 24 obat umum (12 pasangan nyata Look-Alike Sound-Alike / LASA)
export const DRUGS: readonly DrugEntry[] = [
  // 1 & 2: Amlodipine 5mg <-> Amiloride 5mg
  {
    id: "amlodipine_5",
    nameWithStrength: "Amlodipine 5mg Tablet",
    therapeuticClass: "Calcium Channel Blocker",
    boxColorIndex: 0,
    boxBandHex: "#3A5BA0",
    lookAlikeTrapId: "amiloride_5",
    requiresColdChain: false,
    unitDose24h: 1,
    dosageInstruction: {
      id: "1 tablet OD (once daily) rutin setiap pagi",
      en: "1 tablet OD (once daily) every morning",
    },
    question: {
      id: "Jika tekanan darah sudah terasa membaik, bagaimana aturan minum Amlodipine 5mg?",
      en: "Once blood pressure improves, how should Amlodipine 5mg be taken?",
    },
    correctAnswer: {
      id: "Tetap diminum rutin setiap hari untuk menjaga kontrol blood pressure, waspadai ankle edema ringan",
      en: "Continue taking it daily to maintain blood pressure control and note any mild ankle swelling",
    },
    wrongAnswers: {
      id: [
        "Diminum hanya saat tengkuk terasa tegang (PRN)",
        "Harus dikunyah bersama susu panas sebelum tidur",
      ],
      en: [
        "Take it only PRN when feeling a headache",
        "Chew tablets with hot milk right before sleep",
      ],
    },
  },
  {
    id: "amiloride_5",
    nameWithStrength: "Amiloride 5mg Tablet",
    therapeuticClass: "Potassium-Sparing Diuretic",
    boxColorIndex: 0,
    boxBandHex: "#3A5BA0",
    lookAlikeTrapId: "amlodipine_5",
    requiresColdChain: false,
    unitDose24h: 1,
    dosageInstruction: {
      id: "1 tablet OD pagi hari sesudah makan (hindari malam hari)",
      en: "1 tablet OD in the morning after food (avoid late evening)",
    },
    question: {
      id: "Mengapa diuretic Amiloride 5mg disarankan diminum pada pagi hari?",
      en: "Why is the diuretic Amiloride 5mg best taken in the morning?",
    },
    correctAnswer: {
      id: "Agar efek peningkatan buang air kecil tidak mengganggu tidur malam, serta hindari suplemen high-potassium tanpa saran dokter",
      en: "So increased urination does not disrupt sleep, and avoid extra potassium supplements unless advised",
    },
    wrongAnswers: {
      id: [
        "Karena obat tidak bekerja sama sekali jika terkena cahaya lampu malam",
        "Supaya pasien wajib minum suplemen potassium dosis tinggi bersamaan",
      ],
      en: [
        "Because the tablet becomes inactive under indoor lighting at night",
        "So the patient can combine it with high-dose potassium supplements",
      ],
    },
  },

  // 3 & 4: Metformin 500mg <-> Metronidazole 500mg
  {
    id: "metformin_500",
    nameWithStrength: "Metformin 500mg Tablet",
    therapeuticClass: "Biguanide Antidiabetic",
    boxColorIndex: 1,
    boxBandHex: "#5BB393",
    lookAlikeTrapId: "metronidazole_500",
    requiresColdChain: false,
    unitDose24h: 2,
    dosageInstruction: {
      id: "1 tablet BD (twice daily) bersama atau segera sesudah makan",
      en: "1 tablet BD (twice daily) with or immediately after meals",
    },
    question: {
      id: "Mengapa Metformin 500mg dianjurkan diminum bersama atau segera sesudah makan?",
      en: "Why should Metformin 500mg be taken with or right after meals?",
    },
    correctAnswer: {
      id: "Untuk meminimalkan GI discomfort seperti mual atau rasa tidak nyaman di perut",
      en: "To minimize gastrointestinal side effects such as nausea or stomach upset",
    },
    wrongAnswers: {
      id: [
        "Wajib diminum saat perut kosong 3 jam sebelum sarapan",
        "Hanya diminum ketika makan makanan manis saja",
      ],
      en: [
        "Must be taken on an empty stomach 3 hours before breakfast",
        "Only taken occasionally after eating sweet desserts",
      ],
    },
  },
  {
    id: "metronidazole_500",
    nameWithStrength: "Metronidazole 500mg Tablet",
    therapeuticClass: "Nitroimidazole Antibiotic",
    boxColorIndex: 1,
    boxBandHex: "#5BB393",
    lookAlikeTrapId: "metformin_500",
    requiresColdChain: false,
    unitDose24h: 3,
    dosageInstruction: {
      id: "1 tablet TDS (three times daily) sesudah makan sampai habis",
      en: "1 tablet TDS (three times daily) after meals until finished",
    },
    question: {
      id: "Apa pantangan penting selama terapi antibiotic Metronidazole 500mg?",
      en: "What important precaution applies during Metronidazole 500mg therapy?",
    },
    correctAnswer: {
      id: "Habiskan seluruh course sesuai Rx dan hindari minuman beralkohol karena risiko disulfiram-like reaction (mual hebat/flushing)",
      en: "Finish the prescribed course and strictly avoid alcohol due to severe nausea/flushing reaction",
    },
    wrongAnswers: {
      id: [
        "Hentikan minum begitu gejala membaik di hari kedua",
        "Jangan minum air putih selama 4 jam setelah menelan tablet",
      ],
      en: [
        "Stop taking it on day two as soon as symptoms feel better",
        "Avoid drinking plain water for 4 hours after each dose",
      ],
    },
  },

  // 5 & 6: Omeprazole 20mg <-> Esomeprazole 20mg
  {
    id: "omeprazole_20",
    nameWithStrength: "Omeprazole 20mg Capsule",
    therapeuticClass: "Proton Pump Inhibitor (PPI)",
    boxColorIndex: 4,
    boxBandHex: "#B68952",
    lookAlikeTrapId: "esomeprazole_20",
    requiresColdChain: false,
    unitDose24h: 1,
    dosageInstruction: {
      id: "1 kapsul OD 30–60 menit sebelum sarapan pagi (AC)",
      en: "1 capsule OD 30–60 minutes before breakfast (AC)",
    },
    question: {
      id: "Kapan waktu terbaik menelan Omeprazole 20mg delayed-release capsule?",
      en: "When is the optimal time to swallow Omeprazole 20mg delayed-release capsules?",
    },
    correctAnswer: {
      id: "Sekitar 30–60 menit sebelum makan pagi dalam keadaan utuh (jangan dikunyah/digerus)",
      en: "About 30–60 minutes before a meal, swallowed whole without crushing or chewing",
    },
    wrongAnswers: {
      id: [
        "Dibuka cangkangnya lalu serbuknya dikunyah kering sesudah makan malam",
        "Diminum hanya setiap 3 hari sekali bersama kopi",
      ],
      en: [
        "Open and chew the enteric granules right after dinner",
        "Take once every 3 days together with black coffee",
      ],
    },
  },
  {
    id: "esomeprazole_20",
    nameWithStrength: "Esomeprazole 20mg Tablet",
    therapeuticClass: "Proton Pump Inhibitor (PPI)",
    boxColorIndex: 4,
    boxBandHex: "#B68952",
    lookAlikeTrapId: "omeprazole_20",
    requiresColdChain: false,
    unitDose24h: 1,
    dosageInstruction: {
      id: "1 tablet enteric-coated OD sebelum makan, telan utuh",
      en: "1 enteric-coated tablet OD before food, swallow whole",
    },
    question: {
      id: "Mengapa tablet enteric-coated Esomeprazole 20mg tidak boleh digerus?",
      en: "Why must enteric-coated Esomeprazole 20mg tablets not be crushed?",
    },
    correctAnswer: {
      id: "Lapisan enteric melindungi zat aktif dari kerusakan oleh gastric acid di lambung",
      en: "The enteric coating protects the active drug from degradation by stomach acid",
    },
    wrongAnswers: {
      id: [
        "Karena tablet hanya boleh diisap di bawah lidah (sublingual)",
        "Supaya tablet larut di mulut dan mewarnai gigi",
      ],
      en: [
        "Because it is formulated as a sublingual lozenge",
        "So it dissolves on the tongue for immediate local numbing",
      ],
    },
  },

  // 7 & 8: Losartan 50mg <-> Valsartan 80mg
  {
    id: "losartan_50",
    nameWithStrength: "Losartan 50mg Tablet",
    therapeuticClass: "Angiotensin II Receptor Blocker (ARB)",
    boxColorIndex: 5,
    boxBandHex: "#325D79",
    lookAlikeTrapId: "valsartan_80",
    requiresColdChain: false,
    unitDose24h: 1,
    dosageInstruction: {
      id: "1 tablet OD sebelum atau sesudah makan secara teratur",
      en: "1 tablet OD with or without food regularly",
    },
    question: {
      id: "Kondisi apa yang wajib dilaporkan pasien wanita usia subur saat menggunakan Losartan 50mg (ARB)?",
      en: "What must patients of childbearing potential report while taking Losartan 50mg (ARB)?",
    },
    correctAnswer: {
      id: "Segera lapor dokter bila hamil atau merencanakan kehamilan karena golongan ARB dikontraindikasikan pada pregnancy",
      en: "Consult the doctor immediately if pregnant or planning pregnancy, as ARBs are contraindicated in pregnancy",
    },
    wrongAnswers: {
      id: [
        "Obat ini khusus vitamin kehamilan sehingga dosisnya boleh digandakan",
        "Tidak boleh minum air putih sama sekali setelah minum tablet",
      ],
      en: [
        "It is a prenatal supplement whose dose should be doubled in pregnancy",
        "Patients must avoid drinking water all afternoon",
      ],
    },
  },
  {
    id: "valsartan_80",
    nameWithStrength: "Valsartan 80mg Tablet",
    therapeuticClass: "Angiotensin II Receptor Blocker (ARB)",
    boxColorIndex: 5,
    boxBandHex: "#325D79",
    lookAlikeTrapId: "losartan_50",
    requiresColdChain: false,
    unitDose24h: 1,
    dosageInstruction: {
      id: "1 tablet OD setiap hari, bangkit perlahan dari posisi duduk/berbaring",
      en: "1 tablet OD daily; rise slowly from sitting or lying positions",
    },
    question: {
      id: "Apa saran praktis untuk mencegah postural dizziness pada awal penggunaan Valsartan 80mg?",
      en: "What practical advice helps prevent dizziness when starting Valsartan 80mg?",
    },
    correctAnswer: {
      id: "Bangun secara perlahan dari posisi tidur ke duduk lalu berdiri agar terhindar dari orthostatic hypotension",
      en: "Stand up gradually from lying or sitting positions to prevent orthostatic dizziness",
    },
    wrongAnswers: {
      id: [
        "Langsung berlari cepat sesaat setelah menelan obat",
        "Minum 3 tablet sekaligus bila lupa dosis kemarin",
      ],
      en: [
        "Sprint immediately after swallowing the tablet",
        "Take 3 tablets together whenever a dose is missed",
      ],
    },
  },

  // 9 & 10: Glipizide 5mg <-> Gliclazide 80mg
  {
    id: "glipizide_5",
    nameWithStrength: "Glipizide 5mg Tablet",
    therapeuticClass: "Sulfonylurea Antidiabetic",
    boxColorIndex: 3,
    boxBandHex: "#E4B03E",
    lookAlikeTrapId: "gliclazide_80",
    requiresColdChain: false,
    unitDose24h: 1,
    dosageInstruction: {
      id: "1 tablet OD ~30 menit sebelum sarapan; jangan melewatkan waktu makan",
      en: "1 tablet OD ~30 minutes before breakfast; do not skip meals",
    },
    question: {
      id: "Gejala efek samping apa yang perlu dikenali pasien pengguna sulfonylurea Glipizide 5mg bila terlambat makan?",
      en: "Which side effect must a patient on Glipizide 5mg recognize if they skip or delay a meal?",
    },
    correctAnswer: {
      id: "Gejala hypoglycemia (gemetar, keringat dingin, lemas) — jangan tunda makan setelah minum obat",
      en: "Signs of hypoglycemia (shakiness, cold sweat, weakness) — never skip meals after dosing",
    },
    wrongAnswers: {
      id: [
        "Obat ini hanya bekerja jika pasien berpuasa total seharian",
        "Minum obat justru saat hendak tidur malam tanpa makan malam",
      ],
      en: [
        "The drug works only during a 24-hour total fast",
        "Take it right at bedtime after skipping dinner",
      ],
    },
  },
  {
    id: "gliclazide_80",
    nameWithStrength: "Gliclazide 80mg Tablet",
    therapeuticClass: "Sulfonylurea Antidiabetic",
    boxColorIndex: 3,
    boxBandHex: "#E4B03E",
    lookAlikeTrapId: "glipizide_5",
    requiresColdChain: false,
    unitDose24h: 2,
    dosageInstruction: {
      id: "1 tablet bersama sarapan (atau BD sesuai Rx); selalu makan tepat waktu",
      en: "1 tablet with breakfast (or BD per Rx); maintain regular meal times",
    },
    question: {
      id: "Mengapa pasien yang mendapat Gliclazide 80mg disarankan membawa permen/glukosa cadangan saat bepergian?",
      en: "Why should patients taking Gliclazide 80mg carry a quick sugar source when traveling?",
    },
    correctAnswer: {
      id: "Sebagai pertolongan pertama bila muncul gejala awal hypoglycemia di perjalanan",
      en: "As first-aid treatment if early symptoms of hypoglycemia occur while out",
    },
    wrongAnswers: {
      id: [
        "Karena tablet harus dicampur permen karet setiap kali diminum",
        "Untuk menggantikan seluruh jadwal makan utama harian",
      ],
      en: [
        "Because the tablet must be chewed with candy every morning",
        "To replace regular balanced meals altogether",
      ],
    },
  },

  // 11 & 12: Cetirizine 10mg <-> Sertraline 50mg
  {
    id: "cetirizine_10",
    nameWithStrength: "Cetirizine 10mg Tablet",
    therapeuticClass: "Second-Generation Antihistamine",
    boxColorIndex: 2,
    boxBandHex: "#C83E37",
    lookAlikeTrapId: "sertraline_50",
    requiresColdChain: false,
    unitDose24h: 1,
    dosageInstruction: {
      id: "1 tablet OD untuk gejala allergic rhinitis atau urticaria",
      en: "1 tablet OD for allergic rhinitis or urticaria symptoms",
    },
    question: {
      id: "Apa peringatan kehati-hatian saat pertama kali mengonsumsi antihistamine Cetirizine 10mg?",
      en: "What precaution should be mentioned when starting Cetirizine 10mg?",
    },
    correctAnswer: {
      id: "Pada sebagian orang tetap dapat memicu mild drowsiness, jadi hati-hati saat mengemudi atau mengoperasikan mesin",
      en: "It can still cause mild drowsiness in some people, so use caution when driving",
    },
    wrongAnswers: {
      id: [
        "Merupakan antibiotic yang wajib dihabiskan selama 14 hari penuh",
        "Harus diteteskan langsung ke dalam kelopak mata",
      ],
      en: [
        "It is an antibiotic that must be completed for 14 full days",
        "Crush and instil the powder directly into the eye",
      ],
    },
  },
  {
    id: "sertraline_50",
    nameWithStrength: "Sertraline 50mg Tablet",
    therapeuticClass: "SSRI Antidepressant",
    boxColorIndex: 2,
    boxBandHex: "#C83E37",
    lookAlikeTrapId: "cetirizine_10",
    requiresColdChain: false,
    unitDose24h: 1,
    dosageInstruction: {
      id: "1 tablet OD rutin setiap hari; jangan dihentikan mendadak",
      en: "1 tablet OD daily; do not discontinue abruptly",
    },
    question: {
      id: "Apa edukasi penting bagi pasien yang baru memulai terapi SSRI Sertraline 50mg?",
      en: "What key counseling point applies when starting Sertraline 50mg?",
    },
    correctAnswer: {
      id: "Efek terapi penuh membutuhkan beberapa minggu dan obat tidak boleh dihentikan mendadak tanpa panduan dokter",
      en: "Full therapeutic benefit takes a few weeks, and stopping abruptly can cause discontinuation symptoms",
    },
    wrongAnswers: {
      id: [
        "Ini obat flu alergi sekali minum yang bekerja dalam 5 menit",
        "Hentikan dan buang obat jika dalam 2 hari suasana hati belum berubah",
      ],
      en: [
        "It is a fast-acting allergy pill meant only for single PRN doses",
        "Discard the medicine if full relief does not happen within 48 hours",
      ],
    },
  },

  // 13 & 14: Budesonide MDI 200mcg <-> Salbutamol MDI 100mcg
  {
    id: "budesonide_mdi",
    nameWithStrength: "Budesonide MDI 200mcg Inhaler",
    therapeuticClass: "Inhaled Corticosteroid (Controller)",
    boxColorIndex: 3,
    boxBandHex: "#E4B03E",
    lookAlikeTrapId: "salbutamol_mdi",
    requiresColdChain: false,
    unitDose24h: 2,
    dosageInstruction: {
      id: "Inhalasi BD secara rutin sebagai controller inhaler, lalu kumur mulut",
      en: "Inhale BD regularly as a controller inhaler, then rinse mouth",
    },
    question: {
      id: "Apa langkah wajib segera setelah menggunakan Budesonide MDI (inhaled corticosteroid)?",
      en: "What essential step follows each use of Budesonide MDI (inhaled corticosteroid)?",
    },
    correctAnswer: {
      id: "Berkumur dengan air bersih lalu buang airnya untuk mencegah oral candidiasis (jamur mulut) dan suara serak",
      en: "Rinse and gargle with water and spit it out to prevent oral thrush and hoarseness",
    },
    wrongAnswers: {
      id: [
        "Gunakan hanya saat serangan sesak napas akut saja dan hentikan saat sehat",
        "Segera minum sirup manis tanpa berkumur",
      ],
      en: [
        "Use exclusively for sudden acute asthma attacks and stop when symptom-free",
        "Drink sugary syrup right away without rinsing",
      ],
    },
  },
  {
    id: "salbutamol_mdi",
    nameWithStrength: "Salbutamol MDI 100mcg Inhaler",
    therapeuticClass: "Short-Acting Beta-2 Agonist (Reliever)",
    boxColorIndex: 0,
    boxBandHex: "#3A5BA0",
    lookAlikeTrapId: "budesonide_mdi",
    requiresColdChain: false,
    unitDose24h: 2,
    dosageInstruction: {
      id: "Inhalasi PRN saat sesak/wheezing sebagai reliever inhaler",
      en: "Inhale PRN for acute breathlessness or wheezing as a reliever",
    },
    question: {
      id: "Apa fungsi utama Salbutamol MDI 100mcg pada pasien asthma?",
      en: "What is the primary role of Salbutamol MDI 100mcg in asthma care?",
    },
    correctAnswer: {
      id: "Sebagai quick-relief bronchodilator saat serangan sesak; bila pemakaian makin sering, segera kontrol ke dokter",
      en: "As a quick-relief bronchodilator for acute symptoms; seek medical review if needed increasingly often",
    },
    wrongAnswers: {
      id: [
        "Disemprotkan ke kulit dada dari luar pakaian",
        "Tidak perlu mengocok tabung canister sebelum disemprot",
      ],
      en: [
        "Spray onto the outside of the shirt over the chest",
        "Never shake the canister even after weeks of storage",
      ],
    },
  },

  // 15 & 16: Furosemide 40mg <-> Famotidine 40mg
  {
    id: "furosemide_40",
    nameWithStrength: "Furosemide 40mg Tablet",
    therapeuticClass: "Loop Diuretic",
    boxColorIndex: 5,
    boxBandHex: "#325D79",
    lookAlikeTrapId: "famotidine_40",
    requiresColdChain: false,
    unitDose24h: 1,
    dosageInstruction: {
      id: "1 tablet OD pagi hari (atau pagi & siang awal bila BD)",
      en: "1 tablet OD in the morning (or morning & early afternoon if BD)",
    },
    question: {
      id: "Kapan waktu terbaik mengonsumsi loop diuretic Furosemide 40mg?",
      en: "When is the best time of day to take Furosemide 40mg?",
    },
    correctAnswer: {
      id: "Pagi hari (dan paling lambat sore awal bila dosis kedua) agar efek diuresis tidak membuat terbangun sepanjang malam",
      en: "In the morning (and no later than mid-afternoon for a second dose) to avoid nighttime urination",
    },
    wrongAnswers: {
      id: [
        "Tepat pukul 11 malam sesaat sebelum tidur",
        "Hanya diminum bila pasien sedang mengalami dehidrasi berat",
      ],
      en: [
        "Right at 11 PM immediately before going to sleep",
        "Take only during episodes of severe dehydration",
      ],
    },
  },
  {
    id: "famotidine_40",
    nameWithStrength: "Famotidine 40mg Tablet",
    therapeuticClass: "H2-Receptor Antagonist",
    boxColorIndex: 5,
    boxBandHex: "#325D79",
    lookAlikeTrapId: "furosemide_40",
    requiresColdChain: false,
    unitDose24h: 1,
    dosageInstruction: {
      id: "1 tablet OD malam sebelum tidur atau sesuai Rx untuk keluhan acid reflux",
      en: "1 tablet OD at bedtime or per Rx for acid reflux relief",
    },
    question: {
      id: "Gaya hidup apa yang membantu efektivitas terapi Famotidine 40mg pada pasien GERD?",
      en: "Which lifestyle habit supports Famotidine 40mg therapy in GERD?",
    },
    correctAnswer: {
      id: "Hindari langsung berbaring tepat seusai makan besar serta kurangi makanan pemicu iritasi lambung",
      en: "Avoid lying flat immediately after large meals and limit trigger foods",
    },
    wrongAnswers: {
      id: [
        "Makan porsi besar pedas tepat 5 menit sebelum berbaring datar",
        "Obat ini adalah peluruh kencing kuat sehingga dilarang diminum malam hari",
      ],
      en: [
        "Eat heavy spicy meals 5 minutes before lying completely flat",
        "It is a potent loop diuretic that must never be taken in the evening",
      ],
    },
  },

  // 17 & 18: Bisoprolol 5mg <-> Propranolol 40mg
  {
    id: "bisoprolol_5",
    nameWithStrength: "Bisoprolol 5mg Tablet",
    therapeuticClass: "Cardioselective Beta-Blocker",
    boxColorIndex: 1,
    boxBandHex: "#5BB393",
    lookAlikeTrapId: "propranolol_40",
    requiresColdChain: false,
    unitDose24h: 1,
    dosageInstruction: {
      id: "1 tablet OD pagi hari secara teratur; jangan dihentikan mendadak",
      en: "1 tablet OD in the morning regularly; do not stop suddenly",
    },
    question: {
      id: "Mengapa terapi beta-blocker Bisoprolol 5mg tidak boleh dihentikan secara tiba-tiba?",
      en: "Why should beta-blocker Bisoprolol 5mg not be stopped abruptly?",
    },
    correctAnswer: {
      id: "Penghentian mendadak berisiko memicu rebound tachycardia atau lonjakan tekanan darah; perubahan dosis harus bertahap oleh dokter",
      en: "Abrupt stopping can trigger rebound tachycardia or blood pressure spikes; changes require medical supervision",
    },
    wrongAnswers: {
      id: [
        "Boleh diminum selang-seling seminggu sekali sesuka hati",
        "Karena tablet berubah menjadi antibiotic bila dihentikan",
      ],
      en: [
        "Patients should skip weeks freely whenever pulse feels calm",
        "Because stopping converts it into an antibiotic allergy",
      ],
    },
  },
  {
    id: "propranolol_40",
    nameWithStrength: "Propranolol 40mg Tablet",
    therapeuticClass: "Non-Selective Beta-Blocker",
    boxColorIndex: 1,
    boxBandHex: "#5BB393",
    lookAlikeTrapId: "bisoprolol_5",
    requiresColdChain: false,
    unitDose24h: 2,
    dosageInstruction: {
      id: "1 tablet BD sesuai Rx; hati-hati pada riwayat bronchospasm/asthma",
      en: "1 tablet BD per Rx; caution in history of asthma/bronchospasm",
    },
    question: {
      id: "Riwayat penyakit apa yang menjadi perhatian khusus pada penggunaan non-selective beta-blocker Propranolol 40mg?",
      en: "Which medical history requires special caution with non-selective beta-blocker Propranolol 40mg?",
    },
    correctAnswer: {
      id: "Riwayat asthma atau bronchospasm karena blokade reseptor beta-2 dapat mempersempit saluran napas",
      en: "History of asthma or bronchospasm, since beta-2 blockade can trigger airway constriction",
    },
    wrongAnswers: {
      id: [
        "Obat ini justru merupakan inhaler pereda serangan asthma akut",
        "Riwayat kulit kering ringan pada ujung jari",
      ],
      en: [
        "It is an emergency bronchodilator for acute asthma attacks",
        "Mild dry cuticles on the fingernails",
      ],
    },
  },

  // 19 & 20: Simvastatin 20mg <-> Atorvastatin 20mg
  {
    id: "simvastatin_20",
    nameWithStrength: "Simvastatin 20mg Tablet",
    therapeuticClass: "HMG-CoA Reductase Inhibitor (Statin)",
    boxColorIndex: 4,
    boxBandHex: "#B68952",
    lookAlikeTrapId: "atorvastatin_20",
    requiresColdChain: false,
    unitDose24h: 1,
    dosageInstruction: {
      id: "1 tablet ON (once nightly / malam hari)",
      en: "1 tablet ON (once nightly in the evening)",
    },
    question: {
      id: "Mengapa Simvastatin 20mg dianjurkan diminum pada malam hari dan gejala apa yang perlu dilaporkan?",
      en: "Why is Simvastatin 20mg taken in the evening, and what symptom warrants reporting?",
    },
    correctAnswer: {
      id: "Sintesis kolesterol hati paling tinggi pada malam hari; segera lapor dokter bila muncul nyeri otot hebat yang tidak wajar (myopathy)",
      en: "Hepatic cholesterol synthesis peaks at night; report unexplained severe muscle pain or weakness promptly",
    },
    wrongAnswers: {
      id: [
        "Wajib diminum bersama jus grapefruit satu gelas penuh setiap pagi",
        "Diminum hanya sesudah makan gorengan saja",
      ],
      en: [
        "Must be taken every morning with a large glass of grapefruit juice",
        "Take only on days after eating fried food",
      ],
    },
  },
  {
    id: "atorvastatin_20",
    nameWithStrength: "Atorvastatin 20mg Tablet",
    therapeuticClass: "HMG-CoA Reductase Inhibitor (Statin)",
    boxColorIndex: 4,
    boxBandHex: "#B68952",
    lookAlikeTrapId: "simvastatin_20",
    requiresColdChain: false,
    unitDose24h: 1,
    dosageInstruction: {
      id: "1 tablet OD setiap hari pada waktu konsisten, disertai pola makan sehat",
      en: "1 tablet OD at a consistent time daily alongside heart-healthy diet",
    },
    question: {
      id: "Apakah penggunaan statin Atorvastatin 20mg dapat dilakukan kapan saja di jam yang konsisten?",
      en: "Can Atorvastatin 20mg be taken at any consistent time of day?",
    },
    correctAnswer: {
      id: "Ya, half-life Atorvastatin panjang sehingga bisa diminum kapan saja asal konsisten setiap hari dan tetap menjaga pola makan rendah lemak jenuh",
      en: "Yes, its longer half-life allows dosing at any consistent time daily alongside dietary lifestyle care",
    },
    wrongAnswers: {
      id: [
        "Jika sudah minum Atorvastatin, pasien bebas makan lemak trans tanpa batas",
        "Hanya boleh diminum 1 tablet setiap bulan",
      ],
      en: [
        "Taking it means diet and exercise no longer matter at all",
        "It is a once-a-month depot tablet",
      ],
    },
  },

  // 21 & 22: Ceftriaxone 1g Vial <-> Cefotaxime 1g Vial
  {
    id: "ceftriaxone_1g",
    nameWithStrength: "Ceftriaxone 1g Injection Vial",
    therapeuticClass: "Third-Generation Cephalosporin",
    boxColorIndex: 2,
    boxBandHex: "#C83E37",
    lookAlikeTrapId: "cefotaxime_1g",
    requiresColdChain: false,
    unitDose24h: 1,
    dosageInstruction: {
      id: "Rekonstitusi & pemberian parenteral oleh tenaga kesehatan; cek riwayat beta-lactam allergy",
      en: "Reconstituted and administered parenterally by clinical staff; verify beta-lactam allergy status",
    },
    question: {
      id: "Hal krusial apa yang wajib diverifikasi sebelum menyerahkan sediaan cephalosporin Ceftriaxone 1g?",
      en: "What critical check is required before dispensing Ceftriaxone 1g?",
    },
    correctAnswer: {
      id: "Pastikan tidak ada riwayat severe hypersensitivity/anaphylaxis terhadap golongan cephalosporin atau penicillin",
      en: "Confirm there is no history of severe hypersensitivity to cephalosporins or penicillins",
    },
    wrongAnswers: {
      id: [
        "Serbuk vial langsung dituang ke minuman teh pasien di rumah",
        "Tidak perlu memeriksa label kekuatan maupun alergi pasien",
      ],
      en: [
        "Instruct the patient to mix the vial powder into iced tea at home",
        "Allergy history is irrelevant for beta-lactam antibiotics",
      ],
    },
  },
  {
    id: "cefotaxime_1g",
    nameWithStrength: "Cefotaxime 1g Injection Vial",
    therapeuticClass: "Third-Generation Cephalosporin",
    boxColorIndex: 2,
    boxBandHex: "#C83E37",
    lookAlikeTrapId: "ceftriaxone_1g",
    requiresColdChain: false,
    unitDose24h: 3,
    dosageInstruction: {
      id: "Sediaan injeksi bangsal sesuai frekuensi Rx; bedakan dengan LASA Ceftriaxone 1g",
      en: "Inpatient parenteral antibiotic per scheduled frequency; distinguish carefully from Ceftriaxone 1g",
    },
    question: {
      id: "Mengapa Cefotaxime 1g dan Ceftriaxone 1g tidak boleh dipertukarkan begitu saja saat dispensing?",
      en: "Why must Cefotaxime 1g and Ceftriaxone 1g never be substituted casually during dispensing?",
    },
    correctAnswer: {
      id: "Keduanya pasangan LASA dengan profil half-life dan frekuensi pemberian berbeda sehingga harus tepat sesuai Rx dokter",
      en: "They are distinct LASA cephalosporins with different half-lives and dosing schedules, requiring exact Rx adherence",
    },
    wrongAnswers: {
      id: [
        "Karena keduanya adalah nama dagang dari obat paracetamol cair",
        "Bebas dipilih salah satu tanpa melihat resep dokter",
      ],
      en: [
        "Because both are identical brands of oral paracetamol syrup",
        "Either vial may be picked randomly without checking the Rx",
      ],
    },
  },

  // 23 & 24: Cold Chain LASA Pair — Insulin Glargine Pen <-> Insulin Aspart Pen
  {
    id: "insulin_glargine",
    nameWithStrength: "Insulin Glargine Pen 100IU/mL",
    therapeuticClass: "Long-Acting Basal Insulin (Cold Chain)",
    boxColorIndex: 5,
    boxBandHex: "#325D79",
    lookAlikeTrapId: "insulin_aspart",
    requiresColdChain: true,
    unitDose24h: 1,
    dosageInstruction: {
      id: "Injeksi SC (subcutaneous) OD pada jam yang sama; pen belum dibuka simpan di kulkas 2–8°C",
      en: "Subcutaneous injection OD at the same time daily; store unopened pens at 2–8°C",
    },
    question: {
      id: "Bagaimana cara penyimpanan Insulin Glargine Pen yang belum dibuka?",
      en: "How should an unopened Insulin Glargine Pen be stored at home?",
    },
    correctAnswer: {
      id: "Simpan di rak tengah kulkas suhu 2–8°C (Cold Chain) dan jangan pernah dibekukan di freezer; rotasi titik suntik SC",
      en: "Store in the refrigerator at 2–8°C (never freeze in the freezer) and rotate subcutaneous injection sites",
    },
    wrongAnswers: {
      id: [
        "Bekukan di dalam freezer batu es sampai keras sebelum dipakai",
        "Letakkan di dashboard mobil yang terkena sinar matahari langsung",
      ],
      en: [
        "Freeze solid inside the ice compartment before each use",
        "Leave on a sunny car dashboard to keep it warm",
      ],
    },
  },
  {
    id: "insulin_aspart",
    nameWithStrength: "Insulin Aspart Pen 100IU/mL",
    therapeuticClass: "Rapid-Acting Mealtime Insulin (Cold Chain)",
    boxColorIndex: 0,
    boxBandHex: "#3A5BA0",
    lookAlikeTrapId: "insulin_glargine",
    requiresColdChain: true,
    unitDose24h: 3,
    dosageInstruction: {
      id: "Injeksi SC tepat sebelum makan (prandial); pen cadangan simpan 2–8°C",
      en: "Subcutaneous injection right before meals (prandial); store spare pens at 2–8°C",
    },
    question: {
      id: "Kapan rapid-acting Insulin Aspart disuntikkan dibandingkan waktu makan?",
      en: "When should rapid-acting Insulin Aspart be injected relative to meals?",
    },
    correctAnswer: {
      id: "Sesaat sebelum makan (5–10 menit) ketika makanan sudah siap karena onset kerjanya sangat cepat",
      en: "Shortly before eating (5–10 minutes) once food is ready, due to its rapid onset of action",
    },
    wrongAnswers: {
      id: [
        "Disuntikkan 4 jam sebelum makan lalu tidak usah makan",
        "Diminum langsung dari pen menggunakan sendok teh",
      ],
      en: [
        "Inject 4 hours before eating and skip the meal",
        "Squirt from the pen into a spoon and swallow orally",
      ],
    },
  },
];

const DRUG_BY_ID = new Map<string, DrugEntry>(DRUGS.map((d) => [d.id, d]));

export function getDrugById(id: string): DrugEntry | undefined {
  return DRUG_BY_ID.get(id);
}

/**
 * Membangun pilihan rak obat (mis. 9 kotak untuk grid 3x3) yang SELALU memuat
 * obat target (`targetDrugId`), pasangan jebakan LASA-nya (`lookAlikeTrapId`),
 * serta pengacak obat lain dari katalog.
 */
export function buildShelfSelectionPool(
  targetDrugId: string,
  poolSize: number,
  rng: () => number = Math.random,
): DrugEntry[] {
  const target = getDrugById(targetDrugId) ?? DRUGS[0];
  if (!target) return [];

  const chosen = new Map<string, DrugEntry>();
  chosen.set(target.id, target);

  const trap = getDrugById(target.lookAlikeTrapId);
  if (trap) {
    chosen.set(trap.id, trap);
  }

  const candidates = DRUGS.filter((d) => !chosen.has(d.id));
  // Fisher-Yates shuffle pada salinan kandidat
  for (let i = candidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = candidates[i];
    const swap = candidates[j];
    if (tmp && swap) {
      candidates[i] = swap;
      candidates[j] = tmp;
    }
  }

  for (const cand of candidates) {
    if (chosen.size >= poolSize) break;
    chosen.set(cand.id, cand);
  }

  const result = Array.from(chosen.values());
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = result[i];
    const swap = result[j];
    if (tmp && swap) {
      result[i] = swap;
      result[j] = tmp;
    }
  }

  return result;
}
