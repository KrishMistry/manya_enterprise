import {
  CompanyInfo,
  ServiceItem,
  ClientReference,
  IndustryItem,
  ValueItem,
  GalleryMediaItem,
} from '../types';

export const COMPANY_DETAILS: CompanyInfo = {
  name: 'MANYA ENTERPRISE',
  website: 'www.manyaenterprise.in',
  tagline: 'Industrial ETP & Environmental Solutions',
  subheading:
    'Effluent treatment plant setup, industrial treatment chemicals, Bectofine bio-culture, chlorination systems, air diffuser systems, and facility operations manpower.',
  contactPerson: 'Nipul Mistry',
  gstin: '24BDKPM8520M1Z6',
  phones: [
    { display: '+91 9998378352', raw: '+919998378352', label: 'Primary / WhatsApp' },
    { display: '+91 8490818651', raw: '+918490818651', label: 'Secondary' },
  ],
  email: 'manyaenterprise2011@gmail.com',
  salesEmail: 'sales@manyaenterprise.in',
  salesEmails: ['sales@manyaenterprise.in', 'manyaenterprise2011@gmail.com'],
  whatsappNumber: '919998378352',
  location: {
    village: 'AT & PO. Umaraya',
    taluka: 'Ta. Padra',
    district: 'Dist. Vadodara',
    state: 'Gujarat',
    pin: '391440',
    country: 'India',
    fullAddress: 'AT & PO. Umaraya, Ta. Padra, Dist. Vadodara, Gujarat - 391440, India',
    mapQueryUrl:
      'https://www.google.com/maps/search/?api=1&query=Umaraya,+Padra,+Vadodara,+Gujarat+391440,+India',
    mapEmbedUrl:
      'https://maps.google.com/maps?q=Umaraya,+Padra,+Vadodara,+Gujarat+391440,+India&t=&z=13&ie=UTF8&iwloc=&output=embed',
  },
};

