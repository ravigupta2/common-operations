const test = require('node:test');
const assert = require('node:assert/strict');
const {
    groupBy, uniqueBy, sortBy, chunk, paginate, upsertBy, removeBy, toggleItem,
    clamp, toFiniteNumber, isBlank, parseJson, readStoredJson, writeStoredJson,
} = require('..');

test('grouping, uniqueness and sorting preserve input', () => {
    const a = { id: 2 }, b = { id: 1 }, c = { id: 2 };
    const items = Object.freeze([a, b, c]);
    const key = item => item.id;
    assert.deepEqual(groupBy(items, key), new Map([[2, [a, c]], [1, [b]]]));
    assert.deepEqual(uniqueBy(items, key), [a, b]);
    assert.deepEqual(sortBy(items, key), [b, a, c]);
    assert.deepEqual(sortBy(items, key, 'desc'), [a, c, b]);
    assert.deepEqual(sortBy(['b', 'a'], x => x), ['a', 'b']);
    assert.deepEqual(items, [a, b, c]);
});

test('chunk and paginate validate positive safe integers', () => {
    const items = Object.freeze([1, 2, 3, 4, 5]);
    assert.deepEqual(chunk(items, 2), [[1, 2], [3, 4], [5]]);
    assert.deepEqual(paginate(items, 2, 2), {
        items: [3, 4], page: 2, pageSize: 2, totalItems: 5, totalPages: 3,
    });
    assert.deepEqual(paginate(items, 4, 2).items, []);
    for (const invalid of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
        assert.throws(() => chunk(items, invalid), RangeError);
        assert.throws(() => paginate(items, invalid, 2), RangeError);
        assert.throws(() => paginate(items, 1, invalid), RangeError);
    }
});

test('upsert, removal and toggle return new arrays', () => {
    const a = { id: 1 }, b = { id: 2 }, duplicate = { id: 1 }, update = { id: 1, x: true };
    const items = Object.freeze([a, b, duplicate]);
    const key = item => item.id;
    assert.deepEqual(upsertBy(items, update, key), [update, b, duplicate]);
    assert.deepEqual(upsertBy(items, { id: 3 }, key), [a, b, duplicate, { id: 3 }]);
    assert.deepEqual(removeBy(items, key, 1), [b]);
    assert.deepEqual(toggleItem([1, 2, 1], 1), [2]);
    assert.deepEqual(toggleItem([1, 2], 3), [1, 2, 3]);
    assert.deepEqual(items, [a, b, duplicate]);
});

test('number and JSON helpers handle invalid values', () => {
    assert.equal(clamp(8, 1, 5), 5);
    assert.equal(clamp(-1, 1, 5), 1);
    assert.throws(() => clamp(1, 5, 2), RangeError);
    assert.throws(() => clamp(Infinity, 0, 5), RangeError);
    assert.equal(toFiniteNumber(' 12.5 '), 12.5);
    assert.equal(toFiniteNumber(' ', 7), 7);
    assert.equal(toFiniteNumber(null), 0);
    assert.equal(toFiniteNumber(Infinity, 7), 7);
    assert.equal(isBlank(null), true);
    assert.equal(isBlank(' \t'), true);
    assert.equal(isBlank(0), false);
    assert.deepEqual(parseJson('{"a":1}', null), { a: 1 });
    assert.equal(parseJson('{', 'fallback'), 'fallback');
});

test('storage JSON handles success and unavailable storage', () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    const values = new Map();
    try {
        Object.defineProperty(globalThis, 'localStorage', {
            configurable: true,
            value: {
                getItem: key => values.has(key) ? values.get(key) : null,
                setItem: (key, value) => values.set(key, value),
            },
        });
        assert.equal(writeStoredJson('x', { a: 1 }), true);
        assert.deepEqual(readStoredJson('x', null), { a: 1 });
        assert.equal(readStoredJson('missing', 'fallback'), 'fallback');
        values.set('bad', '{');
        assert.equal(readStoredJson('bad', 'fallback'), 'fallback');
        Object.defineProperty(globalThis, 'localStorage', {
            configurable: true, get() { throw new Error('unavailable'); },
        });
        assert.equal(writeStoredJson('x', 1), false);
        assert.equal(readStoredJson('x', 'fallback'), 'fallback');
    } finally {
        if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
        else delete globalThis.localStorage;
    }
});

test('counting, partitioning and set operations preserve input order', () => {
    const { countBy, partition, difference, intersection } = require('..');
    const values = Object.freeze([2, 1, 2, 3]);
    assert.deepEqual(countBy(values, n => n), new Map([[2, 2], [1, 1], [3, 1]]));
    assert.deepEqual(partition(values, n => n % 2 === 0), [[2, 2], [1, 3]]);
    assert.deepEqual(difference(values, [1]), [2, 2, 3]);
    assert.deepEqual(intersection(values, [3, 2]), [2, 3]);
});

test('object selection and capitalization', () => {
    const { pick, omit, capitalize } = require('..');
    const source = Object.freeze({ id: 1, name: 'tea' });
    assert.deepEqual(pick(source, ['name']), { name: 'tea' });
    assert.deepEqual(omit(source, ['name']), { id: 1 });
    assert.equal(capitalize('tea Time'), 'Tea Time');
    assert.equal(capitalize(''), '');
});

test('debounce uses the latest arguments and supports cancellation', async () => {
    const { debounce } = require('..');
    const calls = [];
    const run = debounce(value => calls.push(value), 0);
    run(1);
    run(2);
    await new Promise(resolve => setTimeout(resolve, 5));
    run(3);
    run.cancel();
    await new Promise(resolve => setTimeout(resolve, 5));
    assert.deepEqual(calls, [2]);
});
