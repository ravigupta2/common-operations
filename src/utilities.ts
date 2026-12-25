type Selector<T, K> = (item: T) => K;

export function groupBy<T, K>(items: readonly T[], selector: Selector<T, K>): Map<K, T[]> {
    const groups = new Map<K, T[]>();
    for (const item of items) {
        const key = selector(item);
        const group = groups.get(key);
        if (group) group.push(item);
        else groups.set(key, [item]);
    }
    return groups;
}

export function uniqueBy<T, K>(items: readonly T[], selector: Selector<T, K>): T[] {
    const seen = new Set<K>();
    return items.filter(item => {
        const key = selector(item);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

export function sortBy<T, K extends string | number>(
    items: readonly T[], selector: Selector<T, K>, direction: 'asc' | 'desc' = 'asc'
): T[] {
    const order = direction === 'desc' ? -1 : 1;
    const entries = items.map(item => ({ item, key: selector(item) }));
    entries.sort((a, b) => {
        if (a.key < b.key) return -order;
        if (a.key > b.key) return order;
        return 0;
    });
    return entries.map(entry => entry.item);
}

function requirePositiveInteger(value: number, name: string): void {
    if (!Number.isSafeInteger(value) || value < 1) {
        throw new RangeError(name + ' must be a positive safe integer');
    }
}

export function chunk<T>(items: readonly T[], size: number): T[][] {
    requirePositiveInteger(size, 'size');
    const chunks: T[][] = [];
    for (let start = 0; start < items.length; start += size) {
        chunks.push(items.slice(start, start + size));
    }
    return chunks;
}

export function paginate<T>(items: readonly T[], page: number, pageSize: number) {
    requirePositiveInteger(page, 'page');
    requirePositiveInteger(pageSize, 'pageSize');
    const start = (page - 1) * pageSize;
    return {
        items: items.slice(start, start + pageSize),
        page,
        pageSize,
        totalItems: items.length,
        totalPages: Math.ceil(items.length / pageSize)
    };
}

export function upsertBy<T, K>(items: readonly T[], item: T, selector: Selector<T, K>): T[] {
    const key = selector(item);
    const index = items.findIndex(entry => sameKey(selector(entry), key));
    const result = items.slice();
    if (index === -1) result.push(item);
    else result[index] = item;
    return result;
}

export function removeBy<T, K>(items: readonly T[], selector: Selector<T, K>, key: K): T[] {
    return items.filter(item => !sameKey(selector(item), key));
}

// Match the equality rules of Map, Set and Array.includes.
function sameKey<T>(a: T, b: T): boolean {
    return a === b || (Number.isNaN(a) && Number.isNaN(b));
}

export function toggleItem<T>(items: readonly T[], item: T): T[] {
    return items.includes(item) ? items.filter(entry => !sameKey(entry, item)) : [...items, item];
}

export function clamp(value: number, min: number, max: number): number {
    if (![value, min, max].every(Number.isFinite) || min > max) {
        throw new RangeError('Expected finite numbers and min <= max');
    }
    return Math.max(min, Math.min(value, max));
}

export function toFiniteNumber(value: unknown, fallback = 0): number {
    if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return fallback;
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
}

export function isBlank(value: unknown): boolean {
    return value == null || (typeof value === 'string' && value.trim() === '');
}

export function parseJson<T>(text: string, fallback: T): T {
    try {
        return JSON.parse(text);
    } catch {
        return fallback;
    }
}

export function readStoredJson<T>(key: string, fallback: T): T {
    try {
        const text = localStorage.getItem(key);
        return text === null ? fallback : parseJson(text, fallback);
    } catch {
        return fallback;
    }
}

export function writeStoredJson(key: string, value: unknown): boolean {
    try {
        const text = JSON.stringify(value);
        if (text === undefined) return false;
        localStorage.setItem(key, text);
        return true;
    } catch {
        return false;
    }
}

export function countBy<T, K>(items: readonly T[], selector: Selector<T, K>): Map<K, number> {
    const counts = new Map<K, number>();
    for (const item of items) {
        const key = selector(item);
        counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
}

export function partition<T>(items: readonly T[], predicate: (item: T) => boolean): [T[], T[]] {
    const matches: T[] = [];
    const others: T[] = [];
    for (const item of items) {
        if (predicate(item)) matches.push(item);
        else others.push(item);
    }
    return [matches, others];
}

export function intersection<T>(items: readonly T[], other: readonly T[]): T[] {
    const included = new Set(other);
    return Array.from(new Set(items)).filter(item => included.has(item));
}

export function difference<T>(items: readonly T[], other: readonly T[]): T[] {
    const excluded = new Set(other);
    return items.filter(item => !excluded.has(item));
}

export function pick<T extends object, K extends keyof T>(source: T, keys: readonly K[]): Pick<T, K> {
    const result = {} as Pick<T, K>;
    for (const key of keys) {
        if (Object.prototype.hasOwnProperty.call(source, key)) {
            Object.defineProperty(result, key, {
                value: source[key], enumerable: true, writable: true, configurable: true
            });
        }
    }
    return result;
}

export function omit<T extends object, K extends keyof T>(source: T, keys: readonly K[]): Omit<T, K> {
    const result = { ...source };
    for (const key of keys) delete result[key];
    return result;
}

export function capitalize(text: string): string {
    const first = text.codePointAt(0);
    if (first === undefined) return '';
    const letter = String.fromCodePoint(first);
    return letter.toUpperCase() + text.slice(letter.length);
}

export function debounce<Context, Args extends unknown[]>(
    callback: (this: Context, ...args: Args) => void, delay: number
) {
    if (!Number.isFinite(delay) || delay < 0 || delay > 2147483647) {
        throw new RangeError('Invalid debounce delay');
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    function cancel() {
        if (timer !== undefined) clearTimeout(timer);
        timer = undefined;
    }
    function run(this: Context, ...args: Args) {
        cancel();
        timer = setTimeout(() => {
            timer = undefined;
            callback.apply(this, args);
        }, delay);
    }
    return Object.assign(run, { cancel });
}
