import type { DeityCategory } from "@/types/pilgrimage";

export type ThemeId = "all" | DeityCategory;

export interface DeityTheme {
  id: ThemeId;
  label: string;
  sanskrit: string;
  mantra: string;
  heroTitle: string;
  heroSubtitle: string;
  cardImage: string;
  primary: string;
  secondary: string;
  glow: string;
  canvasBgTop: string;
  canvasBgMid: string;
  canvasBgBot: string;
  canvasFrame: string;
  canvasAccent: string;
  canvasMantra: string;
}

export const DEITY_THEMES: DeityTheme[] = [
  {
    id: "all",
    label: "All Yatras",
    sanskrit: "सर्व तीर्थ",
    mantra: "॥ तीर्थयात्रा परमो धर्मः ॥",
    heroTitle: "Complete Sacred Circuits of Bharat",
    heroSubtitle:
      "Shiva, Vishnu, Brahma, Shakti, Ganesha, Murugan, Ayyappa, Navagraha, Sacred Rivers & ALL 44 pilgrimage circuits.",
    cardImage: "/images/char-dham.jpg?v=3",
    primary: "#F6D776",
    secondary: "#FF9933",
    glow: "rgba(255, 153, 51, 0.35)",
    canvasBgTop: "#3A0D16",
    canvasBgMid: "#1C070C",
    canvasBgBot: "#0E0306",
    canvasFrame: "#D4AF37",
    canvasAccent: "#FF9933",
    canvasMantra: "॥ श्री गणेशाय नमः ॥",
  },
  {
    id: "brahma",
    label: "Brahma Yatras",
    sanskrit: "ब्रह्म यात्रा",
    mantra: "॥ ॐ ब्रह्मणे नमः • वेदमूर्तये नमः ॥",
    heroTitle: "Discover the Rare Abodes of Lord Brahma",
    heroSubtitle:
      "Complete the sacred 12-temple Brahma Yatra — Pushkar, Asotra, Khedbrahma, Chhinch, Thirupattur, Uttamar Kovil, Kumbakonam & more.",
    cardImage: "/images/brahma-yatras.jpg?v=4",
    primary: "#FCD34D",
    secondary: "#FB7185",
    glow: "rgba(251, 191, 36, 0.38)",
    canvasBgTop: "#3D1D14",
    canvasBgMid: "#24100B",
    canvasBgBot: "#120704",
    canvasFrame: "#FCD34D",
    canvasAccent: "#FDA4AF",
    canvasMantra: "॥ ॐ ब्रह्मणे नमः ॥",
  },
  {
    id: "shiva",
    label: "Shiva",
    sanskrit: "शिव",
    mantra: "॥ हर हर महादेव • ॐ नमः शिवाय ॥",
    heroTitle: "Walk the Eternal Path of Mahadev",
    heroSubtitle:
      "Discover the 12 Jyotirlingas, Pancha Bhoota Sthalams, Pancha Kedar, Pancha Kailash, Pancha Sabhai & ancient Shiva shrines.",
    cardImage: "/images/jyotirlingas.jpg?v=3",
    primary: "#7DD3FC",
    secondary: "#CBD5E1",
    glow: "rgba(56, 189, 248, 0.38)",
    canvasBgTop: "#0F2544",
    canvasBgMid: "#081426",
    canvasBgBot: "#040A14",
    canvasFrame: "#7DD3FC",
    canvasAccent: "#E2E8F0",
    canvasMantra: "॥ ॐ नमः शिवाय ॥",
  },
  {
    id: "vishnu",
    label: "Vishnu / Rama / Krishna",
    sanskrit: "विष्णु",
    mantra: "॥ ॐ नमो भगवते वासुदेवाय ॥",
    heroTitle: "Journey Across the Abodes of Narayana",
    heroSubtitle:
      "Char Dham, Sapta Puri, Swayam Vyakta Kshetras, Nava Tirupati, Nalambalam, Sapta Badri & sacred Narasimha temples.",
    cardImage: "/images/sapta-puri.jpg?v=3",
    primary: "#FACC15",
    secondary: "#60A5FA",
    glow: "rgba(250, 204, 21, 0.35)",
    canvasBgTop: "#0E2859",
    canvasBgMid: "#081736",
    canvasBgBot: "#030B1E",
    canvasFrame: "#FACC15",
    canvasAccent: "#60A5FA",
    canvasMantra: "॥ ॐ नमो नारायणाय ॥",
  },
  {
    id: "shakti",
    label: "Shakti / Devi",
    sanskrit: "शक्ति",
    mantra: "॥ या देवी सर्वभूतेषु शक्तिरूपेण संस्थिता ॥",
    heroTitle: "Awaken the Sacred Seats of Devi",
    heroSubtitle:
      "All unified Shakti Peethas (Adi, Ashtadasha Maha & 51) along with the historic Chausath Yogini temples.",
    cardImage: "/images/shakti-peethas.jpg?v=3",
    primary: "#FDA4AF",
    secondary: "#F43F5E",
    glow: "rgba(244, 63, 94, 0.4)",
    canvasBgTop: "#4D0B20",
    canvasBgMid: "#2A0612",
    canvasBgBot: "#120208",
    canvasFrame: "#FCD34D",
    canvasAccent: "#FB7185",
    canvasMantra: "॥ जय माता दी ॥",
  },
  {
    id: "ganesha",
    label: "Ganesha",
    sanskrit: "गणेश",
    mantra: "॥ गणपति बप्पा मोरया • ॐ गं गणपतये नमः ॥",
    heroTitle: "Begin with the Blessings of Vinayaka",
    heroSubtitle:
      "Complete the auspicious Ashta Vinayaka pilgrimage of eight self-manifested Ganesha shrines across Maharashtra.",
    cardImage: "/images/ashta-vinayaka.jpg?v=3",
    primary: "#FBBF24",
    secondary: "#FF6B00",
    glow: "rgba(255, 107, 0, 0.42)",
    canvasBgTop: "#4B1B07",
    canvasBgMid: "#2B0E04",
    canvasBgBot: "#140602",
    canvasFrame: "#FBBF24",
    canvasAccent: "#FF6B00",
    canvasMantra: "॥ ॐ गं गणपतये नमः ॥",
  },
  {
    id: "murugan",
    label: "Murugan",
    sanskrit: "मुरुगन",
    mantra: "॥ वेत्रि वेल मुरुगनकु अरोहरा ॥",
    heroTitle: "Follow the Six Abodes of Murugan",
    heroSubtitle:
      "Journey through the ancient Arupadai Veedu hills and coastal shrines of Lord Kartikeya in Tamil Nadu.",
    cardImage: "/images/arupadai-veedu.jpg?v=3",
    primary: "#FACC15",
    secondary: "#34D399",
    glow: "rgba(16, 185, 129, 0.38)",
    canvasBgTop: "#0B3B31",
    canvasBgMid: "#06211C",
    canvasBgBot: "#020E0C",
    canvasFrame: "#FACC15",
    canvasAccent: "#34D399",
    canvasMantra: "॥ ॐ शरवण भवाय नमः ॥",
  },
  {
    id: "ayyappa",
    label: "Ayyappa",
    sanskrit: "अय्यप्पा",
    mantra: "॥ स्वामिये शरणम् अय्यप्पा ॥",
    heroTitle: "Walk the Sacred Path to Sabarimala",
    heroSubtitle:
      "Complete the five revered Dharma Sastha temples across the serene Western Ghats of Kerala.",
    cardImage: "/images/pancha-ayyappa.jpg?v=4",
    primary: "#FDE047",
    secondary: "#10B981",
    glow: "rgba(234, 179, 8, 0.34)",
    canvasBgTop: "#0B1F19",
    canvasBgMid: "#061410",
    canvasBgBot: "#020A08",
    canvasFrame: "#FDE047",
    canvasAccent: "#34D399",
    canvasMantra: "॥ स्वामिये शरणम् अय्यप्पा ॥",
  },
  {
    id: "hanuman",
    label: "Hanuman",
    sanskrit: "हनुमान",
    mantra: "॥ जय श्री राम • ॐ हं हनुमते नमः ॥",
    heroTitle: "Walk the Path of Veer Hanuman",
    heroSubtitle:
      "Nine powerful pilgrimage temples dedicated to Lord Hanuman across Bharat.",
    cardImage: "/images/hanuman-shrines.jpg?v=3",
    primary: "#FDBA74",
    secondary: "#EA580C",
    glow: "rgba(234, 88, 12, 0.38)",
    canvasBgTop: "#3B1506",
    canvasBgMid: "#210B03",
    canvasBgBot: "#110501",
    canvasFrame: "#FB923C",
    canvasAccent: "#FDBA74",
    canvasMantra: "॥ ॐ हं हनुमते नमः ॥",
  },
  {
    id: "dattatreya",
    label: "Dattatreya",
    sanskrit: "दत्तात्रेय",
    mantra: "॥ दिगंबरा दिगंबरा श्रीपाद वल्लभ दिगंबरा ॥",
    heroTitle: "Visit the Sacred Datta Guru Peethas",
    heroSubtitle:
      "Six revered Trimurti abodes of Lord Dattatreya across Karnataka, Maharashtra, Andhra & Gujarat.",
    cardImage: "/images/datta-peethas.jpg?v=4",
    primary: "#FCD34D",
    secondary: "#F97316",
    glow: "rgba(249, 115, 22, 0.35)",
    canvasBgTop: "#3A1B0A",
    canvasBgMid: "#220F05",
    canvasBgBot: "#110702",
    canvasFrame: "#FCD34D",
    canvasAccent: "#F97316",
    canvasMantra: "॥ श्री गुरुदेव दत्त ॥",
  },
  {
    id: "rivers",
    label: "Rivers & Sarovars",
    sanskrit: "तीर्थ जल",
    mantra: "॥ गंगे च यमुने चैव गोदावरि सरस्वति ॥",
    heroTitle: "Bathe in the Sacred Waters of Bharat",
    heroSubtitle:
      "Discover the Kumbh Mela river cities, Pancha Sarovar lakes, and the five Himalayan confluences of Pancha Prayag.",
    cardImage: "/images/pancha-sarovar.jpg?v=3",
    primary: "#5EEAD4",
    secondary: "#E0F2FE",
    glow: "rgba(45, 212, 191, 0.36)",
    canvasBgTop: "#0A3645",
    canvasBgMid: "#06202B",
    canvasBgBot: "#020E14",
    canvasFrame: "#5EEAD4",
    canvasAccent: "#BAE6FD",
    canvasMantra: "॥ हर हर गंगे ॥",
  },
  {
    id: "navagraha",
    label: "Navagraha",
    sanskrit: "नवग्रह",
    mantra: "॥ ॐ सूर्याय नमः • नवग्रह देवताभ्यो नमः ॥",
    heroTitle: "Align with the Nine Celestial Shrines",
    heroSubtitle:
      "Complete the cosmic Navagraha temple circuit across the sacred Kaveri Delta of Tamil Nadu.",
    cardImage: "/images/navagraha-tn.jpg?v=3",
    primary: "#D8B4FE",
    secondary: "#F59E0B",
    glow: "rgba(168, 85, 247, 0.38)",
    canvasBgTop: "#2E1254",
    canvasBgMid: "#190830",
    canvasBgBot: "#0B0317",
    canvasFrame: "#F59E0B",
    canvasAccent: "#D8B4FE",
    canvasMantra: "॥ ॐ नवग्रहाय नमः ॥",
  },
];

export const HOME_DEITY_THEMES: DeityTheme[] = [
  {
    ...getTheme("shiva"),
    label: "Shiva Yatras",
  },
  {
    ...getTheme("vishnu"),
    label: "Vishnu Yatras",
  },
  {
    ...getTheme("brahma"),
    label: "Brahma Yatras",
  },
  {
    ...getTheme("all"),
    label: "All Yatras",
  },
];

export function getTheme(id: ThemeId): DeityTheme {
  return DEITY_THEMES.find((t) => t.id === id) ?? DEITY_THEMES[0];
}
