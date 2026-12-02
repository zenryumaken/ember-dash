// A small seeded random generator (mulberry32): the same seed gives the same
// game, which is what makes the screenshot scenes repeatable.

export function createRandom(seed) {
  let state = seed | 0;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let mix = Math.imul(state ^ (state >>> 15), 1 | state);
    mix = (mix + Math.imul(mix ^ (mix >>> 7), 61 | mix)) ^ mix;
    return ((mix ^ (mix >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random value in [min, max). */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** One of the values, picked at random. */
export function pick(random, values) {
  return values[Math.floor(random() * values.length)];
}
