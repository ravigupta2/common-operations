const test = require('node:test');
const assert = require('node:assert/strict');
const {
    arraysEqual, getDefaultCartProduct, parseSupplementsKDS,
    getUniqueArrayBasedOnKey, updateArrayBasedOnKey, trimString,
    isMobileSafari, allowOnlyNumberFromInputKey,
} = require('..');

test('keyed array helpers keep the last duplicate and replace matching entries', () => {
    const first = { id: 1, name: 'Tea' };
    const second = { id: 2, name: 'Coffee' };
    const updated = { id: 1, name: 'Green tea' };
    assert.deepEqual(getUniqueArrayBasedOnKey([first, second, updated], 'id'), [updated, second]);
    assert.deepEqual(updateArrayBasedOnKey('id', [first, second], updated), [updated, second]);
});

test('trimString limits length and numeric input accepts digits and backspace', () => {
    assert.equal(trimString('Coffee', 3), 'Cof');
    assert.equal(allowOnlyNumberFromInputKey({ key: '5' }), true);
    assert.equal(allowOnlyNumberFromInputKey({ key: 'a' }), false);
    assert.equal(allowOnlyNumberFromInputKey({ key: 'Backspace', which: 8 }), true);
});

test('isMobileSafari returns null without navigator and preserves the browser match', () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    try {
        delete globalThis.navigator;
        assert.equal(isMobileSafari(), null);
        Object.defineProperty(globalThis, 'navigator', {
            configurable: true, value: { userAgent: 'iPhone AppleWebKit' }
        });
        assert.equal(isMobileSafari()[0], 'AppleWebKit');
    } finally {
        if (descriptor) Object.defineProperty(globalThis, 'navigator', descriptor);
        else delete globalThis.navigator;
    }
});

test('cart uses the regular price when a displayed discount has no price', () => {
    const product = { id: 1, category: { id: 2 }, price: 12, discount_show: true };
    assert.equal(getDefaultCartProduct(product).actual_rate, product.price);
});

test('repeated KDS parsing preserves parsed extras', () => {
    const extra = { serve_type: 'takeaway', supplements: [{ id: 1 }] };
    const item = { extra: JSON.stringify(extra) };
    const orders = [{ type: 'normal_order', order_items: [item] }];
    parseSupplementsKDS(orders);
    assert.deepEqual(item.extra, extra);
    parseSupplementsKDS(orders);
    assert.deepEqual(item.extra, extra);
});

test('arraysEqual handles null on either side of an array', () => {
    assert.equal(arraysEqual(null, []), false);
    assert.equal(arraysEqual([], null), false);
    assert.equal(arraysEqual([1, 2], [2, 1]), true);
});

test('the 1.0.4 package entry point retains every public function', () => {
    const api = require('..');
    const originalExports = [
        'cmpVersions', 'hardCopy', 'convertToNumberType', 'arraysEqual', 'generateCardId',
        'getDefaultCartProduct', 'isExistElementLocalStorage', 'addCurrenDataToAllDataIfNotExist',
        'checkProductSimilar', 'getTimeAsNumberOfMinutes', 'convertMinToHour',
        'generateValidationSteps', 'getItemLocalStorage', 'removeItemLocalStorage',
        'parseSupplementsKDS', 'setItemLocalStorage'
    ];
    for (const name of originalExports) assert.equal(typeof api[name], 'function', name);
    const a = [2, 1];
    assert.equal(api.arraysEqual(a, [1, 2]), true);
    assert.deepEqual(a, [1, 2]);
    assert.equal(api.cmpVersions('1.0.4', '1.1.0'), true);
    assert.equal(api.getTimeAsNumberOfMinutes(api.convertMinToHour(95)), 95);
});
