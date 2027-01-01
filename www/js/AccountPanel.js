import { AccountRecoveryService, accountErrorMessage } from './services/AccountRecoveryService.js';
import { openPrivateLibrary } from './PrivateLibraryPanel.js';
import { escapeHtml } from './utils/dom.js';

const titles = {
    link: 'Crear mi cuenta', recover: 'Iniciar sesión', reset: 'Restablecer contraseña',
    deletion: 'Solicitar eliminación', logout: 'Cerrar sesión'
};

function accountForm(action, user) {
    const email = ['link', 'recover', 'reset'].includes(action)
        ? '<label>Correo electrónico<input name="email" type="email" autocomplete="username" autocapitalize="none" required maxlength="254"></label>' : '';
    const needsPassword = ['link', 'recover'].includes(action) || (action === 'deletion' && !user.isAnonymous);
    const password = needsPassword ? `<label>Contraseña${action === 'link' ? ' (mínimo 8 caracteres)' : ''}
        <input name="password" type="password" autocomplete="${action === 'link' ? 'new-password' : 'current-password'}" required ${action === 'link' ? 'minlength="8"' : ''}></label>` : '';
    const notes = {
        link: 'Vincula tu correo a esta sesión para conservar tu identidad y tus publicaciones de Comunidad.',
        recover: 'Si publicaste como invitado, al entrar con otra cuenta puedes perder el acceso a esas publicaciones. Para conservarlo, cancela y elige «Crear mi cuenta» con un correo nuevo. Las cuentas no se fusionan.',
        reset: 'Te enviaremos un enlace para elegir una nueva contraseña.',
        logout: 'Necesitas conexión para volver al modo invitado. Para recuperar tu cuenta necesitarás tu correo y contraseña. Si sincronizaste la biblioteca, Su Voz bloqueará la pantalla y desactivará la sincronización automática aquí. Si nunca la sincronizaste, los datos locales seguirán visibles.',
        deletion: 'Solicitas eliminar tu cuenta y sus datos remotos. Revisaremos la solicitud. Tus notas locales permanecerán en este dispositivo.'
    };
    const confirmations = {
        link: 'Acepto la <a href="privacy.html" target="_blank" rel="noopener noreferrer">Política de privacidad</a>.',
        recover: 'Entiendo que cambiará mi identidad de Comunidad.',
        logout: 'Quiero continuar como invitado.',
        deletion: 'Confirmo la solicitud de eliminación.'
    };
    return `<form class="account-form">
        <p>${notes[action]}</p>${email}${password}
        ${action === 'link' ? '<label>Repite la contraseña<input name="repeat" type="password" autocomplete="new-password" required></label>' : ''}
        ${action === 'recover' ? '<button type="button" data-forgot>Olvidé mi contraseña</button>' : ''}
        ${confirmations[action] ? `<label class="report-reason-option"><input name="confirmed" type="checkbox" required><span>${confirmations[action]}</span></label>` : ''}
        <p role="alert" data-account-error></p>
        <div class="report-actions"><button type="button" data-cancel>Cancelar</button>
        <button type="submit">${action === 'reset' ? 'Enviar enlace' : titles[action]}</button></div>
    </form>`;
}

async function submitAccount(account, action, values) {
    const email = values.get('email');
    const password = values.get('password');
    const confirmed = values.get('confirmed') === 'on';
    switch (action) {
        case 'link': {
            const result = await account.link(email, password);
            return result.verificationSent ? 'Cuenta creada. Revisa tu correo para verificarla.' : 'Cuenta creada. Reenvía la verificación cuando tengas conexión.';
        }
        case 'recover':
            await account.recover(email, password, confirmed);
            return 'Sesión iniciada. Tus datos locales se conservan.';
        case 'logout':
            await account.logout(confirmed);
            return 'Sesión cerrada. Tus datos locales se conservan.';
        case 'reset':
            await account.resetPassword(email);
            return 'Si ese correo tiene una cuenta, recibirás un enlace para cambiar la contraseña.';
        case 'deletion':
            await account.requestDeletion(password, confirmed);
            return 'Solicitud de eliminación recibida.';
    }
}

