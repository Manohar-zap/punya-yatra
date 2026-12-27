import type { SourceReference } from "@/types/pilgrimage";

export interface CircuitHeritageInfo {
  origin: string;
  traditionVsHistory: string;
  geography: string;
  festivals?: string[];
  variations?: string;
  recommendedSequence?: string;
  sources: SourceReference[];
}

/**
 * Curated, respectful, source-linked heritage summaries for major pilgrimage circuits.
 * Strictly separates religious tradition from documented history and links only real,
 * established reference institutions. Never fabricates timings, phone numbers, or claims.
 */
export const CIRCUIT_HERITAGE: Record<string, CircuitHeritageInfo> = {
  jyotirlingas: {
    origin:
      "The twelve Jyotirlingas are revered in Shaiva tradition (notably the Shiva Purana's Koti Rudra Samhita) as self-manifested shrines representing Shiva as an infinite pillar of light.",
    traditionVsHistory:
      "Devotional tradition views the lingas as eternal/self-manifested, while architectural and epigraphical records show multiple centuries of rebuilding, patronage, and renovation across dynasties (e.g., Somnath reconstructions, Ahilyabai Holkar's 18th-century Kashi Vishwanath rebuilding).",
    geography: "12 shrines spanning Gujarat, Maharashtra, Madhya Pradesh, Uttarakhand, Uttar Pradesh, Jharkhand, Andhra Pradesh, and Tamil Nadu.",
    festivals: ["Maha Shivaratri", "Shravana Mondays", "Kartik Purnima"],
    variations:
      "Regional traditions identify alternate claimants for Vaidyanath (Deoghar JH vs Parli MH vs Baijnath HP), Nageshwar (Dwarka GJ vs Aundha MH vs Jageshwar UK), and Bhimashankar (Pune MH vs Assam).",
    sources: [
      { title: "Jyotirlinga — Wikipedia Overview", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Jyotirlinga" },
      { title: "Shri Somnath Trust", publisher: "Somnath Trust", url: "https://somnath.org" },
      { title: "Shri Kashi Vishwanath Temple Trust", publisher: "UP Gov / Temple Trust", url: "https://shrikashivishwanath.org" },
    ],
  },
  "shakti-peethas": {
    origin:
      "In Shakta tradition, Shakti Peethas commemorate places associated with Goddess Sati in Puranic accounts (such as the Devi Bhagavata Purana, Kalika Purana, and Pithanirnaya).",
    traditionVsHistory:
      "The narrative origin belongs to Puranic sacred geography, while individual temples (Kamakhya, Kalighat, Jogulamba, Jwalamukhi) have distinct regional archaeological and literary histories spanning medieval to modern periods.",
    geography: "Consolidated pan-subcontinent discovery set spanning India, Bangladesh, Nepal, Sri Lanka, Tibet (China), and Pakistan-administered Kashmir.",
    festivals: ["Sharada Navaratri", "Chaitra Navaratri", "Ambubachi Mela (Kamakhya)"],
    variations:
      "Different textual lineages enumerate 4 Adi, 18 Ashtadasha Maha, 51, 52, or 108 Peethas; no single universal list exists.",
    sources: [
      { title: "Shakti Pitha — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Shakti_Pitha" },
      { title: "Ashta Dasha Shakti Peethas — Overview", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Shakti_Pitha#18_Maha_Shakti_Pithas" },
    ],
  },
  "char-dham": {
    origin:
      "The pan-India Char Dham quartet (Badrinath, Dwarka, Puri, Rameswaram) is traditionally attributed to the 8th-century philosopher Adi Shankaracharya, symbolically uniting the four cardinal directions.",
    traditionVsHistory:
      "Attribution to Adi Shankaracharya rests on traditional hagiographies (Shankara Digvijaya); each site also carries independent archaeological and dynastic histories.",
    geography: "Four corners of India: Uttarakhand (North), Gujarat (West), Odisha (East), and Tamil Nadu (South).",
    festivals: ["Ratha Yatra (Puri)", "Janmashtami (Dwarka)", "Badrinath Kapat Opening"],
    variations: "Distinct from Uttarakhand's Himalayan Chota Char Dham (Yamunotri, Gangotri, Kedarnath, Badrinath).",
    sources: [
      { title: "Char Dham — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Char_Dham" },
      { title: "Shri Jagannath Temple Puri", publisher: "SJTA Odisha", url: "https://shreejagannatha.nic.in" },
    ],
  },
  "chota-char-dham": {
    origin:
      "The Himalayan Char Dham of Uttarakhand links Yamunotri, Gangotri, Kedarnath, and Badrinath in the Garhwal Himalayas.",
    traditionVsHistory:
      "High-altitude shrines operate seasonally due to winter snow; historically accessed by foot trails before 20th-century road networks.",
    geography: "Uttarkashi, Rudraprayag, and Chamoli districts of Uttarakhand, India.",
    festivals: ["Akshaya Tritiya (Opening)", "Bhai Dooj (Closing)", "Maha Shivaratri"],
    recommendedSequence: "Traditional west-to-east pilgrimage sequence: Yamunotri → Gangotri → Kedarnath → Badrinath.",
    sources: [
      { title: "Char Dham of Uttarakhand — Tourism", publisher: "Uttarakhand Tourism", url: "https://uttarakhandtourism.gov.in" },
      { title: "Badrinath-Kedarnath Temple Committee", publisher: "BKTC", url: "https://badrinath-kedarnath.gov.in" },
    ],
  },
  "divya-desams": {
    origin:
      "Divya Desams are the 108 Vishnu shrines celebrated in the Tamil hymns (Nalayira Divya Prabandham) of the twelve Alvar poet-saints (approx. 6th–9th century CE).",
    traditionVsHistory:
      "Of the 108 canonized places, 106 are earthly temples across India and Nepal; 2 (*Thiruppaarkadal* and *Paramapadam*) represent celestial realms in Sri Vaishnava theology.",
    geography: "Primarily Tamil Nadu (84) and Kerala (11), plus Andhra Pradesh, Uttar Pradesh, Uttarakhand, Gujarat, and Nepal.",
    festivals: ["Vaikuntha Ekadashi", "Panguni Uthiram", "Brahmotsavam"],
    variations: "Earthly count is 106 (excluding the 2 celestial realms).",
    sources: [
      { title: "Divya Desam — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Divya_Desam" },
    ],
  },
  "paadal-petra": {
    origin:
      "Paadal Petra Sthalams are Shiva shrines sung in the Tamil Tevaram hymns of the three Nayanmar saints — Sambandar, Appar, and Sundarar (7th–9th century CE).",
    traditionVsHistory:
      "Medieval palm-leaf compilations under Nambiyandar Nambi recorded 274 temples; subsequent epigraphical discoveries (*Puthiya Pathigam* stone inscriptions at Kiliyanur and Thiruvidai Vasal) brought modern standard enumeration to 276.",
    geography: "Predominantly Tamil Nadu and Puducherry, with outliers in Andhra Pradesh, Karnataka, Kerala, Sri Lanka, Uttarakhand, Nepal, and Tibet (Mount Kailash).",
    festivals: ["Arudra Darshan", "Maha Shivaratri", "Panguni Uthiram"],
    variations: "274 (classical manuscripts), 275 (intermediate count), or 276 (modern epigraphical count). Indraneela Parvatham's physical identification is debated between Uttarakhand and Nepal.",
    sources: [
      { title: "Paadal Petra Sthalam — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Paadal_Petra_Sthalam" },
    ],
  },
  "pancha-bhoota": {
    origin:
      "Five classical South Indian Shiva temples revered as embodiments of the five elements (*pancha mahabhuta*): Earth, Water, Fire, Wind, and Space.",
    traditionVsHistory:
      "Each complex reflects major Chola, Pallava, and Vijayanagara architectural phases documented in inscriptions and heritage surveys.",
    geography: "Four temples in Tamil Nadu (Kanchipuram, Thiruvanaikkaval, Tiruvannamalai, Chidambaram) and one in Andhra Pradesh (Srikalahasti).",
    festivals: ["Karthigai Deepam (Tiruvannamalai)", "Maha Shivaratri", "Arudra Darshan"],
    sources: [
      { title: "Pancha Bhuta Sthalam — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Pancha_Bhuta_Sthalam" },
    ],
  },
  "sapta-puri": {
    origin:
      "Seven ancient Indian sacred cities revered in Sanskrit texts (*Garuda Purana* and related lists) as *mokshadAyikA* (cities associated with spiritual liberation).",
    traditionVsHistory:
      "These represent living urban heritage centers rather than single temple buildings; several have continuous archaeological strata spanning millennia.",
    geography: "Uttar Pradesh (Ayodhya, Mathura, Varanasi), Uttarakhand (Haridwar), Tamil Nadu (Kanchipuram), Madhya Pradesh (Ujjain), and Gujarat (Dwarka).",
    sources: [
      { title: "Sapta Puri — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Sapta_Puri" },
    ],
  },
  "ashta-vinayaka": {
    origin:
      "Eight revered Ganesha shrines in Maharashtra traditionally visited in an established pilgrimage loop.",
    traditionVsHistory:
      "Most shrines hold *swayambhu* (self-manifested) iconographic traditions and grew prominently during the Maratha/Peshwa period.",
    geography: "Pune, Raigad, and Ahmednagar districts of Maharashtra, India.",
    festivals: ["Ganesh Chaturthi", "Maghi Ganesh Jayanti", "Sankashti Chaturthi"],
    recommendedSequence: "Traditional Pune-centered sequence begins and concludes at Morgaon (Mayureshwar).",
    sources: [
      { title: "Ashtavinayaka — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Ashtavinayaka" },
    ],
  },
  "arupadai-veedu": {
    origin:
      "Six classical sacred abodes of Lord Murugan (Kartikeya) praised in Sangam Tamil literature (notably *Tirumurugarruppadai* by Nakkeerar).",
    traditionVsHistory:
      "Early Tamil poems celebrate these hill and coastal sites, while surviving masonry reflects Pandya, Chola, Nayaka, and modern renovations.",
    geography: "Six shrines across Tamil Nadu: Thiruparankundram, Tiruchendur, Palani, Swamimalai, Thiruthani, and Pazhamudircholai.",
    festivals: ["Thaipusam", "Skanda Sashti", "Panguni Uthiram"],
    sources: [
      { title: "Six Abodes of Murugan — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Six_Abodes_of_Murugan" },
    ],
  },
  "chausath-yogini": {
    origin:
      "Dedicated to the 64 Yoginis of medieval Shakta-Tantric traditions, historically built as open-air hypaethral circular or rectangular temples.",
    traditionVsHistory:
      "“64” denotes the iconographic Yogini mandala — it does not mean 64 separate surviving temples. Architectural examples include Hirapur, Ranipur-Jharial, Khajuraho, Bhedaghat, and Mitaoli.",
    geography: "Major surviving complexes sit across Odisha and Madhya Pradesh.",
    sources: [
      { title: "Chausath Yogini Temple — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Chausath_Yogini_Temple" },
    ],
  },
  "nava-narasimha": {
    origin:
      "Nine revered Narasimha shrines spread across Upper and Lower Ahobilam in the Nallamala hills, also counted together as the single Divya Desam *Thiru Singavel Kundram*.",
    traditionVsHistory:
      "Several shrines involve steep forest trails and seasonal water crossings; physical access conditions should be checked locally before visiting.",
    geography: "Nandyal district, Andhra Pradesh, India.",
    festivals: ["Brahmotsavam", "Narasimha Jayanti"],
    sources: [
      { title: "Ahobilam Mutt Official Site", publisher: "Sri Ahobila Mutt", url: "https://www.ahobilamutt.org" },
    ],
  },
  "brahma-yatras": {
    origin:
      "A curated collection of prominent temples and sacred sites dedicated to or closely associated with Lord Brahma, who has relatively few standalone shrines compared to Shiva, Vishnu, and Devi.",
    traditionVsHistory:
      "Combines historically prominent shrines (Pushkar, Asotra, Khedbrahma, Thirupattur, Uttamar Kovil) with sacred lakes and international temples such as Erawan Shrine in Bangkok.",
    geography: "Spans India (Rajasthan, Gujarat, Haryana, Tamil Nadu, Kerala, Andhra Pradesh, Assam, Karnataka) and Thailand.",
    variations: "Curated discovery collection — not a fixed single-text classical canon.",
    sources: [
      { title: "Brahma Temple, Pushkar — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Brahma_Temple,_Pushkar" },
    ],
  },
};
