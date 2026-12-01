// ============================================================
// Plant Detective — PHI (Pre-Harvest Interval) & PPE Data
// Supplementary data for registered pesticides in Bangladesh
// Based on FAO/WHO Codex, DAE guidelines, and manufacturer labels.
// ============================================================

/**
 * PHI (Pre-Harvest Interval) in days for common active ingredients
 * Source: Codex MRL database, DAE Bangladesh, manufacturer labels
 */
export const PHI_DATA = {
  // Insecticides
  "Imidacloprid": { rice: 14, brinjal: 7, tomato: 3, chilli: 5, mango: 21, cotton: 21, tea: 7, default: 14 },
  "Thiamethoxam": { rice: 14, cotton: 21, tomato: 3, chilli: 5, default: 14 },
  "Chlorpyrifos": { rice: 21, wheat: 14, cotton: 21, brinjal: 7, default: 21 },
  "Fipronil": { rice: 30, cotton: 30, default: 30 },
  "Cypermethrin": { rice: 7, cotton: 14, vegetables: 3, default: 7 },
  "Lambda-cyhalothrin": { rice: 7, cotton: 14, vegetables: 3, default: 7 },
  "Deltamethrin": { rice: 7, cotton: 14, vegetables: 3, default: 7 },
  "Permethrin": { cotton: 14, vegetables: 3, default: 7 },
  "Acephate": { cotton: 21, rice: 14, default: 14 },
  "Profenofos": { cotton: 21, vegetables: 7, default: 14 },
  "Quinalphos": { rice: 14, cotton: 21, default: 14 },
  "Monocrotophos": { cotton: 30, rice: 21, default: 21 },
  "Carbofuran": { rice: 30, default: 30 },
  "Cartap hydrochloride": { rice: 14, default: 14 },
  "Pymetrozine": { rice: 14, vegetables: 3, default: 14 },
  "Flonicamid": { cotton: 21, vegetables: 3, default: 14 },
  "Dinotefuran": { rice: 14, vegetables: 3, default: 14 },
  "Clothianidin": { rice: 14, cotton: 21, default: 14 },
  "Acetamiprid": { rice: 14, vegetables: 3, default: 14 },
  "Nitenpyram": { rice: 7, vegetables: 1, default: 7 },
  "Buprofezin": { rice: 14, cotton: 21, default: 14 },
  "Diafenthiuron": { cotton: 21, default: 21 },
  "Spirotetramat": { cotton: 21, vegetables: 7, default: 14 },
  "Emamectin benzoate": { cotton: 21, vegetables: 3, default: 14 },
  "Spinosad": { cotton: 21, vegetables: 3, default: 7 },
  "Indoxacarb": { cotton: 21, vegetables: 7, default: 14 },
  "Chlorantraniliprole": { rice: 14, cotton: 21, vegetables: 3, default: 14 },
  "Flubendiamide": { rice: 14, cotton: 21, vegetables: 7, default: 14 },
  "Tetraniliprole": { rice: 14, default: 14 },
  "Broflanilide": { cotton: 21, default: 21 },
  "Isocycloseram": { rice: 14, default: 14 },
  "Tetraniliprole": { rice: 14, default: 14 },

  // Fungicides
  "Carbendazim": { rice: 14, wheat: 21, vegetables: 7, mango: 15, default: 14 },
  "Mancozeb": { rice: 14, potato: 7, tomato: 3, grapes: 30, default: 14 },
  "Propineb": { potato: 7, tomato: 3, default: 14 },
  "Tebuconazole": { rice: 14, wheat: 21, peanut: 14, default: 14 },
  "Propiconazole": { rice: 14, wheat: 21, default: 14 },
  "Hexaconazole": { rice: 14, mango: 15, default: 14 },
  "Difenoconazole": { rice: 14, tomato: 3, chilli: 5, default: 14 },
  "Azoxystrobin": { rice: 14, tomato: 3, potato: 7, default: 14 },
  "Trifloxystrobin": { rice: 14, mango: 15, default: 14 },
  "Pyraclostrobin": { rice: 14, tomato: 3, default: 14 },
  "Kresoxim-methyl": { rice: 14, mango: 15, default: 14 },
  "Isoprothiolane": { rice: 14, default: 14 },
  "Tricyclazole": { rice: 14, default: 14 },
  "Kasugamycin": { rice: 14, default: 14 },
  "Validamycin": { rice: 14, default: 14 },
  "Metalaxyl": { potato: 7, tomato: 3, default: 14 },
  "Metalaxyl-M": { potato: 7, tomato: 3, default: 14 },
  "Cymoxanil": { potato: 7, tomato: 3, default: 7 },
  "Dimethomorph": { potato: 7, tomato: 3, grapes: 21, default: 7 },
  "Fluopicolide": { potato: 7, default: 14 },
  "Mandipropamid": { potato: 7, tomato: 3, grapes: 21, default: 7 },
  "Cyazofamid": { potato: 7, tomato: 3, default: 7 },
  "Fenamidone": { potato: 7, tomato: 3, default: 7 },
  "Amisulbrom": { potato: 7, default: 7 },
  "Benzovindiflupyr": { rice: 14, default: 14 },
  "Pydiflumetofen": { rice: 14, default: 14 },
  "Fluxapyroxad": { rice: 14, wheat: 21, default: 14 },
  "Boscalid": { tomato: 3, grapes: 21, default: 14 },
  "Fluopyram": { tomato: 3, grapes: 21, default: 14 },
  "Copper oxychloride": { rice: 7, vegetables: 3, default: 7 },
  "Copper hydroxide": { rice: 7, vegetables: 3, default: 7 },
  "Bordeaux mixture": { rice: 7, vegetables: 3, default: 7 },
  "Sulfur": { vegetables: 1, grapes: 7, default: 3 },
  "Chlorothalonil": { tomato: 3, potato: 7, default: 14 },
  "Captan": { mango: 15, grapes: 21, default: 14 },
  "Thiram": { rice: 14, default: 14 },
  "Ziram": { rice: 14, default: 14 },

  // Herbicides
  "Butachlor": { rice: 60, default: 60 },
  "Pretilachlor": { rice: 60, default: 60 },
  "Bispyribac-sodium": { rice: 30, default: 30 },
  "Penoxsulam": { rice: 30, default: 30 },
  "Cyhalofop-butyl": { rice: 30, default: 30 },
  "Fenoxaprop-p-ethyl": { wheat: 60, rice: 30, default: 60 },
  "Clodinafop-propargyl": { wheat: 60, default: 60 },
  "Pinoxaden": { wheat: 60, default: 60 },
  "Glyphosate": { tea: 7, non-crop: 0, default: 7 },
  "Paraquat": { tea: 7, non-crop: 0, default: 7 },
  "2,4-D": { wheat: 30, rice: 30, default: 30 },
  "MCPA": { wheat: 30, rice: 30, default: 30 },

  // Biopesticides
  "Bacillus thuringiensis": { default: 0 },
  "Beauveria bassiana": { default: 0 },
  "Metarhizium anisopliae": { default: 0 },
  "Trichoderma viride": { default: 0 },
  "Trichoderma harzianum": { default: 0 },
  "Pseudomonas fluorescens": { default: 0 },
  "Neem oil": { default: 1 },
  "Azadirachtin": { default: 1 },
};

