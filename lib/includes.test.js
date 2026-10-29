'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const includes = require('./includes');

describe('lib/includes', function () {
  it('finds an element of an array', function () {
    assert.equal(includes(['a', 'video'], 'video'), true);
    assert.equal(includes(['a video clip'], 'video'), false);
    assert.equal(includes([], 'video'), false);
    assert.equal(includes([NaN], NaN), true);
    assert.equal(includes([-0], 0), true);
    assert.equal(includes(new Array(2), undefined), true);
  });

  it('finds a substring of a string', function () {
    assert.equal(includes('a video clip', 'video'), true);
    assert.equal(includes('video', 'video'), true);
    assert.equal(includes('a clip', 'video'), false);
    assert.equal(includes('', 'video'), false);
    assert.equal(includes(new String('a video clip'), 'video'), true);
  });

  it('finds a value of an object, not a key', function () {
    assert.equal(includes({ a: 'video' }, 'video'), true);
    assert.equal(includes({ video: 1 }, 'video'), false);
    assert.equal(includes({}, 'video'), false);
  });

  it('reads an object with a length as a list', function () {
    assert.equal(includes({ length: 1, 0: 'video' }, 'video'), true);
    assert.equal(includes({ length: 1, 5: 'video' }, 'video'), false);
    assert.equal(includes({ length: 0, 0: 'video' }, 'video'), false);
    assert.equal(includes({ length: -1, a: 'video' }, 'video'), true);
    assert.equal(includes({ length: 1.5, a: 'video' }, 'video'), true);
    assert.equal(includes(Object.assign(() => {}, { a: 'video' }), 'video'), true);
  });

  it('finds nothing in what is not a collection', function () {
    [undefined, null, 0, 1, NaN, true, false, 10n, Symbol('s')].forEach(value => assert.equal(includes(value, 'video'), false, String(value && value.toString())));
  });
});
