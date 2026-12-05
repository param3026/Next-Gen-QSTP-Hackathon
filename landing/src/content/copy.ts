// Every sentence on the page lives here. Source: pitch/DECK.md and README.md;
// edit the pitch first, then mirror it here, so the deck and the site agree.

export const APP_URL: string = import.meta.env.VITE_APP_URL ?? 'http://localhost:5173/ops'
export const REPO_URL = 'https://github.com/Isl-d/Reboot-The-Earth-Cold-Chain-Logistics'

export const brand = {
  name: 'HISN',
  nameAr: 'حصن',
  short: 'HISN',
}

export const nav = [
  { href: '#journey', label: 'Journey' },
  { href: '#how', label: 'How it works' },
  { href: '#demo', label: 'In action' },
  { href: '#trust', label: 'Trust' },
  { href: '#architecture', label: 'Architecture' },
]

export const hero = {
  eyebrow: 'Gulf Food Resilience Platform · منصة صمود الغذاء الخليجي',
  title: 'Qatar imports 80 % of its food. We make sure it arrives safe.',
  body:
    'HISN monitors every cold-chain link in real time — from Hamad Port to the last refrigerated truck — measuring exactly how much safe life a failure has cost, then choosing the response that saves the most food.',
  primaryCta: 'See it in action',
  secondaryCta: 'Open HISN Dashboard',
}

export const heroStory = {
  eyebrow: 'Cold-chain intelligence · Built for food resilience',
  title: 'When the cold breaks, HISN responds.',
  body:
    'HISN tracks temperature from port to store, calculates heat exposure, and helps operators compare whether to continue, divert, or reroute a load.',
  prompt: 'Scroll to follow one load',
  chapters: [
    {
      label: '01 / TELEMETRY',
      title: 'Sensors report conditions along the route.',
      body: 'The truck reports temperature, humidity, door state, and location as the load moves.',
    },
    {
      label: '02 / EXPOSURE',
      title: 'An open door adds to heat exposure.',
      body: 'HISN tracks how far the temperature exceeds the safe limit and for how long.',
    },
    {
      label: '03 / RISK',
      title: 'Estimate risk before the load arrives.',
      body: 'A spoilage model estimates what may happen next; the temperature record remains the source of truth.',
    },
    {
      label: '04 / DECISION',
      title: 'Compare cold stores before diverting.',
      body: 'HISN ranks options by available capacity, temperature fit, travel time, and expected food loss.',
    },
    {
      label: '05 / PROOF',
      title: 'Record what the intervention changed.',
      body: 'The food-loss engine compares expected loss with and without the chosen action.',
    },
  ],
  stripTitle: 'From the first reading to the next action.',
  stripBody:
    'Sensors report temperature. HISN calculates exposure, estimates risk, and compares the responses available to the operator.',
} as const

export const problem = {
  eyebrow: 'Why it matters',
  title: 'A temperature alarm matters while the delivery can still be saved.',
  body:
    'For a refrigerated load in transit, an alarm only helps if there is still time to act. HISN tracks time and temperature exposure, then helps an operator compare the next steps before delivery.',
  stats: [
    {
      id: 'before-retail',
      tab: 'Before retail',
      value: '>13%',
      label: 'of food is lost globally after harvest and before retail.',
      insight:
        'This is where HISN works: condition records and earlier intervention can help an operator act while a load is still in transit.',
      focus: 1,
    },
    {
      id: 'food-waste',
      tab: 'Retail to home',
      value: '19%',
      label: 'of food available to consumers is wasted at retail, food-service, and household levels.',
      insight:
        'HISN focuses on the cold chain before hand-off. This global figure also includes consumer-level waste, which the platform does not claim to solve.',
      focus: 2,
    },
    {
      id: 'emissions',
      tab: 'Climate',
      value: '8–10%',
      label: 'of global greenhouse-gas emissions are associated with food loss and waste.',
      insight:
        'This is global context, not a HISN impact result. HISN reports modeled outcomes for individual interventions separately.',
      focus: -1,
    },
  ],
  source: 'FAO and UNEP · 29 September 2024',
  sourceUrl:
    'https://www.fao.org/newsroom/detail/tackling-food-loss-and-waste-from-the-farm-to-the-table-and-beyond/en',
  target:
    "Qatar's National Food Security Strategy 2030 targets a 50% reduction in food waste and a 30% reduction in food loss.",
  targetSource: 'https://thepeninsulaqatar.com/article/02/01/2025/survey-to-reduce-food-waste-loss-in-the-offing',
}

