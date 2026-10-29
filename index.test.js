'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { save, render, getCallout } = require('./index');

/**
 * @param {object} objec
 * @param {object} expected
 * @returns {object} the properties of object that expected names
 */
function pick(object, expected) {
  return Object.fromEntries(Object.keys(expected).map(key => [key, object[key]]));
}

describe('index', function () {
  const mockRef = '/_components/a/instances/foo';

  describe('save', function () {
    it('saves simple-list content descriptors as an array of strings in edit mode', function () {
      const mockData = {
          includeTags: [{text: 'a'}, {text: 'b'}],
          excludeTags: [{text: 'c'}],
          includeContentChannels: [{text: 'd'}],
          excludeContentChannels: [{text: 'e'}],
          includeFeatureTypes: [{text: 'f'}],
          excludeFeatureTypes: [{text: 'g'}],
          includeStoryCharacteristics: [{text: 'h'}],
          excludeStoryCharacteristics: [{text: 'i'}],
          sitePrefixes: [{text: 'j'}],
          crossposts: [{text: 'k'}],
          dedupeContexts: [{text: 'l'}]
        },
        expectedResult = {
          includeTags: ['a', 'b'],
          excludeTags: ['c'],
          includeContentChannels: ['d'],
          excludeContentChannels: ['e'],
          includeFeatureTypes: ['f'],
          excludeFeatureTypes: ['g'],
          includeStoryCharacteristics: ['h'],
          excludeStoryCharacteristics: ['i'],
          sitePrefixes: ['j'],
          crossposts: ['k'],
          dedupeContexts: ['l']
        };

      assert.deepStrictEqual(pick(save(mockRef, mockData, {edit: true}), expectedResult), expectedResult);
    });

    it('removes empty strings from arrays in edit mode', function () {
      const mockData = {
          includeTags: [{text: 'a'}, {text: ''}]
        },
        expectedResult = {
          includeTags: ['a']
        };

      assert.deepStrictEqual(pick(save(mockRef, mockData, {edit: true}), expectedResult), expectedResult);
    });

    // a bare host gets a slash: url-parse 1.4.0, which this repo's lockfile used to resolve, did not add it, but
    // url-parse 1.5 (what nymag/sites installs) does, and so do the built-in URL and the rewrite in lib/override-url
    it('converts https overrideUrls to http', function () {
      assert.equal(save(mockRef, {overrideUrl: 'https://foo.com'}, {}).overrideUrl, 'http://foo.com/');
      assert.equal(save(mockRef, {overrideUrl: 'https://www.thecut.com/article/a-story.html?utm=x#top'}, {}).overrideUrl, 'http://www.thecut.com/article/a-story.html?utm=x#top');
    });

    it('converts relative overrideUrls to http', function () {
      assert.equal(save(mockRef, {overrideUrl: '//foo.com'}, {}).overrideUrl, 'http://foo.com/');
    });

    it('leaves a missing or empty overrideUrl alone', function () {
      assert.equal(save(mockRef, {overrideUrl: ''}, {}).overrideUrl, '');
      assert.equal(save(mockRef, {overrideUrl: null}, {}).overrideUrl, null);
      assert.equal(Object.hasOwn(save(mockRef, {}, {}), 'overrideUrl'), false);
    });

    it('sets cuneiformIgnore from disabled, or from botIgnore when disabled is not set', function () {
      assert.equal(save(mockRef, {disabled: true}, {}).cuneiformIgnore, true);
      assert.equal(save(mockRef, {botIgnore: true}, {}).cuneiformIgnore, true);
      assert.equal(save(mockRef, {disabled: false, botIgnore: true}, {}).cuneiformIgnore, true);
      assert.equal(save(mockRef, {disabled: true, botIgnore: false}, {}).cuneiformIgnore, true);
      assert.equal(save(mockRef, {disabled: false, botIgnore: false}, {}).cuneiformIgnore, false);
      assert.equal(save(mockRef, {}, {}).cuneiformIgnore, undefined);
    });

    it('sets cuneiformScopes from dedupeContexts, and the query from the descriptors and the site', function () {
      const result = save(mockRef, {dedupeContexts: ['a', 'b'], includeTags: ['t'], elasticIndex: 'idx'}, {site: {slug: 'nym'}});

      assert.deepStrictEqual(result.cuneiformScopes, ['a', 'b']);
      assert.equal(result.cuneiformQuery.index, 'idx');
      assert.deepStrictEqual(result.cuneiformQuery.body.query.bool.should, [{term: {site: 'nym'}}]);
    });

    it('changes and returns the data it was given, and works without locals', function () {
      const data = {includeTags: [{text: 'a'}]},
        result = save(mockRef, data);

      assert.equal(result, data);
      assert.deepStrictEqual(data.includeTags, [{text: 'a'}]);
      assert.deepStrictEqual(save(mockRef, {includeTags: [{text: 'a'}]}, {edit: true}).includeTags, ['a']);
    });

    it('pins the component to the article at the overrideUrl', function () {
      const result = save(mockRef, {overrideUrl: 'https://www.thecut.com/article/a-story.html', includeTags: ['a']}, {});

      assert.equal(result.cuneiformPinned, true);
      assert.deepStrictEqual(result.cuneiformQuery.body.query, {term: {canonicalUrl: 'http://www.thecut.com/article/a-story.html'}});
    });
  });

  describe('render', function () {
    it('returns input data', function () {
      const mockData = {};

      assert.equal(render(mockRef, mockData), mockData);
    });

    it('renders simple-list content descriptors as an array of {text: string} objects in edit mode', function () {
      const mockData = {
          includeTags: ['a', 'b'],
          excludeTags: ['c'],
          includeContentChannels: ['d'],
          excludeContentChannels: ['e'],
          includeFeatureTypes: ['f'],
          excludeFeatureTypes: ['g'],
          includeStoryCharacteristics: ['h'],
          excludeStoryCharacteristics: ['i'],
          sitePrefixes: ['j'],
          crossposts: ['k'],
          dedupeContexts: ['l']
        },
        expectedResult = {
          includeTags: [{text: 'a'}, {text: 'b'}],
          excludeTags: [{text: 'c'}],
          includeContentChannels: [{text: 'd'}],
          excludeContentChannels: [{text: 'e'}],
          includeFeatureTypes: [{text: 'f'}],
          excludeFeatureTypes: [{text: 'g'}],
          includeStoryCharacteristics: [{text: 'h'}],
          excludeStoryCharacteristics: [{text: 'i'}],
          sitePrefixes: [{text: 'j'}],
          crossposts: [{text: 'k'}],
          dedupeContexts: [{text: 'l'}]
        };

      assert.deepStrictEqual(render(mockRef, mockData, {edit: true}), expectedResult);
    });
  });

  describe('getCallout', function () {
    it('returns an empty string if there is no article data', function () {
      assert.equal(getCallout(), '');
    });

    it('returns an empty string if the article data has no tags set', function () {
      assert.equal(getCallout({}), '');
    });

    it('returns an empty string if the article has an empty tags array', function () {
      assert.equal(getCallout({tags: []}), '');
    });

    it('returns an empty string if the article has no relevant tags', function () {
      assert.equal(getCallout({tags: ['foo']}), '');
    });

    it('returns "video" if article has the tag "video"', function () {
      assert.equal(getCallout({tags: ['video']}), 'video');
    });

    it('returns "video" if the article has the tag "original video"', function () {
      assert.equal(getCallout({tags: ['original video']}), 'video');
    });

    it('finds the tags in a string or an object of tags too', function () {
      assert.equal(getCallout({tags: 'a video clip'}), 'video');
      assert.equal(getCallout({tags: {a: 'gallery'}}), 'gallery');
      assert.equal(getCallout({tags: null}), '');
      assert.equal(getCallout({tags: 5}), '');
    });

    it('works as an array callback, which passes the index and the array too', function () {
      assert.deepStrictEqual([{tags: ['video']}, {tags: ['gallery']}, {}].map(getCallout), ['video', 'gallery', '']);
    });

    it('returns "gallery" if the article has the tag "gallery"', function () {
      assert.equal(getCallout({tags: ['gallery']}), 'gallery');
    });

    it('prefers "video" to "gallery"', function () {
      assert.equal(getCallout({tags: ['video', 'gallery']}), 'video');
    });
  });
});
