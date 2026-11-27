export type ShopType = 'non_star' | 'star' | 'mall';

export type CategoryGroup = 'A' | 'B' | 'C' | 'D' | 'E';

export type ProductSizeType = 'standard' | 'special';

export type PromoXtraType = 'none' | 'xtra' | 'xtra_plus';

export type TaxMode = 'non_pkp' | 'pkp_11' | 'pkp_12';

export type MarginMode = 'margin_price' | 'markup_hpp' | 'fixed_profit';

export type RoundingMode = 'none' | '100' | '500' | '900';

export type CalcMode = 'find_price' | 'check_margin';

export interface ShopTypeMeta {
  id: ShopType;
  label: string;
  shortLabel: string;
  description: string;
  adminNote: string;
  policySummary: string;
}

export interface ProductCategory {
  id: string;
  name: string;
  group: CategoryGroup;
  mallGroup?: CategoryGroup; // Kelompok kategori khusus Shopee Mall jika berbeda dari Non-Star/Star+
  mallTierLabel: string; // Klasifikasi kelompok khusus Shopee Mall
  examples: string;
  keywords: string[]; // Kata kunci deteksi otomatis dari Nama Produk / SKU
  defaultSize: ProductSizeType;
  adminRate: Record<ShopType, number>; // persentase terbaru Shopee ID (sudah termasuk PPN 11% admin)
  goxRate: {
    standard: Record<ShopType, number>;
    special: Record<ShopType, number>;
  };
}

export interface AutoDetectResult {
  matched: boolean;
  category: ProductCategory;
  detectedSize: ProductSizeType;
  matchedKeyword: string | null;
  confidence: 'high' | 'medium' | 'fallback';
  shopGroupLabel: string;
  adminRate: number;
  goxRate: number;
}

export const SHOP_TYPES: ShopTypeMeta[] = [
  {
    id: 'non_star',
    label: 'Non-Star (Reguler)',
    shortLabel: 'Non-Star',
    description:
      'Penjual reguler (>50 pesanan terselesaikan). Tanpa Biaya Pembayaran 1,8%; tarif admin Kategori A–E.',
    adminNote: 'Sudah termasuk PPN 11% biaya admin',
    policySummary: 'Kategori A–E Non-Star (2,50% – 10,00%)',
  },
  {
    id: 'star',
    label: 'Star / Star+',
    shortLabel: 'Star / Star+',
    description:
      'Toko berpredikat Star & Star+ dengan eksposur prioritas. Tanpa Biaya Pembayaran 1,8%.',
    adminNote: 'Tarif admin & GO XTRA Star/Star+',
    policySummary: 'Kategori A–E Star/Star+ (3,00% – 10,50%)',
  },
  {
    id: 'mall',
    label: 'Shopee Mall',
    shortLabel: 'Shopee Mall',
    description:
      'Brand resmi terverifikasi. Dikenakan Biaya Admin Mall + Biaya Pembayaran 1,80% (maks Rp50rb/qty).',
    adminNote: 'Admin Mall + Biaya Pembayaran 1,80%',
    policySummary: 'Skema Mall (Admin 2,50%–11,70% + Bayar 1,80%)',
  },
];

export const CATEGORY_GROUP_META: Record<
  CategoryGroup,
  { label: string; summary: string }
> = {
  A: {
    label: 'Kategori A',
    summary:
      'Fashion, kecantikan, aksesoris, perlengkapan rumah, camilan & gaya hidup',
  },
  B: {
    label: 'Kategori B',
    summary:
      'Elektronik konsumer, aksesoris gadget, perawatan rumah kecil, hobi & otomotif',
  },
  C: {
    label: 'Kategori C',
    summary:
      'Kesehatan, suplemen, susu formula, popok bayi, komputer & periferal',
  },
  D: {
    label: 'Kategori D',
    summary:
      'Elektronik besar & high-end (TV, AC, kulkas, mesin cuci, smartphone flagship)',
  },
  E: {
    label: 'Kategori E',
    summary:
      'Bahan pokok/kurma/sembako (Mall), logam mulia, perhiasan berharga & voucher digital',
  },
};

export const MALL_PAYMENT_FEE_CONFIG = {
  rate: 1.8, // 1,80% khusus Shopee Mall (terpisah dari Biaya Administrasi)
  cap: 50000, // Maksimal Rp50.000 per kuantitas produk
};

export const PPH22_MARKETPLACE_CONFIG = {
  rate: 0.5, // 0,5% sesuai PMK 37/2025 (PKP: 0,5% × DPP; Non-PKP: 0,5% × Harga Bruto)
  thresholdNote: 'Dipotong otomatis Shopee untuk penjual omzet > Rp500 juta/tahun',
};

