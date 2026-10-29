# cuneiform-cmpt

A wrapper for the save and render functions of a Cuneiform component. This is used for a set of NyMag components that display data from the `published-articles` index and which have **content descriptors**, which are properties that editors use to define what articles should populate them.

The `save` function automatically sets `cuneiformQuery`, `cuneiformPinned`, `cuneiformIgnore` and `cuneiformScopes` based on the component's **content descriptors**.

The render function simply converts array content descriptors to and from a format compatible with Kiln.

## Usage

You can simply invoke either of these functions in the equivalent functions of the component that is using them:

```
module.exports.save = (ref, data, locals) => {
    cuneiformCmpt.save(ref, data, locals);
    // ...
    return data;
}
```

```
module.exports.render = (ref, data, locals) => {
    cuneiformCmpt.render(ref, data, locals);
    // ...
    return data;
};
```

Both functions change the `data` they are given and return it. `getCallout(article)` returns `'video'`, `'gallery'` or `''` from an article's tags.

## Content Descriptor Glossary

* `overrideUrl` - Force the article at the specified URL into the slot, regardless of the other content descriptors. (Sets `cuneiformPinned`). See below for how the URL is saved.
* `dedupeContexts` - Prevents the same article from being duplicated between two or more cuneiform components. See below. (Sets `cuneiformScopes`).
* `botIgnore` and `disabled` - If either is set, the microservice will ignore this component entirely. (Sets `cuneiformIgnore`).
* `elasticIndex` - The index the query is for (`index` of `cuneiformQuery`).

The following content descriptors are joined by OR relationships:

* `siteSlugs` - Match articles belonging to a site with ANY of these site slugs.
* `sitePrefixes` - Match articles with ANY of these URL prefixes (expects protocol and port).
* `crossposts` - Match articles crossposted to ANY of these sites, expressed via slug (e.g. `thecut`).

The following content descriptors are joined by AND relationships:

* `includeFeatureTypes` - Match articles with ANY of these feature types.
* `excludeFeatureTypes` - Exclude articles with ANY of these feature types.
* `includeTags` - Match articles with ANY of these tags.
* `excludeTags` - Exclude articles with ANY of these tags.
* `includeContentChannels` - Match articles with ANY of these content channels.
* `includeStoryCharacteristics` - Match articles with ALL of these story characteristics.
* `excludeStoryCharacteristics` - Exclude articles with ANY of these story characteristics.
* `includeFeeds` - Include articles set to appear in ALL of these feeds.
* `excludeFeeds` - Exclude articles set to appear in ANY of these feeds.


`pins` is converted from and to a simple list like the array content descriptors above, but adds nothing to the query.

## How `overrideUrl` is saved

The pin is a `term` query on `canonicalUrl`, which Elastic stores as http, so `save` rewrites the URL to http and the string has to match the stored one exactly. Only the scheme changes: `https://www.thecut.com/article/a-story.html?a=b#c` becomes `http://www.thecut.com/article/a-story.html?a=b#c`; the host is lowercased; a host with no path gets a `/`; a port is dropped when it is the default of the scheme the URL came with (`https://foo.com:443/a` loses it, `https://foo.com:80/a` keeps it); `//www.thecut.com/a` and `www.thecut.com/a` are read as hosts. Nothing else is encoded, decoded, trimmed (apart from blanks at the start) or tidied, and nothing is rejected: what the editor typed is what is looked up.

This is what url-parse 1.5 did to the string before it was removed (`lib/override-url.js`, and `test/override-url.golden.json` holds what url-parse made of 2,346 strings). The built-in `URL` was not used because it changes strings url-parse leaves alone (spaces, non-ASCII, dot segments, trailing blanks, bare hosts), and each change is a pin that stops matching.

## Development

Node 26.12.1 (`.nvmrc`), no dependencies; ESLint and the tests are the only development tools.

```
npm ci
npm test      # lint, then node:test with coverage (100% of lines, branches and functions is required)
```
