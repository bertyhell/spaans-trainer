/* Geslacht en getal: zet het woord tussen haakjes in de juiste vorm.
 *
 *   Las mujeres de mi grupo son ___ (fontanero).  → fontaneras
 *
 * Eigen zinnen, geen bron uit de cursus. Het woord tussen haakjes staat altijd
 * in de mannelijke enkelvoudsvorm, zoals in de woordenlijst. De oefening zit in
 * wat erbij hoort: beroepen, eigenschappen van mensen en dingen, en woorden als
 * mucho, otro en este. Met een paar valkuilen: el problema en el mapa zijn
 * mannelijk, la mano en la foto vrouwelijk, el agua blijft vrouwelijk, la gente
 * is enkelvoud, en een gemengde groep krijgt de mannelijke vorm.
 *
 * Elke blank krijgt `reject`: de andere vormen van hetzelfde woord. Wie
 * "fontaneros" typt in plaats van "fontaneras" heeft geen typfout gemaakt, maar
 * net de fout waar de oefening om draait (js/types/fillGap.js). */

const SRC = 'Eigen oefening · geslacht en getal';
const INSTRUCTION = 'Zet het woord tussen haakjes in de juiste vorm';

/* Woorden die niet volgens de regels hieronder gaan: [m.sg, f.sg, m.pl, f.pl]. */
const IRREGULAR = {
  actor: ['actor', 'actriz', 'actores', 'actrices'],
  joven: ['joven', 'joven', 'jóvenes', 'jóvenes'],
  este: ['este', 'esta', 'estos', 'estas'],
  ese: ['ese', 'esa', 'esos', 'esas'],
  aquel: ['aquel', 'aquella', 'aquellos', 'aquellas'],
  // Op -e, maar toch met een vrouwelijke vorm.
  dependiente: ['dependiente', 'dependienta', 'dependientes', 'dependientas'],
  // Nationaliteit op -l: wel een vrouwelijke vorm, anders dan azul of fácil.
  español: ['español', 'española', 'españoles', 'españolas'],
};

const stripAccents = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Meervoud: alto → altos, azul → azules, feliz → felices, inglés → ingleses. */
function pluralOf(w) {
  if (/[aeiouéó]$/.test(w)) return `${w}s`;
  if (/z$/.test(w)) return `${w.slice(0, -1)}ces`;
  // Klemtoon op de laatste lettergreep: het accent valt weg in het meervoud.
  const m = w.match(/^(.*)([áéíóú])([ns])$/);
  if (m) return `${m[1]}${stripAccents(m[2])}${m[3]}es`;
  return `${w}es`;
}

/** Vrouwelijk: alto → alta, trabajador → trabajadora, alemán → alemana, inglés → inglesa;
 *  -e, -ista, marrón, azul … blijven gelijk. */
function feminineOf(w) {
  if (/o$/.test(w)) return `${w.slice(0, -1)}a`;
  if (/or$/.test(w)) return `${w}a`;
  const m = w.match(/^(.*)(á)(n)$/) ?? w.match(/^(.*)(é)(s)$/);
  if (m) return `${m[1]}${stripAccents(m[2])}${m[3]}a`;
  return w;
}

/** De vier vormen van een woord, mannelijk enkelvoud eerst. */
export function formsOf(base) {
  if (IRREGULAR[base]) return IRREGULAR[base];
  const f = feminineOf(base);
  return [base, f, pluralOf(base), f === base ? pluralOf(base) : `${f}s`];
}

/** Zinnen van één soort: [nr, es, nl, antwoord, woord tussen haakjes, note?]. */
const set = (slug, items) => items.map(([n, es, nl, answer, base, note]) => {
  const forms = formsOf(base);
  if (!forms.includes(answer.toLowerCase())) {
    throw new Error(`geslacht-getal ${slug}-${n}: "${answer}" is geen vorm van ${base} (${forms.join(', ')})`);
  }
  const reject = [...new Set(forms)].filter(f => f !== answer.toLowerCase());
  return {
    id: `s.gg.${slug}-${n}`,
    kind: 'sentence',
    theme: 'gr-geslacht-getal',
    es,
    nl,
    blanks: [{ answer, hint: base, ...(reject.length ? { reject } : {}) }],
    instruction: INSTRUCTION,
    grammarRef: 'gr.geslacht-getal',
    srcLabel: SRC,
    ...(note ? { note } : {}),
  };
});

