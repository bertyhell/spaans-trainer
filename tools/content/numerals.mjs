/* Getallen, het uur, data en prijzen — berekend, niet opgeschreven.
 *
 * Een numeral-atoom is een soort getal, geen vast getal: js/numerals.js maakt
 * bij elke vraag een nieuw voorbeeld uit het bereik hieronder. De Leitner-doos
 * hoort bij de soort. Zo kan je eindeloos oefenen op wat in het echt het
 * lastigst is: getallen die je hoort aan de kassa of aan de telefoon.
 *
 *   numeral { gen, label, min?, max?, minutes?, sentences? }
 *     gen      number | year | time | date | price
 *     label    hoe de soort in het overzicht heet
 *     min/max  bereik (number, year, price); bij date de jaren, dan met jaartal
 *     minutes  welke minuten (time)
 *     sentences  het getal in een zin: [{ es, nl, … }], met {n} op de plaats van
 *              het getal. Een zin mag een eigen bereik hebben, en verder:
 *                value  altijd dit getal (een historisch jaartal)
 *                step   altijd een veelvoud hiervan
 *                noun   'm' of 'f' als er een naamwoord op volgt: veintiún
 *                       días, doscientas personas, dos millones de visitas */

const SRC = 'Berekend: elke vraag een ander voorbeeld';

const FIVES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

const numeral = (id, theme, gen, label, extra = {}) =>
  ({ id: `n.${id}`, kind: 'numeral', theme, gen, label, srcLabel: SRC, ...extra });

