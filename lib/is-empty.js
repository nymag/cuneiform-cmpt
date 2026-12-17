'use strict';

/**
 * @param {*} value
 * @returns {boolean} whether it has an own enumerable property
 */
function hasOwnEntries(value) {
  for (const key in value) {
    if (Object.hasOwn(value, key)) {
      return true;
    }
  }

  return false;
}

/**
 * Whether a content descriptor is empty, the way lodash's isEmpty decided it (an empty descriptor adds nothing to the
 * query): nothing, an empty string or array, a Map or Set with no entries, and any other value with no own enumerable
 * properties. That makes a number or a boolean "empty" too, so `disabled: true` never reaches a transform, and an
 * object or a non-empty string, which a transform cannot read as a list, does.
 * Descriptors come from JSON, which has no typed arrays, arguments objects or array-likes with a splice, so what
 * lodash does with those (empty when their length is 0) is not copied.
 * @param {*} value
 * @returns {boolean}
 */
function isEmpty(value) {
  if (value === null || value === undefined) {
    return true;
  }

  if (typeof value === 'string' || Array.isArray(value)) {
    return value.length === 0;
  }

  if (value instanceof Map || value instanceof Set) {
    return value.size === 0;
  }

  return !hasOwnEntries(value);
}

module.exports = isEmpty;
