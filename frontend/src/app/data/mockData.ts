// ─── Categories ───────────────────────────────────────────────────────────────
export const categories = [
  'Electronics',
  'Bags',
  'Books',
  'Accessories',
  'Documents',
  'Clothing',
  'Sports Equipment',
  'Others',
];

// ─── Locations ────────────────────────────────────────────────────────────────
export const locationGroups: { group: string; items: string[] }[] = [
  {
    group: 'Academic & Administrative',
    items: [
      'University Building (UB)',
      'Tech Park',
      'Hi-Tech Block',
      'Basic Engineering Lab (BEL)',
      'CRC Block',
      'MBA Block',
      'Bio-Tech Block',
      'Mechanical Engineering Blocks (A-E)',
      'ES Block (Electrical Science)',
      'Architecture Block (B.Arch)',
      'Dental College Block',
    ],
  },
  {
    group: 'Landmarks & Facilities',
    items: [
      'Dr. T. P. Ganesan Auditorium',
      'SRM Medical College & Hospital',
      'SRM Hotel',
      'Java Canteen',
      'Tech Park Canteen',
      'SRM Entrance Gate',
    ],
  },
  {
    group: "Men's Hostels",
    items: [
      'Sannasi (Blocks IV to VIII)',
      'Adhiyaman',
      'Paari',
      'Kaari',
      'Ori',
      'Pierre Fauchard',
      'Manoranjitham',
      'Mullai',
    ],
  },
  {
    group: "Women's Hostels",
    items: [
      'Meenakshi',
      'Kalpana Chawla',
      'Senbagam',
      'New Ladies Hostel (Blocks A to D)',
      'M. Visvesvaraya (International)',
    ],
  },
];

// Flat list for backward-compatibility (e.g. Search filters)
export const locations = [
  ...locationGroups.flatMap((g) => g.items),
  'Other',
];

// ─── SRM Departments ─────────────────────────────────────────────────────────
export const departments = [
  'Aerospace Engineering',
  'Agricultural Sciences (Agronomy, Entomology, Horticulture, Plant Pathology, Agricultural Economics)',
  'Architecture and Interior Design',
  'Automobile Engineering',
  'Biomedical Engineering',
  'Biotechnology',
  'Business Administration (SRM School of Management)',
  'Chemical Engineering',
  'Chemistry',
  'Civil Engineering',
  'Commerce (General, Accounting & Finance, Corporate Secretaryship)',
  'Computational Intelligence',
  'Computing Technologies (Computer Science and Engineering)',
  'Computer Applications (BCA/MCA)',
  'Data Science and Business Systems',
  'Dental Surgery (SRM Dental College)',
  'Economics',
  'Electrical and Electronics Engineering (EEE)',
  'Electronics and Communication Engineering (ECE)',
  'Electronics and Instrumentation Engineering (EIE)',
  'English and Foreign Languages',
  'Fashion Designing',
  'Food Process Engineering',
  'Genetic Engineering',
  'Journalism and Mass Communication',
  'Law (SRM School of Law)',
  'Mathematics',
  'Mechanical Engineering',
  'Mechatronics Engineering',
  'Medical & Clinical Departments',
  'Networking and Communications',
  'Nursing',
  'Occupational Therapy',
  'Optometry',
  'Pharmacy',
  'Physical Education and Sports Sciences',
  'Physics and Nanotechnology',
  'Physiotherapy',
  'Psychology',
  'Public Health',
  'Visual Communication',
  'Other',
];