export const SERVICES_DATA: ServiceItem[] = [
  {
    id: 'etp-plant-setup',
    number: '01',
    title: 'ETP Plant Setup',
    category: 'Engineering & Installation',
    shortDescription:
      'Turnkey and modular Effluent Treatment Plant setup engineered to industrial wastewater discharge standards.',
    fullDescription:
      'Manya Enterprise provides turnkey and modular Effluent Treatment Plant (ETP) setup services for industrial manufacturing facilities. We execute primary, secondary, and tertiary treatment configurations, civil and mechanical piping integration, and commissioning support to stabilize discharge parameters.',
    features: [
      'Plant capacity and layout planning based on effluent profile',
      'Primary, secondary, and tertiary treatment process configuration',
      'Civil, mechanical, and piping assembly coordination',
      'Commissioning, trial runs, and discharge parameter stabilization',
    ],
    applications: 'Chemical units, dyestuff plants, dairy facilities, manufacturing estates',
    inquiryServiceValue: 'ETP Plant Setup',
    image: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.36.28_991e0087.jpeg',
  },
  {
    id: 'etp-chemical-supply',
    number: '02',
    title: 'ETP Chemical Supply',
    category: 'Treatment Chemicals',
    shortDescription:
      'Reliable supply of coagulants, flocculants, neutralizing agents, and specialty wastewater treatment chemicals.',
    fullDescription:
      'We maintain dependable bulk and scheduled supply of industrial treatment chemicals required for steady ETP operation. From coagulation and flocculation chemicals to pH correction and color removal agents, our products support consistent settling performance.',
    features: [
      'Alum, PAC (Poly Aluminium Chloride), and inorganic coagulants',
      'Polyelectrolytes (anionic, cationic, and non-ionic flocculants)',
      'Lime, caustic soda, and acid neutralization chemicals',
      'De-foaming agents and specialty oxidizing formulations',
    ],
    applications: 'Primary settling, clariflocculation, sludge dewatering, pH neutralization',
    inquiryServiceValue: 'ETP Chemical Supply',
    image: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.31.33_09aba1b1.jpeg',
  },
  {
    id: 'chlorination-plant-supply',
    number: '03',
    title: 'Chlorination Plant Supply',
    category: 'Disinfection Systems',
    shortDescription:
      'Gas and liquid chlorination assemblies, dosing pumps, injectors, and corrosion-resistant piping hardware.',
    fullDescription:
      'Manya Enterprise supplies complete chlorination plant assemblies, gas chlorinators, electro-chlorination units, and automated chemical dosing hardware engineered for industrial treated water disinfection, cooling water conditioning, and biological control.',
    features: [
      'Gas chlorination and chemical dosing skid assemblies',
      'Sodium hypochlorite dosing pumps and feed lines',
      'PP/PTFE flanged ejectors, rotameters, and vacuum regulators',
      'Safety valves and process instrumentation hardware',
    ],
    applications: 'Treated effluent disinfection, cooling towers, utility water lines',
    inquiryServiceValue: 'Chlorination Plant',
    image: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.32.53__1__3bd0edda.jpeg',
  },
  {
    id: 'air-diffuser-system',
    number: '04',
    title: 'Air Diffuser System',
    category: 'Aeration Technology',
    shortDescription:
      'Fine bubble and coarse bubble diffuser grids with weighted anchor assemblies for aerobic aeration basins.',
    fullDescription:
      'Our air diffuser systems deliver uniform bubble distribution and high oxygen transfer efficiency in biological aeration basins. We supply tubular, disc, and strip diffusers constructed with durable EPDM and silicone membranes suited for demanding industrial effluents.',
    features: [
      'Fine bubble disc and tubular membrane diffusers',
      'Coarse bubble diffusers for equalization and mixing tanks',
      'Corrosion-resistant UPVC and SS header grid assemblies',
      'Weighted concrete anchor blocks for submerged stability',
    ],
    applications: 'Aerobic aeration basins, equalization tanks, biological reactors',
    inquiryServiceValue: 'Air Diffuser System',
    image: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.36.28_991e0087.jpeg',
  },
  {
    id: 'bectofine-bio-culture',
    number: '05',
    title: 'Bectofine Bio-Culture',
    category: 'Biological Treatment',
    shortDescription:
      'High-potency bacterial bio-culture for accelerated COD/BOD reduction, MLSS buildup, and odor control.',
    fullDescription:
      'Bectofine bio-culture is a synergistically blended formulation of non-pathogenic aerobic and facultative bacterial strains tailored for industrial ETPs and sewage treatment systems. It accelerates organic matter digestion, builds active MLSS, controls foul odors, and helps plants recover after hydraulic or chemical shock loads.',
    features: [
      'Bacterial consortia formulated for COD and BOD reduction',
      'Accelerated MLSS cultivation inside aeration basins',
      'Reduction of foul odors, mercaptans, and hydrogen sulfide (H2S)',
      'Faster biological recovery following shock load upsets',
    ],
    applications: 'Chemical, pharmaceutical, dairy, textile, and dye effluent plants',
    inquiryServiceValue: 'Bectofine',
    image: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.36.29_919df154.jpeg',
  },
  {
    id: 'labor-supply',
    number: '06',
    title: 'Labor Supply',
    category: 'Operations & Manpower',
    shortDescription:
      'Trained plant operators, shift technicians, and maintenance manpower for continuous ETP operations.',
    fullDescription:
      'We deploy safety-conscious, experienced industrial manpower for round-the-clock ETP operation, chemical batch preparation, routine maintenance, and facility support. Flexible deployment covers short-term shutdown projects as well as annual operation contracts.',
    features: [
      'Experienced ETP plant operators and shift technicians',
      'Skilled crew for chemical handling and tank desiltation',
      'Preventive mechanical maintenance and piping support',
      'Flexible staffing for project assignments or annual contracts',
    ],
    applications: 'Continuous industrial ETP operations, maintenance shutdowns, utilities',
    inquiryServiceValue: 'Labor Supply',
    image: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.33.46_67083794.jpeg',
  },
];