// The pinned, scroll-driven film. `video` names a clip in src/assets/media/;
// `side` is where the words sit (the documents take the other side); `from` is
// the edge the words fly in from.
export const journey = {
  eyebrow: 'The journey',
  footage: 'Footage is AI-generated. The readings are a worked example of one incident.',
  cta: 'Walk through the full demo',
  chapters: [
    {
      id: 'port',
      video: 'port',
      label: 'Arrival',
      side: 'left',
      from: 'left',
      title: 'The load starts its route at the port.',
      body: 'Refrigerated containers arrive at Hamad Port. HISN follows the load through each hand-off to its destination.',
    },
    {
      id: 'lift',
      video: 'lift',
      label: 'Telemetry',
      side: 'right',
      from: 'right',
      title: 'Sensors report cold-chain conditions.',
      body: 'Temperature, humidity, door state, and position are reported as the truck moves.',
    },
    {
      id: 'handover',
      video: 'handover',
      label: 'Handover',
      side: 'left',
      from: 'below',
      title: 'An open door adds heat to the load.',
      body: 'HISN records how long the cargo stays above its safe temperature, including during hand-offs.',
    },
    {
      id: 'road',
      video: 'hero',
      label: 'Failure',
      side: 'right',
      from: 'above',
      title: 'T102 loses refrigeration on the road.',
      body: 'The cargo temperature rises above its 4 °C limit. HISN opens an incident when readings leave the safe band and remain there.',
    },
    {
      id: 'store',
      video: 'store',
      label: 'Decision',
      side: 'left',
      from: 'zoom',
      title: 'Compare cold stores before choosing a diversion.',
      body: 'HISN compares capacity, temperature fit, travel time, and expected food loss for the available stores.',
    },
  ],
} as const

export const pipeline = {
  eyebrow: 'How it works',
  title: 'What happens after a temperature reading.',
  steps: [
    {
      name: 'Sensors',
      verb: 'report conditions',
      body: 'Each truck reports temperature, humidity, door state, and position.',
    },
    {
      name: 'Mathematics',
      verb: 'calculates heat exposure',
      body: 'Exposure adds up the degrees above the safe limit over time. Deterioration uses an Arrhenius rate.',
    },
    {
      name: 'Prediction',
      verb: 'estimates spoilage risk',
      body: 'A model estimates risk and flags unusual readings; it does not replace the temperature record.',
    },
    {
      name: 'Optimization',
      verb: 'ranks available actions',
      body: 'The optimizer weighs travel, delay, capacity, temperature compatibility, and expected food loss.',
    },
    {
      name: 'Decision',
      verb: 'gives the operator a recommendation',
      body: 'Continue, divert, or reroute—with the reason and destination.',
    },
    {
      name: 'Food loss',
      verb: 'records the difference',
      body: 'The engine compares expected food loss with and without the intervention, in kilograms and QAR.',
    },
  ],
}

export const scenario = {
  eyebrow: 'In action',
  title: 'T102 loses refrigeration on the road.',
  body:
    'Follow the temperature rise, see which cold stores are available, and review the recommended response for this worked example.',
  savedNote: 'This example does not show a food-saved figure until the engine has calculated one.',
}

export const network = {
  eyebrow: 'Live fleet',
  title: 'See trucks, stores, and incidents together.',
  body:
    'The map shows reporting trucks and cold stores. When a temperature leaves its safe range and stays there, the incident appears for the operator.',
}

export const trust = {
  eyebrow: 'Trust',
  title: 'See what was measured, calculated, or estimated.',
  body:
    'Sensor readings, calculations, model estimates, and test data are labelled separately. The language model can explain a result, but it does not generate measurements.',
  tags: [
    { tag: 'MEASURED', body: 'Read from a sensor.' },
    { tag: 'CALCULATED', body: 'Deterministic Python: exposure, deterioration, shelf life.' },
    { tag: 'PREDICTED', body: 'A model estimate, with its probability.' },
    { tag: 'OPTIMIZED', body: 'Chosen by the optimizer under hard constraints.' },
    { tag: 'AI-EXPLAINED', body: 'Prose about code-computed facts. No new numbers.' },
    { tag: 'SYNTHETIC', body: 'Test and training data, labelled as such.' },
  ],
}

export const architecture = {
  eyebrow: 'Architecture',
  title: 'Nothing that cannot run on a laptop in a warehouse office.',
  body:
    'Open source under the MIT licence, built on Mosquitto, Postgres, Redis, Python and React. With no API key the system still runs end to end. Only the prose is plainer. 17 openly licensed data sources cover geography, routing, weather, food science and emissions.',
  flow: ['Sensors', 'MQTT', 'FastAPI ingest', 'Postgres + Redis', 'Intelligence engine', 'REST + WebSocket', 'Command center'],
  command: 'make demo',
}

export const cta = {
  title: 'One operator. One month. Twenty pallets.',
  body: 'On day one we can tell you how much of your loss is refrigeration and how much is scheduling.',
  button: 'Open HISN Dashboard',
}

export const footer = {
  disclaimer:
    'Example figures are illustrative. Background footage is AI-generated. Literature values are cited, not certified thresholds.',
}