/**
 * PPE (Personal Protective Equipment) requirements by toxicity class
 * Based on WHO Recommended Classification of Pesticides by Hazard
 * and Bangladesh DAE guidelines.
 */
export const PPE_DATA = {
  // WHO Class Ia - Extremely hazardous (Red band)
  "Ia": {
    label: "অতি বিপজ্জনক (রেড ব্যান্ড)",
    color: "#dc2626",
    required: [
      "বাতাস-শুদ্ধকারী মাস্ক (Respirator with appropriate filter)",
      "রাসায়ন-প্রতিরোধী দস্তানা (Nitrile/Neoprene gloves)",
      "পুরো বাঁহের পোশাক (Full-sleeve coverall/apron)",
      "চোখের সুরক্ষা (Chemical goggles/face shield)",
      "বুট (Rubber boots)",
      "টুপি/শিরোপ》。《
    ],
    recommended: [
      "দুটি স্তরের পোশাক (Double layer clothing)",
      "নম্রতা রক্ষা (Emergency shower/eye wash nearby)",
    ],
  },

  // WHO Class Ib - Highly hazardous (Red band)
  "Ib": {
    label: "অত্যন্ত বিপজ্জনক (রেড ব্যান্ড)",
    color: "#dc2626",
    required: [
      "বাতাস-শুদ্ধকারী মাস্ক (Respirator with appropriate filter)",
      "রাসায়ন-প্রতিরোধী দস্তানা (Nitrile/Neoprene gloves)",
      "পুরো বাঁহের পোশাক (Full-sleeve coverall/apron)",
      "চোখের সুরক্ষা (Chemical goggles/face shield)",
      "বুট (Rubber boots)",
    ],
    recommended: [
      "দুটি স্তরের পোশাক",
      "নম্রতা রক্ষা",
    ],
  },

  // WHO Class II - Moderately hazardous (Yellow band)
  "II": {
    label: "মাঝারি বিপজ্জনক (য়েলো ব্যান্ড)",
    color: "#d97706",
    required: [
      "মাস্ক (N95 বা সমতুল্য)",
      "দস্তানা (Nitrile gloves)",
      "পুরো বাঁহের পোশাক",
      "চোখের সুরক্ষা (Goggles)",
      "বুট",
    ],
    recommended: [
      "টুপি",
    ],
  },

  // WHO Class III - Slightly hazardous (Blue band)
  "III": {
    label: "সামান্য বিপজ্জনক (ব্লু ব্যান্ড)",
    color: "#2563eb",
    required: [
      "মাস্ক (Surgical/N95)",
      "দস্তানা",
      "পুরো বাঁহের পোশাক",
      "চোখের সুরক্ষা",
    ],
    recommended: [
      "বুট",
      "টুপি",
    ],
  },

  // WHO Class U - Unlikely to present acute hazard (Green band)
  "U": {
    label: "কম বিপজ্জনক (গ্রিন ব্যান্ড)",
    color: "#16a34a",
    required: [
      "দস্তানা",
      "পুরো বাঁহের পোশাক",
    ],
    recommended: [
      "মাস্ক",
      "চোখের সুরক্ষা",
      "বুট",
    ],
  },

  // Biopesticides - typically Class U
  "Bio": {
    label: "জৈব বালাইনাশক (গ্রিন ব্যান্ড)",
    color: "#16a34a",
    required: [
      "দস্তানা",
      "পুরো বাঁহের পোশাক",
    ],
    recommended: [
      "মাস্ক (ঐচ্ছিক)",
      "চোখের সুরক্ষা (ঐচ্ছিক)",
    ],
  },
};