export const CLIENTS_DATA: ClientReference[] = [
  { id: 'client-1', number: '01', name: 'Colorband', sector: 'Chemical & Dyestuff Industry' },
  { id: 'client-2', number: '02', name: 'Banas Dairy', sector: 'Dairy & Food Processing Sector' },
  { id: 'client-3', number: '03', name: 'Meghmani Industries', sector: 'Agrochemical & Pigment Manufacturing' },
  { id: 'client-4', number: '04', name: 'Tymk', sector: 'Industrial Manufacturing' },
  { id: 'client-5', number: '05', name: 'Dyne Chemical LLP', sector: 'Specialty Chemical Processing' },
  { id: 'client-6', number: '06', name: 'Praj Industries', sector: 'Process Engineering & Biotechnology' },
  { id: 'client-7', number: '07', name: 'Kiri Industries', sector: 'Dyes & Basic Chemical Manufacturing' },
];

export const INDUSTRIES_DATA: IndustryItem[] = [
  {
    id: 'chemical-dyestuff',
    number: '01',
    name: 'Chemical & Dyestuff Manufacturing',
    description:
      'High-TDS, variable-pH, and color-intensive effluent streams requiring consistent chemical coagulation, dosing precision, and specialized biological culture support.',
    relevantSolutions: ['ETP Chemical Supply', 'Bectofine Bio-Culture', 'Chlorination Plant Supply'],
    clientReferences: ['Colorband', 'Dyne Chemical LLP', 'Kiri Industries'],
  },
  {
    id: 'dairy-food',
    number: '02',
    name: 'Dairy & Food Processing',
    description:
      'Organic-load wastewater demanding dependable aerobic aeration, odor suppression, uniform fine-bubble oxygen transfer, and stable MLSS management.',
    relevantSolutions: ['Air Diffuser System', 'Bectofine Bio-Culture', 'ETP Plant Setup'],
    clientReferences: ['Banas Dairy'],
  },
  {
    id: 'agrochemical-pigments',
    number: '03',
    name: 'Agrochemical & Pigment Plants',
    description:
      'Complex industrial discharge profiles requiring corrosion-resistant dosing ejectors, controlled neutralization chemicals, and continuous shift-level operational manpower.',
    relevantSolutions: ['ETP Plant Setup', 'Chlorination Plant Supply', 'Labor Supply'],
    clientReferences: ['Meghmani Industries'],
  },
  {
    id: 'process-engineering',
    number: '04',
    name: 'Process Engineering & Biotechnology',
    description:
      'Integrated hardware sourcing, piping accessories, diffuser grids, and on-site technical deployment supporting EPC and process-engineering installations.',
    relevantSolutions: ['Air Diffuser System', 'Chlorination Plant Supply', 'ETP Plant Setup'],
    clientReferences: ['Praj Industries'],
  },
  {
    id: 'general-manufacturing',
    number: '05',
    name: 'Industrial & Corporate Manufacturing Facilities',
    description:
      'Day-to-day effluent treatment plant operations, routine chemical replenishment, preventive maintenance staffing, and compliance-focused plant upkeep.',
    relevantSolutions: ['Labor Supply', 'ETP Chemical Supply', 'ETP Plant Setup'],
    clientReferences: ['Tymk'],
  },
];

export const CORE_VALUES: ValueItem[] = [
  {
    id: 'val-1',
    number: '01',
    title: 'Commercial Integrity',
    description:
      'Clear quotations, transparent product specifications, and disciplined coordination from inquiry through dispatch.',
  },
  {
    id: 'val-2',
    number: '02',
    title: 'Quality-Focused Supply',
    description:
      'Industrial-grade treatment chemicals, corrosion-resistant dosing hardware, and reliable mechanical assemblies built for plant duty.',
  },
  {
    id: 'val-3',
    number: '03',
    title: 'Practical Field Support',
    description:
      'Hands-on assistance for aeration grids, chemical dosing, bio-culture commissioning, and continuous facility operation.',
  },
  {
    id: 'val-4',
    number: '04',
    title: 'Environmental Responsibility',
    description:
      'Supporting manufacturing units in maintaining dependable effluent treatment and responsible water discharge practices.',
  },
];

export const FEATURED_SITE_VIDEO = {
  src: './public/assets/aistudio/WhatsApp_Video_2026-12-08_at_22.36.29_f045f759.mp4',
  poster: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.36.28_991e0087.jpeg',
  title: 'Active ETP Aeration Basin',
  category: 'Air Diffuser System',
  description:
    'Live field recording showing fine-bubble aeration distribution across an operating effluent treatment basin.',
};

