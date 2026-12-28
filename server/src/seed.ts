export type MaterialCategory = 'iron' | 'zinc' | 'steel';
export type PriceUnit = 'kg' | 'ton' | 'piece' | 'meter';
export type AvailabilityStatus = 'in_stock' | 'out_of_stock' | 'made_to_order' | 'discontinued';

export interface CategoryRecord {
  id: MaterialCategory;
  name: string;
  tagline: string;
  description: string;
  image: string;
  subTypes: string[];
  gradeExamples: string[];
  applications: string[];
  pricePerKg: number;
}

export interface ProductRecord {
  id: string;
  slug: string;
  name: string;
  category: MaterialCategory;
  subType: string;
  description: string;
  grade: string;
  availableSizes: string[];
  thickness: string;
  weight: string;
  pricePerUnit: number;
  unit: PriceUnit;
  stock: number;
  inStock: boolean;
  active: boolean;
  availabilityStatus: AvailabilityStatus;
  featured: boolean;
  images: string[];
  specifications: Record<string, string>;
  minOrderQty: number;
  createdAt: string;
  updatedAt: string;
}

export interface GalleryModelRecord {
  id: string;
  category: MaterialCategory;
  label: string;
  imageUrl: string;
  isDefault?: boolean;
  createdAt: number;
}

export const SEED_CATEGORIES: CategoryRecord[] = [
  {
    id: 'iron',
    name: 'Iron Materials',
    tagline: 'Structural & Foundry Grade',
    description:
      'High-strength iron rods, sheets, bars, seamless pipes, heavy plates, cast iron billets, and structural angles engineered for civil and mechanical load bearing.',
    image: '/images/cat-iron.jpg',
    subTypes: [
      'Iron Rods',
      'Iron Sheets',
      'Iron Bars',
      'Iron Pipes',
      'Iron Plates',
      'Cast Iron',
      'Iron Angles',
    ],
    gradeExamples: ['Fe 500D', 'Fe 550', 'EN200', 'FG 260', 'IS 2062 E250'],
    applications: ['Reinforced Concrete', 'Foundry Casting', 'Heavy Machinery', 'Industrial Framing'],
    pricePerKg: 68,
  },
  {
    id: 'zinc',
    name: 'Zinc Materials',
    tagline: 'SHG 99.995% Purity & Galvanized',
    description:
      'Corrosion-resistant zinc sheets, special high-grade ingots, plates, rolled coils, anode bars, and spangled galvanized zinc sheets for cladding, roofing, and protection.',
    image: '/images/cat-zinc.jpg',
    subTypes: [
      'Zinc Sheets',
      'Zinc Ingots',
      'Zinc Plates',
      'Zinc Coils',
      'Zinc Bars',
      'Galvanized Zinc Sheets',
    ],
    gradeExamples: ['SHG 99.995%', 'HG 99.95%', 'Zamak 3', 'EN 988', 'Z275 GI'],
    applications: ['Hot-Dip Galvanizing', 'Die Casting', 'Architectural Roofing', 'Cathodic Protection'],
    pricePerKg: 295,
  },
  {
    id: 'steel',
    name: 'Steel Materials',
    tagline: 'Stainless, Mild & Structural',
    description:
      'Precision stainless steel, mild steel, ribbed rods, cold-rolled sheets, Schedule 40/80 pipes, boiler plates, structural angles, and ISMC steel channels.',
    image: '/images/cat-steel.jpg',
    subTypes: [
      'Stainless Steel',
      'Mild Steel',
      'Steel Rods',
      'Steel Sheets',
      'Steel Pipes',
      'Steel Plates',
      'Steel Angles',
      'Steel Channels',
    ],
    gradeExamples: ['SS 304', 'SS 316L', 'AISI 1018', 'ASTM A36', 'ISMC 150'],
    applications: ['Bridges & Towers', 'Chemical Vessels', 'Pipelines', 'Automotive Fabrication'],
    pricePerKg: 255,
  },
];