/**
 * WHO Toxicity Class for common active ingredients
 * (Approximate - always check product label)
 */
export const TOXICITY_CLASS = {
  // Class Ia
  "Monocrotophos": "Ia",
  "Carbofuran": "Ia",
  "Phorate": "Ia",
  "Terbufos": "Ia",

  // Class Ib
  "Chlorpyrifos": "Ib",
  "Fipronil": "Ib",
  "Profenofos": "Ib",
  "Quinalphos": "Ib",
  "Ethion": "Ib",
  "Fenamiphos": "Ib",
  "Methamidophos": "Ib",
  "Omethoate": "Ib",
  "Phosphamidon": "Ib",
  "Triazophos": "Ib",
  "Endosulfan": "Ib",

  // Class II
  "Imidacloprid": "II",
  "Thiamethoxam": "II",
  "Clothianidin": "II",
  "Acetamiprid": "II",
  "Dinotefuran": "II",
  "Nitenpyram": "II",
  "Cypermethrin": "II",
  "Lambda-cyhalothrin": "II",
  "Deltamethrin": "II",
  "Permethrin": "II",
  "Alpha-cypermethrin": "II",
  "Beta-cyfluthrin": "II",
  "Bifenthrin": "II",
  "Fenpropathrin": "II",
  "Acephate": "II",
  "Methomyl": "II",
  "Carbaryl": "II",
  "Carbosulfan": "II",
  "Buprofezin": "II",
  "Diafenthiuron": "II",
  "Spirotetramat": "II",
  "Pyriproxyfen": "II",
  "Lufenuron": "II",
  "Noviflumuron": "II",
  "Tebufenozide": "II",
  "Methoxyfenozide": "II",
  "Chlorantraniliprole": "II",
  "Flubendiamide": "II",
  "Tetraniliprole": "II",
  "Broflanilide": "II",
  "Isocycloseram": "II",
  "Emamectin benzoate": "II",
  "Spinosad": "II",
  "Indoxacarb": "II",
  "Pyridalyl": "II",
  "Metaflumizone": "II",
  "Chromafenozide": "II",
  "Cartap hydrochloride": "II",
  "Pymetrozine": "II",
  "Flonicamid": "II",
  "Dinotefuran": "II",
  "Thiacloprid": "II",
  "Isoprothiolane": "II",
  "Tricyclazole": "II",
  "Kasugamycin": "II",
  "Validamycin": "II",
  "Tebuconazole": "II",
  "Propiconazole": "II",
  "Hexaconazole": "II",
  "Difenoconazole": "II",
  "Azoxystrobin": "II",
  "Trifloxystrobin": "II",
  "Pyraclostrobin": "II",
  "Kresoxim-methyl": "II",
  "Fluopyram": "II",
  "Fluxapyroxad": "II",
  "Benzovindiflupyr": "II",
  "Pydiflumetofen": "II",
  "Boscalid": "II",
  "Carbendazim": "II",
  "Thiophanate-methyl": "II",
  "Metalaxyl": "II",
  "Metalaxyl-M": "II",
  "Cymoxanil": "II",
  "Dimethomorph": "II",
  "Fluopicolide": "II",
  "Mandipropamid": "II",
  "Cyazofamid": "II",
  "Fenamidone": "II",
  "Amisulbrom": "II",
  "Mancozeb": "II",
  "Propineb": "II",
  "Chlorothalonil": "II",
  "Captan": "II",
  "Thiram": "II",
  "Ziram": "II",
  "Copper oxychloride": "II",
  "Copper hydroxide": "II",
  "Bordeaux mixture": "II",
  "Sulfur": "II",

  // Class III
  "Glyphosate": "III",
  "Paraquat": "III", // Note: Paraquat is highly toxic but classified differently
  "2,4-D": "III",
  "MCPA": "III",
  "Butachlor": "III",
  "Pretilachlor": "III",
  "Bispyribac-sodium": "III",
  "Penoxsulam": "III",
  "Cyhalofop-butyl": "III",
  "Fenoxaprop-p-ethyl": "III",
  "Clodinafop-propargyl": "III",
  "Pinoxaden": "III",
  "Pendimethalin": "III",
  "Oxyfluorfen": "III",
  "Bromoxynil": "III",
  "Imazethapyr": "III",

  // Class U / Biopesticides
  "Bacillus thuringiensis": "U",
  "Beauveria bassiana": "Bio",
  "Metarhizium anisopliae": "Bio",
  "Trichoderma viride": "Bio",
  "Trichoderma harzianum": "Bio",
  "Pseudomonas fluorescens": "Bio",
  "Neem oil": "U",
  "Azadirachtin": "U",
};