export const GALLERY_MEDIA_DATA: GalleryMediaItem[] = [
  {
    id: 'aeration-diffuser-grid',
    src: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.36.28_991e0087.jpeg',
    title: 'Fine-Bubble Tubular Air Diffuser Grid',
    category: 'Air Diffuser System',
    detail:
      'Submerged aeration tank diffuser array with concrete anchor blocks and reinforced air feed lines.',
    fit: 'cover',
    inquiryServiceValue: 'Air Diffuser System',
  },
  {
    id: 'effluent-water-samples',
    src: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.31.33_09aba1b1.jpeg',
    title: 'Stage-Wise Effluent Water Samples',
    category: 'ETP Chemical Supply',
    detail:
      'Treated discharge and intermediate ETP process samples collected to review clarity and dosing performance.',
    fit: 'cover',
    inquiryServiceValue: 'ETP Chemical Supply',
  },
  {
    id: 'pp-ejector-array',
    src: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.32.53__1__3bd0edda.jpeg',
    title: 'PP/PTFE Flanged Chlorination Ejector Array',
    category: 'Chlorination Plant',
    detail:
      'Corrosion-resistant flanged chemical ejectors fabricated for industrial chlorination and dosing lines.',
    fit: 'contain',
    inquiryServiceValue: 'Chlorination Plant',
  },
  {
    id: 'flanged-injector-closeup',
    src: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.32.54_72465fe2.jpeg',
    title: 'Flanged Chemical Injector Assembly',
    category: 'Chlorination Plant',
    detail:
      'Machined polymer venturi body engineered for chemical resistance and tight flange sealing.',
    fit: 'contain',
    inquiryServiceValue: 'Chlorination Plant',
  },
  {
    id: 'metallic-ejector-riser',
    src: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.32.53__2__bd264eba.jpeg',
    title: 'Metallic Ejector & Riser Unit',
    category: 'ETP Plant Setup',
    detail:
      'Industrial metal-body riser and mixing assembly designed for continuous plant duty.',
    fit: 'contain',
    inquiryServiceValue: 'ETP Plant Setup',
  },
  {
    id: 'framed-venturi-assembly',
    src: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.32.53_1e62ddbc.jpeg',
    title: 'Mounted Venturi Ejector with Flange Frame',
    category: 'Chlorination Plant',
    detail:
      'Steel mounting frame with nozzle spindle built for automated chemical dosing installations.',
    fit: 'contain',
    inquiryServiceValue: 'Chlorination Plant',
  },
  {
    id: 'dosing-ejector-manifold',
    src: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.32.54__1__06800640.jpeg',
    title: 'Chemical Dosing Ejector with Feed Manifold',
    category: 'ETP Chemical Supply',
    detail:
      'Complete flanged dosing unit paired with heavy-duty UPVC suction and discharge piping.',
    fit: 'contain',
    inquiryServiceValue: 'ETP Chemical Supply',
  },
  {
    id: 'diffuser-anchor-block',
    src: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.33.46_67083794.jpeg',
    title: 'Weighted Concrete Diffuser Anchor Block',
    category: 'Air Diffuser System',
    detail:
      'Ballast anchor block with brass/GI manifold fitting for submerged aeration diffuser stability.',
    fit: 'cover',
    inquiryServiceValue: 'Air Diffuser System',
  },
  {
    id: 'sludge-settling-sample',
    src: './public/assets/aistudio/WhatsApp_Image_2026-12-08_at_22.36.29_919df154.jpeg',
    title: 'On-Site Sludge Settling Test',
    category: 'Bectofine Bio-Culture',
    detail:
      'Biological floc settling sample taken at the effluent basin during routine aeration review.',
    fit: 'cover',
    inquiryServiceValue: 'Bectofine',
  },
];

export const URGENCY_OPTIONS = [
  'Standard (Within 24–48 Hours)',
  'Urgent (Within 24 Hours)',
  'Immediate Plant Breakdown Support',
  'Planned Project / Annual Contract',
];
