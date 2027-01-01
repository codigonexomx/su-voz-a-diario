import { OWNER, isLibraryKey } from './services/PrivateLibrary.js';
import { LOCK } from './PrivateLibraryLock.js';
import { libraryStore } from './services/PrivateLibraryCloud.js';
import { AUTO, heads, loadGrant, saveGrant, forgetGrant, advanceGrant, syncLibrary } from './services/LibrarySync.js';
import { MeditationSessionStorage } from './MeditationSessionStorage.js';
import { MeditationLibrary } from './MeditationLibrary.js';

const manual = 'Modo manual. Para recibir cambios automáticamente, activa la opción al revisar tu biblioteca.';
const messages = {
    editing: 'Hay cambios por recibir. Se aplicarán cuando cierres el editor.',
    pending: 'Hay cambios sin guardar. Revisa los borradores y el espacio disponible.',
    offline: 'Sin conexión. Volveremos a intentarlo al recuperar internet.',
    changed: 'Hay cambios recientes. Volveremos a comprobarlos.',
    missing: 'La copia en la nube cambió de forma inesperada. Conserva un respaldo y revisa la biblioteca.',
    invalid: 'Hay registros que no podemos leer. Conserva tu respaldo local.',
    size: 'La biblioteca supera el límite. Guarda un respaldo local.',
    quota: 'Falta espacio para recibir los cambios. Libera espacio sin borrar la app.',
    partial: 'No se pudo completar la restauración local. Guarda un respaldo y revisa las versiones.',
    key: 'No se pudo abrir la copia cifrada. Vuelve a revisar con tu clave personal.',
    'permission-denied': 'Acceso suspendido. Revisa tu cuenta y la verificación de tu correo.'
};

// Update visible annotations without replacing the reading or interrupting audio.
function refreshReading(app, incoming) {
    if (incoming.includes('su-voz-read-dates')) {
        for (const button of document.querySelectorAll('[data-action="mark-read"][data-date]')) {
            button.disabled = app.isRead(button.dataset.date);
            const label = button.querySelector('span');
            if (label) label.textContent = button.disabled ? 'Leído hoy' : 'Marcar como leído';
        }
    }
    for (const shell of document.querySelectorAll('.reading-text-shell[data-reading-date]')) {
        const date = shell.dataset.readingDate;
        if (!incoming.includes('su-voz-highlights-' + date) && !incoming.includes('su-voz-selection-notes-' + date)) continue;
        for (const item of shell.querySelectorAll('.verse-item')) {
            item.classList.remove('highlight-yellow', 'highlight-green', 'highlight-blue', 'highlight-rose');
            item.dataset.hasNote = 'false';
            item.querySelector('.verse-note-icon')?.remove();
        }
        for (const marker of shell.querySelectorAll('.selection-note-anchor, mark.user-highlight')) {
            marker.replaceWith(...marker.childNodes);
        }
        if (shell.querySelector('.verse-container')) app.restoreHighlightsInDOMForVerses(date);
        else app.restoreHighlightsInDOM(date);
        app.restoreSelectionNotesInDOM(date);
    }
}

export function refreshLibrary(app, incoming = []) {
    MeditationLibrary._index = null;
    app.invalidateMeditationLibraryCache();
    app.loadStreak();
    app.updateStreakUI();
    if (incoming.length) refreshReading(app, incoming);
    if (app.currentView === 'meditations-history' && !app.libraryEditorSessionId &&
        document.getElementById('library-results-container')) {
        app.updateLibraryResults().catch(() => app.showToast('Vuelve a abrir Mis meditaciones para actualizar la lista.'));
    }
}

function editing(app) {
    return Boolean(app.libraryEditorSessionId || document.body.matches('.deepening-mode, .selection-panel-open')
        || document.activeElement?.matches('textarea, [contenteditable="true"]') || app.currentView === 'workshop');
}

// Native storage events only reach other tabs. Compare raw values in this tab
// without parsing the whole library or contacting Firebase when nothing changed.
function readLocal() {
    const entries = {};
    for (let i = 0; i < localStorage.length; i++) {
        const name = localStorage.key(i);
        if (isLibraryKey(name)) entries[name] = localStorage.getItem(name);
    }
    return entries;
}
const same = (a, b) => a && Object.keys(a).length === Object.keys(b).length && Object.keys(b).every(k => a[k] === b[k]);