export const GOX_CAPS: Record<ProductSizeType, number> = {
  standard: 40000, // Maksimal Rp 40.000 per kuantitas untuk Ukuran Biasa
  special: 50000, // Maksimal Rp 50.000 per kuantitas untuk Ukuran Khusus/Besar
};

export const PROMO_XTRA_CONFIG: Record<
  PromoXtraType,
  { label: string; rate: number; cap: number; description: string }
> = {
  none: {
    label: 'Tidak Ikut',
    rate: 0,
    cap: 0,
    description: 'Tanpa potongan program Cashback / Promo XTRA',
  },
  xtra: {
    label: 'Promo XTRA',
    rate: 4.5,
    cap: 60000,
    description: '4,5% dari harga produk · Maks Rp60.000/item',
  },
  xtra_plus: {
    label: 'Promo XTRA+',
    rate: 6.5,
    cap: 80000,
    description: '6,5% dari harga produk · Maks Rp80.000/item',
  },
};

export const LIVE_XTRA_CONFIG = {
  standardRate: 3.0, // 3% jika tidak ikut Promo XTRA
  discountedRate: 2.0, // 2% jika ikut Promo XTRA / XTRA+
  cap: 40000, // Maks Rp 40.000/item
};

export const DEFAULT_ORDER_PROCESSING_FEE = 1250; // Biaya Proses Pesanan flat Rp1.250

export const TAX_MODES: Record<
  TaxMode,
  { label: string; shortLabel: string; ppnRate: number; description: string }
