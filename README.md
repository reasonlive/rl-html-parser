# HTML Parser Library

A small library for fetching web pages, parsing them into `Tag` objects, and working with those objects in a structured, chainable way.

## Overview

The library consists of two user-facing classes that work together:

| Class        | Role                                                                                      |
|--------------|-------------------------------------------------------------------------------------------|
| `HtmlParser` | Fetches pages, splits them into tag strings, converts them into `Tag` objects, and filters them by selector |
| `Tag`        | Represents a single HTML tag as an object — name, value, and attributes                    |

## Installation

```bash
npm install rl-html-parser
```

## Quick Start

```js
const HtmlParser = require('rl-html-parser');
// or import HtmlParser from 'rl-html-parser';

// 1. Fetch and parse a page — returns Tag[]
const tags = await HtmlParser.parse('https://example.com');

// 2. Work with the Tag objects
for (const tag of tags) {
    console.log(tag.getName(), tag.getAttributes());
}

// 3. Or filter by selector — also returns Tag[]
const links = await HtmlParser.parse('https://example.com', 'a[href^="https"]');

// 4. Read data from each Tag object
links.forEach(tag => {
    console.log(tag.getAttribute('href'), tag.getValue());
});
```

---

# Part 1 — `HtmlParser`

A high-level HTML parsing utility. Exposes **only static methods** — it is never instantiated.

## Static Methods

### `HtmlParser.parse(link, selector = '')` → `Promise<Tag[]>`

Fetches the page at the given link, parses it into `Tag` objects, and optionally filters them by a selector string.

| Parameter  | Type     | Default | Description                                              |
|------------|----------|---------|----------------------------------------------------------|
| `link`     | `string` | —       | URL of the page to fetch                                 |
| `selector` | `string` | `''`    | Optional selector; if omitted, all tags are returned     |

| Returns | Type             | Description                                                                 |
|---------|------------------|-----------------------------------------------------------------------------|
|         | `Promise<Tag[]>` | **An array of `Tag` objects** (the class documented in Part 2). Empty if the page is not HTML or fetching fails. |


```js
// All tags — returns Tag[]
const tags = await HtmlParser.parse('https://example.com');

// Filtered tags — returns Tag[] (selectors must be without inner double quotes)
const links = await HtmlParser.parse('https://example.com', 'a[href^=https]');
```

---

### `HtmlParser.find(selector, tags)` → `Tag[]`

Filters an array of `Tag` objects by a selector string.

| Parameter  | Type     | Description                       |
|------------|----------|-----------------------------------|
| `selector` | `string` | Selector string                   |
| `tags`     | `Tag[]`  | Array of `Tag` objects to filter  |

| Returns | Type    | Description                                                                                       |
|---------|---------|---------------------------------------------------------------------------------------------------|
|         | `Tag[]` | **An array of `Tag` objects** — the subset of the input `tags` that match the selector. Empty array if nothing matches. The returned objects are the **same `Tag` class instances** documented in Part 2. |

> **What you get back:** each element of the returned array is a `Tag` instance, so you can immediately call `getName()`, `getValue()`, `getAttributes()`, `getAttribute(attr)`, and `toString()` on it — exactly as described in Part 2.

**Matching rules** (based on the descriptor produced by `Selector.parseSelectorString`):

| Selector part                              | Matching behavior                                                               |
|--------------------------------------------|---------------------------------------------------------------------------------|
| `tag`                                      | Must equal `tag.getName()`                                                      |
| `attribute.name` **and** `attribute.value` | Attribute must exist and `attribute.handler(attributeValue)` must return truthy |
| `attribute.name` only (no value)           | Tag must simply have that attribute                                             |
| No attribute                               | Tag name must match                                                             |

> The exact selector operators (`=`, `^=`, `$=`, `*=`, etc.) are defined by `Selector.parseSelectorString` and delegated to its `handler` function.

```js
// tags is a Tag[] produced earlier by HtmlParser.parse()
const links  = HtmlParser.find('a', tags);                // Tag[]
const images = HtmlParser.find('img', tags);              // Tag[]
const styled = HtmlParser.find('a[class="link"]', tags);  // Tag[]

// Each item is a Tag instance:
links.forEach(tag => {
    console.log(tag.getName());          // 'a'
    console.log(tag.getAttribute('href'));
    console.log(tag.getValue());
});
```

---

## HtmlParser Examples

### Example 1 — Fetch all tags from a page

```js
const tags = await HtmlParser.parse('https://example.com');

for (const tag of tags) {
    console.log(tag.getName(), tag.getAttributes());
}
```

### Example 2 — Fetch only links

```js
const links = await HtmlParser.parse('https://example.com', 'a');
links.forEach(link => {
    console.log(link.getAttribute('href'), link.getValue());
});
```

### Example 3 — Fetch links with a specific class

```js
const navLinks = await HtmlParser.parse('https://example.com', 'a[class="nav-link"]');
```

### Example 4 — Fetch images with an `https` source

```js
const images = await HtmlParser.parse('https://example.com', 'img[src^=https]');
```

### Example 5 — Combine with manual filtering

```js
const tags = await HtmlParser.parse('https://example.com');

// Both are Tag[] (also without double quotes inside the selector string)
const buttons        = HtmlParser.find('button', tags);
const submitButtons  = HtmlParser.find('button[type=submit]', tags);
```

### Example 6 — Non-HTML pages return an empty array

```js
// Returns [] if the response is not HTML or fetching fails
const tags = await HtmlParser.parse('https://example.com/data.json');
console.log(tags); // []
```

