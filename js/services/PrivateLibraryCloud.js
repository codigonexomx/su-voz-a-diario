// Only the encrypted envelope and routing metadata reach Firestore.
const CHUNK = 600000;
const LIMIT = 12;
const encoder = new TextEncoder();
const fail = code => { throw Object.assign(new Error(code), { code }); };
const random = length => crypto.getRandomValues(new Uint8Array(length));
const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
export const newLibraryCode = () => hex(random(32)).match(/.{8}/g).join('-');
export const normalizeCode = code => code.replace(/[-\s]/g, '').toLowerCase();

export async function libraryKey(code) {
    const raw = normalizeCode(code);
    if (!/^[a-f0-9]{64}$/.test(raw)) fail('key');
    return crypto.subtle.importKey('raw', Uint8Array.from(raw.match(/../g), pair => parseInt(pair, 16)),
        'AES-GCM', false, ['encrypt', 'decrypt']);
}

const params = (uid, revision) => ({
    name: 'AES-GCM', iv: Uint8Array.from(revision.match(/../g), pair => parseInt(pair, 16)),
    additionalData: encoder.encode('suvoz.library.v1/' + uid)
});

export async function sealLibrary(uid, key, archive) {
    const revision = hex(random(12));
    const data = encoder.encode(JSON.stringify(archive));
    if (data.length + 16 > CHUNK * LIMIT) fail('size');
    const bytes = new Uint8Array(await crypto.subtle.encrypt(params(uid, revision), key, data));
    return { revision, bytes, count: Math.ceil(bytes.length / CHUNK) };
}

export async function unlockLibrary(uid, key, envelope) {
    try {
        const raw = await crypto.subtle.decrypt(params(uid, envelope.revision), key, envelope.bytes);
        return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw));
    } catch { fail('key'); }
}

export function libraryStore(db, sdk, uid, guard) {
    const root = sdk.doc(db, 'privateLibraries', uid);
    const part = i => sdk.doc(db, 'privateLibraryParts', uid + '.' + i);
    return {
        async read() {
            guard();
            const snapshot = await sdk.getDocFromServer(root);
            guard();
            if (!snapshot.exists()) return null;
            const { revision, count, version } = snapshot.data();
            if (version !== 1 || !/^[0-9a-f]{24}$/.test(revision) || !Number.isInteger(count) || count < 1 || count > LIMIT) fail('invalid');
            const blocks = await Promise.all(Array.from({ length: count }, (_, i) => sdk.getDocFromServer(part(i))));
            guard();
            const data = blocks.map(block => {
                const row = block.data();
                if (row?.revision !== revision || row.uid !== uid) fail('changed');
                return row.payload.toUint8Array();
            });
            const bytes = new Uint8Array(data.reduce((size, value) => size + value.length, 0));
            let offset = 0;
            for (const value of data) { bytes.set(value, offset); offset += value.length; }
            return { revision, count, bytes };
        },
        async commit(previous, next, check) {
            await sdk.runTransaction(db, async tx => {
                const snapshot = await tx.get(root);
                guard();
                check();
                if (snapshot.exists() !== Boolean(previous) || (previous && snapshot.data().revision !== previous.revision)) fail('changed');
                const { revision, count, bytes } = next;
                tx.set(root, { revision, count, version: 1 });
                for (let i = 0; i < count; i++) {
                    const payload = sdk.Bytes.fromUint8Array(bytes.subarray(i * CHUNK, (i + 1) * CHUNK));
                    tx.set(part(i), { uid, revision, payload });
                }
                for (let i = count; i < (previous?.count || 0); i++) tx.delete(part(i));
            });
        }
    };
}