> = {
  non_pkp: {
    label: 'Non-PKP (Tanpa PPN Keluaran)',
    shortLabel: 'Non-PKP (0%)',
    ppnRate: 0,
    description:
      'Untuk usaha/toko yang belum PKP (umumnya omzet di bawah Rp4,8 M/tahun). Anda tidak menyetor PPN jualan barang; PPN 11% biaya admin Shopee sudah otomatis termasuk di tarif admin.',
  },
  pkp_11: {
    label: 'PKP — PPN 11% Efektif (Barang Umum)',
    shortLabel: 'PKP · PPN 11%',
    ppnRate: 11,
    description:
      'Untuk usaha/PT/CV yang sudah PKP & menjual barang umum non-mewah (PMK 131/2024: 11/12 × 12% = 11% efektif). PPN jualan tidak dipotong Shopee, melainkan disetor sendiri ke DJP; PPh 22 Shopee dihitung 0,5% × DPP.',
  },
  pkp_12: {
    label: 'PKP — PPN 12% Penuh (Barang Mewah)',
    shortLabel: 'PKP · PPN 12%',
    ppnRate: 12,
    description:
      'Khusus usaha PKP yang menjual barang mewah objek PPnBM (sangat jarang untuk produk harian). Harga tayang dianggap inklusif PPN 12%.',
  },
};

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  // Kategori A
  {
    id: 'fashion_pakaian',
    name: 'Fashion & Pakaian (Pria, Wanita, Muslim)',
    group: 'A',
    mallTierLabel: 'Mall Fashion & Apparel',
    examples: 'Kaos, kemeja, gamis, hijab, jaket, celana, dress',
    keywords: [
      'kemeja',
      'kaos',
      't-shirt',
      'tshirt',
      'gamis',
      'hijab',
      'jilbab',
      'pashmina',
      'kerudung',
      'mukena',
      'sarung',
      'koko',
      'batik',
      'dress',
      'blouse',
      'blus',
      'tunik',
      'rok',
      'celana',
      'jeans',
      'chino',
      'kulot',
      'legging',
      'jaket',
      'hoodie',
      'sweater',
      'cardigan',
      'blazer',
      'rompi',
      'vest',
      'piyama',
      'daster',
      'baju',
      'pakaian',
      'jersey',
      'polo',
      'flanel',
      'linen',
      'oversize',
      'crop top',
      'bra',
      'cd',
      'boxer',
      'kaos kaki',
      'korset',
      'kebaya',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 10.0, star: 10.5, mall: 11.7 },
    goxRate: {
      standard: { non_star: 5.0, star: 5.5, mall: 5.5 },
      special: { non_star: 6.5, star: 7.0, mall: 7.0 },
    },
  },
  {
    id: 'tas_sepatu_aksesoris',
    name: 'Tas, Sepatu & Aksesoris Fashion',
    group: 'A',
    mallTierLabel: 'Mall Footwear, Bags & Acc',
    examples: 'Sneakers, sandal, tas selempang, dompet, jam tangan, kacamata',
    keywords: [
      'sepatu',
      'sneakers',
      'sandal',
      'sendal',
      'heels',
      'wedges',
      'flatshoes',
      'loafers',
      'boots',
      'slip on',
      'tas',
      'ransel',
      'backpack',
      'totebag',
      'tote bag',
      'slingbag',
      'sling bag',
      'selempang',
      'waistbag',
      'koper',
      'dompet',
      'wallet',
      'card holder',
      'jam tangan',
      'arloji',
      'kacamata',
      'sunglasses',
      'topi',
      'belt',
      'ikat pinggang',
      'gesper',
      'anting',
      'bros',
      'jepit rambut',
      'bandana',
      'pouch',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 10.0, star: 10.5, mall: 11.7 },
    goxRate: {
      standard: { non_star: 5.0, star: 5.5, mall: 5.5 },
      special: { non_star: 6.5, star: 7.0, mall: 7.0 },
    },
  },
  {
    id: 'kecantikan_makeup',
    name: 'Kecantikan, Skincare & Perawatan Tubuh',
    group: 'A',
    mallTierLabel: 'Mall Beauty & Personal Care',
    examples: 'Lipstik, serum wajah, sunscreen, parfum, body lotion, makeup',
    keywords: [
      'skincare',
      'serum',
      'sunscreen',
      'sunblock',
      'moisturizer',
      'toner',
      'facial wash',
      'sabun muka',
      'micellar',
      'cleanser',
      'masker wajah',
      'sheet mask',
      'retinol',
      'niacinamide',
      'lipstik',
      'lipstick',
      'lip tint',
      'liptint',
      'lip cream',
      'lip gloss',
      'lip balm',
      'cushion',
      'foundation',
      'bedak',
      'powder',
      'blush',
      'eyeshadow',
      'eyeliner',
      'mascara',
      'maskara',
      'pensil alis',
      'eyebrow',
      'concealer',
      'primer',
      'setting spray',
      'parfum',
      'perfume',
      'edp',
      'edt',
      'body mist',
      'body lotion',
      'lotion',
      'body wash',
      'sabun mandi',
      'shampoo',
      'sampo',
      'conditioner',
      'hair tonic',
      'deodorant',
      'lulur',
      'scrub',
      'kosmetik',
      'makeup',
      'pomade',
      'kutek',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 10.0, star: 10.5, mall: 10.2 },
    goxRate: {
      standard: { non_star: 5.0, star: 5.5, mall: 5.5 },
      special: { non_star: 6.5, star: 7.0, mall: 7.0 },
    },
  },
  {
    id: 'perlengkapan_rumah',
    name: 'Perlengkapan Rumah, Dapur & Dekorasi',
    group: 'A',
    mallTierLabel: 'Mall Home & Living',
    examples: 'Peralatan masak, sprei, lampu dekorasi, kotak penyimpanan, rak',
    keywords: [
      'sprei',
      'bedcover',
      'selimut',
      'bantal',
      'guling',
      'handuk',
      'gorden',
      'karpet',
      'keset',
      'panci',
      'wajan',
      'teflon',
      'frypan',
      'pisau dapur',
      'talenan',
      'spatula',
      'piring',
      'mangkok',
      'gelas',
      'mug',
      'tumbler',
      'botol minum',
      'termos',
      'kotak makan',
      'lunch box',
      'toples',
      'rak',
      'lemari',
      'meja',
      'kursi',
      'sofa',
      'kasur',
      'springbed',
      'lampu',
      'bohlam',
      'jam dinding',
      'vas',
      'pot bunga',
      'sapu',
      'pel',
      'ember',
      'hanger',
      'gantungan',
      'organizer',
      'storage box',
      'pengharum ruangan',
      'reed diffuser',
      'lilin aromaterapi',
      'deterjen',
      'pewangi',
      'tisu',
      'tissue',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 10.0, star: 10.5, mall: 10.2 },
    goxRate: {
      standard: { non_star: 5.0, star: 5.5, mall: 5.5 },
      special: { non_star: 7.0, star: 7.5, mall: 7.5 },
    },
  },
  {
    id: 'makanan_minuman',
    name: 'Makanan, Minuman & Camilan (FMCG)',
    group: 'A',
    mallTierLabel: 'Mall Food & Beverages',
    examples: 'Snack, kopi bubuk, bumbu dapur, minuman kemasan, frozen food',
    keywords: [
      'kopi',
      'coffee',
      'espresso',
      'matcha',
      'teh',
      'tea',
      'coklat',
      'cokelat',
      'chocolate',
      'keripik',
      'kripik',
      'basreng',
      'makaroni',
      'seblak',
      'kue',
      'cookies',
      'brownies',
      'bolu',
      'roti',
      'biskuit',
      'snack',
      'camilan',
      'cemilan',
      'sambal',
      'saos',
      'saus',
      'kecap',
      'bumbu',
      'rempah',
      'abon',
      'rendang',
      'bakso',
      'dimsum',
      'sosis',
      'nugget',
      'frozen',
      'mie',
      'mi instan',
      'sirup',
      'kacang',
      'almond',
      'granola',
      'oatmeal',
      'keju',
      'mentega',
      'selai',
      'boba',
      'minuman',
      'makanan',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 10.0, star: 10.25, mall: 8.5 },
    goxRate: {
      standard: { non_star: 4.5, star: 5.0, mall: 4.5 },
      special: { non_star: 6.0, star: 6.5, mall: 6.5 },
    },
  },

  // Kategori B
  {
    id: 'aksesoris_hp_gadget',
    name: 'Aksesoris Handphone & Gadget',
    group: 'B',
    mallTierLabel: 'Mall Mobile Accessories',
    examples: 'Casing HP, kabel data, charger, TWS, powerbank, tempered glass',
    keywords: [
      'casing',
      'case',
      'softcase',
      'hardcase',
      'tempered glass',
      'anti gores',
      'screenguard',
      'charger',
      'adaptor',
      'adapter',
      'kabel data',
      'kabel usb',
      'type c',
      'lightning',
      'powerbank',
      'power bank',
      'tws',
      'earbuds',
      'earphone',
      'headset',
      'headphone',
      'airpods',
      'bluetooth speaker',
      'speaker bluetooth',
      'holder hp',
      'tripod hp',
      'tongsis',
      'ring light',
      'smartband',
      'strap watch',
      'tali jam',
      'stylus',
      'magsafe',
      'wireless charger',
      'memory card',
      'microsd',
      'flashdisk',
      'otg',
      'converter',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 9.5, star: 10.0, mall: 10.2 },
    goxRate: {
      standard: { non_star: 4.5, star: 5.0, mall: 5.0 },
      special: { non_star: 6.0, star: 6.5, mall: 6.5 },
    },
  },
  {
    id: 'hobi_olahraga_koleksi',
    name: 'Hobi, Olahraga & Perlengkapan Outdoor',
    group: 'B',
    mallTierLabel: 'Mall Sports & Hobbies',
    examples: 'Raket, matras yoga, alat pancing, tenda camping, mainan edukasi',
    keywords: [
      'raket',
      'badminton',
      'shuttlecock',
      'bola',
      'futsal',
      'basket',
      'voli',
      'tenis',
      'padel',
      'matras',
      'yoga',
      'dumbbell',
      'barbel',
      'treadmill',
      'skipping',
      'resistance band',
      'sepeda',
      'helm sepeda',
      'tenda',
      'camping',
      'sleeping bag',
      'carrier',
      'kompor portable',
      'pancing',
      'joran',
      'reel pancing',
      'mainan',
      'lego',
      'action figure',
      'gundam',
      'hot wheels',
      'diecast',
      'boneka',
      'puzzle',
      'board game',
      'gitar',
      'ukulele',
      'piano',
      'pakan kucing',
      'pasir kucing',
      'pet food',
      'whiskas',
      'royal canin',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 9.0, star: 9.5, mall: 9.5 },
    goxRate: {
      standard: { non_star: 4.5, star: 5.0, mall: 5.0 },
      special: { non_star: 6.5, star: 7.0, mall: 7.0 },
    },
  },
  {
    id: 'otomotif_sparepart',
    name: 'Otomotif, Sparepart & Aksesoris Kendaraan',
    group: 'B',
    mallTierLabel: 'Mall Automotive',
    examples: 'Oli mesin, helm, lampu LED motor, karpet mobil, kampas rem',
    keywords: [
      'oli',
      'pelumas',
      'helm',
      'helmet',
      'visir',
      'jas hujan',
      'sarung tangan motor',
      'kampas rem',
      'busi',
      'aki',
      'accu',
      'ban motor',
      'ban mobil',
      'velg',
      'shockbreaker',
      'knalpot',
      'spion',
      'lampu motor',
      'lampu mobil',
      'led motor',
      'biled',
      'wiper',
      'karpet mobil',
      'sarung jok',
      'cover mobil',
      'cover motor',
      'dashcam',
      'pompa ban',
      'wax mobil',
      'poles',
      'shampoo mobil',
      'sparepart',
      'filter udara',
      'filter oli',
      'rantai motor',
      'vanbelt',
      'roller cvt',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 9.0, star: 9.5, mall: 8.7 },
    goxRate: {
      standard: { non_star: 4.0, star: 4.5, mall: 4.5 },
      special: { non_star: 6.0, star: 6.5, mall: 6.5 },
    },
  },
  {
    id: 'buku_alat_tulis',
    name: 'Buku, Alat Tulis & Perlengkapan Kantor',
    group: 'B',
    mallTierLabel: 'Mall Books & Stationery',
    examples: 'Buku bacaan, kertas HVS, pulpen, binder, tinta printer',
    keywords: [
      'buku',
      'novel',
      'komik',
      'alquran',
      'al-quran',
      'majalah',
      'kamus',
      'kertas',
      'hvs',
      'thermal',
      'label resi',
      'stiker',
      'sticker',
      'pulpen',
      'pena',
      'pensil',
      'spidol',
      'highlighter',
      'stabilo',
      'binder',
      'notebook',
      'agenda',
      'map',
      'amplop',
      'lakban',
      'isolasi',
      'gunting',
      'cutter',
      'stapler',
      'kalkulator',
      'tinta printer',
      'toner',
      'cartridge',
      'atk',
      'stationery',
      'cat air',
      'kanvas',
      'kuas',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 9.0, star: 9.5, mall: 8.7 },
    goxRate: {
      standard: { non_star: 4.0, star: 4.5, mall: 4.5 },
      special: { non_star: 5.5, star: 6.0, mall: 6.0 },
    },
  },
  {
    id: 'elektronik_kecil',
    name: 'Elektronik Rumah Tangga Kecil',
    group: 'B',
    mallTierLabel: 'Mall Small Appliances',
    examples: 'Blender, setrika, hair dryer, rice cooker, air fryer, kipas angin',
    keywords: [
      'blender',
      'juicer',
      'chopper',
      'mixer',
      'air fryer',
      'airfryer',
      'rice cooker',
      'magic com',
      'oven listrik',
      'microwave',
      'toaster',
      'ketel listrik',
      'teko listrik',
      'kompor induksi',
      'kompor listrik',
      'kompor gas',
      'dispenser',
      'setrika',
      'steamer',
      'hair dryer',
      'hairdryer',
      'catokan',
      'pencukur',
      'shaver',
      'clipper',
      'kipas angin',
      'standing fan',
      'vacuum cleaner',
      'vacum',
      'air purifier',
      'humidifier',
      'diffuser listrik',
      'mesin kopi',
      'coffee maker',
      'timbangan digital',
      'stop kontak',
      'bor listrik',
      'gerinda',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 9.0, star: 9.5, mall: 8.5 },
    goxRate: {
      standard: { non_star: 4.0, star: 4.5, mall: 4.5 },
      special: { non_star: 6.0, star: 6.5, mall: 6.5 },
    },
  },

  // Kategori C
  {
    id: 'kesehatan_suplemen',
    name: 'Kesehatan, Vitamin & Suplemen',
    group: 'C',
    mallTierLabel: 'Mall Health & Wellness',
    examples: 'Multivitamin, madu herbal, alat cek gula darah, masker medis',
    keywords: [
      'vitamin',
      'multivitamin',
      'suplemen',
      'supplement',
      'madu',
      'propolis',
      'habbatussauda',
      'herbal',
      'jamu',
      'collagen',
      'kolagen',
      'whey',
      'protein',
      'creatine',
      'omega 3',
      'fish oil',
      'minyak ikan',
      'minyak kayu putih',
      'minyak telon',
      'tolak angin',
      'obat',
      'salep',
      'plester',
      'hansaplast',
      'koyo',
      'masker medis',
      'hand sanitizer',
      'alkohol',
      'termometer',
      'tensimeter',
      'oximeter',
      'nebulizer',
      'strip gula',
      'kursi roda',
      'tongkat',
      'softlens',
      'obat tetes',
      'pembalut',
      'kondom',
      'pelumas medis',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 8.25, star: 8.75, mall: 8.5 },
    goxRate: {
      standard: { non_star: 4.0, star: 4.5, mall: 4.5 },
      special: { non_star: 5.5, star: 6.0, mall: 6.0 },
    },
  },
  {
    id: 'ibu_bayi_susu',
    name: 'Ibu & Bayi (Susu Formula, Popok, Perlengkapan)',
    group: 'C',
    mallTierLabel: 'Mall Mom & Baby',
    examples: 'Susu formula anak, diapers, botol susu, stroller, pompa ASI',
    keywords: [
      'susu formula',
      'susu bayi',
      'susu anak',
      'susu ibu hamil',
      'sgm',
      'dancow',
      'bebelac',
      'lactogrow',
      'chil kid',
      'morinaga',
      's26',
      'enfagrow',
      'pediasure',
      'nutrilon',
      'popok',
      'diaper',
      'diapers',
      'pampers',
      'mamypoko',
      'sweety',
      'merries',
      'makuku',
      'botol susu',
      'dot bayi',
      'empeng',
      'pompa asi',
      'breast pump',
      'kantong asi',
      'sterilizer',
      'stroller',
      'kereta dorong',
      'car seat',
      'gendongan bayi',
      'hipseat',
      'baju bayi',
      'jumper bayi',
      'bedong',
      'gurita bayi',
      'mpasi',
      'bubur bayi',
      'kursi makan bayi',
      'baby walker',
      'box bayi',
      'tisu basah bayi',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 6.75, star: 7.25, mall: 6.5 },
    goxRate: {
      standard: { non_star: 3.5, star: 4.0, mall: 4.0 },
      special: { non_star: 5.0, star: 5.5, mall: 5.5 },
    },
  },
  {
    id: 'komputer_laptop_komponen',
    name: 'Komputer, Laptop, SSD & Periferal',
    group: 'C',
    mallTierLabel: 'Mall Computers & Peripherals',
    examples: 'Laptop, monitor, SSD, RAM, keyboard mekanikal, mouse gaming',
    keywords: [
      'laptop',
      'notebook pc',
      'macbook',
      'thinkpad',
      'asus rog',
      'vivobook',
      'ideapad',
      'acer',
      'lenovo',
      'komputer',
      'pc rakitan',
      'mini pc',
      'monitor',
      'ssd',
      'nvme',
      'harddisk',
      'hdd',
      'ram ddr',
      'vga',
      'rtx',
      'processor',
      'prosesor',
      'intel core',
      'ryzen',
      'motherboard',
      'psu',
      'casing pc',
      'keyboard',
      'mouse',
      'mousepad',
      'webcam',
      'printer',
      'scanner',
      'router',
      'modem',
      'wifi',
      'mikrotik',
      'ups',
      'proyektor',
      'projector',
      'drawing tablet',
      'wacom',
      'usb hub',
      'docking',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 6.5, star: 7.0, mall: 5.7 },
    goxRate: {
      standard: { non_star: 3.0, star: 3.5, mall: 3.5 },
      special: { non_star: 4.5, star: 5.0, mall: 5.0 },
    },
  },

  // Kategori D
  {
    id: 'smartphone_tablet',
    name: 'Handphone, Smartphone & Tablet',
    group: 'D',
    mallTierLabel: 'Mall Mobile & Tablets',
    examples: 'Smartphone Android, iPhone, tablet, iPad, smartwatch flagship',
    keywords: [
      'iphone',
      'ipad',
      'samsung galaxy',
      'xiaomi',
      'redmi',
      'poco',
      'oppo',
      'vivo',
      'realme',
      'infinix',
      'tecno',
      'itel',
      'huawei',
      'pixel',
      'handphone',
      'smartphone',
      'hp android',
      'tablet',
      'galaxy tab',
      'mi pad',
      'apple watch',
      'galaxy watch',
      'garmin',
      'smartwatch',
      'playstation',
      'ps5',
      'nintendo switch',
      'steam deck',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 5.25, star: 5.75, mall: 4.2 },
    goxRate: {
      standard: { non_star: 2.5, star: 3.0, mall: 3.0 },
      special: { non_star: 4.0, star: 4.5, mall: 4.5 },
    },
  },
  {
    id: 'elektronik_besar',
    name: 'Elektronik Besar (TV, AC, Kulkas, Mesin Cuci)',
    group: 'D',
    mallTierLabel: 'Mall Large Appliances',
    examples: 'Smart TV, AC split, kulkas 2 pintu, mesin cuci front load',
    keywords: [
      'smart tv',
      'led tv',
      'google tv',
      'android tv',
      'oled tv',
      'qled',
      'televisi',
      'tv 32',
      'tv 43',
      'tv 50',
      'tv 55',
      'tv 65',
      'kulkas',
      'freezer',
      'chest freezer',
      'showcase',
      'chiller',
      'ac split',
      'ac 1/2 pk',
      'ac 1 pk',
      'ac 1.5 pk',
      'ac 2 pk',
      'ac inverter',
      'air conditioner',
      'mesin cuci',
      'washing machine',
      'pengering baju',
      'dryer',
      'water heater',
      'cooker hood',
      'dishwasher',
      'soundbar',
      'home theater',
    ],
    defaultSize: 'special',
    adminRate: { non_star: 5.25, star: 5.75, mall: 5.7 },
    goxRate: {
      standard: { non_star: 2.5, star: 3.0, mall: 3.0 },
      special: { non_star: 4.5, star: 5.0, mall: 5.0 },
    },
  },
  {
    id: 'kamera_drone',
    name: 'Kamera Mirrorless, Lensa & Drone',
    group: 'D',
    mallTierLabel: 'Mall Cameras & Drones',
    examples: 'Kamera DSLR/Mirrorless, lensa kamera, action cam, drone',
    keywords: [
      'kamera',
      'camera',
      'mirrorless',
      'dslr',
      'fujifilm',
      'sony alpha',
      'sony a7',
      'canon eos',
      'nikon',
      'lumix',
      'lensa',
      'lens',
      'gopro',
      'insta360',
      'action cam',
      'osmo',
      'drone',
      'dji',
      'gimbal',
      'stabilizer',
      'cctv',
      'ip cam',
      'handycam',
      'camcorder',
      'instax',
      'polaroid',
      'flash kamera',
      'dry cabinet',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 5.25, star: 5.75, mall: 5.2 },
    goxRate: {
      standard: { non_star: 2.5, star: 3.0, mall: 3.0 },
      special: { non_star: 4.0, star: 4.5, mall: 4.5 },
    },
  },

  // Kategori E
  {
    id: 'logam_mulia_perhiasan',
    name: 'Logam Mulia, Emas & Perhiasan Berharga',
    group: 'E',
    mallTierLabel: 'Mall Precious Metals & Jewelry',
    examples: 'Emas batangan Antam/UBS, cincin emas, kalung berlian',
    keywords: [
      'logam mulia',
      'emas',
      'antam',
      'ubs',
      'galeri 24',
      'minigold',
      'baby gold',
      'gold bar',
      'dinar',
      'dirham',
      'perak batangan',
      'cincin emas',
      'kalung emas',
      'gelang emas',
      'anting emas',
      'liontin',
      'berlian',
      'diamond',
      'perhiasan emas',
      '24k',
      '18k',
      '17k',
      'kadar 700',
      'kadar 750',
      'kadar 999',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 4.25, star: 4.25, mall: 2.5 },
    goxRate: {
      standard: { non_star: 1.5, star: 2.0, mall: 2.0 },
      special: { non_star: 2.5, star: 3.0, mall: 3.0 },
    },
  },
  {
    id: 'kurma_bahan_pokok',
    name: 'Bahan Pokok, Kurma, Buah Kering & Sembako',
    group: 'E',
    mallGroup: 'E',
    mallTierLabel: 'Mall Groceries & Dried Fruit',
    examples: 'Kurma Date Crown, Ajwa, Sukari, kismis, beras, minyak goreng, gula, tepung',
    keywords: [
      'kurma',
      'date crown',
      'dates',
      'khenaizi',
      'khalas',
      'ajwa',
      'sukari',
      'sukkari',
      'medjool',
      'tunisia',
      'lulu',
      'kismis',
      'buah kering',
      'dried fruit',
      'kacang arab',
      'pistachio',
      'chia seed',
      'beras',
      'minyak goreng',
      'gula pasir',
      'gula aren',
      'tepung terigu',
      'tepung',
      'sembako',
      'bahan pokok',
      'telur',
      'garam',
      'santan',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 5.25, star: 5.75, mall: 6.2 },
    goxRate: {
      standard: { non_star: 4.0, star: 4.5, mall: 4.5 },
      special: { non_star: 5.5, star: 6.0, mall: 6.0 },
    },
  },
  {
    id: 'produk_digital_voucher',
    name: 'Produk Digital, Voucher & Tiket',
    group: 'E',
    mallGroup: 'E',
    mallTierLabel: 'Mall Digital & Vouchers',
    examples: 'Voucher belanja, e-voucher makanan, langganan software, tiket',
    keywords: [
      'voucher',
      'e-voucher',
      'evoucher',
      'gift card',
      'kupon',
      'pulsa',
      'paket data',
      'token listrik',
      'top up',
      'topup',
      'tiket',
      'ticket',
      'lisensi',
      'license',
      'software',
      'aplikasi',
      'langganan',
      'subscription',
      'ebook',
      'e-book',
      'template digital',
      'produk digital',
    ],
    defaultSize: 'standard',
    adminRate: { non_star: 2.5, star: 3.0, mall: 2.5 },
    goxRate: {
      standard: { non_star: 0, star: 0, mall: 0 },
      special: { non_star: 0, star: 0, mall: 0 },
    },
  },
];

