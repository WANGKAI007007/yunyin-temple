import { validAvatar } from './identity-rules.js';

export const startingLook = { face: 0, hair: 0, robe: 0, color: 0, skin: 1, beads: 1 };
export const guestSlot = 'yunyin-guest-look-v1';
export const fittingSlot = 'yunyin-fitting-v1';

export function getLook(storage, key) {
  try {
    const value = JSON.parse(window[storage].getItem(key));
    return validAvatar(value) ? value : null;
  } catch {
    return null;
  }
}

export function putLook(storage, key, appearance) {
  try {
    if (appearance === null) window[storage].removeItem(key);
    else if (validAvatar(appearance)) window[storage].setItem(key, JSON.stringify(appearance));
    else return false;
    return true;
  } catch {
    return false;
  }
}

export function sameLook(a, b) {
  return Object.keys(startingLook).every(key => a?.[key] === b?.[key]);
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
    return person;
  } finally {
    clearTimeout(timer);
  }
}
