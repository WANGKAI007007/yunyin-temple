// Shared by the editor and the Node API. Only preset indices may leave the editor.
const original = { face: 3, hair: 4, robe: 3, color: 6, skin: 4, beads: 3 };
const current = { ...original, age: 3, build: 3, trim: 3 };

// The original six-field shape remains readable. Never accept a partial set of
// additions or unexpected keys, even on the old endpoints.
export function validAvatar(avatar) {
  if (!avatar || typeof avatar !== 'object' || Array.isArray(avatar)) return false;
  const size = Object.keys(avatar).length;
  const schema = size === Object.keys(original).length ? original : current;
  return size === Object.keys(schema).length && Object.entries(schema).every(
    ([key, count]) => Object.prototype.hasOwnProperty.call(avatar, key) &&
      Number.isInteger(avatar[key]) && avatar[key] >= 0 && avatar[key] < count
  );
}

export function validUsername(username) {
  if (typeof username !== 'string') return false;
  const name = username.trim().normalize('NFKC');
  // Thai vowels and tone marks may follow letters without a precomposed form.
  return /^[\p{L}\p{M}\p{N}_-]{2,24}$/u.test(name) && !/(^|[^\p{L}\p{M}])\p{M}/u.test(name);
}

export function validPassword(password) {
  if (typeof password !== 'string' || !password.trim() || /[\uD800-\uDFFF]/u.test(password)) return false;
  const length = [...password].length;
  return length >= 10 && length <= 128;
}