// Kata kunci produk berukuran besar/berat/khusus yang memicu tarif Gratis Ongkir XTRA Ukuran Khusus
const SPECIAL_SIZE_KEYWORDS = [
  'kulkas',
  'freezer',
  'mesin cuci',
  'ac split',
  'ac 1 pk',
  'ac 1/2 pk',
  'ac 1.5 pk',
  'ac 2 pk',
  'smart tv',
  'led tv',
  'tv 43',
  'tv 50',
  'tv 55',
  'tv 65',
  'sofa',
  'lemari',
  'kasur',
  'springbed',
  'meja makan',
  'meja kerja',
  'kursi gaming',
  'kursi kantor',
  'treadmill',
  'sepeda',
  'stroller',
  'car seat',
  'box bayi',
  'koper 24',
  'koper 28',
  'dispenser galon',
  'kompor tanam',
  'water heater',
  'ban mobil',
  'velg',
  'karung',
  '20kg',
  '25kg',
  'jumbo',
];

export const SAMPLE_PRODUCT_PROMPTS: { label: string; name: string; hpp: number }[] = [
  { label: 'Kurma Date Crown', name: 'Date Crown Kurma Khenaizi (1kg) dari UAE in Box', hpp: 58000 },
  { label: 'Gamis Linen', name: 'Gamis Linen Premium Wanita', hpp: 85000 },
  { label: 'Serum Niacinamide', name: 'Serum Wajah Niacinamide 30ml', hpp: 38000 },
  { label: 'TWS Earbuds', name: 'TWS Bluetooth Earbuds ANC', hpp: 115000 },
  { label: 'Susu Formula', name: 'Susu Formula Anak SGM 900g', hpp: 72000 },
  { label: 'iPhone 15', name: 'iPhone 15 128GB Garansi Resmi', hpp: 11200000 },
  { label: 'Kulkas 2 Pintu', name: 'Kulkas 2 Pintu Inverter 250L', hpp: 2950000 },
];