export default {
  atoms: [
    numeral('0-15', 'getallen-los', 'number', 'Getallen 0 – 15', { min: 0, max: 15, grammarRef: 'gr.getallen' }),
    numeral('16-30', 'getallen-los', 'number', 'Getallen 16 – 30', { min: 16, max: 30, grammarRef: 'gr.getallen' }),
    numeral('31-99', 'getallen-los', 'number', 'Getallen 31 – 99', { min: 31, max: 99, grammarRef: 'gr.getallen' }),
    numeral('100-999', 'getallen-los', 'number', 'Honderdtallen', { min: 100, max: 999, grammarRef: 'gr.getallen' }),
    numeral('1000-plus', 'getallen-los', 'number', 'Duizendtallen', { min: 1000, max: 99999, grammarRef: 'gr.getallen' }),
    numeral('100000-plus', 'getallen-los', 'number', 'Honderdduizendtallen', { min: 100000, max: 999999, grammarRef: 'gr.getallen-groot' }),
    numeral('miljoenen', 'getallen-los', 'number', 'Miljoenen, tot 100 miljoen', { min: 1000000, max: 100000000, grammarRef: 'gr.getallen-groot' }),
    numeral('jaartal', 'getallen-jaar', 'year', 'Jaartallen', { min: 1900, max: 2035, grammarRef: 'gr.getallen' }),
    numeral('jaartal-oud', 'getallen-jaar', 'year', 'Jaartallen van vroeger', { min: 1100, max: 1899, grammarRef: 'gr.getallen' }),
    numeral('uur-heel-half', 'tijd-en-uur', 'time', 'Het uur: heel en half', { minutes: [0, 30], grammarRef: 'gr.uur' }),
    numeral('uur-kwartier', 'tijd-en-uur', 'time', 'Het uur: kwart over en kwart voor', { minutes: [15, 45], grammarRef: 'gr.uur' }),
    numeral('uur-minuten', 'tijd-en-uur', 'time', 'Het uur: minuten', { minutes: [5, 10, 20, 25, 35, 40, 50, 55], grammarRef: 'gr.uur' }),
    numeral('datum', 'dagen-en-maanden', 'date', 'De datum', { grammarRef: 'gr.datum' }),
    numeral('prijs', 'winkelen', 'price', 'Prijzen', { min: 1, max: 99, grammarRef: 'gr.prijs' }),

    /* ---------------- in een zin ---------------- */
    numeral('pagina', 'getallen-zin', 'number', 'Bladzijden in een boek', { grammarRef: 'gr.getallen', min: 2, max: 900, sentences: [
      { es: 'Abrid el libro por la página {n}.', nl: 'Open het boek op bladzijde {n}.' },
      { es: 'Estoy en la página {n} de la novela.', nl: 'Ik zit op bladzijde {n} van de roman.' },
      { es: 'El ejercicio está en la página {n}.', nl: 'De oefening staat op bladzijde {n}.' },
      { es: 'El libro tiene {n} páginas.', nl: 'Het boek telt {n} bladzijden.', noun: 'f', min: 102 },
      { es: 'He leído {n} páginas este fin de semana.', nl: 'Ik heb dit weekend {n} bladzijden gelezen.', noun: 'f', min: 20, max: 300 },
    ] }),
    numeral('nummer', 'getallen-zin', 'number', 'Huisnummer, kamer, bus', { grammarRef: 'gr.getallen', sentences: [
      { es: 'Vivo en la calle Mayor, número {n}.', nl: 'Ik woon in de Calle Mayor, nummer {n}.', min: 1, max: 250 },
      { es: 'Su habitación es la {n}.', nl: 'Uw kamer is nummer {n}.', min: 101, max: 899 },
      { es: 'Tienes que coger el autobús {n}.', nl: 'Je moet bus {n} nemen.', min: 2, max: 180 },
      { es: 'Ahora atienden al número {n}.', nl: 'Nu is nummer {n} aan de beurt.', min: 2, max: 99 },
    ] }),
    numeral('aantal', 'getallen-zin', 'number', 'Hoeveel? In een zin', { grammarRef: 'gr.getallen', sentences: [
      { es: 'En mi clase hay {n} alumnos.', nl: 'In mijn klas zitten {n} leerlingen.', noun: 'm', min: 12, max: 35 },
      { es: 'Mi abuelo tiene {n} años.', nl: 'Mijn grootvader is {n} jaar.', noun: 'm', min: 61, max: 99 },
      { es: 'Quiero {n} gramos de jamón, por favor.', nl: 'Ik wil {n} gram ham, alstublieft.', noun: 'm', min: 100, max: 750, step: 50 },
      { es: 'Faltan {n} días para las vacaciones.', nl: 'Nog {n} dagen tot de vakantie.', noun: 'm', min: 2, max: 120 },
      { es: 'Hoy hace {n} grados en Sevilla.', nl: 'Vandaag is het {n} graden in Sevilla.', noun: 'm', min: 15, max: 44 },
      { es: 'De Madrid a mi pueblo hay {n} kilómetros.', nl: 'Van Madrid tot mijn dorp is het {n} kilometer.', noun: 'm', min: 21, max: 900 },
      { es: 'Hay {n} personas en la cola.', nl: 'Er staan {n} mensen in de rij.', noun: 'f', min: 21, max: 300 },
      { es: 'Han invitado a {n} personas a la boda.', nl: 'Ze hebben {n} mensen uitgenodigd op het huwelijk.', noun: 'f', min: 40, max: 400 },
      { es: 'La tienda vende {n} botellas al mes.', nl: 'De winkel verkoopt {n} flessen per maand.', noun: 'f', min: 200, max: 999 },
    ] }),
    numeral('aantal-groot', 'getallen-zin', 'number', 'Grote aantallen in een zin', { grammarRef: 'gr.getallen-groot', sentences: [
      { es: 'Hoy he dado {n} pasos.', nl: 'Vandaag heb ik {n} stappen gezet.', noun: 'm', min: 2000, max: 25000 },
      { es: 'En el estadio hay {n} personas.', nl: 'In het stadion zitten {n} mensen.', noun: 'f', min: 10000, max: 90000, step: 500 },
      { es: 'El pueblo tiene {n} habitantes.', nl: 'Het dorp telt {n} inwoners.', noun: 'm', min: 1200, max: 20000, step: 100 },
      { es: 'El coche tiene {n} kilómetros.', nl: 'De auto heeft {n} kilometer op de teller.', noun: 'm', min: 20000, max: 250000, step: 1000 },
      { es: 'La ciudad tiene {n} habitantes.', nl: 'De stad telt {n} inwoners.', noun: 'm', min: 100000, max: 9000000, step: 50000 },
      { es: 'El vídeo tiene {n} visitas.', nl: 'De video heeft {n} weergaven.', noun: 'f', min: 50000, max: 100000000 },
      { es: 'La empresa ha vendido {n} teléfonos.', nl: 'Het bedrijf heeft {n} telefoons verkocht.', noun: 'm', min: 1000000, max: 100000000, step: 500000 },
    ] }),
    numeral('jaar-zin', 'getallen-jaar', 'year', 'Jaartallen in een zin', { grammarRef: 'gr.getallen', sentences: [
      { es: 'Colón llegó a América en {n}.', nl: 'Columbus kwam in {n} in Amerika aan.', value: 1492 },
      { es: 'La primera parte de Don Quijote se publicó en {n}.', nl: 'Het eerste deel van Don Quichot verscheen in {n}.', value: 1605 },
      { es: 'La Revolución francesa empezó en {n}.', nl: 'De Franse Revolutie begon in {n}.', value: 1789 },
      { es: 'Bélgica es independiente desde {n}.', nl: 'België is onafhankelijk sinds {n}.', value: 1830 },
      { es: 'Picasso nació en {n}.', nl: 'Picasso werd geboren in {n}.', value: 1881 },
      { es: 'La guerra civil española empezó en {n}.', nl: 'De Spaanse Burgeroorlog begon in {n}.', value: 1936 },
      { es: 'El hombre llegó a la Luna en {n}.', nl: 'De mens landde op de maan in {n}.', value: 1969 },
      { es: 'La Constitución española es de {n}.', nl: 'De Spaanse grondwet dateert van {n}.', value: 1978 },
      { es: 'El muro de Berlín cayó en {n}.', nl: 'De Berlijnse Muur viel in {n}.', value: 1989 },
      { es: 'Los Juegos Olímpicos de Barcelona fueron en {n}.', nl: 'De Olympische Spelen van Barcelona waren in {n}.', value: 1992 },
      { es: 'Pagamos con euros desde {n}.', nl: 'We betalen met euro’s sinds {n}.', value: 2002 },
      { es: 'España ganó el Mundial de fútbol en {n}.', nl: 'Spanje won het WK voetbal in {n}.', value: 2010 },
      { es: 'Mi abuela nació en {n}.', nl: 'Mijn grootmoeder werd geboren in {n}.', min: 1930, max: 1959 },
      { es: 'Terminé los estudios en {n}.', nl: 'Ik studeerde af in {n}.', min: 1985, max: 2025 },
      { es: 'Vivo aquí desde {n}.', nl: 'Ik woon hier sinds {n}.', min: 1990, max: 2025 },
      { es: 'Construyeron esta iglesia en {n}.', nl: 'Ze bouwden deze kerk in {n}.', min: 1150, max: 1890 },
    ] }),
    numeral('uur-zin', 'tijd-en-uur', 'time', 'Het uur in een zin', { grammarRef: 'gr.uur', minutes: FIVES, sentences: [
      { es: 'El tren sale a {n}.', nl: 'De trein vertrekt om {n}.' },
      { es: 'La clase empieza a {n}.', nl: 'De les begint om {n}.' },
      { es: 'Hemos quedado a {n}.', nl: 'We hebben afgesproken om {n}.' },
      { es: 'La tienda cierra a {n}.', nl: 'De winkel sluit om {n}.' },
    ] }),
    numeral('datum-zin', 'dagen-en-maanden', 'date', 'De datum in een zin', { grammarRef: 'gr.datum', sentences: [
      { es: 'Mi cumpleaños es {n}.', nl: 'Mijn verjaardag is op {n}.' },
      { es: 'El examen es {n}.', nl: 'Het examen is op {n}.' },
      { es: 'Las vacaciones empiezan {n}.', nl: 'De vakantie begint op {n}.' },
      { es: 'La fiesta es {n}.', nl: 'Het feest is op {n}.' },
    ] }),
    numeral('datum-jaar', 'dagen-en-maanden', 'date', 'Een datum met jaartal', { grammarRef: 'gr.datum', min: 1950, max: 2025, sentences: [
      { es: 'Nací {n}.', nl: 'Ik ben geboren op {n}.' },
      { es: 'Se casaron {n}.', nl: 'Ze trouwden op {n}.' },
      { es: 'Llegamos a España {n}.', nl: 'We kwamen in Spanje aan op {n}.' },
    ] }),
    numeral('prijs-winkel', 'winkelen', 'price', 'Prijzen in de supermarkt', { grammarRef: 'gr.prijs', sentences: [
      { es: 'Una barra de pan cuesta {n}.', nl: 'Een stokbrood kost {n}.', min: 0, max: 2 },
      { es: 'La leche cuesta {n}.', nl: 'De melk kost {n}.', min: 0, max: 2 },
      { es: 'El kilo de tomates cuesta {n}.', nl: 'Een kilo tomaten kost {n}.', min: 1, max: 4 },
      { es: 'Las fresas están a {n} el kilo.', nl: 'De aardbeien kosten {n} per kilo.', min: 2, max: 8 },
      { es: 'Los huevos cuestan {n}.', nl: 'De eieren kosten {n}.', min: 1, max: 5 },
      { es: 'El queso cuesta {n} el kilo.', nl: 'De kaas kost {n} per kilo.', min: 8, max: 29 },
      { es: 'El aceite de oliva cuesta {n}.', nl: 'De olijfolie kost {n}.', min: 5, max: 15 },
      { es: 'En total son {n}.', nl: 'Dat is dan {n} in totaal.', min: 5, max: 99 },
    ] }),
    numeral('prijs-groot', 'winkelen', 'price', 'Hoge prijzen', { grammarRef: 'gr.prijs', sentences: [
      { es: 'El alquiler es de {n} al mes.', nl: 'De huur is {n} per maand.', min: 450, max: 1800, step: 25 },
      { es: 'El ordenador cuesta {n}.', nl: 'De computer kost {n}.', min: 400, max: 2500, step: 50 },
      { es: 'El vuelo a Buenos Aires cuesta {n}.', nl: 'De vlucht naar Buenos Aires kost {n}.', min: 650, max: 1400, step: 10 },
      { es: 'El coche nuevo cuesta {n}.', nl: 'De nieuwe auto kost {n}.', min: 12000, max: 60000, step: 500 },
      { es: 'La casa cuesta {n}.', nl: 'Het huis kost {n}.', min: 120000, max: 950000, step: 5000 },
      { es: 'La mansión cuesta {n}.', nl: 'De villa kost {n}.', min: 1000000, max: 20000000, step: 500000 },
    ] }),
  ],

  // Uren, data en prijzen blijven ook in hun eigen onderwerp staan (Tijd en het
  // uur, Winkelen …); de voortgang is gedeeld, zoals bij een examenreeks.
  exams: {
    'getallen-jaar': ['n.datum', 'n.datum-zin', 'n.datum-jaar'],
    'getallen-uur': ['n.uur-heel-half', 'n.uur-kwartier', 'n.uur-minuten', 'n.uur-zin'],
    'getallen-prijs': ['n.prijs', 'n.prijs-winkel', 'n.prijs-groot'],
  },

  grammar: {
    'gr.getallen': {
      title: 'De getallen',
      body: 'Tot 30 schrijf je aan elkaar: dieciséis, veintiuno, veintidós. Vanaf 31 met y: treinta y uno, cuarenta y cinco.\n'
        + '• 100 is cien, 101 ciento uno; 500 quinientos, 700 setecientos, 900 novecientos.\n'
        + '• mil is 1000, dos mil 2000 — nooit "un mil".\n'
        + '• Vóór een zelfstandig naamwoord: un euro, veintiún años.\n'
        + '• Let op: sesenta (60) en setenta (70) lijken op elkaar; quinientos (500) en cincuenta (50) ook.',
    },
    'gr.getallen-groot': {
      title: 'Grote getallen',
      body: 'Lees in groepjes van drie, van links naar rechts: 345.200 = trescientos cuarenta y cinco mil | doscientos.\n'
        + '• mil blijft mil: cien mil (100.000), doscientos mil (200.000).\n'
        + '• un millón, maar dos millones, veintiún millones, cien millones.\n'
        + '• Na een rond miljoen komt de: un millón de euros, dos millones de personas. Maar: un millón doscientos mil euros.\n'
        + '• Honderdtallen richten zich naar het woord: doscientos euros, doscientas personas, doscientas mil personas.',
    },
    'gr.uur': {
      title: 'Hoe laat is het?',
      body: '¿Qué hora es? — Es la una (1 uur), son las dos, son las tres …\n'
        + '• y cuarto = kwart over, y media = en een half uur, menos cuarto = kwart voor.\n'
        + '• Tot het halfuur tel je bij: son las siete y diez (7:10). Daarna tel je af van het volgende uur: son las ocho menos diez (7:50).\n'
        + '• Let op: y media is het halfuur ná het uur. Son las siete y media = half acht.',
    },
    'gr.datum': {
      title: 'De datum',
      body: 'el + dag + de + maand: el quince de marzo. De maand zonder hoofdletter.\n'
        + '• De eerste: el uno de mayo, of el primero de mayo.\n'
        + '• ¿Qué fecha es hoy? — Hoy es el doce de octubre.',
    },
    'gr.prijs': {
      title: 'Prijzen',
      body: '¿Cuánto cuesta? — Cuesta doce euros con cincuenta (12,50 €).\n'
        + '• un euro, veintiún euros, treinta y un euros: uno wordt un vóór euros.\n'
        + '• Aan de kassa hoor je vaak de kortste vorm: doce con cincuenta, of doce cincuenta.',
    },
  },
};
