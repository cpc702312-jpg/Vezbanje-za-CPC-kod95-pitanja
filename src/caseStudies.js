// Sve studije slučaja (zadaci 1–17) iz PDF-a "pdf-koda-95-srb-bih-pitanja-i-odgovori_compress.pdf" (str. 36–60).
// Svaka studija slučaja ima:
// - `graphic`: tip SVG dijagrama / šeme za prikaz u aplikaciji
// - `options` & `correct`: za bodovanje u simulaciji (10 poena po studiji slučaja)
// - `modelAnswer` & `checklist`: kompletan referentni odgovor iz PDF-a za učenje

export const PDF_CASE_STUDIES = [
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
      'Kabotaza; 13h neprekidne vožnje bez pauze; dovoljan je samo račun.',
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
      'Kabotaza; nije potreban dokaz o poreklu robe ni carinski dokumenti.',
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
      'Kabotaza; ne zahteva se overa TIR karneta na tranzitu.',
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