/* ------------------------------------------------------------------ */
/* Beroepen                                                            */

const beroepen = set('beroep', [
  [1, 'Las mujeres de mi grupo son fontaneras.', 'De vrouwen uit mijn groep zijn loodgieters.', 'fontaneras', 'fontanero',
    'Allemaal vrouwen, en meer dan één: fontaneras.'],
  [2, 'Mi tía es enfermera en un hospital.', 'Mijn tante is verpleegster in een ziekenhuis.', 'enfermera', 'enfermero'],
  [3, 'Mis padres son profesores.', 'Mijn ouders zijn leerkrachten.', 'profesores', 'profesor',
    'Vader en moeder samen: een gemengde groep krijgt de mannelijke vorm.'],
  [4, 'Mi madre y mi tía son profesoras.', 'Mijn moeder en mijn tante zijn lerares.', 'profesoras', 'profesor',
    'Op -or: vrouwelijk -ora, meervoud -oras.'],
  [5, 'Ana trabaja de camarera en un bar.', 'Ana werkt als serveerster in een bar.', 'camarera', 'camarero'],
  [6, 'Los dos hermanos son cocineros.', 'De twee broers zijn koks.', 'cocineros', 'cocinero'],
  [7, 'Lucía y Marta son peluqueras.', 'Lucía en Marta zijn kapsters.', 'peluqueras', 'peluquero'],
  [8, 'Mi novia es abogada.', 'Mijn vriendin is advocate.', 'abogada', 'abogado'],
  [9, 'Pedro y Carmen son escritores.', 'Pedro en Carmen zijn schrijvers.', 'escritores', 'escritor',
    'Een man en een vrouw samen: mannelijk meervoud.'],
  [10, 'Isabel Allende es una escritora chilena.', 'Isabel Allende is een Chileense schrijfster.', 'escritora', 'escritor'],
  [11, 'Mis primas son cantantes.', 'Mijn nichten zijn zangeressen.', 'cantantes', 'cantante',
    'Op -e: geen aparte vrouwelijke vorm, enkel een -s in het meervoud.'],
  [12, 'Mi hermana es periodista.', 'Mijn zus is journaliste.', 'periodista', 'periodista',
    'Op -ista: mannelijk en vrouwelijk gelijk (el / la periodista).'],
  [13, 'Las chicas de la clase son estudiantes de medicina.', 'De meisjes uit de klas zijn studenten geneeskunde.', 'estudiantes', 'estudiante'],
  [14, 'Penélope Cruz es una actriz española.', 'Penélope Cruz is een Spaanse actrice.', 'actriz', 'actor',
    'Actor is onregelmatig: el actor, la actriz, las actrices.'],
  [15, 'La nueva directora es de Sevilla.', 'De nieuwe directrice komt uit Sevilla.', 'directora', 'director'],
  [16, 'Mis hermanos son taxistas.', 'Mijn broers zijn taxichauffeurs.', 'taxistas', 'taxista',
    'Taxista eindigt op -a, maar is ook mannelijk: los taxistas.'],
  [17, 'Mi abuela era dependienta en una tienda de ropa.', 'Mijn grootmoeder was verkoopster in een kledingwinkel.', 'dependienta', 'dependiente',
    'Dependiente heeft wel een vrouwelijke vorm: la dependienta.'],
]);

/* ------------------------------------------------------------------ */
/* Mensen beschrijven                                                  */

