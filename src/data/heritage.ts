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
  "kumbh-mela": {
    origin:
      "Four sacred river-bank cities hosting the cyclical Kumbh Mela gatherings rooted in Puranic Samudra Manthana tradition.",
    traditionVsHistory:
      "Recorded historically over centuries (including accounts from Chinese pilgrims and colonial records); the modern 12-year rotational schedule spans Prayagraj, Haridwar, Ujjain, and Nashik.",
    geography: "Uttar Pradesh, Uttarakhand, Madhya Pradesh, and Maharashtra, India.",
    festivals: ["Purna Kumbh", "Ardh Kumbh", "Maha Kumbh"],
    sources: [
      { title: "Kumbh Mela — UNESCO Intangible Cultural Heritage", publisher: "UNESCO", url: "https://ich.unesco.org/en/RL/kumbh-mela-01258" },
    ],
  },
  "pancha-sarovar": {
    origin:
      "Five sacred freshwater lakes praised across Puranic literature for meditation, ritual bathing, and ancestral rites.",
    traditionVsHistory: "Geographical natural water bodies revered across Hindu, Buddhist, and Jain traditions (not standalone temple structures).",
    geography: "Tibet (Manasarovar), Rajasthan (Pushkar), Gujarat (Bindu Sarovar & Narayan Sarovar), and Karnataka (Pampa Sarovar).",
    sources: [
      { title: "Lake Manasarovar — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Lake_Manasarovar" },
      { title: "Pushkar Lake — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Pushkar_Lake" },
    ],
  },
  "pancha-kedar": {
    origin:
      "Five high-altitude Garhwal Himalayan Shiva shrines traditionally linked to the Pandavas' post-Kurukshetra pilgrimage.",
    traditionVsHistory: "Seasonal mountain shrines with foot-trail access; exact construction phases vary across medieval Garhwal patronage.",
    geography: "Rudraprayag and Chamoli districts of Uttarakhand, India.",
    recommendedSequence: "Traditional trekking sequence: Kedarnath → Tungnath → Rudranath → Madhyamaheshwar → Kalpeshwar.",
    sources: [
      { title: "Panch Kedar — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Panch_Kedar" },
    ],
  },
  "pancha-prayag": {
    origin:
      "Five sacred river confluences (*prayaga*) along the Alaknanda river system in the Garhwal Himalayas.",
    traditionVsHistory: "Natural river-confluence *tirthas* rather than single temple buildings; traditionally visited en route to Badrinath.",
    geography: "Uttarakhand, India (Vishnuprayag, Nandaprayag, Karnaprayag, Rudraprayag, Devprayag).",
    sources: [
      { title: "Panch Prayag — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Panch_Prayag" },
    ],
  },
  "navagraha-tn": {
    origin:
      "Nine Chola-era Shiva temples around Kumbakonam/Mayiladuthurai associated in Tamil temple tradition with the nine celestial bodies (*navagraha*).",
    traditionVsHistory: "Planetary associations are emphasized in devotional practice and temple astrology; architecturally the complexes reflect rich Chola and Nayaka layers.",
    geography: "Thanjavur, Thiruvarur, Mayiladuthurai, and Nagapattinam districts, Tamil Nadu.",
    sources: [
      { title: "Navagraha temples — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Navagraha_temples" },
    ],
  },
  nalambalam: {
    origin:
      "Four Kerala temples dedicated to Lord Rama and his brothers (Bharata, Lakshmana, and Shatrughna), traditionally visited on a single day during the Malayalam month of Karkidakam.",
    traditionVsHistory: "Regional Kerala Vaishnava tradition centered around Thrissur and Ernakulam districts.",
    geography: "Thriprayar, Irinjalakuda, Moozhikkulam, and Payammel in Kerala, India.",
    festivals: ["Karkidakam (Ramayana) Month"],
    sources: [
      { title: "Nalambalam — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Nalambalam" },
    ],
  },
  "nava-tirupati": {
    origin:
      "Nine Vishnu temples along the Thamirabarani river valley in southern Tamil Nadu, all included among the 108 Divya Desams.",
    traditionVsHistory: "Celebrated in the Alvar hymns (especially Nammalvar, associated closely with Alwarthirunagari).",
    geography: "Thoothukudi district, Tamil Nadu, India.",
    sources: [
      { title: "Nava Tirupathi — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Nava_Tirupathi" },
    ],
  },
  "navabrahma-temples": {
    origin:
      "Nine Badami Chalukya Shiva temples (7th–9th century CE) situated along the Tungabhadra river at Alampur.",
    traditionVsHistory: "Documented early Nagara-style sandstone temple complex protected by the Archaeological Survey of India alongside the Jogulamba Shakti Peeth.",
    geography: "Alampur, Jogulamba Gadwal district, Telangana, India.",
    sources: [
      { title: "Alampur Navabrahma Temples — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Alampur_Navabrahma_Temples" },
    ],
  },
  "pancha-dwarka": {
    origin:
      "Five revered Krishna shrines in Gujarat and Rajasthan associated with Dwarka traditions in regional Vaishnava pilgrimage.",
    traditionVsHistory: "Regional curated grouping; some lists substitute alternate western Indian shrines.",
    geography: "Gujarat and Rajasthan, India.",
    variations: "Curated regional variant list.",
    sources: [
      { title: "Dwarkadhish Temple — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Dwarkadhish_Temple" },
    ],
  },
  "pancha-ishwaram": {
    origin:
      "Five ancient coastal Shiva temples of Sri Lanka revered in classical Tamil Shaiva heritage.",
    traditionVsHistory: "Several complexes experienced colonial-era destruction and 19th–20th-century reconstructions; archaeological records vary by site.",
    geography: "Sri Lanka (Trincomalee, Mannar, Chilaw, Jaffna, and Matara regions).",
    sources: [
      { title: "Pancha Ishwaram — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Pancha_Ishwaram" },
    ],
  },
  "pancha-kailash": {
    origin:
      "Five sacred Himalayan peaks revered as cosmic abodes of Lord Shiva.",
    traditionVsHistory: "Sacred mountain landscapes (not constructed temples); high-altitude seasonal access and permits vary, including Tibet (China) for Mount Kailash.",
    geography: "Tibet (China), Uttarakhand, and Himachal Pradesh.",
    sources: [
      { title: "Panch Kailash — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Panch_Kailash" },
    ],
  },
  "pancha-narasimha": {
    origin:
      "Five revered Narasimha shrines across Andhra Pradesh and Telangana.",
    traditionVsHistory: "Regional Telugu Vaishnava pilgrimage grouping (distinct from the nine-shrine Ahobilam Nava Narasimha circuit).",
    geography: "Andhra Pradesh and Telangana, India.",
    variations: "Several regional Pancha Narasimha lists exist; verify site list for specific lineage.",
    sources: [
      { title: "Simhachalam Temple — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Simhachalam_Temple" },
    ],
  },
  "pancha-ranga": {
    origin:
      "Five sacred Vishnu temples situated along the Kaveri river celebrating Lord Ranganatha.",
    traditionVsHistory: "Classic Sri Vaishnava river-corridor grouping spanning Karnataka and Tamil Nadu.",
    geography: "Srirangapatna (KA), Srirangam, Kumbakonam, Indalur, and Appalarangam (TN).",
    variations: "Ordering and alternate inclusions differ slightly across regional accounts.",
    sources: [
      { title: "Pancharanga Kshetrams — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Pancharanga_Kshetrams" },
    ],
  },
  "pancha-sabhai": {
    origin:
      "Five Tamil Nadu Shiva temples where Lord Nataraja is celebrated as performing the cosmic dance (*Ananda Tandava*) in five symbolic halls (Gold, Silver, Copper, Jewel, Picture).",
    traditionVsHistory: "Closely intertwined with Tamil Shaiva literature and Chola/Pandya bronze traditions.",
    geography: "Chidambaram, Madurai, Tirunelveli, Thiruvalangadu, and Kutralam in Tamil Nadu.",
    sources: [
      { title: "Pancha Sabhai — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Pancha_Sabhai" },
    ],
  },
  "pancharama-kshetras": {
    origin:
      "Five ancient Andhra Pradesh Shiva temples linked in Puranic tradition to fragments of the Shiva lingam carried by Tarakasura.",
    traditionVsHistory: "Notable Eastern Chalukya and later medieval temple architecture across the Godavari/Krishna coastal belt.",
    geography: "Andhra Pradesh, India.",
    festivals: ["Maha Shivaratri", "Karthika Masam"],
    sources: [
      { title: "Pancharama Kshetras — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Pancharama_Kshetras" },
    ],
  },
  "sapta-badri": {
    origin:
      "Seven Himalayan Vishnu shrines surrounding Badrinath in the Chamoli district of Uttarakhand.",
    traditionVsHistory: "Traditional Garhwal circuit celebrating different manifestations of Lord Badrinarayan; exact membership occasionally varies between regional lists.",
    geography: "Chamoli district, Uttarakhand, India.",
    variations: "Some lists substitute alternate valley shrines.",
    sources: [
      { title: "Sapta Badri — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Sapta_Badri" },
    ],
  },
  "sapta-vidanga": {
    origin:
      "Seven Chola-era Shiva temples centered on Thiruvarur revered for distinct forms of the *Thyagaraja* dance (*Vidanga*).",
    traditionVsHistory: "Closely tied to Chola royal patronage, ceremonial music, and processional rituals.",
    geography: "Thiruvarur, Nagapattinam, and Karaikal (Puducherry) regions.",
    sources: [
      { title: "Saptha Vidangam — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Thyagaraja_Temple,_Tiruvarur" },
    ],
  },
  "swayam-vyakta-vishnu": {
    origin:
      "Eight Vishnu shrines revered in Sri Vaishnava tradition as *swayam vyakta* (self-manifested rather than human-consecrated).",
    traditionVsHistory: "Combines major South Indian, North Indian, and Himalayan shrines (including Muktinath in Nepal).",
    geography: "India (TN, AP, UP, UK) and Nepal.",
    sources: [
      { title: "Swayam Vyakta Kshetra — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Swayam_Vyakta_Kshetra" },
    ],
  },
  "ashta-veeratta": {
    origin:
      "Eight Tamil Nadu Shiva temples commemorating heroic cosmic acts (*ashta veerattanam*) narrated in Shaiva Puranas.",
    traditionVsHistory: "Praised in *Tevaram* hymns and largely overlapping with Paadal Petra Sthalams.",
    geography: "Tamil Nadu, India.",
    sources: [
      { title: "Ashta Veerattanam — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Ashta_Veerattanam" },
    ],
  },
  "nava-kailayam": {
    origin:
      "Nine Shiva temples along the Thamirabarani river basin in Tirunelveli and Thoothukudi districts linked in regional tradition to planetary worship.",
    traditionVsHistory: "Regional southern Tamil Nadu pilgrimage complementary to the Nava Tirupati Vishnu shrines.",
    geography: "Tirunelveli and Thoothukudi districts, Tamil Nadu.",
    sources: [
      { title: "Nava Kailayam — Overview", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Thamirabarani_River" },
    ],
  },
  "nava-durga": {
    origin:
      "Nine Durga shrines in Varanasi traditionally visited sequentially during the nine days of Navaratri.",
    traditionVsHistory: "Civic sacred geography mapped in the *Kashi Khand* of the Skanda Purana.",
    geography: "Varanasi, Uttar Pradesh, India.",
    festivals: ["Sharada Navaratri", "Chaitra Navaratri"],
    sources: [
      { title: "Navadurga — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Navadurga" },
    ],
  },
  "pancha-madhava": {
    origin:
      "Five revered Madhava (Vishnu) shrines in traditional sacred geography.",
    traditionVsHistory: "Regional curated devotional grouping; shrine identities differ slightly across traditions.",
    geography: "India.",
    variations: "Regional variant grouping.",
    sources: [
      { title: "Vishnu Pilgrimage Traditions — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Vishnu" },
    ],
  },
  "vidarbha-ashta-vinayaka": {
    origin:
      "Eight prominent Ganesha shrines of the Vidarbha region in eastern Maharashtra.",
    traditionVsHistory: "Regional counterpart to the western Maharashtra Ashta Vinayaka loop.",
    geography: "Nagpur, Wardha, Bhandara, Chandrapur, and Yavatmal districts, Maharashtra.",
    sources: [
      { title: "Ashtavinayaka of Vidarbha — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Ashtavinayaka" },
    ],
  },
  "ramayana-circuit": {
    origin:
      "Curated pilgrimage route connecting nine major destinations associated with the epic Ramayana.",
    traditionVsHistory: "Combines living temples (Ayodhya, Janakpur, Bhadrachalam, Rameswaram) with historical heritage landscapes (Hampi/Kishkindha, Dhanushkodi). Not a single fixed classical text canon.",
    geography: "India (UP, MH, TS, AP, KA, TN) and Nepal (Janakpur).",
    variations: "Curated epic-route collection; official government Ramayana circuits enumerate additional sites.",
    sources: [
      { title: "Ramayana Circuit — Incredible India / Tourism", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Ramayana" },
    ],
  },
  "krishna-circuit": {
    origin:
      "Curated pilgrimage route linking eight major sites associated with Lord Krishna's life across Braj, Kurukshetra, and Dwarka.",
    traditionVsHistory: "Combines living temple towns with sacred landscapes (Govardhan Hill, Brahma Sarovar).",
    geography: "Uttar Pradesh, Haryana, and Gujarat, India.",
    festivals: ["Janmashtami", "Radhashtami", "Holi (Braj)"],
    sources: [
      { title: "Krishna Circuit — Wikipedia Overview", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Braj" },
    ],
  },
  "hanuman-shrines": {
    origin:
      "Curated collection of nine widely revered Hanuman temples across northern, western, central, and southern India.",
    traditionVsHistory: "Curated discovery list (not a single classical canon).",
    geography: "UP, Rajasthan, Karnataka, Himachal Pradesh, Gujarat, Tamil Nadu, and Telangana.",
    festivals: ["Hanuman Jayanti"],
    sources: [
      { title: "Hanuman — Wikipedia Overview", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Hanuman" },
    ],
  },
  "pancha-ayyappa": {
    origin:
      "Five prominent forest and hill temples of Lord Ayyappa (Dharma Sastha) in Kerala's Western Ghats.",
    traditionVsHistory: "Deeply linked to the annual Mandala–Makaravilakku pilgrimage season.",
    geography: "Pathanamthitta, Kollam, and Kottayam districts, Kerala, India.",
    festivals: ["Mandala Puja", "Makaravilakku"],
    sources: [
      { title: "Sabarimala — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Sabarimala" },
    ],
  },
  "datta-peethas": {
    origin:
      "Six major pilgrimage centers associated with Lord Dattatreya and the Datta Sampradaya (notably Shree Narasimha Saraswati traditions).",
    traditionVsHistory: "Living devotional centers across Maharashtra, Karnataka, Andhra Pradesh, and Gujarat.",
    geography: "Karnataka, Maharashtra, Andhra Pradesh, and Gujarat, India.",
    festivals: ["Datta Jayanti"],
    sources: [
      { title: "Dattatreya — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Dattatreya" },
    ],
  },
  "ashta-bhairava": {
    origin:
      "Eight guardian shrines of Lord Bhairava protecting the cardinal and ordinal directions of sacred Varanasi (Kashi).",
    traditionVsHistory: "Described in the *Kashi Khand*; several shrines are situated inside adjacent temple premises (such as Krodh Bhairav at Kamakhya Devi, Kamachha).",
    geography: "Varanasi, Uttar Pradesh, India.",
    festivals: ["Kalabhairava Ashtami"],
    sources: [
      { title: "Bhairava — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Bhairava" },
    ],
  },
  "sapta-sindhu": {
    origin:
      "Seven sacred rivers revered since Vedic hymns (*Nadistuti Sukta* of the Rigveda) and invoked in traditional purification mantras.",
    traditionVsHistory: "Natural river geography represented here by prominent pilgrimage ghat towns.",
    geography: "India (multiple river basins).",
    sources: [
      { title: "Rigvedic rivers — Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Rigvedic_rivers" },
    ],
  },
  "pancha-kshetras-odisha": {
    origin:
      "Five foundational sacred *kshetras* of Odisha dedicated to Jagannath, Lingaraj, Konark Surya, Biraja Devi, and Tulasi Kshetra.",
    traditionVsHistory: "Well-documented Odishan temple-architecture heritage spanning Kalinga to Eastern Ganga eras.",
    geography: "Odisha, India.",
    sources: [
      { title: "Konark Sun Temple — UNESCO World Heritage", publisher: "UNESCO", url: "https://whc.unesco.org/en/list/246/" },
      { title: "Shri Jagannath Temple Puri", publisher: "SJTA Odisha", url: "https://shreejagannatha.nic.in" },
    ],
  },
};
