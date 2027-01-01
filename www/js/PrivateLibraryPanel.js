import { libraryVerifier, LOCK } from './PrivateLibraryLock.js';
import { refreshLibrary } from './AutomaticLibrary.js';
import { MeditationSessionStorage } from './MeditationSessionStorage.js';
import { captureLibrary, previewLibrary, prepareLibrary, checkLibrary, applyLibrary, OWNER } from './services/PrivateLibrary.js';
import { libraryKey, newLibraryCode, normalizeCode, sealLibrary, unlockLibrary, libraryStore } from './services/PrivateLibraryCloud.js';

const errors = {
    owner: 'Esta biblioteca local ya se vinculó a otra cuenta. Abre la cuenta original o usa otro perfil del navegador.',
    drafts: 'Guarda tus revisiones pendientes en Mi camino antes de sincronizar.',
    pending: 'Hay escritos pendientes de guardar. Guarda un respaldo local y resuelve el problema de almacenamiento antes de sincronizar.',
    changed: 'Cambió la sesión o la biblioteca. Cierra esta ventana y vuelve a revisar los cambios.',
    key: 'No se pudo abrir la biblioteca. Revisa la clave. Si la copia está dañada, conserva los originales.',
    invalid: 'Hay datos que no podemos leer. Conserva el respaldo local. Se detuvo la sincronización.',
    size: 'La biblioteca con su historial supera el límite de 7,2 MB. Conserva tu respaldo local.',
    quota: 'No hay espacio local. Se conservaron los datos anteriores. Libera espacio sin borrar la app y vuelve a revisar.',
    partial: 'La copia cifrada incluye ambas versiones. No se pudieron revertir todos los cambios locales. Guarda un respaldo antes de continuar.',
    conflict: 'Elige qué versión usar para cada diferencia.',
    'permission-denied': 'No se pudo acceder a la biblioteca. Revisa la verificación del correo y vuelve a iniciar sesión.',
    unsupported: 'Este dispositivo no dispone del cifrado necesario. Usa el respaldo local.'
};
const fail = code => { throw Object.assign(new Error(code), { code }); };

function label(row) {
    const key = row.key.slice(7);
    if (key.startsWith('meditation-')) {
        const item = JSON.parse(row.local || row.cloud);
        return item.title || 'Meditación ' + (item.readingId || '');
    }
    return key.replace(/^note-/, 'Cuaderno · ').replace(/^devotional-refs-/, 'Referencias · ')
        .replace(/^highlights-/, 'Subrayados · ').replace(/^selection-notes-/, 'Notas · ')
        .replace('workshop-v1', 'Taller').replace('journey-v1', 'Mi recorrido')
        .replace('read-dates', 'Lecturas completadas').replace('streak', 'Racha');
}

function describe(raw, key) {
    const value = JSON.parse(raw);
    if (Array.isArray(value)) return value.map(v => typeof v === 'string' ? v : [v.text, v.note || v.color].filter(Boolean).join(' · ')).join('\n');
    if (key === 'su-voz-journey-v1') return [
        ...value.events.map(e => e.localDate + ' · ' + (e.type === 'reading' ? 'Lectura' : 'Meditación') + ' del ' + e.readingDate),
        ...Object.values(value.reviews).map(r => r.updatedAt.slice(0, 10) + ' · ' + r.text)
    ].join('\n') || 'Sin actividad';
    if (key === 'su-voz-workshop-v1') return [
        'Lecciones revisadas · ' + value.reviewed.length,
        ...Object.entries(value.drafts).flatMap(([lesson, passages]) =>
            Object.entries(passages).map(([id, stages]) => [lesson, id, ...Object.values(stages)].join(' · ')))
    ].join('\n');
    if (typeof value.current === 'number') return [
        'Racha actual · ' + value.current, 'Mejor racha · ' + value.longest, 'Última lectura · ' + (value.lastReadDate || 'Pendiente')
    ].join('\n');
    const notes = value.notes || value;
    return [value.title, value.readingId, value.favorite ? 'Favorita' : '',
        ...Object.values(notes).filter(v => typeof v === 'string')].filter(Boolean).join('\n') || 'Referencias del cuaderno';
}

