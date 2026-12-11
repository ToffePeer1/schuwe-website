// All copy and facts on the site. Keep it plain: say what something is or does.
// No prices, no claims we can't back up.

export const brand = {
  /** Always two lines: "Feest?" above "Wij regelen het licht.", never on one line. */
  slogan: { question: 'Feest?', answer: 'Wij regelen het licht.' },
  owners: ['Peer', 'Niels'],
  intro:
    'Wij zijn Peer en Niels. We verhuren lasers, een moving head, strobo’s en een rookmachine voor feesten, en zetten alles voor je op.',
  pricing: 'Prijs op aanvraag',
} as const;

export interface Fixture {
  id: string;
  count: number;
  name: string;
  /** The product as it is sold, for people who want to look it up. Empty when we don't know it. */
  model: string;
  does: string;
}

export const fixtures: Fixture[] = [
  {
    id: 'alien',
    count: 1,
    name: 'Grote laser',
    model: 'ALIEN 500 mW RGB',
    does: 'De sterkste van de set. Tekent lijnen, waaiers en figuren in rood, groen en blauw, altijd boven ooghoogte.',
  },
  {
    id: 'moving-head',
    count: 1,
    name: 'Moving head',
    model: 'Yiflamefly 150 W',
    does: 'Een lamp die draait en kantelt en gekleurde bundels door de zaal stuurt.',
  },
  {
    id: 'small-lasers',
    count: 3,
    name: 'Kleine lasers',
    model: 'Laser- en RGB-lampen',
    does: 'Kleinere lasers met RGB-licht, voor waaiers van dunne lijnen door de hele ruimte.',
  },
  {
    id: 'strobe',
    count: 2,
    name: 'Strobo’s',
    model: 'BeamZ PLS15 LED',
    does: 'Twee LED-flitsers, met een eigen controller.',
  },
  {
    id: 'haze',
    count: 1,
    name: 'Rookmachine',
    model: '',
    does: 'Zonder rook zie je de stralen niet. Deze maakt een lichte mist in de ruimte.',
  },
  {
    id: 'controller',
    count: 1,
    name: 'Eigen controller',
    model: 'Zelfgebouwd',
    does: 'Hiermee bedienen we de grote laser en de moving head vanaf een telefoon.',
  },
];

/** The homemade controller. Facts from the dmx-controller README. */
export const controller = {
  title: 'Zelfgebouwde controller',
  lead:
    'De grote laser en de moving head bedienen we met een kastje dat we zelf hebben gemaakt. ' +
    'We verbinden een telefoon met de wifi van het kastje en regelen alles in de browser.',
  points: [
    { title: 'Presets', text: 'Een knop per effect, met een tekening van wat de laser dan laat zien.' },
    { title: 'Shows', text: 'Een reeks effecten die achter elkaar blijft lopen, ook als de telefoon op slot gaat.' },
    { title: 'Lichttafel', text: 'Elk kanaal los instellen, als we iets heel specifieks willen.' },
    {
      title: 'Hoogtegrens',
      text: 'Ter plekke stellen we in hoe laag de grote laser mag schijnen. Het kastje houdt zich daaraan, ook bij presets en shows.',
    },
  ],
  hardware: 'ESP32 met een DMX-module en XLR-aansluiting, in een 3D-geprinte behuizing.',
} as const;

export const howItWorks = [
  { step: 'Aanvraag', text: 'Laat via het formulier weten wanneer en waar je feest is.' },
  { step: 'Voorstel', text: 'We sturen je een voorstel met wat we meenemen en wat het kost.' },
  { step: 'Feest', text: 'We brengen alles, bouwen het op en halen het na afloop weer op.' },
] as const;

/** Only the big laser is strong enough to be dangerous; say exactly that. */
export const safety = {
  title: 'Veilig met de grote laser',
  text:
    'Van alles wat we meenemen kan alleen de grote laser (500 mW) schade aan ogen doen. ' +
    'Die hangen we boven ooghoogte, en de hoogtegrens in onze controller zorgt dat hij daar blijft. ' +
    'De andere lampen zijn daar niet sterk genoeg voor.',
} as const;

export const contact = {
  email: 'info@schuwelichtoplossingen.nl',
  /** Set VITE_WHATSAPP_URL (e.g. https://wa.me/<username>) to show a WhatsApp button; empty hides it. */
  whatsappUrl: (import.meta.env.VITE_WHATSAPP_URL as string | undefined)?.trim() || null,
  formTitle: 'Boek ons',
  formLead: 'Vul in wat je al weet. We nemen contact met je op via mail of telefoon.',
  success: 'Bedankt, we hebben je aanvraag ontvangen. We nemen zo snel mogelijk contact met je op.',
} as const;
