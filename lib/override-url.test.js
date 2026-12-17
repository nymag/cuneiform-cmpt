'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const toHttp = require('./override-url'),
  golden = require('../test/override-url.golden.json');

// What the rewrite does, one behavior at a time. These are what url-parse 1.5.1 made of the same strings
// (nymag/sites installs that version), so a change that breaks one of them changes what the editors' pins match.
const DOCUMENTED = {
  'turns the scheme into http and keeps the rest': [
    ['https://www.thecut.com/article/some-story.html', 'http://www.thecut.com/article/some-story.html'],
    ['http://www.thecut.com/article/some-story.html', 'http://www.thecut.com/article/some-story.html'],
    ['HTTPS://www.thecut.com/a', 'http://www.thecut.com/a'],
    ['ftp://foo.com/a', 'http://foo.com/a']
  ],
  'adds a slash to a host with no path, before the query and the hash': [
    ['https://foo.com', 'http://foo.com/'],
    ['//foo.com', 'http://foo.com/'],
    ['https://foo.com?b=c', 'http://foo.com/?b=c'],
    ['https://foo.com#f', 'http://foo.com/#f']
  ],
  'lowercases the host and nothing else': [
    ['HTTPS://WWW.TheCut.com/Article/X.html?Q=A#Top', 'http://www.thecut.com/Article/X.html?Q=A#Top']
  ],
  'keeps the query and the hash as they are, a question mark after a hash belongs to the hash': [
    ['https://foo.com/a?b=c&d=e#f', 'http://foo.com/a?b=c&d=e#f'],
    ['https://foo.com/a#f?b=c', 'http://foo.com/a#f?b=c']
  ],
  'reads what has no scheme as a host or a path, not as relative to anything': [
    ['//foo.com/a', 'http://foo.com/a'],
    ['///foo.com/a', 'http://foo.com/a'],
    ['www.thecut.com/article/x.html', 'http://www.thecut.com/article/x.html'],
    ['www.thecut.com', 'http://www.thecut.com'],
    ['/article/x.html', 'http:///article/x.html'],
    ['article/x.html', 'http://article/x.html'],
    ['?a=b', 'http://?a=b'],
    ['#a', 'http://#a']
  ],
  'drops a port that is the default of the scheme it came with, and zero': [
    ['https://foo.com:443/a', 'http://foo.com/a'],
    ['http://foo.com:80/a', 'http://foo.com/a'],
    ['ftp://foo.com:21/a', 'http://foo.com/a'],
    ['http://foo.com:0/a', 'http://foo.com/a'],
    ['file://foo.com:8080/a', 'http://foo.com/a']
  ],
  'keeps every other port, even http\'s 80 on an https address': [
    ['https://foo.com:80/a', 'http://foo.com:80/a'],
    ['http://foo.com:443/a', 'http://foo.com:443/a'],
    ['https://foo.com:8080/a', 'http://foo.com:8080/a'],
    ['//foo.com:8080/a', 'http://foo.com:8080/a'],
    ['//foo.com:/a', 'http://foo.com:/a']
  ],
  'reads "host:" at the start as a scheme': [
    ['foo.com:8080/a', 'http://8080/a'],
    ['javascript:alert(1)', 'http://alert(1)'],
    ['mailto:a@b.com', 'http://a@b.com']
  ],
  'keeps the user and the password, up to the first @ and the second colon': [
    ['https://user@foo.com/a', 'http://user@foo.com/a'],
    ['https://user:pass@foo.com/a', 'http://user:pass@foo.com/a'],
    ['https://user:pa:ss@foo.com/a', 'http://user:pa@foo.com/a'],
    ['https://a@b@foo.com/a', 'http://a@b@foo.com/a'],
    ['https://foo.com/a@b', 'http://foo.com/a@b']
  ],
  'drops a password that has no user': [
    ['https://:pass@foo.com/a', 'http://foo.com/a']
  ],
  'trims blanks from the start only': [
    ['  https://foo.com/a', 'http://foo.com/a'],
    ['\t\u00a0\ufeffhttps://foo.com/a', 'http://foo.com/a'],
    ['https://foo.com/a  ', 'http://foo.com/a  '],
    ['  https://example.com/story  ', 'http://example.com/story  ']
  ],
  'does not encode, decode or tidy the path, the query or the hash': [
    ['https://foo.com/a b', 'http://foo.com/a b'],
    ['https://foo.com/a\tb', 'http://foo.com/a\tb'],
    ['https://foo.com/caf\u00e9?q=\u00e9#\u00e9', 'http://foo.com/caf\u00e9?q=\u00e9#\u00e9'],
    ['https://b\u00fccher.de/', 'http://b\u00fccher.de/'],
    ['https://foo.com/a/../b/./c', 'http://foo.com/a/../b/./c'],
    ['https://foo.com/%7Efoo/%2e%2e', 'http://foo.com/%7Efoo/%2e%2e'],
    ['https://foo.com/a%2', 'http://foo.com/a%2']
  ],
  'reads the first backslash as a slash and no other': [
    ['https:\\\\foo.com\\a\\b', 'http://foo.com/a\\b'],
    ['https://foo.com\\a\\b', 'http://foo.com/a\\b'],
    ['https://foo.com/a\\b\\c', 'http://foo.com/a/b\\c']
  ],
  'ends the path of an address with no host at the first line break': [
    ['a\nb', 'http://a'],
    ['/a\nb', 'http:///a']
  ],
  'turns nothing but blanks into http://': [
    ['   ', 'http://']
  ],
  'takes anything with a toString': [
    [12345, 'http://12345'],
    [true, 'http://true'],
    [['https://foo.com/a', 'b'], 'http://foo.com/a,b'],
    [{ toString: () => '//foo.com/z' }, 'http://foo.com/z']
  ]
};

describe('lib/override-url', function () {
  for (const [title, cases] of Object.entries(DOCUMENTED)) {
    it(title, function () {
      for (const [address, expected] of cases) {
        assert.equal(toHttp(address), expected, `toHttp(${JSON.stringify(address)})`);
      }
    });
  }

  it('throws, as url-parse did, when the address cannot be turned into a string', function () {
    assert.throws(() => toHttp(Object.create(null)), TypeError);
    assert.throws(() => toHttp({ toString() { throw new RangeError('no'); } }), RangeError);
  });

  it('takes very long addresses', function () {
    const long = 'a'.repeat(100000);

    assert.equal(toHttp('https://foo.com/' + long), 'http://foo.com/' + long);
    assert.equal(toHttp(' '.repeat(100000) + 'https://foo.com'), 'http://foo.com/');
    assert.equal(toHttp('/'.repeat(100000)), 'http://');
  });

  it(`gives what url-parse gave for ${golden.cases.length} more addresses (${golden.generatedWith}): real article URLs, every odd shape, random strings`, function () {
    const wrong = golden.cases.filter(([address, expected]) => toHttp(address) !== expected);

    assert.deepStrictEqual(wrong.slice(0, 5).map(([address, expected]) => [address, expected, toHttp(address)]), []);
  });
});
