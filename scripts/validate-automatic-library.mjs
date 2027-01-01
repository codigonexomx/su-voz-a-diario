import assert from 'node:assert/strict';
import { planAutomatic, syncLibrary, heads } from '../js/services/LibrarySync.js';
import { OWNER, captureLibrary } from '../js/services/PrivateLibrary.js';
import { newLibraryCode, libraryKey, sealLibrary, unlockLibrary } from '../js/services/PrivateLibraryCloud.js';

const uid = 'test-owner', key = await libraryKey(newLibraryCode());
const note = 'su-voz-note-2026-10-01', second = 'su-voz-note-2026-10-02';
const dates = 'su-voz-read-dates', passage = 'su-voz-highlights-bible-jhn-3';
const text = dios => JSON.stringify({ dios });
const initial = { [note]: [text('Original')], [dates]: ['["2026-10-01"]'] };
let envelope = await sealLibrary(uid, key, initial);
let writes = 0;
const remote = {
    async read() { return envelope; },
    async commit(previous, next, verify) {
        verify();
        assert.equal(envelope.revision, previous.revision);
        writes++;
        envelope = next;
    }
};
function device() {
    const data = new Map(Object.entries(heads(initial)));
    data.set(OWNER, uid);
    const storage = {
        get length() { return data.size; }, key(i) { return [...data.keys()][i]; },
        getItem(k) { return data.get(k) ?? null; }, setItem(k,v) { data.set(k,v); }, removeItem(k) { data.delete(k); }
    };
    let record = { uid, key, base: heads(initial), revision: envelope.revision };
    return { data, storage, sync: overrides => syncLibrary({ uid, record, storage, remote, guard() {},
        allowApply: () => true, save: (base, revision) => { record = { ...record, base, revision }; }, ...overrides }) };
}
const a = device(), b = device();
await a.sync();
assert.equal(writes, 0);
a.data.set(note, text('Primer cambio'));
a.data.set('su-voz-fcm-token', 'excluded');
await assert.rejects(a.sync({ remote: { read: () => Promise.reject(Error('offline')) } }));
assert.equal(a.data.get(note), text('Primer cambio'));
await a.sync();
assert.equal(writes, 1);
const first = await unlockLibrary(uid, key, envelope);
assert.deepEqual(first[note], [text('Primer cambio'),text('Original')]);
assert(!JSON.stringify(first).includes('excluded'));
await assert.rejects(b.sync({ allowApply: () => false }), { code: 'editing' });
assert.equal(b.data.get(note),text('Original'));
assert.equal((await b.sync()).downloaded,1);
assert.equal(writes,1);
assert.equal(b.data.get(note),text('Primer cambio'));
b.data.set(note,text('Cambio B'));
a.data.set(note,text('Cambio A'));
a.data.set(dates,'["2026-10-01","2026-10-02"]');
b.data.set(dates,'["2026-10-01","2026-10-03"]');
b.data.set(second,text('Independiente'));
await a.sync();
assert.equal((await b.sync()).conflicts,1);
assert.equal(b.data.get(note), text('Cambio B'));
assert.equal(b.data.get(dates),'["2026-10-01","2026-10-02","2026-10-03"]');
const version = await unlockLibrary(uid,key,envelope);
assert.equal(version[note][0],text('Cambio A'));
assert.equal(version[second][0],text('Independiente'));
await a.sync();
assert.equal(a.data.get(second),text('Independiente'));
const count = writes;
await b.sync();
assert.equal(writes, count, 'Conflicts do not cause an upload loop');
a.data.delete(second);
assert.equal((await a.sync()).conflicts,1);
assert(!a.data.has(second));
assert.equal(writes,count);
const original = new Map(a.data);
await assert.rejects(a.sync({ remote: { read: () => null } }), { code: 'missing' });
await assert.rejects(a.sync({ remote: { read: () => sealLibrary(uid,key,initial) } }), { code: 'missing' });
await assert.rejects(a.sync({ remote: { read: async () => ({ ...envelope, bytes: new Uint8Array(30) }) } }), { code:'key' });
assert.deepEqual(a.data, original);
a.data.set(passage, '["A"]');
await assert.rejects(a.sync({ remote: { ...remote, read: async () => {
    a.data.set(passage,'["B"]');
    return envelope;
} } }), { code:'changed' });
assert.equal(a.data.get(passage),'["B"]');
let authorized = true;
await assert.rejects(a.sync({ guard: () => assert(authorized), remote: { ...remote, read: async () => {
    authorized = false;
    return envelope;
} } }));
assert.equal(writes,count);
const snap = captureLibrary(a.storage,uid);
const different = planAutomatic(snap,{ ...version, [passage]: ['["A"]'] },heads(version));
assert.deepEqual(JSON.parse(different.changes[passage]),['A','B']);
console.log('OK automatic library: no-op, offline retry, editor guard, two devices, history, safe additions, conflicts, missing data, corruption, stale edits and revoked session');