const mensen = set('mensen', [
  [1, 'Mis hermanas son muy altas.', 'Mijn zussen zijn heel groot.', 'altas', 'alto'],
  [2, 'Ana y Pedro son muy simpáticos.', 'Ana en Pedro zijn heel vriendelijk.', 'simpáticos', 'simpático',
    'Een vrouw en een man samen: mannelijk meervoud.'],
  [3, 'Nosotras estamos muy cansadas.', 'Wij (vrouwen) zijn erg moe.', 'cansadas', 'cansado'],
  [4, 'Mis abuelos están muy contentos con la visita.', 'Mijn grootouders zijn heel blij met het bezoek.', 'contentos', 'contento'],
  [5, 'Las niñas son muy trabajadoras.', 'De meisjes zijn heel hardwerkend.', 'trabajadoras', 'trabajador',
    'Op -or: vrouwelijk -ora, meervoud -oras.'],
  [6, 'Mi madre es muy habladora.', 'Mijn moeder is heel praatziek.', 'habladora', 'hablador'],
  [7, 'Mis amigas son alemanas.', 'Mijn vriendinnen zijn Duits.', 'alemanas', 'alemán',
    'Nationaliteit op een medeklinker krijgt wel een -a: alemana. Het accent valt weg.'],
  [8, 'Las chicas del intercambio son francesas.', 'De meisjes van de uitwisseling zijn Frans.', 'francesas', 'francés',
    'Francés → francesa: de klemtoon verschuift niet, dus het accent valt weg.'],
  [9, 'Los turistas del hotel son ingleses.', 'De toeristen van het hotel zijn Engels.', 'ingleses', 'inglés',
    'Los turistas is mannelijk meervoud: ingleses, zonder accent.'],
  [10, 'Mis vecinos son muy jóvenes.', 'Mijn buren zijn heel jong.', 'jóvenes', 'joven',
    'Joven → jóvenes: in het meervoud komt er een accent bij om de klemtoon te houden.'],
  [11, 'Los niños están felices en la playa.', 'De kinderen zijn gelukkig op het strand.', 'felices', 'feliz',
    'Op -z: het meervoud wordt -ces.'],
  [12, 'Laura y su madre son belgas.', 'Laura en haar moeder zijn Belgisch.', 'belgas', 'belga',
    'Belga is mannelijk en vrouwelijk gelijk; in het meervoud: belgas.'],
  [13, 'La gente del pueblo es muy simpática.', 'De mensen uit het dorp zijn heel vriendelijk.', 'simpática', 'simpático',
    'La gente is vrouwelijk enkelvoud, ook al gaat het over veel mensen: la gente es simpática.'],
  [14, 'Mi hermana y yo somos rubias.', 'Mijn zus en ik (vrouw) zijn blond.', 'rubias', 'rubio',
    'Twee vrouwen: vrouwelijk meervoud.'],
  [15, 'María, ¿estás preparada para el examen?', 'María, ben je klaar voor het examen?', 'preparada', 'preparado'],
  [16, 'Los chicos y las chicas están nerviosos.', 'De jongens en de meisjes zijn zenuwachtig.', 'nerviosos', 'nervioso',
    'Een gemengde groep: mannelijk meervoud, ook al staan de meisjes het dichtst bij.'],
  [17, '¿Estáis listas, chicas?', 'Zijn jullie klaar, meiden?', 'listas', 'listo'],
  [18, 'Son unas buenas amigas.', 'Het zijn goede vriendinnen.', 'buenas', 'bueno'],
  [19, 'Mis tías son muy guapas.', 'Mijn tantes zijn heel knap.', 'guapas', 'guapo'],
  [20, 'Mi abuelo está enfermo y mi abuela está cansada.', 'Mijn grootvader is ziek en mijn grootmoeder is moe.', 'cansada', 'cansado'],
]);

/* ------------------------------------------------------------------ */
/* Dingen beschrijven, ook de woorden die anders zijn dan ze lijken    */

