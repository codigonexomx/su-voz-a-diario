import { AccountRecoveryService, accountErrorMessage } from './services/AccountRecoveryService.js';
import { normalizeCode } from './services/PrivateLibraryCloud.js';
import { OWNER } from './services/PrivateLibrary.js';

export const LOCK = 'su-voz-library-lock-v1';

// The random 256-bit code never goes into localStorage. This verifier is only
// a screen lock for the existing local data, not encryption of that storage.
export async function libraryVerifier(uid, code) {
    const input = new TextEncoder().encode('suvoz.screen.v1/' + uid + '/' + normalizeCode(code));
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', input));
    return Array.from(hash, n => n.toString(16).padStart(2, '0')).join('');
}

export function installLibraryLock(app) {
    let dialog, unlocked, previous;
    const dismiss = () => {
        if (!dialog) return;
        dialog.querySelectorAll('form').forEach(form => form.reset());
        dialog.close();
        dialog.remove();
        dialog = null;
    };
    function check() {
        const owner = localStorage.getItem(OWNER);
        const verifier = localStorage.getItem(LOCK);
        const uid = app.currentUser?.uid;
        if (uid !== previous) unlocked = null;
        previous = uid;
        if (!owner || !verifier || (uid === owner && app.currentUser.isAnonymous === false) || unlocked === verifier) {
            dismiss();
            return;
        }
        if (dialog) return;
        dialog = document.createElement('dialog');
        dialog.className = 'library-lock';
        dialog.setAttribute('aria-labelledby', 'library-lock-title');
        dialog.innerHTML = `<h2 id="library-lock-title">Biblioteca protegida</h2>
            <p>Para abrir Su Voz, entra con la cuenta que sincronizó este dispositivo o usa tu clave personal sin conexión.</p>
            <form class="account-form" data-login>
                <label>Correo electrónico<input type="email" name="email" autocomplete="username" required></label>
                <label>Contraseña<input type="password" name="password" autocomplete="current-password" required></label>
                <button type="submit">Iniciar sesión</button>
                <button type="button" data-reset>Restablecer contraseña</button>
            </form>
            <form class="account-form" data-offline>
                <label>Clave personal de la biblioteca<input type="password" name="code" autocomplete="off" required maxlength="100"></label>
                <button type="submit">Abrir solo en este dispositivo</button>
            </form><p role="status" aria-live="polite"></p>`;
        const current = dialog;
        const login = current.querySelector('[data-login]');
        const offline = current.querySelector('[data-offline]');
        const status = current.querySelector('[role=status]');
        const controls = current.querySelectorAll('button');
        current.oncancel = event => event.preventDefault();
        async function run(action) {
            if (current !== dialog || controls[0].disabled) return;
            controls.forEach(button => { button.disabled = true; });
            status.textContent = 'Un momento…';
            try { await action(); }
            catch (e) { status.textContent = accountErrorMessage(e); }
            finally { controls.forEach(button => { button.disabled = false; }); }
        }
        offline.onsubmit = event => {
            event.preventDefault();
            run(async () => {
                const proof = await libraryVerifier(owner, offline.elements.code.value);
                offline.reset();
                if (proof !== localStorage.getItem(LOCK)) {
                    status.textContent = 'La clave no coincide con esta biblioteca.';
                    return;
                }
                if (current !== dialog) return;
                unlocked = proof;
                check();
            });
        };
        const service = () => new AccountRecoveryService({
            auth: window.firebaseAuth, sdk: window.firebaseFns,
            onChanged: (user, old) => app.setCurrentAuthUser(user, old),
            beforeRecover: () => app.prepareAccountRecovery(), afterRecover: () => app.finishAccountRecovery()
        });
        login.onsubmit = event => {
            event.preventDefault();
            run(async () => {
                const email = login.elements.email.value;
                const password = login.elements.password.value;
                login.elements.password.value = '';
                await app.initAuth();
                if (current !== dialog) return;
                await service().recover(email, password, true);
                if (current === dialog) status.textContent = 'Esta cuenta no corresponde a la biblioteca local.';
            });
        };
        login.querySelector('[data-reset]').onclick = () => {
            if (!login.elements.email.reportValidity()) return;
            run(async () => {
                await service().resetPassword(login.elements.email.value);
                status.textContent = 'Si el correo tiene una cuenta, recibirás un enlace.';
            });
        };
        document.body.append(current);
        current.showModal();
    }
    app.checkPrivateLibraryLock = check;
    window.addEventListener('storage', event => {
        if (event.key === LOCK || event.key === OWNER) { unlocked = null; check(); }
    });
    check();
}
