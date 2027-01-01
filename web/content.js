// Shared between the browser, contributor tools and CI. This module has no DOM side effects.
export const offerings = ['incense', 'oil', 'flower'];
const tourFields =
  'name short bridge hall bellTower pond aerial ring soundOn soundOff night day language fullscreen exitFullscreen help close resume hintPanorama hintTouch hintDesktop look walk walkPanorama live panorama aerialHint move entering reload fail locations'.split(
    ' '
  );
const ritualFields =
  'enter resume guide exit prepare intro incense oil flower buy free direct confirm cost wallet demo back pay paid steps0 steps1 steps2 steps3 steps4 act0 actL actR act2 hint0 hint1 hint2 done0 done1 done2 wishText placeholder privacy write silent sealed bow auto kneel low higher finish blessing return repeat count wishes'.split(
    ' '
  );

function ensure(ok, message) {
  if (!ok) throw new Error(message);
}

function fields(value, names, context) {
  ensure(
    value && typeof value === 'object' && !Array.isArray(value),
    context + ' must be an object'
  );
  for (const name of names) ensure(Object.prototype.hasOwnProperty.call(value, name), context + ' missing ' + name);
  for (const key of Object.keys(value))
    ensure(names.includes(key), context + ' unknown field ' + key);
}

export function validateTags(tags) {
  ensure(Array.isArray(tags) && tags.length >= 1 && tags.length <= 80, 'List 1–80 languages');
  for (const tag of tags) {
    ensure(
      typeof tag === 'string' && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(tag),
      'Invalid locale tag'
    );
    ensure(Intl.getCanonicalLocales(tag)[0] === tag, 'Use the canonical language tag for ' + tag);
  }
  ensure(new Set(tags).size === tags.length, 'Duplicate language tag');
  return tags;
}

// The UI templates use double-quoted attributes. Keep locale data plain text.
// Personal wishes have a separate textContent-only path and allow punctuation.
function plain(value, id, limit = 650) {
  ensure(
    typeof value === 'string' && value.trim() && value.length <= limit,
    id + ' is empty or too long'
  );
  ensure(!/[<>"&\u0000-\u001f]/u.test(value), id + ' must be plain text. Use curly quotes.');
}

export function validateLocale(locale, tag) {
  fields(locale, ['tour', 'ritual'], tag);
  for (const [section, keys] of [
    ['tour', tourFields],
    ['ritual', ritualFields],
  ]) {
    // Optional so community translations made before the viewing mode
    // still load. New locale files can opt into these extra lines.
    const extras =
      section === 'tour'
        ? [
            'observe',
            'restoreUI',
            'closeup',
            'studyFace',
            'studyHands',
            'studyRobe',
            'studyGroup',
          ].filter((k) => Object.prototype.hasOwnProperty.call(locale.tour, k))
        : [];
    fields(locale[section], [...keys, ...extras], tag + '.' + section);
    for (const key of extras) plain(locale.tour[key], tag + '.tour.' + key);
    for (const key of keys) {
      if (key !== 'wishes') plain(locale[section][key], [tag, section, key].join('.'));
    }
  }
  const { wishes } = locale.ritual;
  ensure(
    Array.isArray(wishes) && wishes.length <= 8,
    tag + '.ritual.wishes must be a list of up to 8 phrases'
  );
  ensure(new Set(wishes).size === wishes.length, 'Duplicate preset wish in ' + tag);
  for (const w of wishes) plain(w, tag + '.ritual.wishes', 120);
  return locale;
}

export function validateSettings(settings, tags) {
  fields(
    settings,
    ['defaultLocale', 'showSimulatedCheckout', 'initialOfferings', 'demoAmounts', 'bowCount'],
    'settings'
  );
  const { defaultLocale, showSimulatedCheckout, initialOfferings, demoAmounts, bowCount } =
    settings;
  ensure(tags.includes(defaultLocale), 'Register the default language first');
  ensure(typeof showSimulatedCheckout === 'boolean', 'showSimulatedCheckout must be true or false');
  ensure(
    Array.isArray(initialOfferings) &&
      initialOfferings.every((id) => offerings.includes(id)) &&
      new Set(initialOfferings).size === initialOfferings.length,
    'Invalid initialOfferings'
  );
  fields(demoAmounts, offerings, 'demoAmounts');
  for (const n of Object.values(demoAmounts))
    ensure(Number.isInteger(n) && n >= 1 && n <= 99, 'Use demo amounts from 1 to 99');
  ensure(Number.isInteger(bowCount) && bowCount >= 1 && bowCount <= 9, 'Choose 1–9 bows');
  return settings;
}

export function selection(settings) {
  return offerings.map((id) => settings.initialOfferings.includes(id));
}

export function plan(settings, selected) {
  ensure(
    Array.isArray(selected) &&
      selected.length === 3 &&
      selected.every((v) => typeof v === 'boolean'),
    'Invalid choices'
  );
  const steps = offerings.flatMap((_, i) => (selected[i] ? [i] : []));
  const amount = steps.reduce((n, i) => n + settings.demoAmounts[offerings[i]], 0);
  // Steps 3 and 4 (wish, bow) are always available for free.
  return {
    amount,
    steps: [...steps, 3, 4],
    checkout: settings.showSimulatedCheckout && amount > 0,
  };
}

export function nextLamp(mask, target) {
  const bit = target === 1 ? 1 : target === 2 ? 2 : mask & 1 ? 2 : 1;
  return mask | bit;
}

export function chooseLocale(tags, fallback, query, saved) {
  return [query, saved, fallback].find((tag) => tags.includes(tag)) ?? tags[0];
}

export async function loadContent(read) {
  const [index, settings] = await Promise.all([read('locales/index.json'), read('settings.json')]);
  const tags = validateTags(index);
  validateSettings(settings, tags);
  const locales = await Promise.allSettled(
    tags.map(async (tag) => validateLocale(await read('locales/' + tag + '.json'), tag))
  );
  const available = Object.create(null);
  const errors = [];
  locales.forEach((result, i) => {
    if (result.status === 'fulfilled') available[tags[i]] = result.value;
    else errors.push({ tag: tags[i], message: result.reason?.message });
  });
  if (!Object.keys(available).length) throw new Error('No valid language packs');
  return { settings, available, errors };
}
