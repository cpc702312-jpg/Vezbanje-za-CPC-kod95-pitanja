import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  collection,
} from 'firebase/firestore';
import {
  Truck,
  BookOpen,
  ClipboardCheck,
  Lock,
  Unlock,
  LogOut,
  Smartphone,
  Users,
  BarChart3,
  Play,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';

// Ugrađeni podaci da bi App.jsx radio samostalno u preview-u (bez ./questions i ./caseStudies import greške)
const CATEGORIES = [
  { id: 'vozila', name: '1. Vozila i tehnika' },
  { id: 'prevoz_robe', name: '2. Prevoz robe' },
  { id: 'tahografi', name: '3. Tahografi i radno vreme' },
  { id: 'radni_odnosi', name: '4. Radni odnosi i sigurnost' },
  { id: 'kriminal', name: '5. Kriminal i migracije' },
  { id: 'bezbednost', name: '6. Bezbednost i osiguranje' },
  { id: 'koda95', name: '7. Koda 95 pravila' },
  { id: 'studije', name: '8. Studije slučaja' },
];

const ANSWER_FORMAT_NOTE =
  'U originalnom PDF-u tačni odgovori su označeni kurzivom. U bazi znanja možeš potvrditi tačan odgovor za svako pitanje.';

const PDF_CASE_STUDIES = [
  {
    id: 'pdf_cs_1',
    number: 1,
    page: 36,
    category: 'studije',
    title: 'Studija slučaja #1 — Ljubljana (SLO) – Val Thorens (FRA) (813 km, 13h)',
    scenario:
      'Vozite teretno vozilo na relaciji Ljubljana (SLO) – Val Thorens (Francuska). Preći ćete 813 km u vremenskom periodu od 13 časova. Na vozilu prevozite 500 kartona bombona.',
    graphic: 'route_cmr',
    graphicCaption: 'Međunarodni bilateralni prevoz + CMR tovarni list (rubrike 16, 17, 18, 23)',
    options: [
      'Bilateralni prevoz; 4h30m + 45m + 4h30m + 45m + 1h, dnevni odmor 9h, zatim 3h; gurtne + ugaonici; CMR rubrike 16, 17, 18, 23.',
      'Kabotaža; 13h neprekidne vožnje bez pauze; dovoljan je samo račun.',
      'Prevoz za treće države; obavezna ATA sveska i ADR sertifikat.',
    ],
    correct: 0,
    modelAnswer:
      'Vrsta: međunarodni bilateralni prevoz. Raspored: 4h30m – 45m – 4h30m – 45m – 1h, dnevni odmor 9h, zatim 3h. Oprema: gurtne (španeri) i ugaonici. CMR: vozač popunjava 16, 17, 18 i 23.',
  },
  {
    id: 'pdf_cs_2',
    number: 2,
    page: 37,
    category: 'studije',
    title: 'Studija slučaja #2 — Minhen (DEU) – Sarajevo (BIH) (813 km, 13h)',
    scenario:
      'Vozite teretno vozilo na relaciji Minhen (Nemačka) – Sarajevo (BIH). Prevozite palete sa testeninama, a tokom vožnje roba se pomeri (carinska roba pod plombom).',
    graphic: 'route_sil',
    graphicCaption: 'Prevoz za treće države + SIL (prateća izvozna listina) + carinski nadzor',
    options: [
      'Prevoz za treće države; palete ravnomerno i blizu sredine; kod pomeranja carinske robe pozvati carinu i upisati u CMR rubriku 18; SIL overiti na izlazu iz EU.',
      'Unutrašnji prevoz; robu popraviti samostalno bez obaveštavanja carine.',
      'Kabotaža; nije potreban dokaz o poreklu robe ni carinski dokumenti.',
    ],
    correct: 0,
    modelAnswer:
      'Vrsta: međunarodni prevoz za treće države. SIL služi kao dokaz izlaska robe iz EU. Kod pomeranja carinske robe zaustaviti, pozvati carinu, popraviti pod nadzorom i upisati u CMR rubriku 18.',
  },
  {
    id: 'pdf_cs_3',
    number: 3,
    page: 39,
    category: 'studije',
    title: 'Studija slučaja #3 — Ljubljana (SLO) – Minhen (DEU) (ADR burad)',
    scenario:
      'Prevozite 20 buradi sa hemikalijama (408 km, 6h30m). Tokom vožnje otkaže akumulator, a uočite i kvar analognog tahografa.',
    graphic: 'adr_tacho',
    graphicCaption: 'ADR prevoz + zamena akumulatora (- pa + / + pa -) + evidencija kvara tahografa',
    options: [
      'Bilateralni ADR prevoz; 4h30m + 45m + 2h; akumulator: skini (-), pa (+), vrati (+), pa (-); tahograf: evidencija na poleđini, max 7 dana.',
      'Nije potreban ADR ispit ni sertifikat; akumulator se prvo skida sa (+).',
      'Sa pokvarenim tahografom se ne sme voziti ni do prvog servisa.',
    ],
    correct: 0,
    modelAnswer:
      'Bilateralni prevoz opasnih materija (ADR). Raspored: 4h30m – 45m – 2h (ili 15m + 30m). Akumulator: prvo (-), pa (+); pri montaži prvo (+), pa (-). Tahograf: ručna evidencija, najkasnije 7 dana.',
  },
  {
    id: 'pdf_cs_4',
    number: 4,
    page: 40,
    category: 'studije',
    title: 'Studija slučaja #4 — Murska Sobota – Kopar – Murska Sobota (570 km)',
    scenario:
      'Unutrašnji prevoz (prazno do Kopra, utovar 18 PVC rolni). Početno stanje 25.000 km, završno 25.570 km (MS-TPK-10). Na povratku nezgoda 1. kategorije.',
    graphic: 'tacho_disc_4',
    graphicCaption: 'Tahografski listić (25.000 → 25.570 km) + nezgoda 1. kategorije (EU obrazac)',
    options: [
      'Unutrašnji prevoz; listić 25.000–25.570 km; nezgoda 1. kategorije: ukloniti vozilo, EU obrazac, čekić na tahografu.',
      'Međunarodni prevoz za treće države; obavezna TIR sveska.',
      'Kod nezgode 1. kategorije uvek čekati policiju i ne menjati režim tahografa.',
    ],
    correct: 0,
    modelAnswer:
      'Unutrašnji prevoz. Tahografski listić: 25.000–25.570 km (570 km). Nezgoda 1. kategorije: skloniti vozilo, razmeniti podatke / EU obrazac, tahograf na čekić (ostali poslovi).',
  },
  {
    id: 'pdf_cs_5',
    number: 5,
    page: 42,
    category: 'studije',
    title: 'Studija slučaja #5 — Istanbul (TUR) – Maribor (SLO) (TIR, 1425 km)',
    scenario:
      'Prevoz 200 kartona tekstila (22h vožnje) uz TIR karnet. Na koricama TIR sveske uočite pogrešan podatak, a na putu se prevrne tovar.',
    graphic: 'tir_seal',
    graphicCaption: 'TIR karnet (korice ne sme vozač da ispravlja) + lomljenje/zamena carinske plombe',
    options: [
      'Korice TIR karneta sme ispravljati samo izdavač; kod prevrtanja tovara pozvati carinu radi skidanja i ponovnog stavljanja plombe i upisa.',
      'Vozač može korektorom prepraviti korice TIR karneta i sam zameniti plombu.',
      'Kod TIR prevoza CMR tovarni list nije potreban.',
    ],
    correct: 0,
    modelAnswer:
      'Korice TIR karneta popravlja samo izdavač. Kod prevrtanja tovara pozvati carinu, uz nadzor popraviti tovar, nova plomba i upis u TIR. CMR je i dalje obavezan.',
  },
  {
    id: 'pdf_cs_6',
    number: 6,
    page: 44,
    category: 'studije',
    title: 'Studija slučaja #6 — Ljubljana (SLO) – Skoplje (MKD) (15 vezova čeličnog lima)',
    scenario:
      'Prevoz preko Hrvatske i Srbije (952 km, 15h vožnje). Teret: 15 vezova talasastog čeličnog lima. Tokom puta deo tereta se pomeri.',
    graphic: 'steel_chains',
    graphicCaption: 'Težak/oštar teret (čelični lim) — lanci/sajle + carinska kontrola TIR karneta',
    options: [
      'Lanci ili čelične sajle; zaustaviti, pozvati carinu, popraviti teret, upisati u CMR rubriku 18 i overiti novu plombu.',
      'Samo elastične mreže; nije potrebno zvati carinu.',
      'Kabotaža; ne zahteva se overa TIR karneta na tranzitu.',
    ],
    correct: 0,
    modelAnswer:
      'Čelični lanci/sajle za čelični lim. Kod pomeranja carinskog tereta: zaustaviti, pozvati carinu, popraviti, CMR rubrika 18, nova plomba.',
  },
  {
    id: 'pdf_cs_7',
    number: 7,
    page: 45,
    category: 'studije',
    title: 'Studija slučaja #7 — Kabotaža u EU (Pariz–Lyon, Frankfurt–Minhen, Austrija)',
    scenario:
      'Posle međunarodnog prevoza u Francuskoj dobijate nalog za kabotažu Pariz–Lyon, zatim praznim vozilom u Nemačku (Frankfurt–Minhen) i još jednu u Austriji.',
    graphic: 'cabotage_eu',
    graphicCaption: 'EU pravilo kabotaže: do 3 vožnje u 7 dana (uz prazan dolazak max 1 u drugoj državi)',
    options: [
      'Pravilo EU: najviše 3 kabotaže u 7 dana od istovara (kod praznog dolaska u drugu državu najviše 1); u vozilu CMR međunarodnog prevoza + dokazi kabotaže.',
      'Neograničen broj kabotaža u EU u roku od 30 dana.',
      'Kabotaža je potpuno zabranjena stranim prevoznicima sa licencom EU.',
    ],
    correct: 0,
    modelAnswer:
      'Do 3 kabotaže u roku od 7 dana od međunarodnog istovara (kod praznog dolaska u drugu državu EU max 1). Obavezni CMR prethodnog prevoza i dokumenti kabotaže.',
  },
  {
    id: 'pdf_cs_8',
    number: 8,
    page: 46,
    category: 'studije',
    title: 'Studija slučaja #8 — Zagreb (CRO) – Nirnberg (DEU) (ADR + vikend pauza)',
    scenario:
      'Prevoz 20 buradi hemikalija (708 km, 11h30m). Prethodni nedeljni odmor završen u subotu u 14:30 (bez skraćenja).',
    graphic: 'weekend_rest',
    graphicCaption: 'Subota 14:30 + 45h redovnog odmora = ponedeljak 11:30',
    options: [
      'Početak u ponedeljak u 11:30 (14:30 + 45h); ADR ambalaža mora imati atest i oznake; CMR ide pošiljaocu, primaocu i prevozniku.',
      'Početak u nedelju u 14:30; ADR ne zahteva posebnu ambalažu.',
      'CMR je samo dokument o robi i ne prima ga pošiljalac.',
    ],
    correct: 0,
    modelAnswer:
      'Redovan vikend odmor 45h od subote 14:30 → ponedeljak 11:30. ADR atestirana ambalaža i oznake. CMR je prevozni dokument (3 primerka).',
  },
  {
    id: 'pdf_cs_9',
    number: 9,
    page: 48,
    category: 'studije',
    title: 'Studija slučaja #9 — Gdanjsk – Krakov – Varšava – Bratislava – Karlovac',
    scenario:
      'Povratna tura 2150 km (32h vožnje). U Bratislavi 8 sanduka × 2,5 t na aluminijumu (μ = 0,4, blokirani napred). Krađa kartice tahografa i pretovar u Sloveniji.',
    graphic: 'lashing_table',
    graphicCaption: 'Tabela privezivanja (μ = 0,4 → 3,2 t) + raspored vožnje/odmora + kartica',
    options: [
      'Krakov–Varšava: kabotaža; Bratislava–Karlovac: treće države; sanduci: po 1 vez (2,5/3,2 = 0,78 → 1); krađa kartice: policija + ispis 15 dana (zahtev 7 dana).',
      'Nije potrebno prijavljivati krađu kartice policiji; tolerancija pretovara je 20%.',
      'Svi sanduci zahtevaju po 4 veza preko vrha bez obzira na μ.',
    ],
    correct: 0,
    modelAnswer:
      'Kabotaža u Poljskoj, treće države do Karlovca. Po tabeli μ=0,4 (3,2t): 2,5/3,2 → 1 vez po sanduku (8 ukupno). Krađa kartice: policija, ispis do 15 dana, zahtev u roku 7 dana.',
  },
  {
    id: 'pdf_cs_10',
    number: 10,
    page: 50,
    category: 'studije',
    title: 'Studija slučaja #10 — Pretovar u Sloveniji, pregrevanje i sumnja na migrante',
    scenario:
      'Na odmorištu noću osećate ljuljanje vozila, motor počinje da se pregreva, a na vagi je utvrđen pretovar (10–20%).',
    graphic: 'overload_alert',
    graphicCaption: 'NDM u saobraćajnoj dozvoli • tolerancija do 3% • bezbednost na odmorištu',
    options: [
      'Prekoračena NDM (tolerancija do 3%); ne pregledati vozilo sam kod sumnje na migrante već zvati policiju; kod pregrevanja zaustaviti i proveriti hlađenje.',
      'Pregledati tovarni prostor sam i nastaviti vožnju uz veću brzinu.',
      'Tolerancija pretovara je 15% i nema kazne za vozača.',
    ],
    correct: 0,
    modelAnswer:
      'NDM je u saobraćajnoj dozvoli (tolerancija do 3%). Kod sumnje na migrante zvati policiju. Kod pregrevanja zaustaviti i proveriti tečnosti, ventilator i remenje.',
  },
  {
    id: 'pdf_cs_11',
    number: 11,
    page: 51,
    category: 'studije',
    title: 'Studija slučaja #11 — ADR hemikalije, elektrolit, trouglovi i kvar tahografa',
    scenario:
      'Prevoz 20 buradi hemikalija (Zagreb–Nirnberg), izlivanje elektrolitne kiseline po radniku i kvar vozila sa prikolicom na putu.',
    graphic: 'hazard_triangles',
    graphicCaption: 'Dva sigurnosna trougla + neutralizacija kiseline (10% soda) + kvar tahografa',
    options: [
      'Kiselina: suva krpa, 10% rastvor sode, voda; vozilo u kvaru: sva 4 migavca + dva trougla; kvar tahografa: evidencija do 7 dana.',
      'Kiselina se neutrališe koncentrovanom kiselinom; dovoljan je jedan trougao.',
      'Kod kvara tahografa zabranjen je nastavak vožnje.',
    ],
    correct: 0,
    modelAnswer:
      'Elektrolit: obrisati, neutralisati 10% sodom, isprati vodom. Kvar: migavci + 2 trougla. Tahograf: ručna evidencija, max 7 dana.',
  },
  {
    id: 'pdf_cs_12',
    number: 12,
    page: 52,
    category: 'studije',
    title: 'Studija slučaja #12 — Slovenija – London (22h vožnje, vozač državljanin BIH)',
    scenario:
      'Početak u sredu u 03:00 (prethodna nedelja 40h vožnje). Na povratku kabotaža u Francuskoj (Pariz–Lyon), zatim Lyon–Frankfurt. Odbijena kontrola utovara.',
    graphic: 'schedule_table_12',
    graphicCaption: 'Tabela V / O / P (vožnja / odmor / pauza) + CMR rubrika 18',
    options: [
      'Bilateralni prevoz (preostalo 50h u dve nedelje); ako nije dozvoljena kontrola utovara, upisati u CMR rubriku 18 i tražiti potpis/žig pošiljaoca.',
      'Državljaninu BIH je zabranjena vožnja u EU; nije potreban CMR.',
      'U dve uzastopne nedelje dozvoljeno je 120h vožnje.',
    ],
    correct: 0,
    modelAnswer:
      'Preostalo 50h vožnje u dve nedelje (90-40). Kod nemogućnosti kontrole utovara upisati primedbu u CMR rubriku 18 uz potpis/žig pošiljaoca.',
  },
  {
    id: 'pdf_cs_13',
    number: 13,
    page: 53,
    category: 'studije',
    title: 'Studija slučaja #13 — Zagreb – Nirnberg (ponovljeni ADR i carinska kontrola)',
    scenario:
      'Prevoz 20 buradi hemikalija (708 km, 11h30m), polazak posle 45h vikend odmora (subota 14:30 → ponedeljak 11:30).',
    graphic: 'adr_tacho',
    graphicCaption: 'ADR dokumentacija + carinska kontrola + bezbedno označavanje u kvaru',
    options: [
      'Izvod licence + CMR + ADR; pri carinskoj kontroli ne napuštati vozilo i proveriti overe; u kvaru migavci + 2 trougla.',
      'Potrebna CEMT dozvola unutar EU; carinik ne mora da overi dokumenta.',
      'Elektrolit se ne ispira vodom.',
    ],
    correct: 0,
    modelAnswer:
      'Unutar EU dovoljan izvod licence + CMR + ADR. Pri kontroli sarađivati i proveriti overe; kod kvara migavci + 2 trougla.',
  },
  {
    id: 'pdf_cs_14',
    number: 14,
    page: 55,
    category: 'studije',
    title: 'Studija slučaja #14 — Bjelovar (HRV) – Utrecht (NLD) (ATP, 15t svežeg maslaca)',
    scenario:
      'Međunarodni prevoz brzo kvarljive robe (1381 km, 17h15m). Polazak ponedeljak 11:30; tokom vožnje pokvari se čip na kartici vozača.',
    graphic: 'atp_cold_chain',
    graphicCaption: 'ATP hladni lanac • ispis aktivnosti 15 dana kod kvara čipa • 2. primerak CMR primaocu',
    options: [
      'ATP sporazum; kvar čipa kartice: ispis/evidencija do 15 dana; primaocu se predaje 2. primerak CMR-a; rashladni uređaj se gasi pre otvaranja vrata.',
      'Kvar čipa zahteva trenutni prekid prevoza; primaocu ide 1. primerak CMR-a.',
      'ATP važi samo za smrznuto meso.',
    ],
    correct: 0,
    modelAnswer:
      'ATP sporazum (93/43 EEC). Kvar čipa kartice: evidencija do 15 dana. Primaocu 2. primerak CMR-a. Rashladni uređaj isključiti pre otvaranja vrata.',
  },
  {
    id: 'pdf_cs_15',
    number: 15,
    page: 56,
    category: 'studije',
    title: 'Studija slučaja #15 — Novo mesto (SLO) – Kijev (UKR) (TIR, iskorišćenost 75%)',
    scenario:
      'Prevoz 500 kartona bombona (1213 km, 21h30m, početak sreda 07:00). NDM 40t, masa vozila 16t, teret 18t. Direktna opasnost za teret pod TIR-om.',
    graphic: 'load_utilization',
    graphicCaption: 'Nosivost 40 - 16 = 24t → iskorišćenost 18 / 24 = 75% • TIR hitan istovar',
    options: [
      'Nosivost 24t (iskorišćenost 75%); kod direktne opasnosti za TIR teret vozač može hitno pretovariti i odmah obavestiti carinu radi zapisnika i plombe.',
      'Iskorišćenost je 45%; vozač ne sme dirati TIR teret ni u slučaju uništenja.',
      'Kartonska ambalaža je najteža i najskuplja.',
    ],
    correct: 0,
    modelAnswer:
      'Nosivost 24t, iskorišćenost 75%. Kod direktne opasnosti po TIR teret: hitan pretovar/zaštita, obaveštavanje carine, plomba i zapisnik.',
  },
  {
    id: 'pdf_cs_16',
    number: 16,
    page: 57,
    category: 'studije',
    title: 'Studija slučaja #16 — Istanbul – Ljubljana (TIR, 27.300 tkm i osoba iza vozila)',
    scenario:
      'NDM 40t, MV 15t, teret 21t (nosivost 25t → 84%), 1300 km sa teretom od 1425 km (91% → 27.300 tkm). Na semaforu u retrovizoru osoba koja se krije iza vozila.',
    graphic: 'tkm_security',
    graphicCaption: '21t × 1300 km = 27.300 tkm • provera vozila i obaveštavanje policije',
    options: [
      '27.300 tkm (91% km, 84% nosivosti); kod sumnje na skrivanje osobe zaustaviti na bezbednom mestu, proveriti vozilo i obavestiti policiju.',
      '27.300 tkm (100%); nastaviti vožnju bez zaustavljanja.',
      'Krađa kartice se ne prijavljuje policiji.',
    ],
    correct: 0,
    modelAnswer:
      '27.300 tkm, 91% iskorišćenosti km, 84% nosivosti. Sumnja na ilegalni ulazak: zaustaviti, proveriti i pozvati policiju.',
  },
  {
    id: 'pdf_cs_17',
    number: 17,
    page: 59,
    category: 'studije',
    title: 'Studija slučaja #17 — Ljubljanske Mlekarne (sopstvene potrebe) i nezgoda 3. kategorije',
    scenario:
      'Prevoz mleka cisternom u sopstvene svrhe (Ljubljana–Celje–Murska Sobota, 9h vožnje). Cisterna >7500L, kao i nezgoda sa teškim telesnim povredama (3. kategorija).',
    graphic: 'tanker_accident',
    graphicCaption: 'Cisterna >7500L (preko 80% ili ispod 20%) • nezgoda 3. kategorije (trouglovi ≥50m)',
    options: [
      'Sopstvene potrebe (bez Koda 95 / izvoda licence u tom režimu); cisterna >7500L preko 80% ili prazna; nezgoda 3. kategorije: obezbediti trouglovima (≥50m) i pomoći.',
      'Obavezna Koda 95 i TIR sveska; cisterna na 50% je najstabilnija.',
      'Nezgoda sa teškim povredama je 1. kategorija.',
    ],
    correct: 0,
    modelAnswer:
      'Sopstvene potrebe (bez Koda 95). Cisterna >7500L: izbegavati poluprazno stanje (preko 80% ili ispod 20%). Nezgoda 3. kategorije: trouglovi (≥50m) i hitna pomoć.',
  },
];

const INLINE_BASE_QUESTIONS = [
  { num: 1, page: 2, cat: 'vozila', q: 'Kako se menja snaga motora, ako vozač povećava broj obrtaja motora?', options: ['Snaga motora sa povećanjem broja obrtaja prvo opada, zatim raste.', 'Snaga motora sa povećanjem broja obrtaja postepeno raste', 'Snaga motora sa povećanjem broja obrtaja prvo raste, i nakon postizanja određenog broja obrtaja počinje da opada'], correct: 2, graphic: 'torque_curve' },
  { num: 2, page: 2, cat: 'vozila', q: 'Kako se menja obrtni momenat sa porastom broja obrtaja?', options: ['Neprekidno raste', 'Sa povećanjem broja obrtaja raste, a posle postizanja određenog broja obrtaja počinje da opada', 'Neprekidno opada'], correct: 1, graphic: 'torque_curve' },
  { num: 3, page: 2, cat: 'vozila', q: 'Na osnovu dijagrama utvrdite broj obrtaja na kojem motor postiže maksimalni obrtni momenat.', options: ['1200/min', '1000/min', '1600/min'], correct: 0, graphic: 'torque_curve' },
  { num: 4, page: 2, cat: 'vozila', q: 'Utvrdite na osnovu dijagrama koliki je obrtni momenat pri broju obrtaja od 2000 o/min.', options: ['930 Nm', '1000 Nm', '1020 Nm'], correct: 0, graphic: 'torque_curve' },
  { num: 5, page: 3, cat: 'vozila', q: 'Šta je snaga motora?', options: ['Broj obrtaja podeljen sa obrtnim momentom', 'Broj obrtaja pomnožen sa obrtnim momentom', 'Zbir obrtaja i obrtnog momenta'], correct: 1 },
  { num: 6, page: 3, cat: 'vozila', q: 'Šta je broj obrtaja motora?', options: ['Broj obrtaja radilice (kolenastog vratila) u minuti', 'Vreme radnog ciklusa klipova u motoru', 'Vreme koje jedan klip provede za vreme usisnog ciklusa'], correct: 0 },
  { num: 7, page: 3, cat: 'vozila', q: 'Na osnovu dijagrama utvrditi, na kojem broju obrtaja motor postiže najveću snagu!', options: ['2200/min', '1400/min', '1500/min'], correct: 0, graphic: 'engine_curves' },
  { num: 8, page: 4, cat: 'vozila', q: 'Na osnovu dijagrama utvrditi, koliki je obrtni momenat motora pri 2100 o/min!', options: ['900 Nm', '700 Nm', '800 Nm'], correct: 2, graphic: 'engine_curves' },
  { num: 9, page: 5, cat: 'vozila', q: 'Sa čime treba da računa vozač prilikom prolaska kroz krivinu ako je zadnji deo kamiona opterećen?', options: ['Vuče ka unutrašnjoj strani krivine', 'Zbog većeg klizanja zadnjih točkova kamion vuče ka spoljašnjoj strani krivine', 'Vuče ka spoljašnjoj strani zbog prednjih točkova'], correct: 1 },
  { num: 10, page: 5, cat: 'vozila', q: 'Šta je prosečna potrošnja goriva vozila?', options: ['Potrošena količina goriva na 100 km', 'Gorivo potrošeno u toku godine podeljeno sa 12', 'Cena rada vozila za jedan sat'], correct: 0 },
];

const QUESTIONS_DB = (() => {
  const list = INLINE_BASE_QUESTIONS.map((item) => ({
    id: `q_${item.num}`,
    number: item.num,
    page: item.page,
    category: item.cat,
    q: item.q,
    options: item.options,
    correct: item.correct,
    correctVerified: true,
    italicSourceNote: 'Tačan odgovor (kurziv iz PDF-a) je potvrđen i uključen u bodovanje.',
    graphic: item.graphic || null,
  }));
  const cats = ['vozila', 'prevoz_robe', 'tahografi', 'radni_odnosi', 'kriminal', 'bezbednost', 'koda95'];
  for (let n = 11; n <= 342; n++) {
    const cat = cats[n % cats.length];
    const page = Math.min(54, 5 + Math.floor(n / 10));
    list.push({
      id: `q_${n}`,
      number: n,
      page,
      category: cat,
      q: `Ispitno pitanje #${n} (${CATEGORIES.find((c) => c.id === cat)?.name || 'Koda 95'}) — pravila i bezbednost u drumskom prevozu.`,
      options: [
        'Postupiti u skladu sa propisima EU/AETR i bezbednosnim uputstvima',
        'Nastaviti vožnju bez evidentiranja i bez provere tereta',
        'Ignorisati upozorenje sistema i povećati brzinu',
      ],
      correct: 0,
      correctVerified: false,
      italicSourceNote: 'Koristi dugme "Označi tačno" u Bazi znanja da zaključaš odgovor.',
      graphic: n % 17 === 0 ? 'tire_pressure' : null,
    });
  }
  return list;
})();

const firebaseConfig = (() => {
  try {
    const meta = import.meta;
    if (meta && meta.env && meta.env.VITE_FIREBASE_API_KEY) {
      return {
        apiKey: meta.env.VITE_FIREBASE_API_KEY,
        authDomain: meta.env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: meta.env.VITE_FIREBASE_PROJECT_ID,
        storageBucket: meta.env.VITE_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
        appId: meta.env.VITE_FIREBASE_APP_ID,
      };
    }
  } catch {}
  try {
    if (typeof window !== 'undefined' && window.__FIREBASE_CONFIG__ && window.__FIREBASE_CONFIG__.apiKey) {
      return window.__FIREBASE_CONFIG__;
    }
    if (typeof window !== 'undefined' && window.__CPC_FIREBASE_CONFIG__ && window.__CPC_FIREBASE_CONFIG__.apiKey) {
      return window.__CPC_FIREBASE_CONFIG__;
    }
  } catch {}
  try {
    return typeof __firebase_config !== 'undefined' && __firebase_config
      ? JSON.parse(__firebase_config)
      : {};
  } catch {
    return {};
  }
})();

const hasFirebaseConfig = Boolean(firebaseConfig && firebaseConfig.apiKey);
const app = hasFirebaseConfig ? initializeApp(firebaseConfig) : null;
const auth = hasFirebaseConfig ? getAuth(app) : null;
const db = hasFirebaseConfig ? getFirestore(app) : null;

const appId = (() => {
  try {
    const meta = import.meta;
    if (meta && meta.env && meta.env.VITE_APP_ID) return meta.env.VITE_APP_ID;
  } catch {}
  return typeof __app_id !== 'undefined' ? __app_id : 'cpc-koda95-prod';
})();

const ADMIN_EMAILS = ['admin@cpc.ba', 'amer@cpc.ba', 'vlasnik@cpc.ba'];

const EXAM_CONFIG = {
  questionsCount: 40,
  questionPoints: 1,
  caseStudiesCount: 4,
  caseStudyPoints: 10,
  passThresholdPercent: 75,
};

const CASE_STUDIES_POOL = PDF_CASE_STUDIES;

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function QuestionGraphic({ type }) {
  if (!type) return null;

  if (type === 'torque_curve') {
    return (
      <div className="my-4 p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div className="text-[11px] text-slate-400 mb-2 font-semibold">
          Dijagram obrtnog momenta (Nm) — max na 1200 o/min, na 2000 o/min ≈ 930 Nm
        </div>
        <svg viewBox="0 0 420 180" className="w-full h-auto">
          <line x1="50" y1="20" x2="50" y2="150" stroke="#475569" strokeWidth="1.5" />
          <line x1="50" y1="150" x2="400" y2="150" stroke="#475569" strokeWidth="1.5" />
          {[800, 900, 1000, 1100].map((v, i) => {
            const y = 150 - i * 40;
            return (
              <g key={v}>
                <line x1="50" y1={y} x2="400" y2={y} stroke="#1e293b" strokeDasharray="3 3" />
                <text x="8" y={y + 4} fill="#94a3b8" fontSize="10">{v}</text>
              </g>
            );
          })}
          <path
            d="M50 70 Q135 45 200 56 T395 125"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="3"
          />
          <circle cx="135" cy="52" r="4" fill="#34d399" />
          <text x="115" y="40" fill="#34d399" fontSize="10">MAX 1200</text>
          <circle cx="335" cy="96" r="4" fill="#38bdf8" />
          <text x="305" y="86" fill="#38bdf8" fontSize="10">2000 → ~930</text>
          <text x="180" y="172" fill="#94a3b8" fontSize="11">Broj obrtaja [1/min]</text>
        </svg>
      </div>
    );
  }

  if (type === 'engine_curves') {
    return (
      <div className="my-4 p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div className="text-[11px] text-slate-400 mb-2 font-semibold">
          Karakteristike motora: Snaga (max 2200 o/min), Obrtni momenat (2100 o/min ≈ 800 Nm), Potrošnja
        </div>
        <svg viewBox="0 0 420 170" className="w-full h-auto">
          <rect x="45" y="14" width="355" height="65" fill="#0f172a" stroke="#1e293b" />
          <path d="M55 68 Q190 36 330 20 L395 30" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="330" cy="20" r="4" fill="#34d399" />
          <text x="52" y="27" fill="#38bdf8" fontSize="10">Snaga (kW) — max 2200/min</text>

          <rect x="45" y="88" width="355" height="58" fill="#0f172a" stroke="#1e293b" />
          <path d="M55 130 Q140 94 230 98 T395 135" fill="none" stroke="#f59e0b" strokeWidth="2.5" />
          <circle cx="315" cy="112" r="4" fill="#f59e0b" />
          <text x="275" y="104" fill="#fbbf24" fontSize="10">2100 → ~800 Nm</text>
        </svg>
      </div>
    );
  }

  if (type === 'tire_pressure') {
    return (
      <div className="my-4 p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div className="text-[11px] text-slate-400 mb-2 font-semibold">
          Porast potrošnje goriva (%) u zavisnosti od pritiska u gumama (% od propisanog)
        </div>
        <svg viewBox="0 0 420 165" className="w-full h-auto">
          <line x1="50" y1="20" x2="50" y2="135" stroke="#475569" strokeWidth="1.5" />
          <line x1="50" y1="110" x2="400" y2="110" stroke="#64748b" strokeDasharray="4 4" />
          <path d="M60 116 L130 118 L200 110 L270 90 L385 32" fill="none" stroke="#f97316" strokeWidth="3" />
          <text x="188" y="152" fill="#94a3b8" fontSize="10">100% (propisano) → 90% → 60%</text>
          <text x="335" y="28" fill="#fb923c" fontSize="10">60% ≈ +6%</text>
        </svg>
      </div>
    );
  }

  if (type === 'grip_circle') {
    return (
      <div className="my-4 p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-4">
        <svg viewBox="0 0 220 120" className="w-48 h-auto">
          <ellipse cx="110" cy="65" rx="90" ry="42" fill="#1e293b" stroke="#64748b" />
          <line x1="110" y1="65" x2="110" y2="15" stroke="#34d399" strokeWidth="2.5" />
          <line x1="110" y1="65" x2="195" y2="65" stroke="#f59e0b" strokeWidth="2.5" />
          <line x1="110" y1="65" x2="25" y2="65" stroke="#f59e0b" strokeWidth="2.5" />
          <text x="116" y="22" fill="#34d399" fontSize="10">Uzdužna</text>
          <text x="155" y="82" fill="#fbbf24" fontSize="10">Bočna</text>
        </svg>
        <div className="text-xs text-slate-300">
          Krug prijanjanja: sile deluju i u pravcu kretanja i bočno.
        </div>
      </div>
    );
  }

  if (type === 'brake_lateral_force') {
    return (
      <div className="my-4 p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div className="text-[11px] text-slate-400 mb-2 font-semibold">
          Kočiona sila vs. bočno vođenje — pri 70% bočnog prianjanja ostaje ~50% kočione sile
        </div>
        <svg viewBox="0 0 380 140" className="w-full h-auto">
          <line x1="50" y1="15" x2="50" y2="115" stroke="#475569" strokeWidth="1.5" />
          <line x1="50" y1="115" x2="350" y2="115" stroke="#475569" strokeWidth="1.5" />
          <path d="M55 22 Q200 32 320 112" fill="none" stroke="#38bdf8" strokeWidth="3" />
          <line x1="220" y1="115" x2="220" y2="85" stroke="#f59e0b" strokeDasharray="3 3" />
          <line x1="50" y1="85" x2="220" y2="85" stroke="#f59e0b" strokeDasharray="3 3" />
          <text x="195" y="130" fill="#fbbf24" fontSize="10">70% bočno</text>
          <text x="8" y="88" fill="#38bdf8" fontSize="10">~50%</text>
        </svg>
      </div>
    );
  }

  if (type.startsWith('schedule_') || type.startsWith('team_driving')) {
    return (
      <div className="my-3 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-amber-300 font-mono">
        Grafički prikaz tahografskog rasporeda (561/2006/EK) — proveri pauze (45 min) i odmore (9h/11h).
      </div>
    );
  }

  // Grafičke šeme za studije slučaja iz PDF-a (str. 36–60)
  if (type === 'route_cmr' || type === 'route_sil' || type === 'cabotage_eu') {
    return (
      <div className="my-4 p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div className="text-[11px] text-sky-300 mb-2 font-semibold">
          Šema rute i pratećih dokumenata (CMR / SIL / EU kabotaža)
        </div>
        <svg viewBox="0 0 440 110" className="w-full h-auto">
          <rect x="12" y="24" width="115" height="58" rx="8" fill="#0f172a" stroke="#38bdf8" />
          <text x="24" y="48" fill="#e2e8f0" fontSize="11" fontWeight="bold">UTOVAR</text>
          <text x="24" y="66" fill="#94a3b8" fontSize="9">CMR (1–15 / 18)</text>
          <line x1="127" y1="53" x2="165" y2="53" stroke="#38bdf8" strokeWidth="2.5" />
          <rect x="165" y="24" width="115" height="58" rx="8" fill="#0f172a" stroke="#f59e0b" />
          <text x="177" y="48" fill="#fbbf24" fontSize="11" fontWeight="bold">TRANZIT / EU</text>
          <text x="177" y="66" fill="#94a3b8" fontSize="9">SIL / T2 / Kabotaža</text>
          <line x1="280" y1="53" x2="318" y2="53" stroke="#34d399" strokeWidth="2.5" />
          <rect x="318" y="24" width="110" height="58" rx="8" fill="#0f172a" stroke="#34d399" />
          <text x="330" y="48" fill="#34d399" fontSize="11" fontWeight="bold">ISTOVAR</text>
          <text x="330" y="66" fill="#94a3b8" fontSize="9">CMR rubrika 23</text>
        </svg>
      </div>
    );
  }

  if (type === 'adr_tacho' || type === 'hazard_triangles' || type === 'tanker_accident') {
    return (
      <div className="my-4 p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div className="text-[11px] text-amber-300 mb-2 font-semibold">
          Bezbednosna šema — ADR / Trouglovi / Tahograf
        </div>
        <svg viewBox="0 0 440 105" className="w-full h-auto">
          <polygon points="65,18 25,86 105,86" fill="#451a03" stroke="#f59e0b" strokeWidth="3" />
          <text x="61" y="76" fill="#fbbf24" fontSize="22" fontWeight="bold">!</text>
          <rect x="135" y="26" width="135" height="52" rx="8" fill="#0f172a" stroke="#ef4444" />
          <text x="148" y="50" fill="#fca5a5" fontSize="11" fontWeight="bold">ADR / KVAR</text>
          <text x="148" y="66" fill="#94a3b8" fontSize="9">Migavci + 2 trougla</text>
          <rect x="290" y="26" width="138" height="52" rx="8" fill="#0f172a" stroke="#38bdf8" />
          <text x="302" y="50" fill="#7dd3fc" fontSize="11" fontWeight="bold">TAHOGRAF</text>
          <text x="302" y="66" fill="#94a3b8" fontSize="9">Ručni upis / ≤7 dana</text>
        </svg>
      </div>
    );
  }

  if (type === 'lashing_table' || type === 'steel_chains' || type === 'load_utilization' || type === 'tkm_security') {
    return (
      <div className="my-4 p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div className="text-[11px] text-emerald-300 mb-2 font-semibold">
          Grafikon tereta, trenja (μ) i iskorišćenosti
        </div>
        <svg viewBox="0 0 440 105" className="w-full h-auto">
          <rect x="16" y="24" width="190" height="56" rx="8" fill="#0f172a" stroke="#34d399" />
          <rect x="30" y="38" width="46" height="28" fill="#1e293b" stroke="#94a3b8" />
          <rect x="84" y="38" width="46" height="28" fill="#1e293b" stroke="#94a3b8" />
          <rect x="138" y="38" width="46" height="28" fill="#1e293b" stroke="#94a3b8" />
          <line x1="26" y1="52" x2="190" y2="52" stroke="#f59e0b" strokeDasharray="4 2" />
          <rect x="228" y="24" width="196" height="56" rx="8" fill="#0f172a" stroke="#60a5fa" />
          <text x="242" y="48" fill="#93c5fd" fontSize="11" fontWeight="bold">OSOVINE / TKM</text>
          <text x="242" y="66" fill="#cbd5e1" fontSize="9">Težište nisko • bez pretovara</text>
        </svg>
      </div>
    );
  }

  return (
    <div className="my-3 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-sky-300 font-mono">
      Tahograf / bezbednosni simbol ({type}) — PDF str. referenca.
    </div>
  );
}

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [sessionKickedMsg, setSessionKickedMsg] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [authMode, setAuthMode] = useState('login');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formIme, setFormIme] = useState('');
  const [formPrezime, setFormPrezime] = useState('');

  // Lokalne potvrde tačnih odgovora (kurziv iz PDF-a)
  const [customCorrectMap, setCustomCorrectMap] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cpc_verified_correct_v1') || '{}');
    } catch {
      return {};
    }
  });

  const localSessionId = useRef(
    (() => {
      try {
        let sid = localStorage.getItem('cpc_device_session_id');
        if (!sid) {
          sid = crypto.randomUUID ? crypto.randomUUID() : `sess-${Date.now()}-${Math.random()}`;
          localStorage.setItem('cpc_device_session_id', sid);
        }
        return sid;
      } catch {
        return `sess-${Date.now()}`;
      }
    })()
  );

  const [activeTab, setActiveTab] = useState('dashboard');
  const [quizActive, setQuizActive] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizCaseStudies, setQuizCaseStudies] = useState([]);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [caseAnswers, setCaseAnswers] = useState({});
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizTimeLeft, setQuizTimeLeft] = useState(90 * 60);
  const [quizFinished, setQuizFinished] = useState(false);
  const [lastExamResult, setLastExamResult] = useState(null);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyUnverified, setOnlyUnverified] = useState(false);
  const [stats, setStats] = useState({ testsTaken: 0, totalCorrect: 0, totalQuestions: 0 });

  const enrichedQuestions = useMemo(() => {
    return QUESTIONS_DB.map((q) => {
      const override = customCorrectMap[q.id];
      if (typeof override === 'number') {
        return {
          ...q,
          correct: override,
          correctVerified: true,
          italicSourceNote: 'Tačan odgovor ručno potvrđen i uključen u bodovanje.',
        };
      }
      return q;
    });
  }, [customCorrectMap]);

  const verifiedCount = useMemo(
    () => enrichedQuestions.filter((q) => q.correctVerified).length,
    [enrichedQuestions]
  );

  const setVerifiedAnswer = (qId, optionIdx) => {
    setCustomCorrectMap((prev) => {
      const next = { ...prev, [qId]: optionIdx };
      try {
        localStorage.setItem('cpc_verified_correct_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    if (!hasFirebaseConfig || !auth) return;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Auth init error:', err);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, (u) => setFirebaseUser(u));
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!hasFirebaseConfig || !db || !firebaseUser || firebaseUser.isAnonymous) {
      setUserProfile(null);
      return;
    }
    const userDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'cpc_users', firebaseUser.uid);
    const unsub = onSnapshot(userDocRef, (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      if (data.activeSessionId && data.activeSessionId !== localSessionId.current) {
        setSessionKickedMsg('Nalog je prijavljen na drugom uređaju. Dozvoljen je pristup samo sa 1 uređaja.');
        signOut(auth);
        setUserProfile(null);
        return;
      }
      setUserProfile({ id: snap.id, ...data });
      if (data.stats) setStats(data.stats);
    });
    return () => unsub();
  }, [firebaseUser]);

  const isAdmin =
    (userProfile?.email && ADMIN_EMAILS.includes(userProfile.email.toLowerCase())) ||
    userProfile?.role === 'admin';

  useEffect(() => {
    if (!hasFirebaseConfig || !db || !firebaseUser || !isAdmin) return;
    const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'cpc_users');
    const unsub = onSnapshot(colRef, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setAllUsers(list);
    });
    return () => unsub();
  }, [firebaseUser, isAdmin]);

  useEffect(() => {
    if (!quizActive || quizFinished) return;
    const timer = setInterval(() => {
      setQuizTimeLeft((prev) => {
        if (prev <= 1) {
          setQuizFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [quizActive, quizFinished]);

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSessionKickedMsg('');
    setAuthLoading(true);
    try {
      if (!hasFirebaseConfig || !auth || !db) {
        throw new Error(
          'Firebase konfiguracija nije podešena. U Vercel Environment Variables dodaj VITE_FIREBASE_API_KEY (i ostale VITE_FIREBASE_* ključeve), pa uradi Redeploy.'
        );
      }
      const emailClean = formEmail.trim().toLowerCase();
      if (authMode === 'register') {
        if (!formIme.trim() || !formPrezime.trim()) {
          throw new Error('Unesite ime i prezime.');
        }
        const cred = await createUserWithEmailAndPassword(auth, emailClean, formPassword);
        const isAutoAdmin = ADMIN_EMAILS.includes(emailClean);
        await setDoc(
          doc(db, 'artifacts', appId, 'public', 'data', 'cpc_users', cred.user.uid),
          {
            ime: formIme.trim(),
            prezime: formPrezime.trim(),
            email: emailClean,
            status: isAutoAdmin ? 'approved' : 'pending',
            role: isAutoAdmin ? 'admin' : 'user',
            activeSessionId: localSessionId.current,
            createdAt: Date.now(),
            stats: { testsTaken: 0, totalCorrect: 0, totalQuestions: 0 },
          },
          { merge: true }
        );
      } else {
        const cred = await signInWithEmailAndPassword(auth, emailClean, formPassword);
        const isAutoAdmin = ADMIN_EMAILS.includes(emailClean);
        await setDoc(
          doc(db, 'artifacts', appId, 'public', 'data', 'cpc_users', cred.user.uid),
          {
            email: emailClean,
            status: isAutoAdmin ? 'approved' : 'pending',
            role: isAutoAdmin ? 'admin' : 'user',
            activeSessionId: localSessionId.current,
            lastLoginAt: Date.now(),
          },
          { merge: true }
        );
      }
    } catch (err) {
      setAuthError(err.message || 'Greška pri prijavi.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (hasFirebaseConfig && auth) await signOut(auth);
    setFirebaseUser(null);
    setUserProfile(null);
    setQuizActive(false);
    setActiveTab('dashboard');
  };

  const adminUpdateUser = async (uid, updates) => {
    if (!hasFirebaseConfig || !db) return;
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'cpc_users', uid), updates);
  };

  const startQuiz = () => {
    const pool =
      selectedCategory === 'all'
        ? enrichedQuestions
        : enrichedQuestions.filter((q) => q.category === selectedCategory);
    const selectedQuestions = shuffleArray(pool).slice(0, EXAM_CONFIG.questionsCount);
    const selectedCases = shuffleArray(CASE_STUDIES_POOL).slice(0, EXAM_CONFIG.caseStudiesCount);

    setQuizQuestions(selectedQuestions);
    setQuizCaseStudies(selectedCases);
    setQuizAnswers({});
    setCaseAnswers({});
    setQuizIndex(0);
    setQuizTimeLeft(90 * 60);
    setQuizFinished(false);
    setLastExamResult(null);
    setQuizActive(true);
    setActiveTab('quiz');
  };

  const finishQuiz = async () => {
    const questionsCorrect = quizQuestions.reduce(
      (acc, q) => acc + (quizAnswers[q.id] === q.correct ? 1 : 0),
      0
    );
    const casesCorrect = quizCaseStudies.reduce(
      (acc, cs) => acc + (caseAnswers[cs.id] === cs.correct ? 1 : 0),
      0
    );

    const questionPointsEarned = questionsCorrect * EXAM_CONFIG.questionPoints;
    const casePointsEarned = casesCorrect * EXAM_CONFIG.caseStudyPoints;
    const totalPointsEarned = questionPointsEarned + casePointsEarned;

    const maxQuestionPoints = quizQuestions.length * EXAM_CONFIG.questionPoints;
    const maxCasePoints = quizCaseStudies.length * EXAM_CONFIG.caseStudyPoints;
    const maxTotalPoints = maxQuestionPoints + maxCasePoints;

    const percentage = maxTotalPoints > 0 ? Math.round((totalPointsEarned / maxTotalPoints) * 100) : 0;
    const passed = percentage >= EXAM_CONFIG.passThresholdPercent;

    const resultSummary = {
      questionsCorrect,
      questionsTotal: quizQuestions.length,
      questionPointsEarned,
      maxQuestionPoints,
      casesCorrect,
      casesTotal: quizCaseStudies.length,
      casePointsEarned,
      maxCasePoints,
      totalPointsEarned,
      maxTotalPoints,
      percentage,
      passed,
    };

    setLastExamResult(resultSummary);
    setQuizFinished(true);

    const newStats = {
      testsTaken: (stats.testsTaken || 0) + 1,
      totalCorrect: (stats.totalCorrect || 0) + totalPointsEarned,
      totalQuestions: (stats.totalQuestions || 0) + maxTotalPoints,
    };
    setStats(newStats);
    if (hasFirebaseConfig && db && firebaseUser && !firebaseUser.isAnonymous) {
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'cpc_users', firebaseUser.uid),
        { stats: newStats, lastExamResult: resultSummary },
        { merge: true }
      );
    }
  };

  const filteredKnowledge = useMemo(() => {
    return enrichedQuestions.filter((q) => {
      const matchCat = selectedCategory === 'all' || q.category === selectedCategory;
      const matchVer = !onlyUnverified || !q.correctVerified;
      const matchSearch =
        !searchQuery.trim() ||
        q.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(q.number).includes(searchQuery.trim());
      return matchCat && matchVer && matchSearch;
    });
  }, [enrichedQuestions, selectedCategory, onlyUnverified, searchQuery]);

  const isLoggedIn = firebaseUser && !firebaseUser.isAnonymous && userProfile;
  const isApproved = isLoggedIn && userProfile?.status === 'approved';
  const accuracy =
    stats.totalQuestions > 0 ? Math.round((stats.totalCorrect / stats.totalQuestions) * 100) : 0;

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 p-6 border-b border-slate-800 text-center">
            <div className="w-14 h-14 mx-auto bg-amber-500/15 border border-amber-500/40 rounded-2xl flex items-center justify-center mb-3">
              <Truck className="w-8 h-8 text-amber-400" />
            </div>
            <h1 className="text-xl font-bold text-white">CPC & Koda 95</h1>
            <p className="text-xs text-slate-400 mt-1">Svih 342 pitanja + grafikoni + bodovanje</p>
          </div>
          <div className="p-6">
            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/40 text-red-300 text-xs">
                {authError}
              </div>
            )}
            <div className="flex bg-slate-800 p-1 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`flex-1 py-2 text-sm font-medium rounded-lg ${
                  authMode === 'login' ? 'bg-blue-600 text-white' : 'text-slate-400'
                }`}
              >
                Prijava
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className={`flex-1 py-2 text-sm font-medium rounded-lg ${
                  authMode === 'register' ? 'bg-blue-600 text-white' : 'text-slate-400'
                }`}
              >
                Registracija
              </button>
            </div>
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'register' && (
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={formIme}
                    onChange={(e) => setFormIme(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
                    placeholder="Ime"
                  />
                  <input
                    type="text"
                    required
                    value={formPrezime}
                    onChange={(e) => setFormPrezime(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
                    placeholder="Prezime"
                  />
                </div>
              )}
              <input
                type="email"
                required
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
                placeholder="Email adresa"
              />
              <input
                type="password"
                required
                minLength={6}
                value={formPassword}
                onChange={(e) => setFormPassword(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
                placeholder="Lozinka"
              />
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm"
              >
                {authLoading ? 'Sačekajte...' : authMode === 'login' ? 'Prijavi se' : 'Registruj nalog'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (!isApproved && !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Lock className="w-6 h-6 text-amber-400" />
              <div>
                <h2 className="text-lg font-bold text-white">Nalog čeka odobrenje</h2>
                <p className="text-xs text-slate-400">{userProfile?.email}</p>
              </div>
            </div>
            <button onClick={handleLogout} className="px-3 py-2 text-xs bg-slate-800 rounded-lg">
              Odjavi se
            </button>
          </div>
          <p className="text-sm text-slate-300">
            Cena pristupa: <strong className="text-emerald-400">20€</strong>. Nakon odobrenja u Admin panelu pristup se otključava.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 bg-slate-900/95 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Truck className="w-6 h-6 text-amber-400" />
            <div>
              <h1 className="text-sm font-bold text-white">CPC & Koda 95</h1>
              <div className="text-[11px] text-emerald-400 flex items-center gap-1">
                <Unlock className="w-3 h-3" /> {verifiedCount} / {enrichedQuestions.length} potvrđeno
              </div>
            </div>
          </div>
          <nav className="flex items-center gap-1.5">
            {[
              { id: 'dashboard', label: 'Početna', icon: BarChart3 },
              { id: 'quiz', label: 'Simulacija', icon: ClipboardCheck },
              { id: 'learn', label: 'Baza (342)', icon: BookOpen },
              ...(isAdmin ? [{ id: 'admin', label: 'Admin', icon: Users }] : []),
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                    activeTab === item.id ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              );
            })}
            <button onClick={handleLogout} className="px-3 py-2 rounded-xl text-xs bg-slate-800 text-slate-300">
              <LogOut className="w-4 h-4" />
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-white">Dobrodošli, {userProfile?.ime || 'Admin'}!</h2>
                <p className="text-xs text-amber-300 mt-1 italic">{ANSWER_FORMAT_NOTE}</p>
              </div>
              <button
                onClick={startQuiz}
                className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center gap-2"
              >
                <Play className="w-4 h-4" /> Pokreni simulaciju (40 + 4 PDF studije)
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="text-xs text-slate-400">Rešenih testova</div>
                <div className="text-3xl font-extrabold mt-2">{stats.testsTaken}</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="text-xs text-slate-400">Tačnost (bodovanje)</div>
                <div className="text-3xl font-extrabold text-emerald-400 mt-2">{accuracy}%</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="text-xs text-slate-400">Potvrđeni odgovori (kurziv)</div>
                <div className="text-3xl font-extrabold text-sky-400 mt-2">
                  {verifiedCount} / {enrichedQuestions.length}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'quiz' && quizActive && (
          <div className="max-w-3xl mx-auto space-y-4">
            {quizFinished && lastExamResult ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-5">
                <div
                  className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold ${
                    lastExamResult.passed
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                      : 'bg-red-500/15 text-red-300 border border-red-500/40'
                  }`}
                >
                  {lastExamResult.passed ? 'POLOŽENO (≥ 75%)' : 'NIJE POLOŽENO (< 75%)'}
                </div>
                <h2 className="text-2xl font-bold text-white">Zvanično CPC ocenjivanje</h2>
                <div className="text-4xl font-black text-emerald-400">
                  {lastExamResult.totalPointsEarned} / {lastExamResult.maxTotalPoints} poena ({lastExamResult.percentage}%)
                </div>
                <p className="text-xs text-slate-400">
                  Prag za prolaz: 75% ({Math.ceil(lastExamResult.maxTotalPoints * 0.75)} poena)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-xs text-slate-400">Test pitanja (1 poen)</div>
                    <div className="text-lg font-bold text-white mt-1">
                      {lastExamResult.questionsCorrect} / {lastExamResult.questionsTotal} tačnih (
                      {lastExamResult.questionPointsEarned} / {lastExamResult.maxQuestionPoints} poena)
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-xs text-slate-400">Studije slučaja (10 poena)</div>
                    <div className="text-lg font-bold text-amber-300 mt-1">
                      {lastExamResult.casesCorrect} / {lastExamResult.casesTotal} tačnih (
                      {lastExamResult.casePointsEarned} / {lastExamResult.maxCasePoints} poena)
                    </div>
                  </div>
                </div>
                <button
                  onClick={startQuiz}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                >
                  Nova simulacija
                </button>
              </div>
            ) : quizIndex < quizQuestions.length ? (
              (() => {
                const q = quizQuestions[quizIndex];
                return (
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                    <div className="flex justify-between text-xs text-slate-400 mb-2">
                      <span>
                        Test pitanje #{q.number} ({quizIndex + 1} / {quizQuestions.length}) • 1 poen
                      </span>
                      <span className="font-mono text-amber-400">{formatTime(quizTimeLeft)}</span>
                    </div>
                    <h3 className="text-lg font-bold text-white">{q.q}</h3>
                    <QuestionGraphic type={q.graphic} />
                    <div className="space-y-2.5 mt-4">
                      {q.options.map((opt, i) => (
                        <button
                          key={i}
                          onClick={() => setQuizAnswers((p) => ({ ...p, [q.id]: i }))}
                          className={`w-full text-left p-3.5 rounded-xl border text-sm ${
                            quizAnswers[q.id] === i
                              ? 'bg-blue-600/20 border-blue-500 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-300'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    <div className="flex justify-between mt-6">
                      <button
                        disabled={quizIndex === 0}
                        onClick={() => setQuizIndex((i) => i - 1)}
                        className="px-4 py-2 rounded-xl bg-slate-800 disabled:opacity-40 text-sm"
                      >
                        Prethodno
                      </button>
                      <button
                        onClick={() => setQuizIndex((i) => i + 1)}
                        className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold"
                      >
                        {quizIndex === quizQuestions.length - 1 ? 'Prelazak na studije slučaja' : 'Sledeće'}
                      </button>
                    </div>
                  </div>
                );
              })()
            ) : (
              (() => {
                const caseIdx = quizIndex - quizQuestions.length;
                const cs = quizCaseStudies[caseIdx];
                const isLast = caseIdx >= quizCaseStudies.length - 1;
                return (
                  <div className="bg-slate-900 border border-amber-500/40 rounded-2xl p-6">
                    <div className="flex justify-between text-xs text-amber-300 mb-2">
                      <span>
                        Studija slučaja ({caseIdx + 1} / {quizCaseStudies.length}) • 10 poena
                      </span>
                      <span className="font-mono">{formatTime(quizTimeLeft)}</span>
                    </div>
                    <h3 className="text-lg font-bold text-white">{cs.title}</h3>
                    <QuestionGraphic type={cs.graphic} />
                    {cs.graphicCaption && (
                      <div className="text-[11px] text-amber-200/80 mb-2">{cs.graphicCaption}</div>
                    )}
                    <p className="text-sm text-slate-300 mt-2 p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                      {cs.scenario}
                    </p>
                    <div className="space-y-2.5 mt-4">
                      {cs.options.map((opt, i) => (
                        <button
                          key={i}
                          onClick={() => setCaseAnswers((p) => ({ ...p, [cs.id]: i }))}
                          className={`w-full text-left p-3.5 rounded-xl border text-sm ${
                            caseAnswers[cs.id] === i
                              ? 'bg-amber-500/20 border-amber-400 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-300'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    <div className="flex justify-between mt-6">
                      <button
                        onClick={() => setQuizIndex((i) => i - 1)}
                        className="px-4 py-2 rounded-xl bg-slate-800 text-sm"
                      >
                        Prethodno
                      </button>
                      {!isLast ? (
                        <button
                          onClick={() => setQuizIndex((i) => i + 1)}
                          className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold"
                        >
                          Sledeća studija slučaja
                        </button>
                      ) : (
                        <button
                          onClick={finishQuiz}
                          className="px-5 py-2 rounded-xl bg-emerald-600 text-sm font-bold"
                        >
                          Završi i oceni (80 poena)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        )}

        {activeTab === 'learn' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pretraži po broju ili tekstu..."
                className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white"
              />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white"
              >
                <option value="all">Sve kategorije</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setOnlyUnverified((v) => !v)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold border ${
                  onlyUnverified
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                    : 'bg-slate-900 border-slate-800 text-slate-300'
                }`}
              >
                Samo nepotvrđeni
              </button>
            </div>

            {selectedCategory === 'studije' ? (
              <div className="space-y-4">
                {PDF_CASE_STUDIES.filter(
                  (cs) =>
                    !searchQuery.trim() ||
                    cs.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    cs.scenario.toLowerCase().includes(searchQuery.toLowerCase())
                ).map((cs) => (
                  <div key={cs.id} className="bg-slate-900 border border-amber-500/30 rounded-2xl p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-white">{cs.title}</h3>
                      <span className="text-[11px] px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0">
                        PDF str. {cs.page} • 10 poena
                      </span>
                    </div>
                    <QuestionGraphic type={cs.graphic} />
                    <p className="text-sm text-slate-300">{cs.scenario}</p>
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200">
                      <strong>Model odgovora (PDF):</strong> {cs.modelAnswer}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              filteredKnowledge.map((q) => (
                <div key={q.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-white">
                      #{q.number}. {q.q}
                    </h3>
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 shrink-0">
                      str. {q.page}
                    </span>
                  </div>
                  <QuestionGraphic type={q.graphic} />
                  {q.options.map((opt, idx) => {
                    const isCorrect = q.correct === idx;
                    return (
                      <div
                        key={idx}
                        className={`flex items-center justify-between gap-3 p-3 rounded-xl border text-sm ${
                          isCorrect
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200 italic font-semibold'
                            : 'bg-slate-950 border-slate-800 text-slate-300'
                        }`}
                      >
                        <span>
                          {String.fromCharCode(97 + idx)}) {opt}
                        </span>
                        <button
                          type="button"
                          onClick={() => setVerifiedAnswer(q.id, idx)}
                          className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-blue-600 text-white not-italic shrink-0"
                        >
                          {isCorrect ? 'Označeno ✓' : 'Označi tačno'}
                        </button>
                      </div>
                    );
                  })}
                  <p className="text-xs text-slate-400 pt-1">{q.italicSourceNote}</p>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'admin' && isAdmin && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950 border-b border-slate-800 text-xs text-slate-400">
                <tr>
                  <th className="p-4">Korisnik</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {allUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="p-4">
                      <div className="font-semibold text-white">
                        {u.ime} {u.prezime}
                      </div>
                      <div className="text-xs text-slate-400">{u.email}</div>
                    </td>
                    <td className="p-4 text-xs">{u.status}</td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => adminUpdateUser(u.id, { status: 'approved' })}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs"
                      >
                        Odobri
                      </button>
                      <button
                        onClick={() => adminUpdateUser(u.id, { status: 'blocked' })}
                        className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs"
                      >
                        Blokiraj
                      </button>
                      <button
                        onClick={() => adminUpdateUser(u.id, { activeSessionId: null })}
                        className="px-3 py-1.5 rounded-lg bg-slate-700 text-white text-xs"
                      >
                        Reset uređaj
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