export function installAutomaticLibrary(app) {
    let active, status = manual;
    const grantId = () => localStorage.getItem(AUTO);
    const authorized = uid => uid && localStorage.getItem(OWNER) === uid && localStorage.getItem(LOCK)
        && [window.firebaseAuth?.currentUser, app.currentUser].every(u => u?.uid === uid && u.isAnonymous === false && u.emailVerified);
    function render() {
        const root = document.querySelector('[data-sync-status]');
        if (!root) return;
        if (root.textContent !== status) root.textContent = status;
        const off = document.querySelector('[data-account="disable-auto"]');
        if (off) off.hidden = !grantId();
    }
    function report(text) {
        status = text;
        render();
    }
    function stop() {
        const state = active;
        active = null;
        if (!state) return;
        clearInterval(state.timer);
        clearTimeout(state.wake);
        state.detach?.();
    }
    async function disable() {
        stop();
        const id = grantId();
        localStorage.removeItem(AUTO);
        report(manual);
        if (id) {
            try { await forgetGrant(id); }
            catch { report('Sincronización desactivada. No se pudo retirar la clave del navegador.'); }
        }
    }

    function schedule(state, delay = 0) {
        if (state !== active || state.blocked) return;
        clearTimeout(state.wake);
        state.wake = setTimeout(() => run(state), delay);
    }
    function inspect(state) {
        if (state !== active || state.blocked || document.hidden || state.running) return;
        if (!navigator.onLine) { report(messages.offline); return; }
        if (state.waiting && !editing(app) && !Object.keys(app.journeyDrafts || {}).length) {
            state.waiting = false;
            schedule(state);
            return;
        }
        const now = readLocal();
        if (same(state.observed, now)) return;
        state.observed = now;
        report('Cambios locales pendientes de sincronizar.');
        schedule(state, 3500);
    }

    async function run(state) {
        if (active !== state || document.hidden || state.blocked) return;
        if (state.running) { state.again = true; return; }
        if (!navigator.onLine) { report(messages.offline); return; }
        const { uid, id } = state;
        function guard() {
            if (active !== state || id !== grantId() || !authorized(uid) || app._accountRecoveryPending ||
                app.closePrivateLibraryOnSwitch || document.hidden) throw Object.assign(Error(), { code: 'changed' });
            if (Object.keys(app.pendingMeditationNotes || {}).length || MeditationSessionStorage.pendingSessions.size ||
                app.workshopMemoryState || app.workshopStorageBlocked) throw Object.assign(Error(), { code: 'pending' });
        }
        async function execute() {
            guard();
            const record = await loadGrant(id, uid);
            const remote = libraryStore(window.firebaseDb, window.firebaseFns, uid, guard);
            return syncLibrary({ uid, storage: localStorage, remote, record, guard,
                allowApply: names => !editing(app) && !(names.includes('su-voz-journey-v1') && Object.keys(app.journeyDrafts || {}).length),
                save: (entries, revision) => advanceGrant(id, record, entries, revision)
            });
        }
        state.running = true;
        state.waiting = false;
        report('Sincronizando…');
        try {
            const result = navigator.locks ? await navigator.locks.request('suvoz-library-sync', execute) : await execute();
            guard();
            state.revision = result.revision;
            state.observed = result.entries;
            state.delay = 0;
            if (result.downloaded) refreshLibrary(app, result.incoming);
            if (result.conflicts) {
                const notice = 'Hay versiones por revisar en Ajustes. Se conservan ambas copias.';
                if (!state.conflicts) app.showToast(notice, 6000);
                report(notice);
            } else {
                const time = new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
                report('Sincronización automática activa · Última comprobación ' + time);
            }
            state.conflicts = result.conflicts;
        } catch (error) {
            if (active !== state) return;
            const code = !navigator.onLine ? 'offline' : error.code;
            state.blocked = ['key','invalid','missing','size','quota','partial','permission-denied'].includes(code);
            report(messages[code] || 'No se pudo conectar. Volveremos a intentarlo.');
            if (state.blocked) app.showToast('Revisa la sincronización de tu biblioteca en Ajustes.', 6000);
            else if (code === 'editing') state.waiting = true;
            else {
                state.delay = Math.min(120000, (state.delay || 2500) * 2);
                schedule(state, state.delay);
            }
        } finally {
            state.running = false;
            if (state.again) { state.again = false; schedule(state, 1000); }
        }
    }

    function resume() {
        const id = grantId(), uid = app.currentUser?.uid;
        if (!id) { stop(); report(manual); return; }
        if (!authorized(uid)) { stop(); return; }
        if (active?.id === id || app.closePrivateLibraryOnSwitch || app._accountRecoveryPending) return;
        stop();
        const state = active = { id, uid, observed: readLocal() };
        render();
        state.timer = setInterval(() => inspect(state), 3000);
        const sdk = window.firebaseFns;
        const ref = sdk.doc(window.firebaseDb, 'privateLibraries', uid);
        state.detach = sdk.onSnapshot(ref, snapshot => {
            if (active !== state || snapshot.metadata?.hasPendingWrites || snapshot.metadata?.fromCache) return;
            if (snapshot.data()?.revision !== state.revision) schedule(state, 700);
        }, error => {
            if (active !== state) return;
            if (error.code === 'permission-denied') {
                state.blocked = true;
                report(messages['permission-denied']);
            } else schedule(state);
        });
        schedule(state);
    }
    async function configure(uid, key, archive, revision, enabled) {
        await disable();
        if (!enabled) return true;
        let id;
        try {
            id = crypto.randomUUID();
            if (!authorized(uid)) return false;
            await saveGrant(id, uid, key, heads(archive), revision);
            await loadGrant(id, uid);
            if (!authorized(uid) || grantId() || !app.closePrivateLibraryOnSwitch) throw Error();
            localStorage.setItem(AUTO, id);
            return true;
        } catch {
            if (id) await forgetGrant(id).catch(() => {});
            return false;
        }
    }
    function session() {
        if (grantId() && !authorized(app.currentUser?.uid)) { void disable(); return; }
        resume();
    }
    function wake() {
        if (document.hidden) return;
        if (active) schedule(active, 300);
        else resume();
    }
    window.addEventListener('online', wake);
    window.addEventListener('offline', () => { if (active) report(messages.offline); });
    window.addEventListener('pagehide', stop);
    window.addEventListener('pageshow', wake);
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('storage', event => {
        if ([AUTO, OWNER, LOCK, null].includes(event.key)) resume();
        else if (active && isLibraryKey(event.key)) inspect(active);
    });
    app.librarySync = { resume, session, disable, configure, pause: stop, render, enabled: () => Boolean(grantId()) };
}
