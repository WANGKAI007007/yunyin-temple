import { validAvatar } from './identity-rules.js';

const newDefaults = { age: 0, build: 1, trim: 0 };
export const startingLook = { face: 0, hair: 0, robe: 0, color: 0, skin: 1, beads: 1, ...newDefaults };

// Hydrate old saves at the client boundary, without changing data on read.
function expanded(look) {
  return { ...newDefaults, ...look };
}
export const guestSlot = 'yunyin-guest-look-v1';
export const fittingSlot = 'yunyin-fitting-v1';

export function getLook(storage, key) {
  try {
    const value = JSON.parse(window[storage].getItem(key));
    return validAvatar(value) ? expanded(value) : null;
  } catch {
    return null;
  }
}

export function putLook(storage, key, appearance) {
  try {
    if (appearance === null) window[storage].removeItem(key);
    else if (validAvatar(appearance)) window[storage].setItem(key, JSON.stringify(expanded(appearance)));
    else return false;
    return true;
  } catch {
    return false;
  }
}

export function sameLook(a, b) {
  if (!a || !b) return a === b;
  const left = expanded(a), right = expanded(b);
  return Object.keys(startingLook).every(key => left[key] === right[key]);
}

export function identityKey(user) {
  return user?.key || user?.username || '';
}

const endpoints = {
  me: 'GET', register: 'POST', login: 'POST', logout: 'POST', avatar: 'PUT',
};

export async function accountCall(action, data, expected = '') {
  const method = endpoints[action];
  if (!method || typeof method !== 'string') throw Error('unavailable');
  if (action === 'avatar') {
    if (!validAvatar(data?.avatar) || Object.keys(data).length !== 1) throw Error('invalid_avatar');
    data = { avatar: expanded(data.avatar) };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const headers = { Accept: 'application/json' };
    if (method !== 'GET') headers['Content-Type'] = 'application/json';
    if (expected) headers['X-Yunyin-Account'] = encodeURIComponent(expected);
    const response = await fetch('/api/' + action, {
      method, headers, credentials: 'same-origin', mode: 'same-origin',
      redirect: 'error', cache: 'no-store', signal: controller.signal,
      body: method === 'GET' ? undefined : JSON.stringify(data),
    });
    const result = await response.json();
    if (!response.ok) throw Error(result?.error || 'unavailable');
    const person = result.user;
    if (person === null && ['me', 'logout'].includes(action)) return null;
    if (!identityKey(person) || typeof identityKey(person) !== 'string' ||
        !(person.avatar === null || validAvatar(person.avatar))) throw Error('unavailable');
    if (expected && identityKey(person) !== expected) throw Error('account_changed');
    return person.avatar === null ? person : { ...person, avatar: expanded(person.avatar) };
  } finally {
    clearTimeout(timer);
  }
}