---

# Part 2 — `Tag`

`Tag` is the **object you work with** after calling `HtmlParser.parse()` or `HtmlParser.find()`. It represents a single HTML tag as an object holding its name, value (inner content), and attributes.

## Constructor

```js
new Tag(tagName)
```

| Parameter | Type     | Description         |
|-----------|----------|---------------------|
| `tagName` | `string` | The name of the tag |

Initializes `#name` to `tagName`, `#value` to `''`, and `#attributes` to `{}`.

## Instance Methods

### `getName()` → `string`

Returns the name of the tag.

```js
const tag = new Tag('section');
tag.getName(); // 'section'
```

---

### `setValue(value)` → `Tag`

Sets the value (inner content) of the tag. Returns `this` for chaining.

```js
tag.setValue('Hello, world!');
tag.setValue('Hi').setAttributes({ id: 'greeting' });
```

---

### `getValue()` → `string | null`

Returns the tag's value, or `null` if it is not set.

```js
const tag = new Tag('p');
tag.getValue(); // null

tag.setValue('Some text');
tag.getValue(); // 'Some text'
```

### `setAttributes(attrs)` → `Tag`

Sets the attributes of the tag. Replaces all previously stored attributes. Returns `this` for chaining.

| Parameter | Type     | Description                     |
|-----------|----------|---------------------------------|
| `attrs`   | `object` | Key-value map of tag attributes |

```js
tag.setAttributes({ class: 'btn', 'data-id': '42' });
```

---

### `getAttributes()` → `object`

Returns the full object of tag attributes.

```js
tag.getAttributes(); // { class: 'btn', 'data-id': '42' }
```

---

### `getAttribute(attr)` → `any | null`

Returns the value of a single attribute, or `null` if it is missing.

```js
tag.getAttribute('class');   // 'btn'
tag.getAttribute('missing'); // null
```

---

### `toString()` → `string`

Serializes the tag object into a string of the form:

```
name:<name>, value:<value>, attributes:<JSON>
```

```js
const tag = new Tag('button')
    .setValue('Send')
    .setAttributes({ type: 'submit', class: 'btn' });

tag.toString();
// 'name:button, value:Send, attributes:{"type":"submit","class":"btn"}'
```

```js
new Tag('div')
    .setValue({ text: 'Hello' })
    .setAttributes({ id: 'root' })
    .toString();
// 'name:div, value:{"text":"Hello"}, attributes:{"id":"root"}'

new Tag('br').toString();
// 'name:br, value:null, attributes:{}'
```

---

## Tag Static Methods

These are useful if you need to build or inspect `Tag` objects **without** `HtmlParser` (e.g. from a raw HTML string you already have).

### `Tag.fromString(tagStr)` → `Tag`

Parses an HTML string into a `Tag` object.

```js
const tag = Tag.fromString('<a href="/home" class="link">Home</a>');

tag.getName();        // 'a'
tag.getValue();       // 'Home'
tag.getAttributes();  // { href: '/home', class: 'link' }
```

Supports attributes in single and double quotes and auto-closes unclosed nested tags of the same type.

---

### `Tag.isNested(tagName)` → `boolean`

Returns `true` if the tag can contain nested tags of the same type.

```js
Tag.isNested('div');    // true
Tag.isNested('span');   // true
Tag.isNested('p');      // true
Tag.isNested('button'); // true
Tag.isNested('li');     // true
Tag.isNested('h1');     // false
```

---

### `Tag.isSingle(tagName)` → `boolean`

Returns `true` if the tag is a single (self-closing) tag.

```js
Tag.isSingle('img');      // true
Tag.isSingle('link');     // true
Tag.isSingle('meta');     // true
Tag.isSingle('!doctype'); // true
Tag.isSingle('div');      // false
```

---

### `Tag.isWrapper(tagName)` → `boolean`

Returns `true` if the tag is a wrapper (structural) tag.

```js
Tag.isWrapper('html');    // true
Tag.isWrapper('body');    // true
Tag.isWrapper('section'); // true
Tag.isWrapper('main');    // true
Tag.isWrapper('article'); // true
Tag.isWrapper('div');     // false
```

---

### `Tag.isComment(tagName)` → `boolean`

Returns `true` if the tag is a comment (`<!-- -->`).

```js
Tag.isComment('!--'); // true
Tag.isComment('div'); // false
```

### `Tag.isTextual(tagName)` → `boolean`

Returns `true` for textual tags.

```js
Tag.isTextual('em');     // true
Tag.isTextual('strong'); // true
Tag.isTextual('br');     // true
Tag.isTextual('i');      // true
Tag.isTextual('b');      // true
```

### `Tag.getRegex(tagName, flags = 'gimsu')` → `RegExp`

Returns a `RegExp` for matching a DOM element from its opening to its closing tag.

```js
Tag.getRegex('div'); // /<div[\b]*.*?>(.*?)<\/div>/gimsu
Tag.getRegex('img'); // /<img[\b]*.*?\/?>/gimsu
```

---

### `Tag.foundInString(tagName, string)` → `boolean`

Checks whether a tag appears in the string.

```js
Tag.foundInString('div', '<div>Hello</div>');  // true
Tag.foundInString('span', '<div>Hello</div>'); // false
```

---

### `Tag.getNameFromString(string)` → `string | null`

Extracts the tag name from an HTML string.

```js
Tag.getNameFromString('<div class="x">hello</div>'); // 'div'
Tag.getNameFromString('</span>');                    // 'span'
Tag.getNameFromString('plain text');                 // null
```

---