const dingen = set('dingen', [
  [1, 'Las tiendas están cerradas los domingos.', 'De winkels zijn op zondag gesloten.', 'cerradas', 'cerrado'],
  [2, 'La ventana del salón está abierta.', 'Het raam van de woonkamer staat open.', 'abierta', 'abierto'],
  [3, 'Las casas del pueblo son blancas.', 'De huizen van het dorp zijn wit.', 'blancas', 'blanco'],
  [4, 'Tengo dos camisas azules.', 'Ik heb twee blauwe hemden.', 'azules', 'azul',
    'Op een medeklinker: geen vrouwelijke vorm, meervoud -es.'],
  [5, 'Los coches de mis padres son verdes.', 'De auto’s van mijn ouders zijn groen.', 'verdes', 'verde'],
  [6, 'Me gustan las ciudades españolas.', 'Ik hou van Spaanse steden.', 'españolas', 'español'],
  [7, 'Llevo una falda y una blusa negras.', 'Ik draag een zwarte rok en bloes.', 'negras', 'negro',
    'Twee vrouwelijke woorden samen: vrouwelijk meervoud.'],
  [8, 'He comprado un libro y una revista nuevos.', 'Ik heb een nieuw boek en een nieuw tijdschrift gekocht.', 'nuevos', 'nuevo',
    'Een mannelijk en een vrouwelijk woord samen: mannelijk meervoud.'],
  [9, 'Los zapatos son marrones.', 'De schoenen zijn bruin.', 'marrones', 'marrón',
    'Marrón → marrones: het accent valt weg in het meervoud.'],
  [10, 'Las playas de Cádiz son preciosas.', 'De stranden van Cádiz zijn prachtig.', 'preciosas', 'precioso'],
  [11, 'Las lecciones de hoy son muy interesantes.', 'De lessen van vandaag zijn heel interessant.', 'interesantes', 'interesante'],
  [12, 'Las películas japonesas son un poco raras.', 'Japanse films zijn een beetje vreemd.', 'japonesas', 'japonés'],
  [13, 'Las bebidas están muy calientes.', 'De drankjes zijn heel warm.', 'calientes', 'caliente',
    'Caliente eindigt op -e: geen aparte vrouwelijke vorm, enkel een -s in het meervoud.'],
  [14, 'Las naranjas de Valencia son muy dulces.', 'De sinaasappels uit Valencia zijn heel zoet.', 'dulces', 'dulce'],
  [15, 'Esta mesa es muy cara.', 'Deze tafel is heel duur.', 'cara', 'caro'],
  [16, 'Los pantalones son demasiado largos.', 'De broek is te lang.', 'largos', 'largo',
    'Los pantalones is meervoud in het Spaans, ook al is het in het Nederlands één broek.'],
  [17, 'Las gafas de sol son nuevas.', 'De zonnebril is nieuw.', 'nuevas', 'nuevo',
    'Las gafas is vrouwelijk meervoud, ook al is het in het Nederlands één bril.'],
]);

/* ------------------------------------------------------------------ */
/* Valkuilen: el problema, la mano, el agua                            */

const valkuilen = set('valkuil', [
  [1, 'Los idiomas extranjeros son difíciles.', 'Vreemde talen zijn moeilijk.', 'extranjeros', 'extranjero',
    'El idioma is mannelijk, ook al eindigt het op -a.'],
  [2, 'Tengo un problema muy serio.', 'Ik heb een heel ernstig probleem.', 'serio', 'serio',
    'El problema is mannelijk: un problema serio.'],
  [3, 'Los problemas de matemáticas son complicados.', 'De wiskundeproblemen zijn ingewikkeld.', 'complicados', 'complicado',
    'El problema is mannelijk, dus los problemas complicados.'],
  [4, 'El mapa de la ciudad es muy antiguo.', 'De kaart van de stad is heel oud.', 'antiguo', 'antiguo',
    'El mapa is mannelijk, ook al eindigt het op -a.'],
  [5, 'En verano los días son muy largos.', 'In de zomer zijn de dagen heel lang.', 'largos', 'largo',
    'El día is mannelijk: los días largos.'],
  [6, 'Los programas de la tele son aburridos.', 'De tv-programma’s zijn saai.', 'aburridos', 'aburrido',
    'El programa is mannelijk, ook al eindigt het op -a.'],
  [7, 'Tengo las manos muy frías.', 'Mijn handen zijn heel koud.', 'frías', 'frío',
    'La mano is vrouwelijk, ook al eindigt het op -o.'],
  [8, 'Las fotos del viaje son muy bonitas.', 'De foto’s van de reis zijn heel mooi.', 'bonitas', 'bonito',
    'La foto is vrouwelijk: het is de verkorting van la fotografía.'],
  [9, 'Mi moto es nueva.', 'Mijn motor is nieuw.', 'nueva', 'nuevo',
    'La moto is vrouwelijk: de verkorting van la motocicleta.'],
  [10, 'La radio de la cocina está rota.', 'De radio in de keuken is kapot.', 'rota', 'roto',
    'La radio is vrouwelijk, ook al eindigt het op -o.'],
  [11, 'El agua del mar está fría.', 'Het zeewater is koud.', 'fría', 'frío',
    'Agua is vrouwelijk. El staat er enkel omdat agua met een beklemtoonde a begint: el agua fría, las aguas frías.'],
  [12, 'Los sistemas modernos son muy prácticos.', 'Moderne systemen zijn heel praktisch.', 'prácticos', 'práctico',
    'El sistema is mannelijk, ook al eindigt het op -a.'],
  [13, 'Los temas del examen son fáciles.', 'De onderwerpen van het examen zijn gemakkelijk.', 'fáciles', 'fácil',
    'Fácil heeft geen vrouwelijke vorm; meervoud: fáciles (het accent blijft).'],
  [14, 'Las aguas del río están limpias.', 'Het water van de rivier is zuiver.', 'limpias', 'limpio',
    'In het meervoud zie je het: las aguas, vrouwelijk.'],
]);

