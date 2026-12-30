import { readFile, writeFile, rename, rm } from 'node:fs/promises';
import { validateTags, validateLocale } from '../web/content.js';
const [tag, base = 'en', name, short] = process.argv.slice(2);
const dir = new URL('../web/locales/', import.meta.url);
const json = async (n) => JSON.parse(await readFile(new URL(n + '.json', dir), 'utf8'));
if (!tag || !name || !short) throw Error('npm run locale -- fr en Français FR');
const tags = validateTags(await json('index'));
if (!tags.includes(base)) throw Error('Unknown source locale ' + base);
validateTags([...tags, tag]);
const seed = await json(base);
seed.tour.name = name;
seed.tour.short = short;
validateLocale(seed, tag);
const target = new URL(tag + '.json', dir);
const tmp = new URL('.index-' + process.pid + '.tmp', dir);
await writeFile(target, JSON.stringify(seed, null, 2) + '\n', { flag: 'wx' });
try {
  await writeFile(tmp, JSON.stringify([...tags, tag], null, 2) + '\n', { flag: 'wx' });
  await rename(tmp, new URL('index.json', dir));
} catch (error) {
  await rm(target);
  await rm(tmp, { force: true });
  throw error;
}
console.log(
  'Template created in web/locales/' +
    tag +
    '.json. Translate all values before opening a PR. Restart npm start to preview /?lang=' +
    tag
);