export function renderAccountPanel(app, root) {
    if (!root) return;
    const user = app.currentUser;
    const linked = user?.isAnonymous === false;
    const identity = !user?.uid ? 'Sesión no disponible' : !linked ? 'Modo invitado'
        : user.emailVerified ? 'Correo verificado' : 'Verificación pendiente';
    root.innerHTML = `<h3>Mi cuenta Su Voz</h3>
        <p class="account-status">${identity}</p>
        <p>${linked ? escapeHtml(user.email) : user?.uid ? 'Puedes seguir como invitado o crear una cuenta para conservar tu identidad de Comunidad.' : 'Conéctate a internet para acceder a tu cuenta.'}</p>
        <div class="account-actions">
        ${!user?.uid ? '<button type="button" data-account="retry">Reintentar</button>' : linked
            ? `${user.emailVerified ? '' : '<button type="button" data-account="refresh">Ya verifiqué mi correo</button><button type="button" data-account="verify">Reenviar verificación</button>'}
                <button type="button" data-account="reset">Restablecer contraseña</button>
                <button type="button" data-account="logout">Cerrar sesión</button>`
            : '<button type="button" data-account="link">Crear mi cuenta</button><button type="button" data-account="recover">Iniciar sesión</button>'}
        </div>
        <p data-account-result role="status" tabindex="-1"></p>
        <div class="account-local"><strong>Mi biblioteca personal</strong>
            <p>Sincroniza tus meditaciones, favoritos, notas, subrayados, lecturas y ejercicios del taller con una clave privada.</p>
            ${linked && user.emailVerified ? '<button type="button" data-account="library">Revisar y sincronizar</button>'
                : '<p>Para sincronizar necesitas una cuenta con correo verificado. Puedes seguir guardando todo aquí.</p>'}
            ${linked && user.emailVerified ? `<p role="status" data-sync-status></p>
                <button type="button" data-account="disable-auto" hidden>Desactivar sincronización automática</button>` : ''}
            <p>Antes de cambiar de equipo o desinstalar, guarda un respaldo cifrado y conserva su clave por separado. La transferencia de Android no incluye la biblioteca.</p>
            <button type="button" data-account="backup">Guardar respaldo</button>
        </div>
        ${user?.uid ? '<details><summary>Eliminar cuenta</summary><button type="button" data-account="deletion">Solicitar eliminación</button></details>' : ''}`;
    app.librarySync?.render();
    const message = text => {
        const status = root.querySelector('[data-account-result]');
        status.textContent = text;
        if (root.isConnected) status.focus();
    };
    root.onclick = async event => {
        const button = event.target.closest('[data-account]');
        if (!button || app._accountBusy) return;
        const action = button.dataset.account;
        if (action === 'disable-auto') return app.librarySync.disable();
        if (action === 'library') return openPrivateLibrary(app, root);
        if (action === 'backup') return app.exportAllData();
        app._accountBusy = true;
        button.disabled = true;
        try {
            await app.initAuth();
            if (!app.currentUser?.uid) throw new Error('Account unavailable');
            if (action === 'retry' || user?.uid !== app.currentUser.uid) return renderAccountPanel(app, root);
            const account = new AccountRecoveryService({
                auth: window.firebaseAuth, sdk: window.firebaseFns,
                onChanged: (next, previousUid) => app.setCurrentAuthUser(next, previousUid),
                beforeRecover: () => app.prepareAccountRecovery(), afterRecover: () => app.finishAccountRecovery(),
                callable: async (name, data) => (await (await app.getCommunityIdentityCallable(name))(data)).data
            });
            if (action === 'refresh') {
                const refreshed = await account.refresh();
                message(refreshed.emailVerified ? 'Tu correo está verificado.' : 'Aún falta abrir el enlace de verificación.');
                return;
            }
            if (action === 'verify') {
                await account.sendVerification();
                message('Correo de verificación enviado.');
                return;
            }
            button.disabled = false;
            openForm(action, action === 'reset' ? user.email : '');

            function openForm(mode, email) {
                const { overlay, close } = app.moderation.openDialog(titles[mode], accountForm(mode, user));
                const form = overlay.querySelector('form');
                if (email) form.elements.email.value = email;
                overlay.addEventListener('moderation-dialog-closed', () => form.reset());
                overlay.addEventListener('keydown', event => {
                    if (account.busy && event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); }
                }, true);
                form.querySelector('[data-cancel]').addEventListener('click', close);
                form.querySelector('[data-forgot]')?.addEventListener('click', () => {
                    const address = form.elements.email.value;
                    close();
                    openForm('reset', address);
                });
                form.addEventListener('submit', async submit => {
                    submit.preventDefault();
                    if (app._accountBusy) return;
                    const errorBox = form.querySelector('[data-account-error]');
                    const values = new FormData(form);
                    if (mode === 'link' && values.get('password') !== values.get('repeat')) {
                        errorBox.textContent = 'Las contraseñas no coinciden.';
                        form.elements.repeat.focus();
                        return;
                    }
                    const current = account.auth.currentUser;
                    if (current?.uid !== user.uid || (current.isAnonymous === false) !== linked) {
                        close();
                        renderAccountPanel(app, root);
                        message(accountErrorMessage({ code: 'account/session-changed' }));
                        return;
                    }
                    app._accountBusy = true;
                    const controls = [...overlay.querySelectorAll('button, input')];
                    controls.forEach(control => { control.disabled = true; });
                    errorBox.textContent = '';
                    try {
                        const notice = await submitAccount(account, mode, values);
                        if (mode === 'deletion') await app.librarySync?.disable();
                        close();
                        renderAccountPanel(app, root);
                        message(notice);
                    } catch (error) {
                        errorBox.textContent = accountErrorMessage(error);
                        controls.forEach(control => { control.disabled = false; });
                    } finally { app._accountBusy = false; }
                });
            }
        } catch (error) { message(accountErrorMessage(error)); }
        finally { app._accountBusy = false; button.disabled = false; }
    };
}
