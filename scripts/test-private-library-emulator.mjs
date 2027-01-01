import assert from 'node:assert/strict';
import { syncLibrary } from '../js/services/LibrarySync.js';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing';
import * as sdk from 'firebase/firestore';
import { libraryKey, newLibraryCode, libraryStore, sealLibrary, unlockLibrary } from '../js/services/PrivateLibraryCloud.js';

const host = process.env.FIRESTORE_EMULATOR_HOST;
if (!/^127\.0\.0\.1:\d+$/.test(host || '')) throw Error('Local Firestore emulator required');
const env = await initializeTestEnvironment({ projectId: 'demo-su-voz-stability',
    firestore: { host: '127.0.0.1', port: Number(host.split(':')[1]), rules: readFileSync('firestore.rules','utf8') } });
try {
    await env.clearFirestore();
    const account = (uid, verified = true, provider = 'password') => env.authenticatedContext(uid, {
        email_verified: verified, firebase: { sign_in_provider: provider }
    }).firestore();
    const uid = 'library-owner', db = account(uid), other = account('library-other');
    const root = target => sdk.doc(target, 'privateLibraries', uid);
    const part = target => sdk.doc(target, 'privateLibraryParts', uid + '.0');
    const first = libraryStore(db, sdk, uid, () => {});
    const second = libraryStore(account(uid), sdk, uid, () => {});
    const key = await libraryKey(newLibraryCode());
    const data = { sample: ['Fictitious private test'.repeat(32000)] };
    const envelope = await sealLibrary(uid, key, data);
    assert.equal(envelope.count, 2);
    assert.equal(await first.read(), null);
    await first.commit(null, envelope, () => {});
    const previous = await second.read();
    assert.deepEqual(await unlockLibrary(uid, key, previous), data);
    const sealed = (await sdk.getDoc(part(db))).data();
    assert(!Buffer.from(sealed.payload.toUint8Array()).includes('Fictitious private test'));
    for (const target of [other, account(uid, false), account(uid, true, 'anonymous'), env.unauthenticatedContext().firestore()]) {
        await assertFails(sdk.getDoc(root(target)));
        await assertFails(sdk.getDoc(part(target)));
        await assertFails(sdk.setDoc(root(target), { revision: envelope.revision, version: 1, count: 2 }));
        await assertFails(sdk.setDoc(part(target), sealed));
        await assertFails(sdk.deleteDoc(part(target)));
    }
    await assertFails(sdk.getDocs(sdk.collection(db, 'privateLibraries')));
    await assertFails(sdk.getDocs(sdk.collection(db, 'privateLibraryParts')));
    await assertFails(sdk.setDoc(part(db), { ...sealed, notes: 'plaintext' }));
    await assertFails(sdk.setDoc(part(db), { ...sealed, payload: 'plaintext' }));
    await assertFails(sdk.setDoc(part(db), { ...sealed, uid: 'library-other' }));
    const next = await sealLibrary(uid, key, { sample: ['other'] });
    await second.commit(previous, next, () => {});
    await assert.rejects(first.commit(previous, envelope, () => {}), { code: 'changed' });
    assert.deepEqual(await unlockLibrary(uid, key, await first.read()), { sample: ['other'] });
    const name = 'su-voz-note-2026-10-01', raw = JSON.stringify({ dios: 'Fictitious note' });
    const base = await sealLibrary(uid, key, {});
    await first.commit(next, base, () => {});
    function syncDevice(remote, entries) {
        const storage = { get length() { return entries.size; }, key: i => [...entries.keys()][i],
            getItem: k => entries.get(k) ?? null, setItem: (k,v) => entries.set(k,v), removeItem: k => entries.delete(k) };
        let record = { key, base: {}, revision: base.revision };
        return () => syncLibrary({ uid, storage, remote, record, guard() {}, allowApply: () => true,
            save: (baseline, revision) => { record = { key, base: baseline, revision }; } });
    }
    const a = new Map([[name, raw]]), b = new Map();
    const syncA = syncDevice(first, a), syncB = syncDevice(second, b);
    await syncA();
    await syncB();
    assert.equal(b.get(name), raw);
    a.set(name, JSON.stringify({ dios: 'A' }));
    b.set(name, JSON.stringify({ dios: 'B' }));
    await syncA();
    assert.equal((await syncB()).conflicts, 1);
    assert.equal(b.get(name), JSON.stringify({ dios: 'B' }));
    assert.deepEqual((await unlockLibrary(uid, key, await second.read()))[name], [a.get(name),raw]);
    await env.withSecurityRulesDisabled(async ctx => {
        const admin = ctx.firestore();
        assert(!(await sdk.getDoc(sdk.doc(admin, 'privateLibraryParts', uid + '.1'))).exists());
        await sdk.setDoc(sdk.doc(admin, 'accountDeletionGuards', uid), { status: 'frozen' });
    });
    await assertFails(sdk.getDoc(root(db)));
    await assertFails(sdk.getDoc(part(db)));
    console.log('OK encrypted chunks, two devices, contention, private rules and deletion guard');
} finally { await env.cleanup(); }