export function getCategoryById(id: string): ProductCategory {
  return PRODUCT_CATEGORIES.find((c) => c.id === id) ?? PRODUCT_CATEGORIES[0];
}

export function getEffectiveCategoryGroup(
  category: ProductCategory,
  shopType: ShopType
): CategoryGroup {
  if (shopType === 'mall' && category.mallGroup) {
    return category.mallGroup;
  }
  return category.group;
}

export function getShopGroupDisplayLabel(
  category: ProductCategory,
  shopType: ShopType
): string {
  const grp = getEffectiveCategoryGroup(category, shopType);
  if (shopType === 'mall') {
    return `${category.mallTierLabel} (Kat. ${grp})`;
  }
  const shopShort = shopType === 'star' ? 'Star/Star+' : 'Non-Star';
  return `Kategori ${grp} · ${shopShort}`;
}

/**
 * Automatically detects the most accurate Shopee product category,
 * package size, and shop-type-coupled tariff from a product name / SKU.
 */
export function detectCategoryFromProductName(
  productName: string,
  shopType: ShopType,
  fallbackCategoryId?: string
): AutoDetectResult {
  const normalized = productName.trim().toLowerCase();

  let bestCategory: ProductCategory | null = null;
  let bestScore = 0;
  let bestKeyword: string | null = null;

  if (normalized.length >= 2) {
    // Tokenize words for boundary-aware matching
    const words = normalized.split(/[\s\-_/.,()]+/).filter(Boolean);

    for (const cat of PRODUCT_CATEGORIES) {
      let score = 0;
      let matchedKw: string | null = null;
      let longestKwLen = 0;

      for (const kw of cat.keywords) {
        const kwLower = kw.toLowerCase();
        // Exact phrase match inside text
        if (normalized.includes(kwLower)) {
          // Prefer multi-word or exact token boundary matches
          const isBoundary =
            words.includes(kwLower) ||
            new RegExp(`(^|[^a-z0-9])${kwLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`).test(
              normalized
            );
          const kwScore = (isBoundary ? 12 : 5) + kwLower.length * 0.6;
          if (kwScore > score) {
            score = kwScore;
            if (kwLower.length >= longestKwLen) {
              longestKwLen = kwLower.length;
              matchedKw = kw;
            }
          }
        }
      }

      // Bonus check against category name words
      if (score === 0) {
        const catWords = cat.name
          .toLowerCase()
          .split(/[\s,&()/-]+/)
          .filter((w) => w.length >= 4);
        for (const cw of catWords) {
          if (words.includes(cw)) {
            score = 8;
            matchedKw = cw;
            break;
          }
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestCategory = cat;
        bestKeyword = matchedKw;
      }
    }
  }

  const resolvedCategory =
    bestCategory ??
    getCategoryById(fallbackCategoryId ?? PRODUCT_CATEGORIES[0].id);

  // Detect special package size automatically
  const matchesSpecialSize = SPECIAL_SIZE_KEYWORDS.some((sk) =>
    normalized.includes(sk)
  );
  const detectedSize: ProductSizeType = matchesSpecialSize
    ? 'special'
    : resolvedCategory.defaultSize;

  return {
    matched: bestCategory !== null,
    category: resolvedCategory,
    detectedSize,
    matchedKeyword: bestKeyword,
    confidence:
      bestScore >= 14 ? 'high' : bestScore > 0 ? 'medium' : 'fallback',
    shopGroupLabel: getShopGroupDisplayLabel(resolvedCategory, shopType),
    adminRate: resolvedCategory.adminRate[shopType],
    goxRate: resolvedCategory.goxRate[detectedSize][shopType],
  };
}
