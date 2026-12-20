// Baza pitanja za CPC & Koda 95 aplikaciju.
// Kasnije ovde samo dodaješ nova pitanja i klikneš Commit changes.

export const CATEGORIES = [
  { id: 'vozila', name: '1. Vozila i tehnika' },
  { id: 'prevoz_robe', name: '2. Prevoz robe' },
  { id: 'tahografi', name: '3. Tahografi i radno vreme' },
  { id: 'radni_odnosi', name: '4. Radni odnosi i sigurnost' },
  { id: 'kriminal', name: '5. Kriminal i migracije' },
  { id: 'bezbednost', name: '6. Bezbednost i osiguranje' },
  { id: 'koda95', name: '7. Koda 95 pravila' },
  { id: 'studije', name: '8. Studije slučaja' },
];

export const QUESTIONS_DB = [
  {
    id: 'v1',
    category: 'vozila',
    q: 'U kojem rasponu broja obrtaja motora (zelena zona) je najekonomičnije voziti savremeni teretni kamion?',
    options: ['Između 1100 i 1500 o/min', 'Između 2000 i 2500 o/min', 'Uvek na maksimalnom broju obrtaja'],
    correct: 0,
    exp: 'U zelenom polju motor ostvaruje najveći obrtni moment uz najmanju potrošnju goriva.',
  },
  {
    id: 't1',
    category: 'tahografi',
    q: 'Koliko iznosi maksimalno neprekidno vreme vožnje pre obavezne pauze od 45 minuta?',
    options: ['4 sata i 30 minuta', '5 sati', '3 sata i 30 minuta'],
    correct: 0,
    exp: 'Nakon 4,5 sata vožnje vozač mora napraviti pauzu od najmanje 45 minuta (ili 15 + 30 min).',
  },
  {
    id: 'r1',
    category: 'prevoz_robe',
    q: 'Šta je CMR tovarni list?',
    options: ['Međunarodni ugovor o drumskom prevozu robe', 'Carinska garancija za tranzit robe', 'Dozvola za prevoz opasnih materija'],
    correct: 0,
    exp: 'CMR potvrđuje ugovor o prevozu, prijem robe i odgovornost prevoznika.',
  },
  {
    id: 'c95_1',
    category: 'koda95',
    q: 'Koliko sati periodične obuke je potrebno za obnovu Kode 95 svakih 5 godina?',
    options: ['35 sati (5 modula po 7 sati)', '15 sati', '70 sati'],
    correct: 0,
    exp: 'Za obnovu kvalifikacione kartice potrebno je 35 sati obuke na svakih 5 godina.',
  },
  {
    id: 's1',
    category: 'studije',
    q: '[STUDIJA SLUČAJA] Na dugoj nizbrdici osećate miris paljevine iz točkova. Šta činite?',
    options: [
      'Bezbedno se zaustavite, ostavite motor da radi, ne polivajte diskove vodom i koristite retarder/niži stepen prenosa',
      'Polijte diskove hladnom vodom',
      'Spustite se na leru da se ohlade',
    ],
    correct: 0,
    exp: 'Hladna voda može izazvati pucanje vrelih kočionih diskova ili doboša.',
  },
];