export const DEFAULT_GALLERY_MODELS: GalleryModelRecord[] = [
  { id: 's1', category: 'iron', label: 'S1', imageUrl: '/images/models/s1.avif', isDefault: true, createdAt: 1 },
  { id: 's2', category: 'iron', label: 'S2', imageUrl: '/images/models/s2.jpg', isDefault: true, createdAt: 2 },
  { id: 's3', category: 'iron', label: 'S3', imageUrl: '/images/models/s3.jpg', isDefault: true, createdAt: 3 },
  { id: 's4', category: 'iron', label: 'S4', imageUrl: '/images/models/s4.jpg', isDefault: true, createdAt: 4 },
  { id: 's5', category: 'iron', label: 'S5', imageUrl: '/images/models/s5.jpg', isDefault: true, createdAt: 5 },
  { id: 'z1', category: 'zinc', label: 'Z1', imageUrl: '/images/models/z1.jpg', isDefault: true, createdAt: 6 },
  { id: 'z2', category: 'zinc', label: 'Z2', imageUrl: '/images/models/z2.jpg', isDefault: true, createdAt: 7 },
  { id: 'z3', category: 'zinc', label: 'Z3', imageUrl: '/images/models/z3.jpg', isDefault: true, createdAt: 8 },
  { id: 'z4', category: 'zinc', label: 'Z4', imageUrl: '/images/models/z4.jpg', isDefault: true, createdAt: 9 },
  { id: 'z5', category: 'zinc', label: 'Z5', imageUrl: '/images/models/z5.jpg', isDefault: true, createdAt: 10 },
  { id: 'st1', category: 'steel', label: 'ST1', imageUrl: '/images/models/st1.jpg', isDefault: true, createdAt: 11 },
  { id: 'st2', category: 'steel', label: 'ST2', imageUrl: '/images/models/st2.jpg', isDefault: true, createdAt: 12 },
  { id: 'st3', category: 'steel', label: 'ST3', imageUrl: '/images/models/st3.jpg', isDefault: true, createdAt: 13 },
  { id: 'st4', category: 'steel', label: 'ST4', imageUrl: '/images/models/st4.jpg', isDefault: true, createdAt: 14 },
  { id: 'st5', category: 'steel', label: 'ST5', imageUrl: '/images/models/st5.jpg', isDefault: true, createdAt: 15 },
];

