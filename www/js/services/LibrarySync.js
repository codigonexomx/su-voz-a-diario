import { captureLibrary, previewLibrary, prepareLibrary, applyLibrary, checkLibrary } from './PrivateLibrary.js';
import { sealLibrary, unlockLibrary } from './PrivateLibraryCloud.js';

export const AUTO = 'su-voz-library-auto-v1';
const fail = code => { throw Object.assign(new Error(code), { code }); };
const baselineDomain = uid => 'baseline/' + uid;
export const heads = archive => Object.fromEntries(Object.entries(archive).map(([name, versions]) => [name, versions[0]]));

// The previous successful review is the common ancestor, never a device clock.
// Only independent additions can be combined when both sides edited a record.
function additive(row, base) {
    const { key, merged, local, cloud } = row;
    if (!merged) return false;
    const previous = base && JSON.parse(base);
    const a = JSON.parse(local), b = JSON.parse(cloud);
    const contains = (all, old) => {
        const items = new Set(all.map(item => JSON.stringify(item)));
        return old.every(item => items.has(JSON.stringify(item)));
    };
    if (key === 'su-voz-read-dates' || /^su-voz-(highlights|selection-notes)-/.test(key)) {
        return !previous || (contains(a, previous) && contains(b, previous));
    }
    if (key === 'su-voz-journey-v1') {
        return !previous || [a, b].every(state => contains(state.events, previous.events)
            && contains(Object.entries(state.reviews), Object.entries(previous.reviews)));
    }
    return false;
}

export function planAutomatic(before, archive, base) {
    const rows = previewLibrary(before, archive);
    const accepted = [], conflicts = [];
    const baseline = { ...base };
    if (Object.keys(base).some(name => !Object.hasOwn(archive, name))) fail('missing');
    for (const row of rows) {
        const { key, local, cloud, versions } = row;
        const old = base[key];
        if (old !== undefined && !versions.includes(old)) fail('missing');
        if (local === cloud) row.choice = local;
        else if (!local && old !== undefined) row.choice = null;
        else if (local === old) row.choice = cloud;
        else if (cloud === old) row.choice = local;
        else if (!additive(row, old)) row.choice = null;
        if (!row.choice) { conflicts.push(key); continue; }
        accepted.push(row);
        baseline[key] = row.choice;
    }
    const { archive: updates, changes } = prepareLibrary(accepted);
    return { archive: { ...archive, ...updates }, changes, baseline, conflicts,
        upload: accepted.some(row => row.choice !== row.cloud) };
}

// Store a structured-cloned, non-extractable CryptoKey, never the recovery code.
// A random grant identifies each opt-in. Stale workers cannot recreate revoked keys.
function vault(operation) {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('suvoz-library-sync-v1', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('devices');
        request.onerror = request.onblocked = () => reject(new Error('vault'));
        request.onsuccess = () => {
            const db = request.result;
            try {
                const tx = db.transaction('devices', 'readwrite');
                const store = tx.objectStore('devices');
                let result;
                tx.oncomplete = () => resolve(result);
                tx.onabort = () => reject(new Error('vault'));
                operation(store, value => { result = value; });
            } catch (e) { reject(e); }
            finally { db.close(); }
        };
    });
}

export const forgetGrant = grant => vault(store => store.delete(grant));
export async function saveGrant(grant, uid, key, entries, revision) {
    if (key.extractable !== false) fail('key');
    const sealed = await sealLibrary(baselineDomain(uid), key, entries);
    await vault(store => store.add({ uid, key, sealed, revision }, grant));
}

export async function loadGrant(grant, uid) {
    const record = await vault((store, done) => {
        store.get(grant).onsuccess = e => done(e.target.result);
    });
    if (!record || record.uid !== uid || record.key?.extractable !== false) fail('key');
    const base = await unlockLibrary(baselineDomain(uid), record.key, record.sealed);
    return { ...record, base };
}

export async function advanceGrant(grant, record, entries, revision) {
    const { uid, key } = record;
    const sealed = await sealLibrary(baselineDomain(uid), key, entries);
    const saved = await vault((store, done) => {
        store.get(grant).onsuccess = e => {
            const current = e.target.result;
            if (current?.uid !== uid || current.revision !== record.revision) return;
            store.put({ uid, key, sealed, revision }, grant);
            done(true);
        };
    });
    if (!saved) fail('changed');
}

export async function syncLibrary({ uid, storage, remote, record, guard, save, allowApply }) {
    guard();
    const before = captureLibrary(storage, uid);
    const previous = await remote.read();
    guard();
    if (!previous) fail('missing');
    const archive = await unlockLibrary(uid, record.key, previous);
    const plan = planAutomatic(before, archive, record.base);
    const verify = () => {
        guard();
        checkLibrary(storage, uid, before);
    };
    verify();
    let revision = previous.revision;
    if (plan.upload) {
        const next = await sealLibrary(uid, record.key, plan.archive);
        verify();
        await remote.commit(previous, next, verify);
        revision = next.revision;
    }
    verify();
    const incoming = Object.keys(plan.changes);
    if (incoming.length && !allowApply(incoming)) fail('editing');
    if (incoming.length) applyLibrary(storage, uid, before, plan.changes);
    guard();
    const entries = { ...before.entries, ...plan.changes };
    if (record.revision !== revision || Object.keys(plan.baseline).some(k => record.base[k] !== plan.baseline[k])) {
        await save(plan.baseline, revision);
    }
    guard();
    return { revision, entries, downloaded: incoming.length, incoming, conflicts: plan.conflicts.length };
}
