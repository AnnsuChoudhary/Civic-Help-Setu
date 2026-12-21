export const VERSION = 1;
export const projects = {
  shade: {
    cost: 2,
    name: 'Shade canopy',
    effect: 'Shields people waiting outdoors from direct sun.',
  },
  drain: { cost: 3, name: 'Drainage', effect: 'Moves standing water away from the path.' },
  water: { cost: 1, name: 'Water point', effect: 'Provides a place to refill drinking bottles.' },
  access: {
    cost: 2,
    name: 'Step-free route',
    effect: 'Bypasses stairs for wheelchairs and pushchairs.',
  },
  cool: { cost: 3, name: 'Cooling room', effect: 'Offers indoor relief when nights stay hot.' },
};

const english = [
  {
    id: 'summer',
    name: 'Sunrise Ward',
    climate: 'Heatwave',
    budget: 7,
    levels: [
      {
        name: 'Bus stand',
        needs: ['shade', 'water'],
        evidence:
          'Passengers queue in full sun for 40 minutes. The nearest refill tap is two streets away.',
      },
      {
        name: 'Clinic',
        needs: ['access', 'shade'],
        evidence:
          'Steps block the only entrance for wheelchair users. The queue spills into the sun.',
      },
      {
        name: 'Housing court',
        needs: ['cool', 'water'],
        evidence:
          'Flats stay hot overnight and residents have no cool place to rest. There is one shared tap.',
      },
    ],
  },
  {
    id: 'rain',
    name: 'Riverbend Ward',
    climate: 'Monsoon',
    budget: 6,
    levels: [
      {
        name: 'School gate',
        needs: ['drain', 'access'],
        evidence:
          'Standing water closes the school gate after each storm. Once dry, the shortcut still has steps.',
      },
      {
        name: 'Market',
        needs: ['water', 'shade'],
        evidence:
          'The only refill tap is closed for the season. Stalls also lack shade between storms.',
      },
      {
        name: 'Relief hall',
        needs: ['access', 'drain'],
        evidence:
          'Stairs keep wheelchair users outside the hall. Puddles also form at the back exit.',
      },
    ],
  },
];
const hindiEvidence = {
  summer: [
    'यात्री 40 मिनट तेज धूप में खड़े रहते हैं। पानी भरने का नल दो गलियाँ दूर है।',
    'क्लिनिक के एकमात्र प्रवेश पर सीढ़ियाँ हैं, इसलिए व्हीलचेयर से अंदर नहीं जा सकते। कतार धूप तक पहुँचती है।',
    'रात में भी घर गर्म रहते हैं और आराम के लिए कोई ठंडी जगह नहीं है। सभी के लिए एक ही नल है।',
  ],
  rain: [
    'हर तूफ़ान के बाद पानी भरने से स्कूल का फाटक बंद हो जाता है। पानी सूखने पर भी छोटे रास्ते में सीढ़ियाँ हैं।',
    'इस मौसम में पानी भरने का इकलौता नल बंद है। बारिश रुकने पर दुकानों के पास छाया भी नहीं है।',
    'सीढ़ियों के कारण व्हीलचेयर का इस्तेमाल करने वाले लोग हॉल में नहीं जा सकते। पीछे के निकास पर पानी भी जमा होता है।',
  ],
};
const hasText = (value) => typeof value === 'string' && value.trim().length > 0;
export function adapt(pack) {
  if (pack?.version !== VERSION || !Array.isArray(pack.wards)) throw Error('Unsupported pack');
  const ids = new Set();
  for (const w of pack.wards) {
    if (
      !w ||
      !/^[a-z][a-z-]*$/.test(w.id) ||
      typeof w.id !== 'string' ||
      ids.has(w.id) ||
      !hasText(w.name) ||
      !hasText(w.climate) ||
      !Array.isArray(w.levels) ||
      !w.levels.length ||
      !Number.isSafeInteger(w.budget)
    )
      throw Error('Invalid ward');
    ids.add(w.id);
    let required = 0;
    for (const l of w.levels) {
      if (
        !hasText(l?.name) ||
        !hasText(l.evidence) ||
        !Array.isArray(l.needs) ||
        l.needs.length !== 2 ||
        new Set(l.needs).size !== 2 ||
        l.needs.some((k) => typeof k !== 'string' || !Object.hasOwn(projects, k))
      )
        throw Error('Invalid site');
      required += projects[l.needs[0]].cost;
    }
    if (required > w.budget) throw Error('Unreachable priorities');
  }
  return pack.wards;
}
export async function loadWards(locale) {
  const lang = locale?.split('-')[0];
  const translations = lang === 'hi' ? hindiEvidence : null;
  const wards = english.map((w) => ({
    ...w,
    levels: w.levels.map((level, i) => {
      const evidence = translations?.[w.id]?.[i];
      return evidence ? { ...level, lang, evidence } : level;
    }),
  }));
  return adapt({ version: VERSION, wards });
}

const minimum = Math.min(...Object.values(projects).map((p) => p.cost));
export function affordable(ward, index, remaining, key) {
  return projects[key].cost + minimum * (ward.levels.length - index - 1) <= remaining;
}
export function evaluate(ward, moves) {
  if (!Array.isArray(moves) || moves.length > ward.levels.length) throw Error('Invalid plan');
  let remaining = ward.budget,
    score = 0;
  const log = moves.map((key, i) => {
    if (
      typeof key !== 'string' ||
      !Object.hasOwn(projects, key) ||
      !affordable(ward, i, remaining, key)
    )
      throw Error('Invalid placement');
    const level = ward.levels[i];
    const [priority, secondary] = level.needs;
    const points = key === priority ? 2 : key === secondary ? 1 : 0;
    remaining -= projects[key].cost;
    score += points;
    return { level, key, points, remaining, gap: key === priority ? secondary : priority };
  });
  return { log, score, remaining, complete: moves.length === ward.levels.length };
}
export function restore(wards, raw) {
  const save = JSON.parse(raw);
  const ward = wards.find((w) => w.id === save?.id);
  if (
    !ward ||
    save.version !== VERSION ||
    typeof save.practice !== 'boolean' ||
    typeof save.review !== 'boolean'
  )
    throw Error('Unavailable save');
  const state = evaluate(ward, save.moves);
  if (save.review && !state.log.length) throw Error('Missing placement');
  const { version, id, practice, review, moves } = save;
  return { version, id, practice, review, moves };
}