function renderRow(row, container) {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    const conflict = !row.choice;
    const state = conflict ? 'Elegir versión' : row.merged ? 'Combinar' : !row.local ? 'Descargar' : !row.cloud ? 'Subir' : 'Sin cambios';
    summary.textContent = state + ' · ' + label(row);
    details.append(summary);
    const options = new Map();
    if (row.merged) options.set(row.merged, 'Combinación');
    if (row.local && row.local !== row.cloud) options.set(row.local, 'Este dispositivo');
    row.versions.forEach((raw, i) => {
        if (!options.has(raw)) options.set(raw, i ? 'Historial ' + i : 'Nube');
    });
    function populate() {
        for (const [raw, name] of options) {
            const section = document.createElement('div');
            const text = document.createElement('pre');
            text.textContent = describe(raw, row.key);
            if (options.size > 1) {
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = name;
                button.setAttribute('aria-pressed', String(row.choice === raw));
                button.onclick = () => {
                    row.choice = raw;
                    summary.textContent = name + ' · ' + label(row);
                    for (const child of details.querySelectorAll('button')) child.setAttribute('aria-pressed', String(child === button));
                };
                section.append(button);
            }
            section.append(text);
            const rawView = document.createElement('details');
            const heading = document.createElement('summary');
            heading.textContent = 'Ver registro completo';
            rawView.append(heading);
            rawView.addEventListener('toggle', () => {
                const full = document.createElement('pre');
                full.textContent = JSON.stringify(JSON.parse(raw), null, 2);
                rawView.append(full);
            }, { once: true });
            section.append(rawView);
            details.append(section);
        }
    }
    if (conflict) { populate(); details.open = true; }
    else details.addEventListener('toggle', populate, { once: true });
    container.append(details);
}

