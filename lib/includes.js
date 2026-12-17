'use strict';

/**
 * @param {*} value
 * @returns {boolean} whether it has a length that makes it a list: not a function, an integer from 0 to 2^53 - 1
 */
function isArrayLike(value) {
  return value !== null && value !== undefined && typeof value !== 'function' && Number.isSafeInteger(value.length) && value.length >= 0;
}

/**
 * Whether a collection holds a value, the way lodash's includes decided it: a string by substring, an array (or
 * anything with a length) by element, any other object by its own enumerable values, and nothing else holds anything.
 * That is how `tags` can be a string or an object and still be searched.
 * @param {*} collection
 * @param {*} value
 * @returns {boolean}
 */
function includes(collection, value) {
  if (typeof collection === 'string' || collection instanceof String) {
    return collection.includes(value);
  }

  return Array.prototype.includes.call(isArrayLike(collection) ? collection : Object.values(Object(collection ?? [])), value);
}

module.exports = includes;
