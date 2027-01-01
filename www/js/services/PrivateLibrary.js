import { validateJourneyBackup, JOURNEY_KEY } from './JourneyService.js';
import { WORKSHOP_KEY, mergeWorkshopStates } from './WorkshopStorage.js';

export const OWNER = 'su-voz-library-owner-v1';
const INDEX = 'su-voz-meditation-index';
const READ = 'su-voz-read-dates';
const SESSION = 'su-voz-meditation-';
const fail = code => { throw Object.assign(new Error(code), { code }); };
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const session = key => key.startsWith(SESSION) && key !== INDEX && !key.startsWith(SESSION + 'uistate-');
export const isLibraryKey = key => [READ, JOURNEY_KEY, WORKSHOP_KEY, 'su-voz-streak'].includes(key)
    || session(key) && /^su-voz-meditation-[\w-]+$/.test(key)
    || /^su-voz-(note|devotional-refs)-\d{4}-\d{2}-\d{2}$/.test(key)
    || /^su-voz-(highlights|selection-notes)-(\d{4}-\d{2}-\d{2}|bible-[a-zA-Z0-9_-]+)$/.test(key);

function validate(key, raw) {
    try {
        if (!isLibraryKey(key)) fail('invalid');
        validateJourneyBackup({ version: 1, entries: { [key]: raw } });
        const value = JSON.parse(raw);
        if (key.includes('highlights-') || key.includes('selection-notes-')) {
            if (!Array.isArray(value) || !value.every(item => key.includes('highlights-') && typeof item === 'string'
                || object(item) && typeof item.text === 'string' && (key.includes('highlights-') || typeof item.note === 'string'))) fail('invalid');
        } else if (key !== READ && !object(value)) fail('invalid');
    } catch { fail('invalid'); }
}

export function captureLibrary(storage, uid) {
    const owner = storage.getItem(OWNER);
    if (owner !== null && owner !== uid) fail('owner');
    const entries = {};
    for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (!isLibraryKey(key)) continue;
        entries[key] = storage.getItem(key);
        validate(key, entries[key]);
    }
    const index = storage.getItem(INDEX);
    if (index !== null) {
        try {
            const data = JSON.parse(index);
            if (!Array.isArray(data) || data.some(row => typeof row?.id !== 'string')) fail('invalid');
        } catch { fail('invalid'); }
    }
    return { entries, index };
}

// Only combine sets when overlapping identifiers agree. All other differences
// require a choice. No missing item is interpreted as a deletion.
function union(a, b, id) {
    const items = new Map();
    for (const item of [...a, ...b]) {
        const key = id(item);
        if (items.has(key) && JSON.stringify(items.get(key)) !== JSON.stringify(item)) return null;
        items.set(key, item);
    }
    return [...items.values()];
}

function combine(key, local, cloud) {
    const a = JSON.parse(local), b = JSON.parse(cloud);
    if (key === READ) return JSON.stringify([...new Set([...a, ...b])].sort());
    if (/^su-voz-(highlights|selection-notes)-/.test(key)) {
        const items = union(b, a, item => (typeof item === 'string' ? item : item.text).trim().toLowerCase());
        if (items) return JSON.stringify(items);
    }
    if (key === JOURNEY_KEY) {
        const events = union(b.events, a.events, e => e.id);
        const reviews = union(Object.entries(b.reviews), Object.entries(a.reviews), pair => pair[0]);
        if (events && reviews && a.hideStreak === b.hideStreak)
            return JSON.stringify({ ...b, ...a, events, reviews: Object.fromEntries(reviews) });
    }
    if (key === WORKSHOP_KEY) {
        // Include a combined proposal only if the merge preserves every draft.
        const merged = mergeWorkshopStates(a, b);
        for (const state of [a, b]) for (const [lesson, passages] of Object.entries(state.drafts))
            for (const [passage, stages] of Object.entries(passages)) for (const [stage, text] of Object.entries(stages))
                if (merged.drafts[lesson][passage][stage] !== text) return null;
        return JSON.stringify(merged);
    }
    return null;
}

export function previewLibrary(snapshot, archive) {
    if (!object(archive)) fail('invalid');
    const rows = [];
    for (const key of new Set([...Object.keys(archive), ...Object.keys(snapshot.entries)])) {
        const versions = Object.hasOwn(archive, key) ? archive[key] : [];
        if (!Array.isArray(versions) || (Object.hasOwn(archive, key) && !versions.length)) fail('invalid');
        for (const raw of versions) validate(key, raw);
        const local = snapshot.entries[key], cloud = versions[0];
        const different = local && cloud && local !== cloud;
        const merged = different ? combine(key, local, cloud) : null;
        rows.push({ key, local, cloud, versions, merged, choice: different ? merged || null : local || cloud });
    }
    return rows;
}

export function prepareLibrary(rows) {
    const archive = {}, changes = {};
    for (const { key, local, versions, choice } of rows) {
        if (!choice) fail('conflict');
        validate(key, choice);
        archive[key] = [...new Set([choice, ...versions, ...(local ? [local] : [])])];
        if (choice !== local) changes[key] = choice;
    }
    return { archive, changes };
}

export function checkLibrary(storage, uid, before) {
    const now = captureLibrary(storage, uid);
    if (now.index !== before.index || Object.keys(now.entries).length !== Object.keys(before.entries).length
        || Object.keys(now.entries).some(key => now.entries[key] !== before.entries[key])) fail('changed');
}

// Called only after the encrypted transaction succeeds, including all original versions.
export function applyLibrary(storage, uid, before, changes) {
    checkLibrary(storage, uid, before);
    const writes = new Map(Object.entries(changes));
    const metadata = new Map(JSON.parse(before.index || '[]').map(item => [item.id, item]));
    for (const [key, raw] of Object.entries({ ...before.entries, ...changes })) {
        validate(key, raw);
        if (!session(key)) continue;
        const { notes, references, ...item } = JSON.parse(raw);
        if (!writes.has(key) && metadata.has(item.id)) continue;
        metadata.set(item.id, item);
    }
    if ([...writes.keys()].some(session)) writes.set(INDEX, JSON.stringify([...metadata.values()]));
    const undo = [];
    try {
        for (const [key, raw] of writes) {
            const old = storage.getItem(key);
            if (old !== (key === INDEX ? before.index : before.entries[key] ?? null)) fail('changed');
            storage.setItem(key, raw);
            undo.push([key, old, raw]);
        }
    } catch (error) {
        let incomplete = false;
        for (const [key, old, written] of undo.reverse()) {
            try {
                if (storage.getItem(key) !== written) { incomplete = true; continue; }
                if (old === null) storage.removeItem(key);
                else storage.setItem(key, old);
            } catch { incomplete = true; }
        }
        fail(incomplete ? 'partial' : error.code === 'changed' ? 'changed' : 'quota');
    }
}
