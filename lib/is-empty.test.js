'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const isEmpty = require('./is-empty');

// the same answers lodash's isEmpty gave for these
const EMPTY = [null, undefined, '', [], {}, new Map(), new Set(), Object.create(null), 0, 1, NaN, true, false, 10n, Symbol('s'), new Date(), /x/, () => {}],
  NOT_EMPTY = ['a', ' ', [0], [undefined], [[]], new Array(2), { a: undefined }, { length: 0 }, { length: 2 }, { constructor: 1 }, new Map([[1, 2]]), new Set([1]),
    JSON.parse('{"__proto__": 1}'), new String('a'), Object.assign(() => {}, { a: 1 })];

describe('lib/is-empty', function () {
  it('is empty for nothing, an empty string or list, and anything with no own enumerable property (a number, a boolean, a Date)', function () {
    EMPTY.forEach(value => assert.equal(isEmpty(value), true, String(Object.prototype.toString.call(value))));
  });

  it('is not empty for what holds something', function () {
    NOT_EMPTY.forEach(value => assert.equal(isEmpty(value), false, String(Object.prototype.toString.call(value))));
  });

  it('counts own enumerable properties only', function () {
    assert.equal(isEmpty(Object.create({ inherited: 1 })), true);
    assert.equal(isEmpty({ [Symbol('s')]: 1 }), true);
    assert.equal(isEmpty(Object.defineProperty({}, 'hidden', { value: 1 })), true);
  });
});
