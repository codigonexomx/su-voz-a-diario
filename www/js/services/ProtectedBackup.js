import { libraryKey, newLibraryCode, normalizeCode } from './PrivateLibraryCloud.js';

const FORMAT = 'suvoz-encrypted-backup-v1';
const encoder = new TextEncoder();
const params = iv => ({ name: 'AES-GCM', iv, additionalData: encoder.encode(FORMAT) });
function encode(bytes) {
    let data = '';
    for (let i = 0; i < bytes.length; i += 16384) data += String.fromCharCode(...bytes.subarray(i, i + 16384));
    return btoa(data);
}
const decode = raw => Uint8Array.from(atob(raw), char => char.charCodeAt(0));

export async function protectBackup(value, code) {
    const key = await libraryKey(code);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const bytes = await crypto.subtle.encrypt(params(iv), key, encoder.encode(JSON.stringify(value)));
    return { format: FORMAT, iv: encode(iv), data: encode(new Uint8Array(bytes)) };
}

export async function unlockBackup(file, code) {
    if (file?.format !== FORMAT || typeof file.data !== 'string' || typeof file.iv !== 'string') throw Error('format');
    const iv = decode(file.iv);
    if (iv.length !== 12) throw Error('format');
    const bytes = await crypto.subtle.decrypt(params(iv), await libraryKey(code), decode(file.data));
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}

export function backupDialog(app, file = null) {
    const importing = file !== null;
    const expected = importing || !globalThis.crypto?.subtle ? null : newLibraryCode();
    const uid = app.currentUser?.uid;
    return new Promise(resolve => {
        const { overlay, close } = app.moderation.openDialog(importing ? 'Abrir respaldo cifrado' : 'Guardar mi respaldo', `
            <form class="account-form library-sync" autocomplete="off">
                <div data-stage>
                ${importing ? '<p>Usa la clave que guardaste al crear este archivo. Es distinta de la contraseña de tu cuenta.</p>' :
                    expected ? '<p>Guarda esta clave en un lugar seguro, separado del archivo. Solo sirve para este respaldo y Su Voz no puede recuperarla.</p><code></code>' :
                        '<p>Este navegador no admite respaldos cifrados. Usa un navegador con cifrado para proteger el archivo.</p>'}
                ${importing || expected ? `<label>${importing ? 'Clave del respaldo' : 'Confirma la clave que guardaste'}<input name="code" type="password" required maxlength="100" autocomplete="off" spellcheck="false"></label>` : ''}
                </div>
                <p role="alert"></p>
                <div class="report-actions"><button type="button" data-cancel>Cancelar</button>
                ${importing || expected ? `<button type="submit">${importing ? 'Abrir' : 'Guardar cifrado'}</button>` : ''}</div>
                ${importing ? '' : '<details><summary>Formato anterior sin cifrar</summary><p>Cualquier persona con el archivo podrá leer tus escritos.</p><button type="button" data-plain>Guardar sin cifrar</button></details>'}
            </form>`);
        const form = overlay.querySelector('form');
        if (expected) form.querySelector('code').textContent = expected;
        const finish = result => { resolve(result); close(); };
        const onSession = () => { if (uid !== app.currentUser?.uid) close(); };
        app.closeBackupOnSwitch = onSession;
        const hide = () => { form.style.visibility = document.hidden ? 'hidden' : ''; };
        document.addEventListener('visibilitychange', hide);
        window.addEventListener('pagehide', close);
        overlay.addEventListener('moderation-dialog-closed', () => {
            if (app.closeBackupOnSwitch === onSession) delete app.closeBackupOnSwitch;
            document.removeEventListener('visibilitychange', hide);
            window.removeEventListener('pagehide', close);
            form.reset();
            form.replaceChildren();
            resolve(null);
        });
        form.querySelector('[data-cancel]').onclick = close;
        const plain = form.querySelector('[data-plain]');
        if (plain) plain.onclick = () => finish({ plain: true });
        form.onsubmit = async event => {
            event.preventDefault();
            const code = form.elements.code?.value || '';
            const alert = form.querySelector('[role=alert]');
            if (importing) {
                try { finish({ value: await unlockBackup(file, code) }); }
                catch { alert.textContent = 'Clave incorrecta o archivo dañado. Tus datos no se han modificado.'; }
            } else if (expected && normalizeCode(expected) === normalizeCode(code)) finish({ code });
            else alert.textContent = 'La clave no coincide. Comprueba que guardaste todos los grupos.';
        };
    });
}