/* ------------------------------------------------------------------ */
/* Mucho, poco, todo, otro, este, nuestro                              */

const woordjes = set('woordje', [
  [1, 'Hay muchas personas en la plaza.', 'Er zijn veel mensen op het plein.', 'muchas', 'mucho',
    'La persona is vrouwelijk, ook als het over mannen gaat.'],
  [2, 'Tengo pocos amigos en esta ciudad.', 'Ik heb weinig vrienden in deze stad.', 'pocos', 'poco'],
  [3, 'En la fiesta bailan todas las chicas.', 'Op het feest dansen alle meisjes.', 'todas', 'todo'],
  [4, 'Quiero estas manzanas, por favor.', 'Ik wil deze appels, alstublieft.', 'estas', 'este'],
  [5, '¿Ves aquellas montañas?', 'Zie je die bergen (daarginds)?', 'aquellas', 'aquel'],
  [6, 'Mañana vienen nuestras vecinas.', 'Morgen komen onze buurvrouwen.', 'nuestras', 'nuestro'],
  [7, 'Necesito otra silla para la mesa.', 'Ik heb nog een stoel nodig voor de tafel.', 'otra', 'otro',
    'Otro zonder un ervoor: otra silla, niet una otra silla.'],
  [8, 'Tengo mucha hambre.', 'Ik heb veel honger.', 'mucha', 'mucho',
    'Hambre is vrouwelijk (el hambre, net als el agua): mucha hambre.'],
  [9, 'En verano bebo mucha agua.', 'In de zomer drink ik veel water.', 'mucha', 'mucho',
    'Agua is vrouwelijk: mucha agua.'],
  [10, 'Hay pocas cosas en la nevera.', 'Er zijn weinig dingen in de koelkast.', 'pocas', 'poco'],
  [11, 'Esos zapatos son de mi hermano.', 'Die schoenen zijn van mijn broer.', 'Esos', 'ese'],
  [12, 'He visto todos los programas de la serie.', 'Ik heb alle afleveringen van de reeks gezien.', 'todos', 'todo',
    'El programa is mannelijk: todos los programas.'],
  [13, 'Hace mucho calor en esta casa.', 'Het is heel warm in dit huis.', 'esta', 'este'],
  [14, 'Hay muchos turistas en Barcelona.', 'Er zijn veel toeristen in Barcelona.', 'muchos', 'mucho',
    'Los turistas, mannelijk meervoud (ook al eindigt het op -a).'],
]);

/* ------------------------------------------------------------------ */

export default {
  atoms: [...beroepen, ...mensen, ...dingen, ...valkuilen, ...woordjes],
  grammar: {
    'gr.geslacht-getal': {
      title: 'Geslacht en getal: maak het passend',
      ref: '',
      body: [
        'Een bijvoeglijk naamwoord, een beroep en woorden als mucho, otro, todo en este passen zich aan bij het zelfstandig naamwoord: mannelijk of vrouwelijk, enkelvoud of meervoud.',
        'Op -o: vier vormen. alto, alta, altos, altas.',
        'Op -or: ook vier vormen. trabajador, trabajadora, trabajadores, trabajadoras.',
        'Nationaliteit op een medeklinker krijgt een -a: alemán, alemana. Het accent valt weg.',
        'Op -e, -ista of een andere medeklinker: geen vrouwelijke vorm, enkel meervoud. verde, verdes · azul, azules · feliz, felices · periodista, periodistas.',
        'Een gemengde groep krijgt de mannelijke vorm: Ana y Pedro son simpáticos.',
        'Let op het woord zelf: el problema, el día, el mapa, el idioma zijn mannelijk; la mano, la foto, la moto, la radio zijn vrouwelijk.',
        'El agua en el hambre zijn vrouwelijk: el agua fría, mucha hambre. La gente is vrouwelijk enkelvoud: la gente es simpática.',
      ].join('\n'),
    },
  },
};
