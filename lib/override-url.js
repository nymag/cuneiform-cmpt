'use strict';

/**
 * Saving a component turns its overrideUrl into an http URL, because the
 * canonicalUrl of an article is stored as http in Elastic and the pin is a
 * `term` query on that field, so the string has to match byte for byte.
 *
 * This used to be url-parse (`set('protocol', 'http:')`, then `toString()`).
 * That parser splits a string at the first `#`, `?`, `/` and `@` and writes the
 * pieces back; it does not validate or normalize anything. The built-in URL
 * does: it percent-encodes, punycodes, removes dot segments, drops tabs and
 * trailing blanks, reads a bare host as a path and throws on what it cannot
 * parse. Any of that changes the string, and an overrideUrl that stops matching
 * empties the slot on the page, so the steps of url-parse that matter here are
 * kept as they were instead of switching to different rules. The cases in
 * test/override-url.golden.json were made with url-parse 1.5.1, the version
 * nymag/sites installs.
 */

// what url-parse trims from the start of the address (and only from the start)
const LEADING_BLANKS = /^[\t\n\v\f\r \xa0\u{1680}\u{180e}\u{2000}-\u{200a}\u{202f}\u{205f}\u{3000}\u{2028}\u{2029}\u{feff}]+/u,
  // "scheme:", then the slashes after it, then the rest
  SCHEME_AND_SLASHES = /^([a-z][a-z0-9.+-]*:)?([\\/]{1,})?([\S\s]*)/i,
  PORT = /:(\d+)$/,
  // without an authority (no "//") the whole address up to a line break is the path
  FIRST_LINE = /(.*)/,
  DEFAULT_PORTS = new Map([['http', 80], ['ws', 80], ['https', 443], ['wss', 443], ['ftp', 21], ['gopher', 70]]);

/**
 * @param {string} text
 * @param {string} marker
 * @returns {string[]} the text before the first marker and the text from the marker on ('' when there is none)
 */
function cut(text, marker) {
  const index = text.indexOf(marker);

  return index === -1 ? [text, ''] : [text.slice(0, index), text.slice(index)];
}

/**
 * Whether the port is dropped from the host: it is empty, zero or the default
 * port of the scheme the address came with (not the http it is turned into).
 * @param {string} port
 * @param {string} scheme lowercase and without the colon
 * @returns {boolean}
 */
function dropsPort(port, scheme) {
  const number = +port;

  return !number || scheme === 'file' || number === DEFAULT_PORTS.get(scheme);
}

/**
 * @param {string} userinfo 'user', 'user:password' or ''
 * @returns {string} 'user@' or 'user:password@'; only the user and the password up to the next colon count, and a
 *   password without a user is dropped
 */
function credentialsOf(userinfo) {
  const [user, password] = userinfo.split(':');

  return user ? user + (password ? ':' + password : '') + '@' : '';
}

/**
 * @param {string} authority 'host', 'user@host' or 'user:password@host', the port included
 * @returns {string[]} the credentials as they are written back ('user@', 'user:password@' or '') and the host with its port
 */
function splitUserinfo(authority) {
  // the first @ ends the userinfo
  const at = authority.indexOf('@');

  return at === -1 ? ['', authority] : [credentialsOf(authority.slice(0, at)), authority.slice(at + 1)];
}

/**
 * @param {string} hostAndPort
 * @param {string} scheme the scheme the address came with
 * @returns {string[]} the host as it is written back (lowercase, with the port unless it is dropped) and the host without the port
 */
function hostOf(hostAndPort, scheme) {
  const port = PORT.exec(hostAndPort),
    hostname = (port ? hostAndPort.slice(0, port.index) : hostAndPort).toLowerCase();

  return [port && !dropsPort(port[1], scheme) ? hostAndPort.toLowerCase() : hostname, hostname];
}

/**
 * @param {*} address a string, or something with a toString
 * @returns {object} the scheme (lowercase, without the colon), the authority (user, password, host and port) and the path,
 *   query and hash that follow it
 */
function parse(address) {
  const [, colonScheme, slashes = '', afterSlashes] = SCHEME_AND_SLASHES.exec(address.toString().replace(LEADING_BLANKS, '')),
    // the hash and then the query go back untouched, a query that follows a hash is part of it
    [beforeHash, hash] = cut(slashes.length === 1 ? '/' + afterSlashes : afterSlashes, '#'),
    [beforeQuery, query] = cut(beforeHash, '?'),
    // one backslash, the first, is read as a slash
    target = beforeQuery.replace('\\', '/'),
    // the path starts at the first slash after "//"; without "//" there is no host and the path is the first line
    [authority, pathname] = slashes.length > 1 ? cut(target, '/') : ['', FIRST_LINE.exec(target)[1]];

  return { scheme: (colonScheme || ':').slice(0, -1).toLowerCase(), authority, pathname, query, hash };
}

/**
 * Rewrite an address to the http URL url-parse would have made of it.
 * @param {*} address a string, or something with a toString
 * @returns {string}
 */
function toHttp(address) {
  const { scheme, authority, pathname, query, hash } = parse(address),
    [credentials, hostAndPort] = splitUserinfo(authority),
    [host, hostname] = hostOf(hostAndPort, scheme);

  // a host is always followed by a slash, even if that is all there is of the path
  return 'http://' + credentials + host + (hostname && pathname.charAt(0) !== '/' ? '/' : '') + pathname + query + hash;
}

module.exports = toHttp;