/**
 * Get PHI for an active ingredient and crop
 * @param {string} activeIngredient
 * @param {string} crop
 * @returns {number|null} PHI in days, or null if unknown
 */
export function getPHI(activeIngredient, crop) {
  const data = PHI_DATA[activeIngredient];
  if (!data) return null;
  const cropKey = crop.toLowerCase();
  // Try exact crop match first
  for (const [key, value] of Object.entries(data)) {
    if (key.toLowerCase() === cropKey) return value;
  }
  // Try partial match
  for (const [key, value] of Object.entries(data)) {
    if (cropKey.includes(key.toLowerCase()) || key.toLowerCase().includes(cropKey)) return value;
  }
  return data.default || null;
}

/**
 * Get PPE requirements for an active ingredient
 * @param {string} activeIngredient
 * @returns {Object} PPE data
 */
export function getPPE(activeIngredient) {
  const toxClass = TOXICITY_CLASS[activeIngredient] || "II";
  return PPE_DATA[toxClass] || PPE_DATA["II"];
}

/**
 * Get toxicity class label for an active ingredient
 * @param {string} activeIngredient
 * @returns {string} Toxicity class label (e.g., "II", "Bio", "U")
 */
export function getToxicityClass(activeIngredient) {
  return TOXICITY_CLASS[activeIngredient] || "II";
}