export function openPrivateLibrary(app, root) {
    const uid = app.currentUser.uid;
    const { overlay, close } = app.moderation.openDialog('Mi biblioteca personal', `
        <form class="account-form library-sync" autocomplete="off">
            <div data-stage></div>
            <p role="alert"></p>
            <div class="report-actions"><button type="button" data-cancel>Cancelar</button><button type="submit">Continuar</button></div>
        </form>`);
    const form = overlay.querySelector('form'), stage = form.querySelector('[data-stage]');
    const submit = form.querySelector('[type=submit]'), error = form.querySelector('[role=alert]');
    let busy = false, step, generated, key, verifier, remote, before, rows, committed = false;
    const guard = () => {
        const user = window.firebaseAuth.currentUser;
        if (!overlay.isConnected || !root.isConnected || !uid || user?.uid !== uid || app.currentUser?.uid !== uid ||
            user.isAnonymous !== false || !user.emailVerified) fail('changed');
        if (Object.keys(app.journeyDrafts || {}).length) fail('drafts');
        if (Object.keys(app.pendingMeditationNotes || {}).length || MeditationSessionStorage.pendingSessions.size
            || app.workshopMemoryState || app.workshopStorageBlocked) fail('pending');
    };
    const store = libraryStore(window.firebaseDb, window.firebaseFns, uid, guard);
    const hide = () => {
        stage.style.visibility = document.hidden ? 'hidden' : '';
        if (document.hidden && rows && !busy) close();
    };
    const sessionChanged = () => { if (app.currentUser?.uid !== uid) close(); };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', close);
    app.librarySync?.pause();
    app.closePrivateLibraryOnSwitch = sessionChanged;
    overlay.addEventListener('moderation-dialog-closed', () => {
        document.removeEventListener('visibilitychange', hide);
        window.removeEventListener('pagehide', close);
        delete app.closePrivateLibraryOnSwitch;
        app.librarySync?.resume();
        generated = key = remote = rows = before = null;
        form.reset();
        stage.replaceChildren();
    });
    form.querySelector('[data-cancel]').onclick = close;
    overlay.addEventListener('keydown', e => {
        if (busy && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);

    async function run(action) {
        if (busy) return;
        busy = true;
        error.textContent = '';
        const controls = [...overlay.querySelectorAll('button,input')];
        controls.forEach(control => { control.disabled = true; });
        const previous = submit.textContent;
        submit.textContent = 'Un momento…';
        try {
            guard();
            await action();
        } catch (e) {
            error.textContent = (committed ? 'La copia cifrada ya se guardó. ' : '') +
                (errors[e.code] || 'No se pudo completar la sincronización. Revisa tu conexión y vuelve a abrir la biblioteca.');
            if (committed || !step || ['owner','changed','invalid','pending','unsupported'].includes(e.code)) submit.hidden = true;
            submit.textContent = previous;
            error.scrollIntoView({ block: 'nearest' });
        } finally {
            controls.forEach(control => { control.disabled = false; });
            busy = false;
            hide();
        }
    }
    form.onsubmit = e => { e.preventDefault(); if (step && !submit.hidden) run(step); };

    async function start() {
        if (!globalThis.crypto?.subtle) fail('unsupported');
        captureLibrary(localStorage, uid);
        remote = await store.read();
        guard();
        generated = remote ? null : newLibraryCode();
        stage.innerHTML = remote ? '<p>Introduce tu clave personal para revisar la copia cifrada. No es la contraseña de tu cuenta.</p>' :
            '<p>Guarda esta clave en tu gestor de contraseñas. La necesitarás cada vez que sincronices. Su Voz no puede recuperarla.</p><code></code>';
        if (generated) stage.querySelector('code').textContent = generated;
        stage.insertAdjacentHTML('beforeend', `
            <label>${generated ? 'Confirma la clave que guardaste' : 'Clave personal'}
            <input name="secret" type="password" required maxlength="100" autocomplete="off" spellcheck="false"></label>
            <p>La revisión es privada. Todavía no se guardarán cambios.</p>`);
        submit.textContent = 'Revisar biblioteca';
        step = review;
    }

    async function review() {
        const code = form.elements.secret.value;
        if (generated && normalizeCode(code) !== normalizeCode(generated)) fail('key');
        key = await libraryKey(code);
        verifier = await libraryVerifier(uid, code);
        const archive = remote ? await unlockLibrary(uid, key, remote) : {};
        guard();
        before = captureLibrary(localStorage, uid);
        rows = previewLibrary(before, archive);
        generated = null;
        form.reset();
        const count = fn => rows.filter(fn).length;
        stage.innerHTML = `<p><strong>Revisa los cambios</strong></p>
            <p>Para subir · ${count(r => !r.cloud)} &nbsp; Para descargar · ${count(r => !r.local)}<br>
            Para combinar · ${count(r => r.merged)} &nbsp; Por elegir · ${count(r => !r.choice)}</p>
            ${rows.length ? `<p>Las versiones anteriores se conservan cifradas. Si borraste algo aquí, podría volver a descargarse al confirmar.</p>
            <div data-conflicts></div>
            <details ${rows.length < 6 ? 'open' : ''}><summary>Ver registros e historial (${count(r => r.choice)})</summary><div data-rows></div></details>`
                : '<p>Tu biblioteca está vacía. Puedes prepararla ahora para sincronizar tus próximos escritos.</p>'}
            <p>La copia local no está cifrada. Al cerrar sesión, Su Voz bloqueará la pantalla hasta que uses esta cuenta o tu clave personal. Usa solo tu dispositivo personal.</p>
            <label class="report-reason-option"><input type="checkbox" required><span>Estos datos son míos. Autorizo sincronizarlos con <strong></strong> y vincular esta biblioteca local a esa cuenta.</span></label>
            <label class="report-reason-option"><input type="checkbox" name="automatic"><span>
            <strong>Sincronizar automáticamente en este dispositivo</strong><br>
            Mientras uses la app, se enviarán y recibirán cambios cifrados. Al volver a tener conexión se reintentarán los pendientes.
            Este dispositivo recordará una clave de cifrado hasta que desactives la opción o cierres sesión. Actívala solo si es de uso personal.</span></label>`;
        form.elements.automatic.checked = Boolean(app.librarySync?.enabled());
        stage.querySelector('label strong').textContent = app.currentUser.email;
        const conflicts = stage.querySelector('[data-conflicts]');
        const registers = stage.querySelector('[data-rows]');
        for (const row of rows) renderRow(row, row.choice ? registers : conflicts);
        step = sync;
        submit.textContent = 'Sincronizar ahora';
        overlay.querySelector('.report-dialog').scrollTop = 0;
    }

    async function sync() {
        const { archive, changes } = prepareLibrary(rows);
        const next = await sealLibrary(uid, key, archive);
        guard();
        checkLibrary(localStorage, uid, before);
        // Reserve the local library for this account before the first possible upload.
        localStorage.setItem(OWNER, uid);
        await store.commit(remote, next, () => checkLibrary(localStorage, uid, before));
        committed = true;
        guard();
        if (localStorage.getItem(OWNER) !== uid) fail('changed');
        try { localStorage.setItem(LOCK, verifier); } catch { fail('quota'); }
        applyLibrary(localStorage, uid, before, changes);
        refreshLibrary(app);
        const automatic = form.elements.automatic.checked;
        const configured = await app.librarySync?.configure(uid, key, archive, next.revision, automatic);
        guard();
        close();
        const status = root.querySelector('[data-account-result]');
        status.textContent = automatic && !configured
            ? 'Copia cifrada guardada. No se pudo recordar la clave en este dispositivo. Continúas en modo manual.'
            : 'Biblioteca sincronizada. La copia en la nube está cifrada.';
        status.focus();
        app.showToast('Biblioteca sincronizada');
    }
    run(start);
}