export function buildSeedProducts(): ProductRecord[] {
  const now = new Date().toISOString();
  const base: Array<Omit<ProductRecord, 'active' | 'availabilityStatus' | 'createdAt' | 'updatedAt'>> = [
    {
      id: 'iron-rods-fe500d',
      slug: 'iron-rods-fe500d',
      name: 'TMT Ribbed Iron Rods',
      category: 'iron',
      subType: 'Iron Rods',
      description: 'Thermo-mechanically treated high-ductility iron rods designed for reinforced concrete structures.',
      grade: 'Fe 500D',
      availableSizes: ['8 mm x 12 m', '10 mm x 12 m', '12 mm x 12 m', '16 mm x 12 m'],
      thickness: '8 mm – 32 mm dia',
      weight: '0.395 – 6.31 kg/m',
      pricePerUnit: 68,
      unit: 'kg',
      stock: 18500,
      inStock: true,
      featured: true,
      images: ['/images/prod-rods.jpg', '/images/cat-iron.jpg'],
      specifications: { Standard: 'IS 1786:2008', 'Yield Strength': '500 MPa min' },
      minOrderQty: 50,
    },
    {
      id: 'iron-sheets-hr',
      slug: 'iron-sheets-hot-rolled',
      name: 'Hot-Rolled Iron Sheets',
      category: 'iron',
      subType: 'Iron Sheets',
      description: 'Flat hot-rolled commercial iron sheets offering uniform surface finish and reliable weldability.',
      grade: 'IS 2062 E250',
      availableSizes: ['4 ft x 8 ft', '4 ft x 10 ft'],
      thickness: '1.2 mm – 6.0 mm',
      weight: '28.5 – 142 kg/sheet',
      pricePerUnit: 74,
      unit: 'kg',
      stock: 9200,
      inStock: true,
      featured: false,
      images: ['/images/prod-sheets.jpg', '/images/cat-iron.jpg'],
      specifications: { Standard: 'IS 1079 / IS 2062', Process: 'Hot Rolled' },
      minOrderQty: 25,
    },
    {
      id: 'iron-pipes-seamless',
      slug: 'iron-pipes-seamless',
      name: 'Black Iron Pipes',
      category: 'iron',
      subType: 'Iron Pipes',
      description: 'Heavy-duty welded black iron pipes suitable for structural frames, gates, and industrial piping.',
      grade: 'IS 1239',
      availableSizes: ['1 inch x 6 m', '2 inch x 6 m', '3 inch x 6 m'],
      thickness: '2.0 mm – 4.5 mm',
      weight: '12 – 42 kg/pipe',
      pricePerUnit: 82,
      unit: 'kg',
      stock: 6400,
      inStock: true,
      featured: false,
      images: ['/images/prod-pipes.jpg', '/images/cat-iron.jpg'],
      specifications: { Standard: 'IS 1239 Part 1', Finish: 'Black Oiled' },
      minOrderQty: 20,
    },
    {
      id: 'zinc-ingots-shg',
      slug: 'zinc-ingots-shg',
      name: 'SHG Pure Zinc Ingots',
      category: 'zinc',
      subType: 'Zinc Ingots',
      description: 'Special High Grade 99.995% pure zinc ingots ideal for hot-dip galvanizing and die casting.',
      grade: 'SHG 99.995%',
      availableSizes: ['25 kg Ingot'],
      thickness: 'Standard Block',
      weight: '25 kg/ingot',
      pricePerUnit: 295,
      unit: 'kg',
      stock: 4800,
      inStock: true,
      featured: true,
      images: ['/images/prod-zinc-ingots.jpg', '/images/cat-zinc.jpg'],
      specifications: { Purity: '99.995% min', Standard: 'ASTM B6' },
      minOrderQty: 25,
    },
    {
      id: 'zinc-coils-gi',
      slug: 'galvanized-zinc-coils',
      name: 'Galvanized Zinc Coils',
      category: 'zinc',
      subType: 'Zinc Coils',
      description: 'Corrosion-resistant galvanized zinc coils for roofing, HVAC ducting, and fabrication.',
      grade: 'Z275 GI',
      availableSizes: ['1000 mm width', '1220 mm width'],
      thickness: '0.4 mm – 1.6 mm',
      weight: '2 – 5 ton/coil',
      pricePerUnit: 96,
      unit: 'kg',
      stock: 7200,
      inStock: true,
      featured: true,
      images: ['/images/prod-zinc-coils.jpg', '/images/cat-zinc.jpg'],
      specifications: { Coating: '275 g/m²', Standard: 'IS 277' },
      minOrderQty: 50,
    },
    {
      id: 'steel-ss304-sheets',
      slug: 'stainless-steel-304-sheets',
      name: 'Stainless Steel 304 Sheets',
      category: 'steel',
      subType: 'Stainless Steel',
      description: 'Premium austenitic SS 304 sheets with superior corrosion resistance and clean 2B matte finish.',
      grade: 'SS 304',
      availableSizes: ['4 ft x 8 ft', '5 ft x 10 ft'],
      thickness: '0.8 mm – 6.0 mm',
      weight: '19 – 140 kg/sheet',
      pricePerUnit: 255,
      unit: 'kg',
      stock: 5600,
      inStock: true,
      featured: true,
      images: ['/images/prod-stainless.jpg', '/images/cat-steel.jpg'],
      specifications: { Standard: 'ASTM A240', Finish: '2B Matte' },
      minOrderQty: 10,
    },
    {
      id: 'steel-angles-ms',
      slug: 'mild-steel-angles',
      name: 'Mild Steel Structural Angles',
      category: 'steel',
      subType: 'Steel Angles',
      description: 'Hot-rolled equal and unequal mild steel angles for gates, trusses, frames, and fabrication.',
      grade: 'IS 2062 E250',
      availableSizes: ['40x40x5 mm', '50x50x6 mm', '65x65x6 mm'],
      thickness: '5 mm – 10 mm',
      weight: '3.0 – 9.6 kg/m',
      pricePerUnit: 79,
      unit: 'kg',
      stock: 11200,
      inStock: true,
      featured: true,
      images: ['/images/prod-angles.jpg', '/images/cat-steel.jpg'],
      specifications: { Standard: 'IS 808 / IS 2062', Weldability: 'Excellent' },
      minOrderQty: 25,
    },
  ];

  return base.map((item) => ({
    ...item,
    active: true,
    availabilityStatus: item.stock > 0 ? 'in_stock' : 'out_of_stock',
    createdAt: now,
    updatedAt: now,
  }));
}
