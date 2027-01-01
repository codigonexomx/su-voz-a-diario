import { libraryVerifier } from '../js/PrivateLibraryLock.js';
import assert from 'node:assert/strict';
import { captureLibrary, checkLibrary, previewLibrary, prepareLibrary, applyLibrary, OWNER } from '../js/services/PrivateLibrary.js';
import { newLibraryCode, libraryKey, sealLibrary, unlockLibrary } from '../js/services/PrivateLibraryCloud.js';
import { createWorkshopState, WORKSHOP_KEY } from '../js/services/WorkshopStorage.js';
import { recordPractice, JOURNEY_KEY } from '../js/services/JourneyService.js';

class Storage {
    data = new Map();
    get length() { return this.data.size; }
    key(i) { return [...this.data.keys()][i]; }
    getItem(key) { return this.data.get(key) ?? null; }
    setItem(key, raw) {
        if (key === this.fail) throw Error('quota');
        this.data.set(key, raw);
    }
    removeItem(key) { this.data.delete(key); }
}
const set = (storage, key, value) => storage.setItem(key, JSON.stringify(value));
const a = new Storage(), b = new Storage(), uid = 'fixture-owner';
const note = 'su-voz-note-2026-10-01', session = 'su-voz-meditation-first', index = 'su-voz-meditation-index';
const read = 'su-voz-read-dates', highlights = 'su-voz-highlights-bible-jhn-3', refs = 'su-voz-devotional-refs-2026-10-01';
const annotation = 'su-voz-selection-notes-bible-rvr60-jhn-3';
const old = { dios: 'Una nota privada' }, other = { dios: 'Otra versión' };
set(a, session, { id: 'first', notes: old, favorite: true, references: {}, readingId: '2026-10-01' });
set(a, note, old);
set(a, refs, { dios: ['test'] });
set(a, highlights, ['Un texto']);
set(a, annotation, [{ text: 'Otro pasaje', note: 'Comentario' }]);
set(a, read, ['2026-10-01']);
recordPractice(a, 'reading', '2026-10-01', '', new Date('2026-10-02T12:00:00'));
set(a, WORKSHOP_KEY, createWorkshopState());
for (const key of ['su-voz-fcm-token','su-voz-settings','su-voz-journey-before-import','communityPrefs','su-voz-meditation-uistate-first','firebase:authUser']) set(a, key, 'never-share');
const captured = captureLibrary(a, uid);
assert(!JSON.stringify(captured).includes('never-share'));
const initial = prepareLibrary(previewLibrary(captured, {}));
assert.deepEqual(initial.changes, {});
const code = newLibraryCode(), key = await libraryKey(code);
assert(!key.extractable);
assert.equal(await libraryVerifier(uid, code), await libraryVerifier(uid, code.toUpperCase().replaceAll('-','')));
assert.notEqual(await libraryVerifier(uid, code), await libraryVerifier('other', code));
const sealed = await sealLibrary(uid, key, initial.archive);
assert(!Buffer.from(sealed.bytes).includes(old.dios));
assert.notEqual((await sealLibrary(uid,key,initial.archive)).revision, sealed.revision);
await assert.rejects(unlockLibrary('other',key,sealed), { code:'key' });
await assert.rejects(unlockLibrary(uid, await libraryKey(newLibraryCode()), sealed), { code:'key' });
const edited = structuredClone(sealed);
edited.bytes[7] ^= 1;
await assert.rejects(unlockLibrary(uid, key, edited), { code:'key' });
await assert.rejects(sealLibrary(uid, key, { text: 'a'.repeat(7200000) }), { code:'size' });
const archive = await unlockLibrary(uid, key, sealed);
set(b,note,other);
set(b,read,['2026-10-02']);
set(b,highlights,['Otro texto']);
recordPractice(b,'reading','2026-10-02','',new Date('2026-10-02T12:00:00'));
const before = captureLibrary(b, uid);
const rows = previewLibrary(before, archive);
assert.throws(() => prepareLibrary(rows), { code:'conflict' });
const conflict = rows.find(row => row.key === note);
conflict.choice = conflict.cloud;
const merged = prepareLibrary(rows);
assert.deepEqual(merged.archive[note], [JSON.stringify(old), JSON.stringify(other)]);
assert.deepEqual(JSON.parse(merged.changes[read]), ['2026-10-01','2026-10-02']);
assert.equal(JSON.parse(merged.changes[JOURNEY_KEY]).events.length, 2);
assert.equal(JSON.parse(merged.changes[highlights]).length, 2);
set(b,note,{ dios:'New draft' });
assert.throws(() => applyLibrary(b,uid,before,merged.changes), { code:'changed' });
set(b,note,other);
const original = new Map(b.data);
b.fail = index;
assert.throws(() => applyLibrary(b,uid,before,merged.changes), { code:'quota' });
assert.deepEqual(b.data, original);
b.fail = null;
applyLibrary(b,uid,before,merged.changes);
assert.equal(JSON.parse(b.getItem(index))[0].favorite,true);
for (const k of [note, session, refs, annotation, WORKSHOP_KEY]) assert.equal(a.getItem(k), b.getItem(k));
assert.deepEqual(prepareLibrary(previewLibrary(captureLibrary(b,uid),merged.archive)).changes, {});
const history = previewLibrary(captureLibrary(b,uid), merged.archive);
history.find(row => row.key === note).choice = JSON.stringify(other);
const restored = prepareLibrary(history);
assert.deepEqual(restored.archive[note], [JSON.stringify(other), JSON.stringify(old)]);
assert.equal(restored.changes[note], JSON.stringify(other));
b.setItem(OWNER,uid);
assert.throws(() => captureLibrary(b,'other'), { code:'owner' });
assert.throws(() => previewLibrary(before, { 'su-voz-settings': ['{}'] }), { code:'invalid' });
b.setItem(note,'broken');
assert.throws(() => checkLibrary(b,uid,before), { code:'invalid' });
assert.equal(b.getItem(note),'broken');
console.log('OK private library: encrypted roundtrip, key isolation, corruption, exclusions, two devices, conflicts, history, quotas, concurrency, owner binding');
