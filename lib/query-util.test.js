'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { isDeepStrictEqual } = require('node:util');
const lib = require('./query-util'),
  constants = require('./constants');

/**
 * @param {Array} lis
 * @param {*} item
 */
function assertIncludes(list, item) {
  assert.ok(list.some(candidate => isDeepStrictEqual(candidate, item)), `${JSON.stringify(list)} does not include ${JSON.stringify(item)}`);
}

/**
 * @param {Array} actual
 * @param {Array} expected
 */
function assertSameMembers(actual, expected) {
  const byJson = (a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b));

  assert.deepStrictEqual([...actual].sort(byJson), [...expected].sort(byJson));
}

describe('lib/query-util', function () {
  describe('buildQuery', function () {
    it('overrideUrl finds article with canonicalUrl', function () {
      assert.deepStrictEqual(lib.buildQuery({overrideUrl: 'http://www.foo.com'}).body.query, {
        term: {canonicalUrl: 'http://www.foo.com'}
      });
    });

    it('limits fields to ELASTIC_FIELDS', function () {
      assert.deepStrictEqual(lib.buildQuery({}).body._source, constants.ELASTIC_FIELDS);
    });

    it('no other content descriptors have an effect if overrideUrl is set', function () {
      const descriptors = {
          overrideUrl: 'http://www.foo.com',
          includeTags: ['a','b'],
          excludeTags: ['a','b'],
          includeFeatureTypes: ['a'],
          includeContentChannels: ['a','b'],
          includeStoryCharacteristics: ['a'],
          excludeStoryCharacteristics: ['a'],
          sitePrefixes: ['www.thecut.com']
        };

      assert.deepStrictEqual(lib.buildQuery(descriptors).body.query,
        {term: {canonicalUrl: 'http://www.foo.com'}}
      );
    });

    it('includeTags sets query to include ANY of the specified tags', function () {
      const result = lib.buildQuery({includeTags: ['a','b']});

      assert.deepStrictEqual(result.body.query, {
        bool: {
          filter: [{
            bool: {
              should: [
                {term: {tags: 'a'}},
                {term: {tags: 'b'}}
              ],
              minimum_should_match: 1
            }
          }]
        }
      });
    });

    it('excludeTags sets query to exclude ALL of the specified tags', function () {
      const result = lib.buildQuery({excludeTags: ['a','b']});

      assert.deepStrictEqual(result.body.query, {
        bool: {
          must_not: [
            {term: {tags: 'a'}},
            {term: {tags: 'b'}}
          ]
        }
      });
    });

    it('includeContentChannels sets query to include ANY of specified content channels', function () {
      const result = lib.buildQuery({includeContentChannels: ['a','b']});

      assert.deepStrictEqual(result.body.query, {
        bool: {
          filter: [
            {
              bool: {
                should: [
                  {term: {contentChannel: 'a'}},
                  {term: {contentChannel: 'b'}}
                ],
                minimum_should_match: 1
              }
            }
          ]
        }
      });
    });

    it('includeFeatureTypes sets query to include ANY of the specified feature types', function () {
      const result = lib.buildQuery({includeFeatureTypes: ['a', 'b']});

      assert.deepStrictEqual(result.body.query, {
        bool: {
          filter: [
            {
              bool: {
                should: [
                  {term: {'featureTypes.a': true}},
                  {term: {'featureTypes.b': true}}
                ],
                minimum_should_match: 1
              }
            }
          ]
        }
      });
    });

    it('excludeFeatureTypes sets query to exclude specified feature types', function () {
      const result = lib.buildQuery({excludeFeatureTypes: ['a', 'b']});

      assert.deepStrictEqual(result.body.query, {
        bool: {
          must_not: [
            {term: {'featureTypes.a': true}},
            {term: {'featureTypes.b': true}}
          ]
        }
      });
    });

    it('includeStoryCharacteristics sets query to include ALL of the specified story characteristics', function () {
      const result = lib.buildQuery({includeStoryCharacteristics: ['a', 'b']});

      assert.deepStrictEqual(result.body.query, {
        bool: {
          filter: [
            {term: {'storyCharacteristics.a': true}},
            {term: {'storyCharacteristics.b': true}}
          ]
        }
      });
    });

    it('excludeStoryCharacteristics sets query to exclude specified story characteristics', function () {
      const result = lib.buildQuery({excludeStoryCharacteristics: ['a', 'b']});

      assert.deepStrictEqual(result.body.query, {
        bool: {
          must_not: [
            {term: {'storyCharacteristics.a': true}},
            {term: {'storyCharacteristics.b': true}}
          ]
        }
      });
    });

    it('includeFeeds sets query to include ALL of the specified feeds', function () {
      const result = lib.buildQuery({includeFeeds: ['a', 'b']});

      assert.deepStrictEqual(result.body.query, {
        bool: {
          filter: [
            {term: {'feeds.a': true}},
            {term: {'feeds.b': true}}
          ]
        }
      });
    });

    it('excludeFeeds sets query to exclude specified feeds', function () {
      const result = lib.buildQuery({excludeFeeds: ['a', 'b']});

      assert.deepStrictEqual(result.body.query, {
        bool: {
          must_not: [
            {term: {'feeds.a': true}},
            {term: {'feeds.b': true}}
          ]
        }
      });
    });

    it('sitePrefixes sets query to only include documents with specified site prefix and its crossposts' , function () {
      const result = lib.buildQuery({sitePrefixes: ['http://a.com', 'http://b.com']});

      assert.deepStrictEqual(result.body.query, {
        bool: {
          should: [
            {prefix: {canonicalUrl: 'http://a.com'}},
            {prefix: {canonicalUrl: 'http://b.com'}}
          ],
          minimum_should_match: 1
        }
      });
    });

    it('crossposts sets query to only include documents that are crossposts for the specified site slugs', function () {
      const result = lib.buildQuery({crossposts: ['foo', 'bar']});

      assert.deepStrictEqual(result.body.query, {
        bool: {
          should: [
            {term: {'crosspost.foo': true}},
            {term: {'crosspost.bar': true}}
          ],
          minimum_should_match: 1
        }
      });
    });

    it('siteSlugs sets query to only include documents with specified site slugs', function () {
      const result = lib.buildQuery({siteSlugs: ['foo', 'bar']});

      assertIncludes(result.body.query.bool.should, {term: {site: 'foo'}});
      assertIncludes(result.body.query.bool.should, {term: {site: 'bar'}});
    });

    it('automatically includes site slug from locals', function () {
      const result = lib.buildQuery({siteSlugs: ['foo', 'bar']}, {site: {slug: 'zar'}});

      assertIncludes(result.body.query.bool.should, {term: {site: 'zar'}});
      assertIncludes(result.body.query.bool.should, {term: {site: 'foo'}});
      assertIncludes(result.body.query.bool.should, {term: {site: 'bar'}});
    });

    it('automatically includes site slug from locals when siteSlugs is undefined', function () {
      const result = lib.buildQuery({}, {site: {slug: 'zar'}});

      assertIncludes(result.body.query.bool.should, {term: {site: 'zar'}});
    });


    it('join sitePrefixes, crossposts, and siteSlugs within the same should clause (i.e. use an OR relationship)', function () {
      const result = lib.buildQuery({
        crossposts: ['foo', 'bar'],
        sitePrefixes: ['http://a.com', 'http://b.com'],
        siteSlugs: ['c', 'd']
      });

      assertSameMembers(result.body.query.bool.should, [
        {prefix: {canonicalUrl: 'http://a.com'}},
        {prefix: {canonicalUrl: 'http://b.com'}},
        {term: {'crosspost.foo': true}},
        {term: {'crosspost.bar': true}},
        {term: {site: 'c'}},
        {term: {site: 'd'}}
      ]);
      assert.equal(result.body.query.bool.minimum_should_match, 1);
    });

    it('ignores contentDescriptors that are empty', function () {
      const result = lib.buildQuery({
        includeFeatureTypes: []
      });

      assert.deepStrictEqual(result.body.query, {bool: {}});
    });

    it('adds the clauses in the order of the content descriptors, not of the data', function () {
      const result = lib.buildQuery({
        siteSlugs: ['s'],
        includeTags: ['t'],
        excludeTags: ['x'],
        crossposts: ['c']
      });

      assert.deepStrictEqual(result.body.query, {
        bool: {
          minimum_should_match: 1,
          should: [
            {term: {'crosspost.c': true}},
            {term: {site: 's'}}
          ],
          must_not: [{term: {tags: 'x'}}],
          filter: [{bool: {should: [{term: {tags: 't'}}], minimum_should_match: 1}}]
        }
      });
      assert.deepStrictEqual(Object.keys(result.body.query.bool), ['minimum_should_match', 'should', 'must_not', 'filter']);
    });

    it('adds the site of the locals last when siteSlugs is not in the data, after the other descriptors', function () {
      const result = lib.buildQuery({includeTags: ['t'], crossposts: ['c']}, {site: {slug: 'zar'}});

      assert.deepStrictEqual(Object.keys(result.body.query.bool), ['minimum_should_match', 'should', 'filter']);
      assert.deepStrictEqual(result.body.query.bool.should, [{term: {'crosspost.c': true}}, {term: {site: 'zar'}}]);
    });

    it('ignores content descriptors that are nothing, empty, or not a list that can be empty (numbers, booleans)', function () {
      const result = lib.buildQuery({
        includeTags: undefined,
        excludeTags: null,
        includeFeeds: '',
        excludeFeeds: {},
        crossposts: 0,
        siteSlugs: true,
        includeFeatureTypes: false,
        disabled: true,
        botIgnore: true,
        notADescriptor: ['a']
      });

      assert.deepStrictEqual(result.body.query, {bool: {}});
    });

    it('throws for a content descriptor that is a string or an object with something in it, as it cannot be read as a list', function () {
      assert.throws(() => lib.buildQuery({includeTags: 'a'}), TypeError);
      assert.throws(() => lib.buildQuery({excludeTags: {a: 1}}), TypeError);
    });

    it('limits the results to one article unless the data has a limit', function () {
      assert.equal(lib.buildQuery({}).body.size, 1);
      assert.equal(lib.buildQuery({limit: 0}).body.size, 1);
      assert.equal(lib.buildQuery({limit: 5}).body.size, 5);
    });

    it('sets cuneiformPinned on the data: true for an overrideUrl, false without', function () {
      const pinned = {overrideUrl: 'http://a.com/b'},
        free = {};

      lib.buildQuery(pinned);
      lib.buildQuery(free);
      assert.equal(pinned.cuneiformPinned, true);
      assert.equal(free.cuneiformPinned, false);
    });

    it('needs data', function () {
      assert.throws(() => lib.buildQuery(), TypeError);
    });

    it('derives index from elasticIndex content descriptor', function () {
      const result = lib.buildQuery({
        elasticIndex: 'foo'
      });

      assert.equal(result.index, 'foo');
    });

  });

});
