# Common Operations

JavaScript utilities with TypeScript declarations for arrays, numbers, JSON, browser storage and point-of-sale workflows. The package works with React and other frameworks without a React dependency.

```bash
npm install common-operations
```

## JavaScript

Keep the first record for each ID, sort by price and take the first page.

```js
import { uniqueBy, sortBy, paginate } from 'common-operations'

const products = [
  { id: 1, name: 'Tea', price: 3 },
  { id: 2, name: 'Coffee', price: 2 },
  { id: 1, name: 'Green tea', price: 4 }
]
const unique = uniqueBy(products, product => product.id)
const sorted = sortBy(unique, product => product.price)
const page = paginate(sorted, 1, 1)
// page.items contains Coffee and page.totalPages is 2.
```

Read a saved preference and fall back to 10 when the stored value is missing or invalid.

```js
import { readStoredJson, toFiniteNumber, writeStoredJson } from 'common-operations'

const pageSize = toFiniteNumber(readStoredJson('pageSize', 10), 10)
const saved = writeStoredJson('pageSize', pageSize)
```

## React

Use a functional state update so each click works with the latest selection.

```jsx
import { useState } from 'react'
import { toggleItem } from 'common-operations'

export function ProductPicker({ products }) {
  const [selectedIds, setSelectedIds] = useState([])

  return products.map(product => (
    <button
      key={product.id}
      type="button"
      aria-pressed={selectedIds.includes(product.id)}
      onClick={() => setSelectedIds(ids => toggleItem(ids, product.id))}
    >
      {product.name}
    </button>
  ))
}
```

## Array helpers

These helpers leave the input array intact and reuse its item references. A selector is a callback such as `product => product.id`.

| Function | Behavior |
| --- | --- |
| `groupBy(items, selector)` | Returns a `Map` from each key to an array of matching items in input order. |
| `uniqueBy(items, selector)` | Keeps the first item for each key. |
| `sortBy(items, selector, direction = 'asc')` | Sorts by numeric or string keys. Pass `'desc'` for descending order. |
| `chunk(items, size)` | Splits items into consecutive arrays of up to `size` items. |
| `paginate(items, page, pageSize)` | Returns `{ items, page, pageSize, totalItems, totalPages }` for the requested page. Page numbering starts at 1. |
| `upsertBy(items, item, selector)` | Replaces the first item with the same key or appends the new item. |
| `removeBy(items, selector, key)` | Removes every item with the specified key. |
| `toggleItem(items, item)` | Removes all occurrences of the item or appends it when absent. |
| `countBy(items, selector)` | Returns a Map of keys to occurrence counts. |
| `partition(items, predicate)` | Returns two arrays containing matches and remaining items in order. |
| `intersection(items, other)` | Returns distinct shared values in first-array order. |
| `difference(items, other)` | Keeps values absent from the second array, including duplicates. |

For `chunk` and `paginate`, each size and page argument must be a positive safe integer. Invalid arguments throw `RangeError`.

## Values and JSON

| Function | Behavior |
| --- | --- |
| `clamp(value, min, max)` | Limits the value to the inclusive bounds. Throws `RangeError` for nonfinite inputs or `min > max`. |
| `toFiniteNumber(value, fallback = 0)` | Converts finite numbers and nonblank numeric strings to numbers. Returns the fallback otherwise. |
| `isBlank(value)` | Returns true for `null`, `undefined`, empty strings and strings containing only whitespace. |
| `parseJson(text, fallback)` | Parses JSON or returns the fallback for malformed text. |
| `readStoredJson(key, fallback)` | Reads JSON from `localStorage`. Returns the fallback for missing keys, malformed JSON or unavailable storage. |
| `writeStoredJson(key, value)` | Serializes and stores a value in `localStorage`. Returns true on success and false on failure, including unavailable storage. |

## Objects, strings and timing

| Function | Behavior |
| --- | --- |
| `pick(source, keys)` | Copies the selected own properties into a new object. |
| `omit(source, keys)` | Copies enumerable own properties except the listed keys. |
| `capitalize(text)` | Uppercases the first character and preserves the rest. |
| `debounce(callback, delay)` | Runs the latest call after a quiet period in milliseconds. Use `.cancel()` to discard a pending call. |

```js
import { debounce, pick } from 'common-operations'

const save = debounce(user => {
  const profile = pick(user, ['id', 'name'])
  localStorage.setItem('profile', JSON.stringify(profile))
}, 300)

save({ id: 1, name: 'Ravi', selected: true })
// Call save.cancel() if the edit is discarded.
```

## Other utilities

| Function | Behavior |
| --- | --- |
| `cmpVersions(oldVer, newVer)` | Returns true when the first differing numeric component in the dot-separated versions is greater in `newVer`. Checks only components present in `newVer`. |
| `hardCopy(data)` | Copies JSON-compatible data through serialization and parsing. |
| `convertToNumberType(value)` | Uses JavaScript's `Number` conversion and returns 0 for `NaN`. |
| `arraysEqual(a, b)` | Sorts both arrays in place using the default sort and compares corresponding elements with strict equality. |
| `getUniqueArrayBasedOnKey(data, key)` | Keeps the last object per property value in first-seen key order. |
| `addCurrenDataToAllDataIfNotExist(currentData, allData, field)` | Pushes `currentData` into `allData` in place if no item matches the field using loose equality. Returns undefined. |
| `updateArrayBasedOnKey(key, allProduct, currentProduct)` | Replaces the first matching object in place and returns the original array. |
| `trimString(string, length)` | Truncates a string to the requested length. |
| `allowOnlyNumberFromInputKey(event)` | Returns true when `event.key` converts to a number or `event.which` is 8 (Backspace). |
| `isMobileSafari()` | Returns the AppleWebKit match for an iPhone, iPad or iPod user agent, or null. |
| `getTimeAsNumberOfMinutes(time)` | Converts an `HH:MM` string to minutes. |
| `convertMinToHour(minutes)` | Formats minutes as `HH:MM`. |
| `isExistElementLocalStorage(key)` | Checks for a nonempty stored string. |
| `getItemLocalStorage(key)` | Reads a string or returns null for a missing key or failed read. |
| `setItemLocalStorage(key, value)` | Stores a value using the browser's string conversion. |
| `removeItemLocalStorage(key)` | Removes the stored entry. |

## Cart and kitchen display utilities

| Function | Behavior |
| --- | --- |
| `generateCardId()` | Generates a random six-digit number. |
| `getDefaultCartProduct(product, version = null)` | Creates a cart item with default fields. Requires a product ID and category. |
| `generateValidationSteps(product)` | Builds size, serving and subcategory steps and initializes selection fields on nested products in place. |
| `checkProductSimilar(productA, productB)` | Compares cart fields including ID, discounts, comments, size, supplements and serving type. Returns false when the second product is sold by weight. |
| `parseSupplementsKDS(orders)` | Initializes kitchen display flags and parses extra data on normal orders in place. Returns the input array. |

## License

MIT
