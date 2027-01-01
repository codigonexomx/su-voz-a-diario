import { sanitizeCommunityHtml, communityPlainText } from './utils/communityHtml.js';
import { ContinuousReader } from './bible/ContinuousReader.js';
import { CommentaryPanel, parseCommentaryReference, isCommentaryRange } from './bible/CommentaryPanel.js';
import { commentaryRepository } from './bible/CommentaryRepository.js';
import { renderBibleReadingDocument, positionBibleStudyPanel } from './bible/BibleReaderPresentation.js';
import { calendarMethods } from './calendar/CalendarController.js';
import { communityExperienceMethods } from './community/CommunityExperience.js';
import { normalizeBibleVoiceText, getBibleVoicePoint, getBibleCaretPoint } from './bible/BibleReaderSelection.js';
import { getJourney, recordPractice, exportJourney } from './services/JourneyService.js';
import { prepareLocalBackup, restoreLocalBackup, MAX_BACKUP_BYTES } from './services/BackupService.js';
import { renderJourney, handleJourney } from './JourneyView.js';
import { mountWorkshop, getWorkshopReturnHref } from './workshop/WorkshopController.js';
import { WorkshopScripture } from './workshop/WorkshopScripture.js';
import { WORKSHOP_KEY, validateWorkshopState } from './services/WorkshopStorage.js';
import { backupDialog, protectBackup } from './services/ProtectedBackup.js';
import { installAutomaticLibrary } from './AutomaticLibrary.js';
import { installLibraryLock } from './PrivateLibraryLock.js';
import { renderAccountPanel } from './AccountPanel.js';
import { readingIcon } from './utils/readingIcons.js';
import { DailyReadingNarrator, chunkDailyVoiceText } from './reading/DailyReadingNarrator.js';
import {
    formatDateEs,
    formatDateForCompare,
    getDateStrInTimeZone,
    getTodayDateStr,
    getYesterdayDateStr,
    getCommunityDiscoveryRange
} from './utils/dates.js';

import { NotebookAnalytics } from './NotebookAnalytics.js';
import { bibleIcons } from './utils/bibleIcons.js';
import { MeditationLibrary } from './MeditationLibrary.js';
import { NotebookStorage } from './NotebookStorage.js';
import { NotebookUIStateStorage } from './NotebookUIStateStorage.js';
import { MeditationSessionStorage } from './MeditationSessionStorage.js';
import { MeditationSessionUIStateStorage } from './MeditationSessionUIStateStorage.js';

import {
    escapeBibleHtml
} from './utils/text.js';

import {
    escapeHtml
} from './utils/dom.js';

import {
    getHighlightColorLabel,
    getVerseImageFormat,
    getVerseImageTemplate,
    validateVerseImageState,
    renderIntroVideoHtml,
    getIntroVideoId
} from './utils/formatters.js';

import {
    findReadingByDate,
    findBookById,
    findBookByReference,
    getChapterFromReading,
    calculateProgressForBookId,
    calculateReadingStats,
    isDateRead
} from './utils/progress.js';

import {
    isRunningAsInstalledPWA,
    isIOSDevice,
    isAndroidDevice,
    getPlatformLabel
} from './utils/platform.js';

import {
    shouldShowIntroVideo,
    getIntroVideoConfig
} from './core/constants.js';

import {
    buildAcquisitionUrl
} from './core/appLinks.js';

import {
    resolveExternalDeepLink
} from './services/DeepLinkService.js';

import {
    DEFAULT_SETTINGS,
    DEFAULT_STREAK,
    READING_FONTS
} from './core/defaults.js';

import {
    get as storageGet,
    set as storageSet,
    remove as storageRemove
} from './services/storageService.js';

import {
    analyticsService
} from './services/AnalyticsService.js';

import {
    BibleRepository
} from './bible/BibleRepository.js';

import {
    LocalRv1909Provider,
    RV1909_VERSION_ID
} from './bible/LocalRv1909Provider.js';

import {
    LocalRvr1960Provider,
    RVR1960_VERSION_ID
} from './bible/LocalRvr1960Provider.js';
import {
    LocalNtvProvider,
    NTV_VERSION_ID
} from './bible/LocalNtvProvider.js';
import {
    LocalTlaProvider,
    TLA_VERSION_ID
} from './bible/LocalTlaProvider.js';
import { StrongRepository } from './bible/StrongRepository.js';
import { LocalRvr1960StrongProvider, RVR1960_STRONG_VERSION_ID } from './bible/LocalRvr1960StrongProvider.js';
import { StrongStudyPanel, renderStrongVerseText, renderStrongNumber } from './bible/StrongStudyPanel.js';

import {
    CrossReferencesRepository
} from './bible/CrossReferencesRepository.js';

import {
    SectionHeadingsRepository
} from './bible/SectionHeadingsRepository.js';

import {
    FootnotesRepository
} from './bible/FootnotesRepository.js';

import {
    REMOTE_BIBLE_VERSIONS,
    RemoteBibleProvider
} from './bible/RemoteBibleProvider.js';

import {
    FirebaseBibleApiClient
} from './bible/FirebaseBibleApiClient.js';

import {
    BIBLE_REMOTE_INTERNAL_TEST,
    createBibleReadingKey,
    getInternalBibleTestVersion,
    parseBibleReadingKey,
    resolveInternalBibleVersion,
    setBibleAdminState,
    canAccessRemoteBibleVersions
} from './bible/bibleInternalTest.js';

window.BIBLE_REMOTE_INTERNAL_TEST = BIBLE_REMOTE_INTERNAL_TEST;

function getFirebaseFunction(name) {
    const fn = window.firebaseFns?.[name];

    if (typeof fn !== 'function') {
        throw new Error(`Firebase no disponible: ${name}`);
    }

    return fn;
}

const collection = (dbArg, ...args) => getFirebaseFunction('collection')(dbArg || window.firebaseDb, ...args);
const addDoc = (...args) => getFirebaseFunction('addDoc')(...args);
const getDocs = (...args) => getFirebaseFunction('getDocs')(...args);
const query = (...args) => getFirebaseFunction('query')(...args);
const orderBy = (...args) => getFirebaseFunction('orderBy')(...args);
const where = (...args) => getFirebaseFunction('where')(...args);
const limit = (...args) => getFirebaseFunction('limit')(...args);
const startAfter = (...args) => getFirebaseFunction('startAfter')(...args);
const serverTimestamp = (...args) => getFirebaseFunction('serverTimestamp')(...args);
const deleteDoc = (...args) => getFirebaseFunction('deleteDoc')(...args);
const doc = (dbArg, ...args) => getFirebaseFunction('doc')(dbArg || window.firebaseDb, ...args);
const setDoc = (...args) => getFirebaseFunction('setDoc')(...args);
const getDoc = (...args) => getFirebaseFunction('getDoc')(...args);
const getDocFromServer = (...args) => getFirebaseFunction('getDocFromServer')(...args);
const onSnapshot = (...args) => getFirebaseFunction('onSnapshot')(...args);
const signInAnonymously = (authArg, ...args) => getFirebaseFunction('signInAnonymously')(authArg || window.firebaseAuth, ...args);
const onAuthStateChanged = (authArg, ...args) => getFirebaseFunction('onAuthStateChanged')(authArg || window.firebaseAuth, ...args);
const db = null;
const auth = null;

const LOCAL_BIBLE_PATH = './data/rv1909.json';

const BIBLE_CROSS_REFERENCE_ABBREVIATIONS = Object.freeze({
    gen: 'Gn', exo: 'Éx', lev: 'Lv', num: 'Nm', deu: 'Dt', jos: 'Jos',
    jdg: 'Jue', rut: 'Rt', '1sa': '1 S', '2sa': '2 S', '1ki': '1 R', '2ki': '2 R',
    '1ch': '1 Cr', '2ch': '2 Cr', ezr: 'Esd', neh: 'Neh', est: 'Est', job: 'Job',
    psa: 'Sal', pro: 'Pr', ecc: 'Ec', sng: 'Cnt', isa: 'Is', jer: 'Jer', lam: 'Lm',
    ezk: 'Ez', dan: 'Dn', hos: 'Os', jol: 'Jl', amo: 'Am', oba: 'Abd', jon: 'Jon',
    mic: 'Mi', nam: 'Nah', hab: 'Hab', zep: 'Sof', hag: 'Hag', zec: 'Zac', mal: 'Mal',
    mat: 'Mt', mrk: 'Mr', luk: 'Lc', jhn: 'Jn', act: 'Hch', rom: 'Ro',
    '1co': '1 Co', '2co': '2 Co', gal: 'Gá', eph: 'Ef', php: 'Fil', col: 'Col',
    '1th': '1 Ts', '2th': '2 Ts', '1ti': '1 Ti', '2ti': '2 Ti', tit: 'Tit', phm: 'Flm',
    heb: 'He', jas: 'Stg', '1pe': '1 P', '2pe': '2 P', '1jn': '1 Jn', '2jn': '2 Jn',
    '3jn': '3 Jn', jud: 'Jud', rev: 'Ap'
});

function getCrossReferenceMarkerLabel(index) {
    let value = Number(index) + 1;
    let label = '';

    while (value > 0) {
        value -= 1;
        label = String.fromCharCode(97 + (value % 26)) + label;
        value = Math.floor(value / 26);
    }

    return label;
}

function getSectionHeadingMarker(heading) {
    const marker = String(heading?.marker || '').trim().toLowerCase();

    if (['ms1', 's1', 's2'].includes(marker)) return marker;
    return Number(heading?.level) >= 2 ? 's2' : 's1';
}

function getSectionHeadingAriaLevel(marker) {
    if (marker === 'ms1') return 2;
    if (marker === 's2') return 4;
    return 3;
}

const BIBLE_FOOTNOTE_SUPERSCRIPTS = Object.freeze({
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹'
});

function getBibleFootnoteSuperscript(number) {
    return String(number)
        .split('')
        .map(digit => BIBLE_FOOTNOTE_SUPERSCRIPTS[digit] || digit)
        .join('');
}


function isRenderableBibleFootnote(note, text) {
    const anchor = note?.rv1909_anchor;

    if (anchor?.display !== true) return false;
    if (!['inline', 'verse_end'].includes(anchor.placement)) return false;
    if (anchor.placement === 'verse_end') return true;

    return Number.isInteger(anchor.char_offset)
        && anchor.char_offset >= 0
        && anchor.char_offset <= String(text || '').length;
}

function sortBibleFootnotesForDisplay(notes) {
    return (Array.isArray(notes) ? notes : [])
        .map((note, index) => ({ note, index }))
        .sort((left, right) => {
            const leftAnchor = left.note?.rv1909_anchor || {};
            const rightAnchor = right.note?.rv1909_anchor || {};
            const leftPlacement = leftAnchor.placement === 'verse_end' ? 1 : 0;
            const rightPlacement = rightAnchor.placement === 'verse_end' ? 1 : 0;

            if (leftPlacement !== rightPlacement) return leftPlacement - rightPlacement;

            if (leftPlacement === 0 && leftAnchor.char_offset !== rightAnchor.char_offset) {
                return Number(leftAnchor.char_offset) - Number(rightAnchor.char_offset);
            }

            return left.index - right.index;
        })
        .map(item => item.note);
}

function renderBibleFootnoteMarker(note, number) {
    const superscript = getBibleFootnoteSuperscript(number);
    const noteId = escapeBibleHtml(note?.id || '');
    const encodedText = escapeBibleHtml(encodeURIComponent(String(note?.text || '')));

    return `<button
        type="button"
        class="bible-footnote-marker"
        data-action="open-bible-footnote"
        data-footnote-id="${noteId}"
        data-footnote-number="${number}"
        data-footnote-text="${encodedText}"
        aria-expanded="false"
        aria-label="Nota al pie ${number}"
        title="Nota al pie ${number}"
        onpointerdown="event.stopPropagation()"
        ontouchstart="event.stopPropagation()"
        onmousedown="event.stopPropagation()"
    ><sup aria-hidden="true">${superscript}</sup></button>`;
}

function renderBibleTextWithFootnotes(text, footnotes) {
    const sourceText = String(text || '');
    const inlineInsertions = new Map();
    const verseEndMarkers = [];
    const markersByPlaceholder = new Map();

    footnotes.forEach((note, index) => {
        const anchor = note?.rv1909_anchor || {};
        const marker = renderBibleFootnoteMarker(note, note.number);

        if (anchor.placement === 'verse_end') {
            verseEndMarkers.push(marker);
            return;
        }

        const placeholder = `__SUVOZ_FOOTNOTE_${index}_${String(note.id || '').replace(/[^a-zA-Z0-9]/g, '_')}__`;
        markersByPlaceholder.set(placeholder, marker);

        if (!inlineInsertions.has(anchor.char_offset)) {
            inlineInsertions.set(anchor.char_offset, []);
        }

        inlineInsertions.get(anchor.char_offset).push(placeholder);
    });

    const offsets = Array.from(inlineInsertions.keys()).sort((left, right) => left - right);
    let annotatedText = '';
    let cursor = 0;

    offsets.forEach(offset => {
        annotatedText += sourceText.slice(cursor, offset);
        annotatedText += inlineInsertions.get(offset).join('');
        cursor = offset;
    });
    annotatedText += sourceText.slice(cursor);

    let tokenizedText = escapeBibleHtml(annotatedText);

    markersByPlaceholder.forEach((marker, placeholder) => {
        tokenizedText = tokenizedText.split(placeholder).join(marker);
    });

    return tokenizedText + verseEndMarkers.join('');
}

// Source annotations stay separate from the Bible text used by search, copy and voice.
function renderBibleSourceNoteMarker(note, { bookId, chapter, verse, versionId }) {
    const number = Number(note.number) || 1;
    const label = getCrossReferenceMarkerLabel(number - 1);
    const safeId = escapeBibleHtml(String(note.id || ''));
    if (note.kind === 'footnote') {
        return `<button type="button" class="bible-footnote-marker" data-action="open-bible-footnote" data-source-note-id="${safeId}" data-footnote-number="${number}" data-footnote-text="${escapeBibleHtml(encodeURIComponent(note.text))}" data-version-id="${escapeBibleHtml(versionId)}" aria-expanded="false" aria-label="Nota al pie ${number}" title="Nota al pie ${number}"><sup aria-hidden="true">${getBibleFootnoteSuperscript(number)}</sup></button>`;
    }
    const isHeading = note.anchor === 'heading';
    const description = isHeading ? 'Pasajes paralelos del título' : `Referencias cruzadas del versículo ${verse}`;
    return `<button type="button" class="${isHeading ? 'bible-source-parallel' : 'bible-crossref-marker'}" data-action="open-cross-reference" data-source-note-id="${safeId}" data-source-annotation="${escapeBibleHtml(encodeURIComponent(JSON.stringify(note)))}" data-book-id="${escapeBibleHtml(bookId)}" data-chapter="${chapter}" data-verse="${verse}" data-version-id="${escapeBibleHtml(versionId)}" data-reference-letter="${label}" aria-expanded="false" aria-label="${description}: ${escapeBibleHtml(note.text)}" title="${description}">${isHeading ? escapeBibleHtml(note.text) : label}</button>`;
}

function renderBibleSourceVerseText(text, notes, context) {
    const sourceText = String(text || '');
    const positions = notes.map(note => ({
        note,
        offset: Number.isInteger(note.offset) && note.offset >= 0 && note.offset <= sourceText.length
            ? note.offset : sourceText.length
    })).sort((left, right) => left.offset - right.offset);
    let cursor = 0;
    let html = '';
    for (const { note, offset } of positions) {
        html += escapeBibleHtml(sourceText.slice(cursor, offset));
        html += renderBibleSourceNoteMarker(note, context);
        cursor = offset;
    }
    return html + escapeBibleHtml(sourceText.slice(cursor));
}

const localRv1909Provider = new LocalRv1909Provider({
    dataPath: LOCAL_BIBLE_PATH
});
const localRvr1960Provider = new LocalRvr1960Provider();
const localNtvProvider = new LocalNtvProvider({
    dataPath: './data/ntv.json'
});
const localTlaProvider = new LocalTlaProvider({
    dataPath: './data/tla.json'
});
const strongRepository = new StrongRepository();
const localRvr1960StrongProvider = new LocalRvr1960StrongProvider({ baseProvider: localRvr1960Provider, strongRepository });
const crossReferencesRepository = new CrossReferencesRepository();
const sectionHeadingsRepository = new SectionHeadingsRepository();
const footnotesRepository = new FootnotesRepository();
const firebaseBibleApiClient = new FirebaseBibleApiClient();
const remoteBibleProvider = new RemoteBibleProvider({
    versions: REMOTE_BIBLE_VERSIONS,
    client: firebaseBibleApiClient,
    canUseDisabledVersion: versionId => (
        canAccessRemoteBibleVersions()
    )
});
const bibleRepository = new BibleRepository([
    localRv1909Provider,
    localRvr1960Provider,
    localRvr1960StrongProvider,
    localNtvProvider,
    localTlaProvider,
    remoteBibleProvider
], {
    versionResolver: versionId => versionId
});
const workshopScripture = new WorkshopScripture({
    getChapter: (version, book, chapter) => bibleRepository.getChapter(version, book, chapter),
    resolveBookId: book => localRv1909Provider.getCanonicalBookId(book)
});

async function loadRV1909Bible() {
    return localRv1909Provider.loadBible();
}

function getBibleReaderVersionId() {
    const requested = window.App?.sessionOverrideBibleVersion || window.App?.currentBibleVersion;
    return window.App?.getBibleReaderVersions().some(version => version.id === requested)
        ? requested : RVR1960_VERSION_ID;
}

function renderBibleSourceFragmentText(fragmentText, localNotes, context) {
    const sourceText = String(fragmentText || '');
    const escapeWithBreaks = value => escapeBibleHtml(value).replace(/\n/g, '<br>');
    if (!localNotes.length) return escapeWithBreaks(sourceText);
    const positions = localNotes.map(({ note, localOffset }) => ({
        note,
        offset: Number.isInteger(localOffset) && localOffset >= 0 && localOffset <= sourceText.length
            ? localOffset : sourceText.length
    })).sort((left, right) => left.offset - right.offset);
    let cursor = 0;
    let html = '';
    for (const { note, offset } of positions) {
        html += escapeWithBreaks(sourceText.slice(cursor, offset));
        html += renderBibleSourceNoteMarker(note, context);
        cursor = offset;
    }
    return html + escapeWithBreaks(sourceText.slice(cursor));
}

function renderBibleSourceBlocksDocument(chapterData) {
    const verseLines = ['psa', 'pro', 'sng', 'lam'].includes(chapterData.bookId);
    const versesByKey = new Map();
    const verseNoteBuckets = new Map();
    const blockNotesByIndex = new Map();
    const supplementalNotesById = new Map();
    const unassignedChapterNotes = [];
    let sourceNoteIndex = 0;

    for (const note of (chapterData.notes || [])) {
        if (note.supplementalContentId) {
            if (!supplementalNotesById.has(note.supplementalContentId)) supplementalNotesById.set(note.supplementalContentId, []);
            supplementalNotesById.get(note.supplementalContentId).push(note);
        } else if (Number.isInteger(note.blockIndex) && chapterData.blocks[note.blockIndex]?.type !== 'verse') {
            if (!blockNotesByIndex.has(note.blockIndex)) blockNotesByIndex.set(note.blockIndex, []);
            blockNotesByIndex.get(note.blockIndex).push(note);
        } else if (note.blockIndex == null && (!Array.isArray(note.verseNumbers) || !note.verseNumbers.length)) {
            unassignedChapterNotes.push(note);
        }
    }

    for (const verse of chapterData.verses) {
        const numbers = Array.isArray(verse.verseNumbers) && verse.verseNumbers.length
            ? verse.verseNumbers : [verse.number];
        const key = numbers.join(',');
        versesByKey.set(key, verse);

        const parts = Array.isArray(verse.parts) && verse.parts.length ? verse.parts : [verse.text];
        const ranges = [];
        let cursor = 0;
        for (let index = 0; index < parts.length; index++) {
            const start = cursor;
            const end = start + parts[index].length;
            ranges.push({ start, end });
            cursor = end + 1;
        }
        const buckets = parts.map(() => []);
        for (const rawNote of (verse.sourceNotes || [])) {
            const note = { ...rawNote, number: ++sourceNoteIndex };
            let placed = false;
            if (Number.isInteger(rawNote.offset) && rawNote.offset >= 0 && rawNote.offset <= verse.text.length) {
                for (let index = 0; index < ranges.length; index++) {
                    if (rawNote.offset >= ranges[index].start && rawNote.offset <= ranges[index].end) {
                        buckets[index].push({ note, localOffset: rawNote.offset - ranges[index].start });
                        placed = true;
                        break;
                    }
                }
            }
            if (!placed) {
                const lastIndex = buckets.length - 1;
                buckets[lastIndex].push({ note, localOffset: parts[lastIndex].length });
            }
        }
        verseNoteBuckets.set(key, buckets);
    }

    const positionedContent = [
        ...(chapterData.supplementalContent || []).map(content => ({ ...content, contentType: 'supplemental' })),
        ...(chapterData.parallelReferences || []).map(content => ({ ...content, contentType: 'parallel' }))
    ].sort((a, b) => (a.sourceOrder ?? Number.MAX_SAFE_INTEGER) - (b.sourceOrder ?? Number.MAX_SAFE_INTEGER));
    const renderedPositioned = new Set();
    const validBlockCount = chapterData.blocks.length;

    const blocksHtml = [];
    let paragraph = [];
    const seenFragments = new Map();
    const flush = () => {
        if (!paragraph.length) return;
        blocksHtml.push(`<p class="bible-reading-paragraph">${paragraph.join(' ')}</p>`);
        paragraph = [];
    };

    const renderSourceTableHtml = table => {
        const rowsHtml = (table.rows || []).map(row =>
            '<tr>' + row.map(cell => {
                const tag = cell.tag === 'th' ? 'th' : 'td';
                const rowSpan = Number.isSafeInteger(cell.rowSpan) && cell.rowSpan > 1 ? ` rowspan="${cell.rowSpan}"` : '';
                const colSpan = Number.isSafeInteger(cell.colSpan) && cell.colSpan > 1 ? ` colspan="${cell.colSpan}"` : '';
                return `<${tag}${rowSpan}${colSpan}>${escapeBibleHtml(cell.text)}</${tag}>`;
            }).join('') + '</tr>'
        ).join('');
        return `<div class="bible-reader-table-wrap"><table class="bible-reader-source-table"><tbody>${rowsHtml}</tbody></table></div>`;
    };

    const renderPositionedContent = predicate => {
        for (const content of positionedContent.filter(predicate)) {
            if (renderedPositioned.has(content.id)) continue;
            flush();
            const noteContext = {
                bookId: chapterData.bookId,
                bookName: chapterData.bookName,
                chapter: chapterData.chapter,
                verse: 0,
                versionId: chapterData.versionId
            };
            if (content.contentType === 'parallel') {
                blocksHtml.push(`<p class="bible-reader-parallel-references" aria-label="Pasajes paralelos">${escapeBibleHtml(content.text)}</p>`);
            } else if (content.kind === 'chapterLabel') {
                blocksHtml.push(`<p class="bible-reader-chapter-label">${escapeBibleHtml(content.text)}</p>`);
            } else if (content.kind === 'unnumberedScripture') {
                const suppText = (content.lines || [content.text]).join('\n');
                const suppNotes = (supplementalNotesById.get(content.id) || []).map(rawNote => ({
                    note: { ...rawNote, number: ++sourceNoteIndex },
                    localOffset: Number.isInteger(rawNote.offset) && rawNote.offset >= 0 && rawNote.offset <= suppText.length
                        ? rawNote.offset : suppText.length
                }));
                const renderedSupp = renderBibleSourceFragmentText(suppText, suppNotes, noteContext);
                blocksHtml.push(`<p class="bible-reader-unnumbered-scripture" data-supplemental-id="${escapeBibleHtml(content.id)}">${renderedSupp}</p>`);
            }
            renderedPositioned.add(content.id);
        }
    };

    renderPositionedContent(content => content.beforeBlockIndex == null && content.afterBlockIndex == null);

    chapterData.blocks.forEach((block, blockIndex) => {
        renderPositionedContent(content => content.beforeBlockIndex === blockIndex);

        if (block.type !== 'verse') {
            flush();
            const headingNotes = (blockNotesByIndex.get(blockIndex) || []).map(note => ({
                ...note,
                number: ++sourceNoteIndex
            }));
            const noteContext = {
                bookId: chapterData.bookId,
                bookName: chapterData.bookName,
                chapter: chapterData.chapter,
                verse: 0,
                versionId: chapterData.versionId
            };
            const notesHtml = headingNotes.length
                ? ` ${headingNotes.map(note => renderBibleSourceNoteMarker(note, noteContext)).join(' ')}`
                : '';
            const safeBlockText = block.lines.map(escapeBibleHtml).join('<br>');
            if (block.type === 'section1') {
                blocksHtml.push(`<h2 class="bible-reader-section-title">${safeBlockText}${notesHtml}</h2>`);
            } else if (block.type === 'section2') {
                blocksHtml.push(`<p class="bible-reader-section-reference">${safeBlockText}${notesHtml}</p>`);
            } else if (block.type === 'heading2') {
                blocksHtml.push(`<h4 class="bible-reader-subheading">${safeBlockText}${notesHtml}</h4>`);
            } else if (block.type === 'label') {
                blocksHtml.push(`<p class="bible-reader-label"><em>${safeBlockText}</em>${notesHtml}</p>`);
            } else {
                blocksHtml.push(`<h3 class="bible-reader-subtitle">${safeBlockText}${notesHtml}</h3>`);
            }
            renderPositionedContent(content => content.afterBlockIndex === blockIndex &&
                !(Number.isInteger(content.beforeBlockIndex) && content.beforeBlockIndex >= 0 && content.beforeBlockIndex < validBlockCount));
            return;
        }

        if (block.newParagraph) flush();
        const key = block.verseNumbers.join(',');
        const verse = versesByKey.get(key);
        if (!verse) return;

        const fragmentIndex = seenFragments.get(key) || 0;
        seenFragments.set(key, fragmentIndex + 1);

        const numbers = Array.isArray(verse.verseNumbers) && verse.verseNumbers.length
            ? verse.verseNumbers : [verse.number];
        const displayNumber = verse.displayNumber || String(verse.number);
        const cleanTextForCopy = verse.text.replace(/\[\[REF:[fc]:[^\]]+\]\]/g, '').replace(/\s+/g, ' ').trim();
        const safeFullText = escapeBibleHtml(cleanTextForCopy);
        const noteContext = {
            bookId: chapterData.bookId,
            bookName: chapterData.bookName,
            chapter: chapterData.chapter,
            verse: verse.number,
            versionId: chapterData.versionId
        };
        const fragmentText = block.lines.join('\n');
        const fragmentNotes = verseNoteBuckets.get(key)?.[fragmentIndex] || [];
        const isFirst = fragmentIndex === 0;
        const numberButton = isFirst
            ? `<button type="button" class="verse-number" data-verse-number="${verse.number}" data-verse-display="${escapeBibleHtml(displayNumber)}" aria-label="Seleccionar versículo ${escapeBibleHtml(displayNumber)}" title="Seleccionar versículo ${escapeBibleHtml(displayNumber)}">${escapeBibleHtml(displayNumber)}</button>`
            : '';

        const blockTables = (chapterData.tables || []).filter(table =>
            table.blockIndex === blockIndex &&
            Number.isInteger(table.lineStart) && Number.isInteger(table.lineEndExclusive) &&
            table.lineStart >= 0 && table.lineEndExclusive > table.lineStart &&
            table.lineEndExclusive <= block.lines.length
        ).sort((a, b) => a.lineStart - b.lineStart);

        if (!blockTables.length) {
            const renderedFragment = renderBibleSourceFragmentText(fragmentText, fragmentNotes, noteContext);
            paragraph.push(`
                <span
                    class="verse-item verse-selectable${isFirst ? '' : ' verse-fragment-continuation'}"
                    data-verse-number="${verse.number}"
                    data-verse-numbers="${escapeBibleHtml(numbers.join(','))}"
                    data-verse-display="${escapeBibleHtml(displayNumber)}"
                    data-verse-group-key="${escapeBibleHtml(key)}"
                    ${isFirst ? '' : `data-verse-fragment-index="${fragmentIndex}"`}
                    data-verse-text="${safeFullText}"
                    data-verse-full="${safeFullText}"
                >
                    ${numberButton}
                    <span class="verse-text">${renderedFragment}</span>
                </span>`);
        } else {
            flush();
            let lineIndex = 0;
            let charOffset = 0;
            let pendingNumberButton = numberButton;
            const tableParts = [];
            const appendLinesSegment = lines => {
                if (!lines.length && !pendingNumberButton) return;
                const segText = lines.join('\n');
                const segStart = charOffset;
                const segEnd = segStart + segText.length;
                const segNotes = fragmentNotes
                    .filter(item => item.localOffset >= segStart && item.localOffset <= segEnd)
                    .map(item => ({ note: item.note, localOffset: item.localOffset - segStart }));
                const renderedSeg = renderBibleSourceFragmentText(segText, segNotes, noteContext);
                tableParts.push(`<p class="bible-reading-paragraph">${pendingNumberButton}<span class="verse-text">${renderedSeg}</span></p>`);
                pendingNumberButton = '';
                charOffset = segEnd + (lines.length ? 1 : 0);
            };
            for (const table of blockTables) {
                const beforeLines = block.lines.slice(lineIndex, table.lineStart);
                appendLinesSegment(beforeLines);
                const skippedLines = block.lines.slice(table.lineStart, table.lineEndExclusive);
                charOffset += skippedLines.join('\n').length + (skippedLines.length ? 1 : 0);
                tableParts.push(renderSourceTableHtml(table));
                lineIndex = table.lineEndExclusive;
            }
            const afterLines = block.lines.slice(lineIndex);
            appendLinesSegment(afterLines);
            blocksHtml.push(`
                <div
                    class="verse-item verse-selectable bible-reader-verse-table${isFirst ? '' : ' verse-fragment-continuation'}"
                    data-verse-number="${verse.number}"
                    data-verse-numbers="${escapeBibleHtml(numbers.join(','))}"
                    data-verse-display="${escapeBibleHtml(displayNumber)}"
                    data-verse-group-key="${escapeBibleHtml(key)}"
                    ${isFirst ? '' : `data-verse-fragment-index="${fragmentIndex}"`}
                    data-verse-text="${safeFullText}"
                    data-verse-full="${safeFullText}"
                >
                    ${tableParts.join('')}
                </div>`);
        }

        renderPositionedContent(content => content.afterBlockIndex === blockIndex &&
            !(Number.isInteger(content.beforeBlockIndex) && content.beforeBlockIndex >= 0 && content.beforeBlockIndex < validBlockCount));
    });

    flush();

    if (unassignedChapterNotes.length) {
        const noteContext = {
            bookId: chapterData.bookId,
            bookName: chapterData.bookName,
            chapter: chapterData.chapter,
            verse: 0,
            versionId: chapterData.versionId
        };
        const markers = unassignedChapterNotes.map(note => renderBibleSourceNoteMarker(
            { ...note, number: ++sourceNoteIndex },
            noteContext
        )).join(' ');
        blocksHtml.push(`<div class="bible-chapter-editorial-notes" aria-label="Notas editoriales del capítulo"><span class="bible-chapter-editorial-notes-label">Notas de la traducción</span> ${markers}</div>`);
    }

    return `<div class="verse-container bible-reading-document${verseLines ? ' bible-reading-verse-lines' : ''}">${blocksHtml.join('')}</div>`;
}

async function getBibleChapter(
    bookId,
    chapterNumber,
    versionId = getBibleReaderVersionId(),
    {
        crossReferencesByVerse = null,
        sectionHeadingsByVerse = null,
        footnotesByVerse = null
    } = {}
) {
    const chapterData = await bibleRepository.getChapter(
        versionId,
        bookId,
        chapterNumber
    );

    const crossReferenceMarkersByVerse = new Map();
    let crossReferenceMarkerIndex = 0;

    chapterData.verses.forEach(verse => {
        const references = crossReferencesByVerse?.[verse.number] || [];
        const hasPositiveReferences = references.some(reference => Number(reference?.votes) > 0);

        if (!hasPositiveReferences) return;

        crossReferenceMarkersByVerse.set(verse.number, {
            label: getCrossReferenceMarkerLabel(crossReferenceMarkerIndex),
            index: crossReferenceMarkerIndex
        });
        crossReferenceMarkerIndex += 1;
    });

    const footnoteMarkersByVerse = new Map();
    let footnoteMarkerIndex = 0;

    chapterData.verses.forEach(verse => {
        const notes = sortBibleFootnotesForDisplay(footnotesByVerse?.[verse.number])
            .filter(note => isRenderableBibleFootnote(note, verse.text))
            .map(note => ({
                ...note,
                number: ++footnoteMarkerIndex
            }));

        if (notes.length) {
            footnoteMarkersByVerse.set(verse.number, notes);
        }
    });

let legacyNoteIndex = footnoteMarkerIndex;
let sourceNoteIndex = 0;
const content = Array.isArray(chapterData.blocks) && chapterData.blocks.length
    ? renderBibleSourceBlocksDocument(chapterData)
    : renderBibleReadingDocument(chapterData.verses.map(verse => {
const verseNumber = verse.number;
const text = verse.text;
                const cleanTextForCopy = text.replace(/\[\[REF:[fc]:[^\]]+\]\]/g, '').replace(/\s+/g, ' ').trim();
                const safeText = escapeBibleHtml(cleanTextForCopy);


                const noteContext = {
                    bookId: chapterData.bookId, bookName: chapterData.bookName, chapter: chapterNumber,
                    verse: verseNumber, versionId: chapterData.versionId
                };
                const headingNotes = (verse.headingNotes || []).map(note => ({ ...note, number: ++sourceNoteIndex }));
                const sourceNotes = (verse.sourceNotes || []).map(note => ({ ...note, number: ++sourceNoteIndex }));
                const tokenizedText = verse.strongSpans?.length
                    ? renderStrongVerseText(text, verse.strongSpans, sourceNotes, noteContext, renderBibleSourceNoteMarker)
                    : sourceNotes.length
                    ? renderBibleSourceVerseText(text, sourceNotes, noteContext)
                    : renderBibleTextWithFootnotes(text, footnoteMarkersByVerse.get(verseNumber) || []);

                let extraHtml = '';
                if (verse.subtitle) {
                    extraHtml += `<h3 class="bible-reader-subtitle">${escapeBibleHtml(verse.subtitle)}</h3>`;
                }
                if (verse.strongHeadingIds?.length) {
                    const titleReference = `${chapterData.bookName} ${chapterNumber}, título`;
                    extraHtml += `<div class="strong-heading-numbers" aria-label="Números Strong del título">${verse.strongHeadingIds.map(id => renderStrongNumber(id, titleReference)).join(' ')}</div>`;
                }
                if (headingNotes.length) {
                    extraHtml += `<div class="bible-source-parallels" aria-label="Pasajes paralelos">${headingNotes.map(note => renderBibleSourceNoteMarker(note, noteContext)).join(' ')}</div>`;
                }

                const sectionHeadingHtml = (sectionHeadingsByVerse?.[verseNumber] || [])
                    .map(heading => {
                        const title = String(heading?.title ?? '');
                        if (!title) return '';

                        const marker = getSectionHeadingMarker(heading);
                        const ariaLevel = getSectionHeadingAriaLevel(marker);

                        return `
                            <div
                                class="bible-section-heading bible-section-heading-${marker}"
                                data-section-heading="true"
                                data-section-heading-marker="${marker}"
                                role="heading"
                                aria-level="${ariaLevel}"
                            >${escapeBibleHtml(title)}</div>
                        `;
                    })
                    .join('');

                let finalTokenizedText = tokenizedText;
                if (verse.strongUnalignedIds?.length) {
                    finalTokenizedText += `<button type="button" class="bible-strong-verse" data-action="open-strong-verse" data-strong-ids="${escapeBibleHtml(verse.strongUnalignedIds.join(' '))}" data-strong-reference="${escapeBibleHtml(chapterData.bookName)} ${chapterNumber}:${verseNumber}" aria-label="Otras entradas Strong de ${escapeBibleHtml(chapterData.bookName)} ${chapterNumber}:${verseNumber}" title="Otras entradas Strong del pasaje">＋</button>`;
                }
                const totalRefs = (verse.footnotes?.length || 0) + (verse.crossReferences?.length || 0);
                const crossReferenceMarker = crossReferenceMarkersByVerse.get(verseNumber);

                if (finalTokenizedText.includes('[[REF:')) {
                    finalTokenizedText = finalTokenizedText.replace(/\[\[REF:([fc]):([^\]]+)\]\]/g, (match, type, encodedData) => {
                        try {
                            const rawNote = decodeURIComponent(encodedData);
                            const refsObj = type === 'c' ? { f: [], c: [rawNote] } : { f: [rawNote], c: [] };
                            const refsData = encodeURIComponent(JSON.stringify(refsObj));
                            const number = ++legacyNoteIndex;
                            return `<button type="button" class="bible-ref-badge" data-refs="${refsData}" onclick="App.toggleReferenceBubble(event, this)" aria-expanded="false" aria-label="Nota al pie ${number}" title="Nota al pie ${number}">${number}</button>`;
                        } catch(e) {
                            return '';
                        }
                    });
                } else if (totalRefs > 0) {
                    const refsData = encodeURIComponent(JSON.stringify({
                        f: verse.footnotes || [],
                        c: verse.crossReferences || []
                    }));
                    const number = ++legacyNoteIndex;
                    finalTokenizedText += `<button type="button" class="bible-ref-badge" data-refs="${refsData}" onclick="App.toggleReferenceBubble(event, this)" aria-expanded="false" aria-label="Nota al pie ${number}" title="Nota al pie ${number}">${number}</button>`;
                }

                const crossReferenceMarkers = crossReferenceMarker
                    ? `<span class="bible-crossref-markers" role="group" aria-label="Referencias cruzadas del versículo ${verseNumber}">
                        <button
                            type="button"
                            class="bible-crossref-marker"
                            data-action="open-cross-reference"
                            data-book-id="${escapeHtml(chapterData.bookId)}"
                            data-chapter="${chapterNumber}"
                            data-verse="${verseNumber}"
                            data-reference-index="${crossReferenceMarker.index}"
                            data-reference-letter="${crossReferenceMarker.label}"
                            aria-expanded="false"
                            aria-label="Referencias cruzadas del versículo ${verseNumber}"
                            title="Referencias cruzadas del versículo ${verseNumber}"
                        >${crossReferenceMarker.label}</button>
                    </span>`
                    : '';

                return { headingHtml: extraHtml + sectionHeadingHtml, verseHtml: `
                    <span
                        class="verse-item verse-selectable"
                        data-verse-number="${verseNumber}"
                        data-verse-text="${safeText}"
                        data-verse-full="${safeText}"
                    >
                        <button type="button" class="verse-number" data-verse-number="${verseNumber}" aria-label="Seleccionar versículo ${verseNumber}" title="Seleccionar versículo ${verseNumber}">${verseNumber}</button>
                        <span class="verse-text">${finalTokenizedText}</span>
                        ${crossReferenceMarkers}
                    </span>` };
            }), chapterData.bookId);

    return {
        ...chapterData,
        content,
        copyrightHtml: ['rvr60', 'rvr60-strong'].includes(chapterData.versionId)
            ? '<p class="reading-copyright" data-translation="rvr60">Reina-Valera 1960® · © Sociedades Bíblicas en América Latina, 1960. Renovado © Sociedades Bíblicas Unidas, 1988. Reina-Valera 1960® es una marca registrada de Sociedades Bíblicas Unidas y se puede usar solamente bajo licencia.</p>'
            : chapterData.versionId === 'ntv'
            ? `<p class="reading-copyright" data-translation="ntv">${escapeBibleHtml(chapterData.copyright?.text || 'Santa Biblia, Nueva Traducción Viviente, copyright © 2010 by Tyndale House Foundation. Todos los derechos reservados.')}</p>`
            : chapterData.versionId === 'tla'
            ? `<p class="reading-copyright" data-translation="tla">${escapeBibleHtml(chapterData.copyright?.text || 'Traducción en lenguaje actual ® © Sociedades Bíblicas Unidas, 2002, 2004.')}</p>`
            : ''
    };
}

/**
 * Su Voz a Diario - App de estudio de la palabra de Dios.
 * Versión 2.1 con integración completa con Service Worker
 * Funcionalidades: Rachas, Estadísticas, Notificaciones, PWA, Backup
 */

const DAILY_READING_VERSIONS = Object.freeze(['rvr60', 'ntv', 'tla']);

const App = {
    // ========================================
    // DATOS Y ESTADO
    // ========================================
    data: [],
    readingIndex: [],
    readingIndexLoaded: false,
    readingIndexLoadPromise: null,
    monthlyReadingsCache: {},
    monthlyReadingsLoadPromises: {},
    currentView: 'home',
    currentVersion: 'rvr60',
    currentBibleVersion: 'rvr60',
    isBibleAudioPlaying: false,
    bibleBooks: [
    { id: 'gen', name: 'Génesis', chapters: 50 },
    { id: 'exo', name: 'Éxodo', chapters: 40 },
    { id: 'lev', name: 'Levítico', chapters: 27 },
    { id: 'num', name: 'Números', chapters: 36 },
    { id: 'deu', name: 'Deuteronomio', chapters: 34 },
    { id: 'jos', name: 'Josué', chapters: 24 },
    { id: 'jdg', name: 'Jueces', chapters: 21 },
    { id: 'rut', name: 'Rut', chapters: 4 },
    { id: '1sa', name: '1 Samuel', chapters: 31 },
    { id: '2sa', name: '2 Samuel', chapters: 24 },
    { id: '1ki', name: '1 Reyes', chapters: 22 },
    { id: '2ki', name: '2 Reyes', chapters: 25 },
    { id: '1ch', name: '1 Crónicas', chapters: 29 },
    { id: '2ch', name: '2 Crónicas', chapters: 36 },
    { id: 'ezr', name: 'Esdras', chapters: 10 },
    { id: 'neh', name: 'Nehemías', chapters: 13 },
    { id: 'est', name: 'Ester', chapters: 10 },
    { id: 'job', name: 'Job', chapters: 42 },
    { id: 'psa', name: 'Salmos', chapters: 150, startChapter: 100, endChapter: 150 },
    { id: 'pro', name: 'Proverbios', chapters: 31 },
    { id: 'ecc', name: 'Eclesiastés', chapters: 12 },
    { id: 'sng', name: 'Cantares', chapters: 8 },
    { id: 'isa', name: 'Isaías', chapters: 66 },
    { id: 'jer', name: 'Jeremías', chapters: 52 },
    { id: 'lam', name: 'Lamentaciones', chapters: 5 },
    { id: 'ezk', name: 'Ezequiel', chapters: 48 },
    { id: 'dan', name: 'Daniel', chapters: 12 },
    { id: 'hos', name: 'Oseas', chapters: 14 },
    { id: 'jol', name: 'Joel', chapters: 3 },
    { id: 'amo', name: 'Amós', chapters: 9 },
    { id: 'oba', name: 'Abdías', chapters: 1 },
    { id: 'jon', name: 'Jonás', chapters: 4 },
    { id: 'mic', name: 'Miqueas', chapters: 7 },
    { id: 'nam', name: 'Nahúm', chapters: 3 },
    { id: 'hab', name: 'Habacuc', chapters: 3 },
    { id: 'zep', name: 'Sofonías', chapters: 3 },
    { id: 'hag', name: 'Hageo', chapters: 2 },
    { id: 'zec', name: 'Zacarías', chapters: 14 },
    { id: 'mal', name: 'Malaquías', chapters: 4 },
    { id: 'mat', name: 'Mateo', chapters: 28 },
    { id: 'mrk', name: 'Marcos', chapters: 16 },
    { id: 'luk', name: 'Lucas', chapters: 24 },
    { id: 'jhn', name: 'Juan', chapters: 21 },
    { id: 'act', name: 'Hechos', chapters: 28 },
    { id: 'rom', name: 'Romanos', chapters: 16 },
    { id: '1co', name: '1 Corintios', chapters: 16 },
    { id: '2co', name: '2 Corintios', chapters: 13 },
    { id: 'gal', name: 'Gálatas', chapters: 6 },
    { id: 'eph', name: 'Efesios', chapters: 6 },
    { id: 'php', name: 'Filipenses', chapters: 4 },
    { id: 'col', name: 'Colosenses', chapters: 4 },
    { id: '1th', name: '1 Tesalonicenses', chapters: 5 },
    { id: '2th', name: '2 Tesalonicenses', chapters: 3 },
    { id: '1ti', name: '1 Timoteo', chapters: 6 },
    { id: '2ti', name: '2 Timoteo', chapters: 4 },
    { id: 'tit', name: 'Tito', chapters: 3 },
    { id: 'phm', name: 'Filemón', chapters: 1 },
    { id: 'heb', name: 'Hebreos', chapters: 13 },
    { id: 'jas', name: 'Santiago', chapters: 5 },
    { id: '1pe', name: '1 Pedro', chapters: 5 },
    { id: '2pe', name: '2 Pedro', chapters: 3 },
    { id: '1jn', name: '1 Juan', chapters: 5 },
    { id: '2jn', name: '2 Juan', chapters: 1 },
    { id: '3jn', name: '3 Juan', chapters: 1 },
    { id: 'jud', name: 'Judas', chapters: 1 },
    { id: 'rev', name: 'Apocalipsis', chapters: 22 }
    ],
     // ⭐⭐⭐ MAPA DE IDs DE API.BIBLE A NUESTROS IDs ⭐⭐⭐
    bibleApiIdMap: {
        'GEN': 'gen', 'EXO': 'exo', 'LEV': 'lev', 'NUM': 'num', 'DEU': 'deu',
        'JOS': 'jos', 'JDG': 'jdg', 'RUT': 'rut', '1SA': '1sa', '2SA': '2sa',
        '1KI': '1ki', '2KI': '2ki', '1CH': '1ch', '2CH': '2ch', 'EZR': 'ezr',
        'NEH': 'neh', 'EST': 'est', 'JOB': 'job', 'PSA': 'psa', 'PRO': 'pro',
        'ECC': 'ecc', 'SNG': 'sng', 'ISA': 'isa', 'JER': 'jer', 'LAM': 'lam',
        'EZK': 'ezk', 'DAN': 'dan', 'HOS': 'hos', 'JOL': 'jol', 'AMO': 'amo',
        'OBA': 'oba', 'JON': 'jon', 'MIC': 'mic', 'NAM': 'nam', 'HAB': 'hab',
        'ZEP': 'zep', 'HAG': 'hag', 'ZEC': 'zec', 'MAL': 'mal',
        'MAT': 'mat', 'MRK': 'mrk', 'LUK': 'luk', 'JHN': 'jhn', 'ACT': 'act',
        'ROM': 'rom', '1CO': '1co', '2CO': '2co', 'GAL': 'gal', 'EPH': 'eph',
        'PHP': 'php', 'COL': 'col', '1TH': '1th', '2TH': '2th', '1TI': '1ti',
        '2TI': '2ti', 'TIT': 'tit', 'PHM': 'phm', 'HEB': 'heb', 'JAS': 'jas',
        '1PE': '1pe', '2PE': '2pe', '1JN': '1jn', '2JN': '2jn', '3JN': '3jn',
        'JUD': 'jud', 'REV': 'rev'
    },
    getBibleBookById: function(apiBookId) {
        const rawId = String(apiBookId || '');
        const ourId = this.bibleApiIdMap[rawId.toUpperCase()] || rawId.toLowerCase();
        return this.bibleBooks.find(b => b.id === ourId);
    },

    getTestamentFromBookId: function(bookId) {
        const book = this.getBibleBookById(bookId);
        if (!book) return 'unknown';

        const oldTestamentIds = this.getOldTestamentIds();

        return oldTestamentIds.has(book.id) ? 'old' : 'new';
    },

    getOldTestamentIds: function() {
        return new Set([
            'gen','exo','lev','num','deu','jos','jdg','rut','1sa','2sa','1ki','2ki','1ch','2ch','ezr','neh','est',
            'job','psa','pro','ecc','sng','isa','jer','lam','ezk','dan','hos','jol','amo','oba','jon','mic','nam',
            'hab','zep','hag','zec','mal'
        ]);
    },

    getBibleBooksByTestament: function(testament = 'old') {
        const oldTestamentIds = this.getOldTestamentIds();
        const target = testament === 'new' ? 'new' : 'old';

        return this.bibleBooks.filter(book => {
            const isOld = oldTestamentIds.has(book.id);
            return target === 'old' ? isOld : !isOld;
        });
    },

    getBibleBookAliases: function(book) {
        const aliases = [book.name];
        const lowerName = String(book.name || '').toLowerCase();

        if (lowerName === 'salmos') aliases.push('Salmo');
        if (lowerName === 'cantares') aliases.push('Cantar de los Cantares');
        if (lowerName === 'apocalipsis') aliases.push('Revelación');

        return aliases;
    },

    parseBibleReferenceQuery: function(query) {
        const normalizedQuery = this.normalizeBibleWord(query);

        if (!normalizedQuery) return null;

        const candidates = this.bibleBooks
            .flatMap(book => this.getBibleBookAliases(book).map(alias => ({
                book,
                alias: this.normalizeBibleWord(alias)
            })))
            .filter(item => item.alias)
            .sort((a, b) => b.alias.length - a.alias.length);

        for (const item of candidates) {
            if (
                normalizedQuery !== item.alias &&
                !normalizedQuery.startsWith(`${item.alias} `)
            ) {
                continue;
            }

            const remainder = normalizedQuery.slice(item.alias.length).trim();
            const match = remainder.match(/^(\d{1,3})(?:[\s:]+(\d{1,3})(?:[\s\-–]+(\d{1,3}))?)?$/);

            if (!match) continue;

            const chapter = Number(match[1]);
            const verse = match[2] ? Number(match[2]) : null;
            const endVerse = match[3] ? Number(match[3]) : null;

            if (!Number.isInteger(chapter) || chapter < 1 || chapter > item.book.chapters) {
                return null;
            }

            if (verse !== null && (!Number.isInteger(verse) || verse < 1)) {
                return null;
            }

            if (endVerse !== null && (!Number.isInteger(endVerse) || endVerse < verse)) {
                return null;
            }

            return {
                bookId: item.book.id,
                bookName: item.book.name,
                chapter,
                verse,
                endVerse
            };
        }

        return null;
    },

    passagesOverlap: function(refA, refB) {
        const pA = this.parseBibleReferenceQuery(refA);
        const pB = this.parseBibleReferenceQuery(refB);
        if (!pA || !pB) return false;
        if (pA.bookId !== pB.bookId || pA.chapter !== pB.chapter) return false;

        if (pA.verse === null || pB.verse === null) {
            return true;
        }

        const startA = pA.verse;
        const endA = pA.endVerse !== null ? pA.endVerse : pA.verse;

        const startB = pB.verse;
        const endB = pB.endVerse !== null ? pB.endVerse : pB.verse;

        return (startA <= endB && startB <= endA);
    },

    selectedBibleBook: null,
    selectedBibleChapter: null,
    bibleChapterPickerMode: false,
    bibleLibraryTestament: 'old',
    currentBibleChapterData: null,
    bibleSearchIndexReady: false,
    bibleSearchIndexVersion: '',
    bibleSearchData: [],
    bibleSearchIndex: new Map(),
    bibleSearchVerseMap: new Map(),

    bibleSearchQuery: '',
    bibleSearchResults: [],
    bibleSearchLoading: false,
    bibleSearchError: '',
    bibleSearchRequestId: 0,
    bibleSearchTotal: 0,
    bibleSearchTotalPages: 0,
    bibleSearchPage: 1,
    bibleSearchPageSize: 20,
    searchTimeout: null,
    bibleSearchComposing: false,
    targetVerse: null,
    bibleFootnotePopover: null,
    bibleCrossReferencePopover: null,
    bibleCrossReferenceRequestId: 0,
    bibleCrossReferencePassageCache: new Map(),
    bibleCrossReferenceHistoryDepth: 0,
    bibleCrossReferenceHistoryCleanup: false,
    bibleSearchFilter: 'all', // 'all', 'old', 'new'
    bibleSearchBook: '',
    bibleStudyReturn: null,
    bibleReaderPickerOpen: false,
    bibleReaderPickerTestament: 'old',
    bibleReaderPickerBook: null,
    bibleVersionPickerOpen: false,
    bibleReadingSettingsOpen: false,
    bibleRestoreScrollPending: false,
    bibleSuppressScrollSave: false,
    skipBibleAutoRestoreOnce: false,
    _bibleReadingContinuityBound: false,
    _bibleScrollSaveTimer: null,
    _bottomNavStateGuardBound: false,
    _bottomNavStateObserver: null,
    _bottomNavStateCheckScheduled: false,
    _glassNavResizeObserver: null,
    _glassNavFrame: null,
    _glassNavGeometryBound: false,
    _glassNavAnimationFrame: null,
    _glassNavInitialized: false,
    _glassNavActiveButton: null,
    _glassNavGeometry: null,
    _glassNavVisualState: null,
    _glassNavReducedMotionMedia: null,
    bibleReadingSettings: {
        textSize: 'normal',
        spacing: 'comfortable',
        focusMode: false
    },
    bibleMemoryFilter: 'all',
    openNoteDate: null,
    activeNoteField: null,
    homeViewingDate: null,
    communityFormOpen: false,
    communityDraftState: null,
    communityDraftSaveTimer: null,
    communityDraftRestoredNoticePending: false,
    communityDraftRestoredNoticeTimer: null,
    communityDraftLifecycleBound: false,
    currentUser: null,
    communityUnreadCount: 0,
    _communityActivityUnsubscribe: null,
    _communityMarkSeenPromise: null,
    openReplyPostId: null,
    replyDrafts: {},
    replyCharLimit: 300,
    communityPageSize: 20,
    communityMode: 'recent',
    communityCutoff: null,
    communityServerNow: null,
    communityTargetPostId: null,
    communityTargetReplyId: null,
    communityFeedStates: null,
    communityIdentityProfile: null,
    communityIdentityProfileLoaded: false,
    communityIdentityAvailability: null,
    communityIdentityAvailabilityTimer: null,
    communityIdentityAvailabilityRequestId: 0,
    communityIdentitySaving: false,
    communityPostSubmitting: false,
    communityReplySubmitting: false,
    communityOwnedPosts: {},
    communityOwnedReplies: {},
    selectedCommunityAvatarId: 'dove',
    selectedCommunityColorId: 'blue-01',
    communityLastVisible: null,
    communityHasMorePosts: true,
    communityLoadingMore: false,
    communityPostsLoaded: false,
    previousView: null,
    dailyReadingVoice: {
        utterance: null,
        status: 'idle',
        date: null
    },
    bibleChapterVoice: {
        utterance: null,
        status: 'idle',
        verses: [],
        currentVerseIndex: 0,
        executionToken: null,
        key: null,
        reference: null
    },
    
    calendarInitialized: false,
    calendarScrollTop: 0,
    calendarBookOpenState: {},
    calendarActiveFilter: 'all',
    selectedStatsDate: null,

     // ✅ NUEVAS PROPIEDADES PARA OPTIMIZACIÓN
    communityCache: null,           // Alias del estado activo de Comunidad
    communityScrollTop: 0,          // Para guardar scroll al salir de Comunidad
  
    
    // Sistema de rachas
    streak: { ...DEFAULT_STREAK },

    
    // Configuración
    settings: { ...DEFAULT_SETTINGS },

    storage: {
    get: storageGet,
    set: storageSet,
    remove: storageRemove
},
    
// Estado de render y controles
renderScheduled: false,
selectionPanelLocked: false,
activeSelectionSurface: null,
currentSelectedVerse: null,       
currentSelectedText: null,
currentSelectionDate: null,
verseImageText: '',
verseImageReference: '',
verseImageVersionLabel: '',
verseImageSource: 'home',
currentSelectionColorDraft: null,
_savedScrollY: null, 
pushListenersReady: false,
_nativePushActionListenersReady: false,
_nativePushRegistrationListenersReady: false,
_pushRouteReady: false,
_pendingPushHash: null,
    _nativeDeepLinkListenerReady: false,
    _lastDeepLinkKey: '',
_pendingCommunityEntryPoint: null,
themeListenerReady: false,
_selectionPanelEventsBound: false,
_authInitPromise: null,
	_authListenerReady: false,
	_lastAuthError: null,
	slidingNotebookPanel: null,
    libraryReadingCache: {},
    libraryEditorSessionId: null,
    libraryScrollTop: 0,
    libraryBookScrollTop: 0,
    libraryModelsCache: null,
    libraryBookIndexCache: null,
    libraryBookIndexCacheKey: '',
    libraryLastFiltersHtml: '',
    libraryLastResultsHtml: '',
    
    // ========================================
    // INICIALIZACIÓN
    // ========================================
   init: async function() {
    console.log('[App] Inicializando...');

    this.cacheDOM();
    installLibraryLock(this);
    installAutomaticLibrary(this);
    this.initializeCommunitySafety();
    this.bindSelectionPanelEvents();
    this.bindVerseImageEditorEvents();
    this.showAprilMessageIfNeeded();
    this.loadSettings();
    this.loadStreak();
    this.loadFontSize();
    this.loadReadingFont();
    this.loadBibleReadingSettings();
    localStorage.removeItem('su-voz-last-reminder-date');
       
    const savedVersion = String(localStorage.getItem('current-version') || '').trim().toLowerCase();
    if (DAILY_READING_VERSIONS.includes(savedVersion)) {
        this.currentVersion = savedVersion;
    } else if (savedVersion) {
        localStorage.setItem('current-version', this.currentVersion);
    }

    const savedBibleVersion = String(localStorage.getItem('current-bible-version') || '').trim().toLowerCase();
    if (this.getBibleReaderVersions().some(version => version.id === savedBibleVersion)) {
        this.currentBibleVersion = savedBibleVersion;
    } else {
        this.currentBibleVersion = RVR1960_VERSION_ID;
    }
       
this.initTheme();
this.initNotifications();
this.setupSWCommunication();
this.bindEvents();

this.bindHeaderControlsToggle();
this.bindKeyboardViewportFix();
this.bindBottomNavStateGuard();
this.bindGlassNavIndicatorGeometry();
this.setupAndroidBackButton();
this.setupNativePushActionListeners();
this.bindCommunityDraftLifecycle();
this.bindBibleReadingContinuityLifecycle();
await this.loadData();
this.initAnalytics();
this.setupNativeDeepLinkListener();

// Fase 9: Migración única de cuadernillo a sesiones
this.migrateLegacyNotebookToSessions();

await this.handleRoute();
await this.processInitialDeepLink();
this.trackAppOpen();
this._pushRouteReady = true;

if (this._pendingPushHash) {
    const pendingPushHash = this._pendingPushHash;
    this._pendingPushHash = null;
    await this.navigateToPushHash(pendingPushHash);
}

this.updateStreakUI();

await this.initAuth().then(async () => {
    this.checkPrivateLibraryLock?.();
    this.librarySync?.resume();
    try {
        if (!this.currentUser?.uid) {
            console.warn('[Community] Badge omitido: no hay usuario autenticado');
            return;
        }

        await this.subscribeToCommunityActivity();

        const savedToken = localStorage.getItem('su-voz-fcm-token');

        if (savedToken && this.currentUser) {
            await this.savePushToken(savedToken);

            if (this.settings.notificationsEnabled) {
                this.setupPushListeners();
            }
        }
    } catch (error) {
        console.warn('[App] Servicios secundarios no disponibles al iniciar:', error);
    }
});

await this.initializeCommunityPremium();

console.log('[App] Inicialización completada');
	},

    isCapacitorAndroid: function() {
        return window.Capacitor?.getPlatform?.() === 'android' &&
            window.Capacitor?.isNativePlatform?.();
    },

    getAnalyticsPlatform: function() {
        const capacitorPlatform = window.Capacitor?.getPlatform?.();

        if (window.Capacitor?.isNativePlatform?.() && ['android', 'ios'].includes(capacitorPlatform)) {
            return capacitorPlatform;
        }

        if (isRunningAsInstalledPWA()) return 'pwa';

        return 'web';
    },

    initAnalytics: function() {
        analyticsService.init({
            platform: this.getAnalyticsPlatform(),
            appVersion: '2.1',
            pwaVersion: '297'
        });
        window.SuVozAnalytics = analyticsService;
    },

    trackAnalyticsEvent: function(name, params = {}) {
        analyticsService.trackEvent(name, params);
    },

    trackAnalyticsOnce: function(key, name, params = {}) {
        analyticsService.once(key, name, params);
    },

    getReadingAnalyticsParams: function(reading, source = 'home') {
        return {
            reading_date: reading?.date || '',
            reading_reference: reading?.reference || '',
            bible_version: this.currentVersion || 'rvr60',
            interaction_source: source
        };
    },

    trackAppOpen: function() {
        this.trackAnalyticsOnce('app_open', 'app_open');
    },

    trackReadingVisible: function(reading, source = 'home') {
        if (!reading?.date) return;
        this.trackAnalyticsOnce(
            `reading_view:${reading.date}:${source}`,
            'reading_view',
            this.getReadingAnalyticsParams(reading, source)
        );
    },

    trackDailyQuestionVisible: function(reading) {
        this.stopDailyQuestionObservation();
        if (!reading?.date || !this.getReadingMetadataByDate(reading.date)?.dailyQuestion) return;
        const card = this.$content.querySelector('.daily-question-card');
        if (!card || typeof window.IntersectionObserver !== 'function') return;
        const observer = new window.IntersectionObserver(entries => {
            if (this._dailyQuestionObserver !== observer || !card.isConnected) return;
            if (document.visibilityState === 'hidden') return;
            if (!entries.some(entry => entry.target === card && entry.isIntersecting && entry.intersectionRatio >= 0.5)) return;
            this.trackAnalyticsOnce(`daily_question_view:${reading.date}`, 'daily_question_view', {
                reading_date: reading.date,
                question_id: `daily_${reading.date}`
            });
            this.stopDailyQuestionObservation();
        }, { threshold: 0.5, rootMargin: '-56px 0px -80px 0px' });
        this._dailyQuestionObserver = observer;
        this._dailyQuestionVisibilityHandler = () => {
            if (document.visibilityState !== 'hidden') {
                observer.unobserve(card);
                observer.observe(card);
            }
        };
        document.addEventListener('visibilitychange', this._dailyQuestionVisibilityHandler);
        observer.observe(card);
    },

    stopDailyQuestionObservation: function() {
        this._dailyQuestionObserver?.disconnect();
        this._dailyQuestionObserver = null;
        if (this._dailyQuestionVisibilityHandler) {
            document.removeEventListener('visibilitychange', this._dailyQuestionVisibilityHandler);
            this._dailyQuestionVisibilityHandler = null;
        }
    },

    trackMeditationCompleted: function(session, entryPoint = 'direct') {
        if (!session?.id || !session.readingId || session.status !== 'completed' || !session.completedAt) return;
        this.trackAnalyticsOnce(`deepen_complete:${session.id}`, 'deepen_complete', {
            reading_date: session.readingId,
            entry_point: entryPoint
        });
    },

    setCommunityEntryPoint: function(entryPoint) {
        this._pendingCommunityEntryPoint = entryPoint || 'direct';
    },

    setupNativeDeepLinkListener: function() {
        if (!window.Capacitor?.isNativePlatform?.() || this._nativeDeepLinkListenerReady) return;

        const AppPlugin = this.getCapacitorPlugin('App');

        if (!AppPlugin?.addListener) {
            console.warn('[Deep Link] El plugin @capacitor/app no está disponible');
            return;
        }

        this._nativeDeepLinkListenerReady = true;

        Promise.resolve(
            AppPlugin.addListener('appUrlOpen', event => {
                this.handleExternalAppUrl(event?.url, 'appUrlOpen').catch(error => {
                    console.warn('[Deep Link] No se pudo procesar appUrlOpen:', error);
                });
            })
        ).catch(error => {
            this._nativeDeepLinkListenerReady = false;
            console.warn('[Deep Link] No se pudo registrar appUrlOpen:', error);
        });
    },

    processInitialDeepLink: async function() {
        if (!window.Capacitor?.isNativePlatform?.()) return false;

        const AppPlugin = this.getCapacitorPlugin('App');
        if (!AppPlugin?.getLaunchUrl) return false;

        try {
            const launch = await AppPlugin.getLaunchUrl();
            return this.handleExternalAppUrl(launch?.url, 'getLaunchUrl');
        } catch (error) {
            console.warn('[Deep Link] No se pudo leer getLaunchUrl:', error);
            return false;
        }
    },

    handleExternalAppUrl: async function(url, trigger = 'appUrlOpen') {
        const result = await resolveExternalDeepLink(url, {
            readingExists: async date => Boolean(await this.getReadingByDate(date))
        });

        if (!result.handled) return false;

        const sharedKey = `${result.normalizedUrl}:${result.hash}`;
        const shouldRefreshHome = result.hash === '#home' && this.homeViewingDate !== null;
        if (this._lastDeepLinkKey === sharedKey && window.location.hash === result.hash && !shouldRefreshHome) {
            return true;
        }
        this._lastDeepLinkKey = sharedKey;

        if (result.hash === '#home') {
            this.homeViewingDate = null;
        }

        if (window.location.hash !== result.hash || shouldRefreshHome) {
            history.pushState(null, '', result.hash);
            await this.handleRoute();
        }

        this.trackAnalyticsEvent('deep_link_open', {
            source: result.source,
            destination: result.destination,
            content_type: result.contentType,
            platform: this.getAnalyticsPlatform()
        });

        return true;
    },

    getNotificationAnalyticsParams: function(hash) {
        const route = String(hash || '').split('?')[0];
        const destination = route.startsWith('#community/')
            ? 'community_thread'
            : route === '#community'
                ? 'community'
                : hash === '#home'
                    ? 'home'
                    : 'other';

        const notificationType = destination === 'community' || destination === 'community_thread'
            ? 'community_activity'
            : destination === 'home'
                ? 'daily_reminder'
                : 'other';

        return {
            notification_type: notificationType,
            destination
        };
    },

    setupAndroidBackButton: function() {
        if (!this.isCapacitorAndroid() || this._androidBackButtonListenerReady) return;

        const AppPlugin = this.getCapacitorPlugin('App');

        if (!AppPlugin?.addListener) {
            console.warn('[Android Back] El plugin @capacitor/app no está disponible');
            return;
        }

        this._androidBackButtonListenerReady = true;

        Promise.resolve(
            AppPlugin.addListener('backButton', (event) => {
                this.handleAndroidBackButton(event);
            })
        ).catch(error => {
            this._androidBackButtonListenerReady = false;
            console.error('[Android Back] No se pudo registrar el listener:', error);
        });
    },

    handleAndroidBackButton: function(event = {}) {
        if (!this.isCapacitorAndroid()) return;
        if (this.commentaryPanel?.state) { this.commentaryPanel.close(); return; }
        if (this.strongStudyPanel?.state) { this.strongStudyPanel.close({ restoreFocus: true }); return; }

        if (this.$verseImagePanel?.classList.contains('visible')) {
            this.closeVerseImageEditor();
            return;
        }

        const noteViewPanel = document.getElementById('noteViewPanel');
        if (noteViewPanel?.classList.contains('visible')) {
            noteViewPanel.classList.remove('visible');
            document.body.classList.remove('selection-panel-open');
            this.clearVerseSelection();
            return;
        }

        if (this.$selectionPanel?.classList.contains('visible')) {
            this.hideSelectionPanel();
            window.getSelection()?.removeAllRanges();
            return;
        }


        if (this.bibleReaderPickerOpen) {
            this.closeBibleReaderPicker();
            return;
        }

        if (this.bibleVersionPickerOpen) {
            this.closeBibleVersionPicker();
            return;
        }

        if (this.bibleReadingSettingsOpen) {
            this.bibleReadingSettingsOpen = false;
            this.mountBibleReadingSettingsPanel();
            this.updateBibleReaderContextBarUI();
            return;
        }

        if (this.$headerControlsDropdown?.classList.contains('show')) {
            this.$headerControlsDropdown.classList.remove('show');
            return;
        }

        if (this.prayerAnsweredModalRequestId) {
            this.prayerAnsweredModalRequestId = null;
            this.renderCommunity({ preserveOnError: true });
            return;
        }

        if (this.prayerDeleteModalRequestId) {
            this.prayerDeleteModalRequestId = null;
            this.renderCommunity({ preserveOnError: true });
            return;
        }

        if (this.prayerFormOpen) {
            this.prayerFormOpen = false;
            this.handleRoute().catch(error => {
                console.error('[Back] Error cerrando formulario de oración:', error);
            });
            return;
        }

        if (this.communityFormOpen) {
            this.communityFormOpen = false;
            this.updateCommunityDraftState({ formOpen: false }, { immediate: true });
            this.handleRoute().catch(error => {
                console.error('[Android Back] Error cerrando formulario de comunidad:', error);
            });
            return;
        }

        if (this.libraryEditorSessionId) {
            this.closeMeditationLibraryEditor();
            return;
        }

        if (
            this.currentView === 'meditations-history' &&
            !window.location.hash.split('/')[1] &&
            this.libraryState?.filters?.collection === 'books' &&
            this.libraryState.filters.selectedBookId
        ) {
            this.libraryState.filters.selectedBookId = '';
            this.updateLibraryResults().catch(error => {
                console.error('[Android Back] Error volviendo a libros bíblicos:', error);
            });
            return;
        }

        if (this.currentView === 'meditations-history' && window.location.hash.split('/')[1]) {
            history.pushState(null, '', '#meditations-history');
            this.handleRoute().catch(error => {
                console.error('[Android Back] Error volviendo a Biblioteca:', error);
            });
            return;
        }

        if (this.currentView === 'community-thread') {
            if (event.canGoBack) {
                history.back();
                return;
            }
            history.replaceState(null, '', '#community');
            this.handleRoute().catch(error => {
                console.error('[Android Back] Error volviendo a Comunidad desde Thread:', error);
            });
            return;
        }

        if (this.currentView !== 'home') {
            if (event.canGoBack) {
                history.back();
                return;
            }

            history.replaceState(null, '', '#home');
            this.handleRoute().catch(error => {
                console.error('[Android Back] Error regresando a Inicio:', error);
            });
            return;
        }

        const AppPlugin = this.getCapacitorPlugin('App');
        AppPlugin?.exitApp?.();
    },

    getCapacitorPlugin: function(name) {
        return window.Capacitor?.Plugins?.[name] || null;
    },

ensureSinaiTemplateButton: function() {
    if (document.querySelector('.verse-template-btn[data-template="sinai"]')) return;

    const templateGrid = document.querySelector('.verse-template-grid')
        || document.querySelector('.verse-template-btn')?.parentElement;

    if (!templateGrid) return;

    const button = document.createElement('button');
    button.className = 'verse-template-btn';
    button.type = 'button';
    button.dataset.template = 'sinai';
    button.textContent = 'Sinaí';

    templateGrid.appendChild(button);
},

normalizeVerseImageActionLabels: function() {
    if (this.$verseImageDownloadBtn) {
        this.$verseImageDownloadBtn.textContent = 'Descargar';
    }

    if (this.$verseImageShareBtn) {
        this.$verseImageShareBtn.textContent = 'Compartir imagen';
    }
},
    
cacheDOM: function() {
    this.$content = document.getElementById('app-content');
    this.$navHome = document.getElementById('nav-home');
    this.$navBible = document.getElementById('nav-bible');
    this.$navCalendar = document.getElementById('nav-calendar');
    this.$navStats = document.getElementById('nav-stats');
    this.$navCommunity = document.getElementById('nav-community');
    this.$headerSettingsBtn = document.getElementById('header-settings-btn');
    this.$communityBadge = document.getElementById('community-badge');
    this.$streakIndicator = document.getElementById('streak-indicator');
    this.$streakCount = document.getElementById('streak-count');
    this.$headerControlsBtn = document.getElementById('header-controls-btn');
    this.$headerControlsDropdown = document.getElementById('header-controls-dropdown');
    this.$selectionPanel = document.getElementById('selectionPanel');
    this.$selectionBackdrop = this.$selectionPanel?.querySelector('.selection-panel-backdrop') || null;
    this.$selectionSheet = this.$selectionPanel?.querySelector('.selection-sheet-full') || null;
    this.$selectionNote = document.getElementById('selectionNote');
    this.$selectionCopyBtn = document.getElementById('copyBtn');
    this.$selectionShareImageBtn = document.getElementById('shareImageBtn');
    this.$selectionClearBtn = document.getElementById('clearBtn');
    this.$selectionCloseBtn = document.getElementById('closePanel');
    this.$selectionSaveNoteBtn = document.getElementById('saveNoteBtn');
    this.$selectionNoteBtn = document.getElementById('noteBtn');
    this.$selectionMeditationBtn = document.getElementById('meditationBtn');
    this.$selectionColorButtons = Array.from(document.querySelectorAll('.color-btn'));

    this.$verseImagePanel = document.getElementById('verseImagePanel');
    this.$verseImageCanvas = document.getElementById('verseImagePreview');
    this.$verseImageDownloadBtn = document.getElementById('downloadVerseImageBtn');
    this.$verseImageShareBtn = document.getElementById('shareVerseImageFinalBtn');
    this.normalizeVerseImageActionLabels();
    this.ensureSinaiTemplateButton();
    this.$verseTemplateButtons = Array.from(document.querySelectorAll('.verse-template-btn'));
    this.$verseFormatButtons = Array.from(document.querySelectorAll('.verse-format-btn'));
    this.$verseTextSizeButtons = Array.from(document.querySelectorAll('.verse-text-size-btn'));
    this.$verseLinkToggleBtn = document.getElementById('verseLinkToggleBtn');

    this.verseImageTemplate = 'midnight';
    this.verseImageFormat = 'post';
    this.verseImageTextSize = 'normal';
    this.verseImageShowLink = true;

    this.$bottomNav = document.querySelector('.bottom-nav');
    this._keyboardHandlersBound = false;
    this._keyboardViewportUnsubscribe = null;
},

isKeyboardInput: function(element) {
    return Boolean(window.KeyboardViewportManager?.isEditableElement?.(element));
},

getViewportOrientationKey: function() {
    return window.KeyboardViewportManager?.getState?.().orientation || 'portrait';
},

getCurrentViewportHeight: function() {
    return window.KeyboardViewportManager?.getState?.().visibleHeight
        || window.innerHeight
        || document.documentElement.clientHeight
        || 0;
},

clearKeyboardViewportTimers: function() {
},

scheduleKeyboardViewportUpdate: function() {
    window.KeyboardViewportManager?.refresh?.();
},

    updateKeyboardViewportState: function() {
        const state = window.KeyboardViewportManager?.getState?.();
        document.body.classList.toggle('keyboard-open', Boolean(state?.isKeyboardOpen));
        if (this.$bottomNav) this.$bottomNav.inert = Boolean(state?.isKeyboardOpen);
        this.scheduleGlassNavIndicatorUpdate({ animate: false });
        return Boolean(state?.isKeyboardOpen);
    },

    bindKeyboardViewportFix: function() {
    if (this._keyboardHandlersBound) return;

    this._keyboardViewportUnsubscribe = window.KeyboardViewportManager?.subscribe?.(state => {
        document.body.classList.toggle('keyboard-open', Boolean(state.isKeyboardOpen));
        if (this.$bottomNav) this.$bottomNav.inert = Boolean(state.isKeyboardOpen);
        this.scheduleGlassNavIndicatorUpdate({ animate: false });
    }) || null;
    this.updateKeyboardViewportState();
    this._keyboardHandlersBound = true;
    },

    getBottomNavItems: function() {
        return [
            { btn: this.$navHome, views: ['home', 'reading'] },
            { btn: this.$navBible, views: ['bible', 'bible-reading', 'bible-search', 'bible-memory'] },
            { btn: this.$navCalendar, views: ['calendar'] },
            { btn: this.$navCommunity, views: ['community', 'community-thread'] },
            { btn: this.$navStats, views: ['workshop', 'stats', 'meditations-history'] }
        ];
    },

    getActiveBottomNavButton: function() {
        return this.getBottomNavItems().find(({ views }) => views.includes(this.currentView))?.btn || null;
    },

    getGlassNavIndicatorGeometry: function() {
        const nav = this.$bottomNav;
        const indicator = nav?.querySelector?.('.nav-glass-indicator');
        const activeBtn = this.getActiveBottomNavButton();

        if (!nav || !indicator || !activeBtn) return null;

        if (nav.clientWidth <= 0 || nav.clientHeight <= 0) return null;
        const rawCenterX = activeBtn.offsetLeft + (activeBtn.offsetWidth / 2);
        const height = Math.min(44, Math.max(40, activeBtn.offsetHeight * 0.68));
        const width = Math.min(54, Math.max(46, activeBtn.offsetWidth - 12));
        const y = Math.round((nav.clientHeight - height) / 2);
        const edgeInset = (width / 2) + 2;
        const centerX = Math.min(
            Math.max(rawCenterX, edgeInset),
            Math.max(edgeInset, nav.clientWidth - edgeInset)
        );

        if (!Number.isFinite(centerX) || !Number.isFinite(width) || !Number.isFinite(height)) return null;

        return {
            nav,
            indicator,
            activeBtn,
            centerX,
            width,
            height,
            y
        };
    },

    getCurrentGlassNavVisualState: function() {
        const fallback = this._glassNavGeometry || { centerX: 0, width: 76, height: 44, y: 8 };
        return {
            centerX: Number(this._glassNavVisualState?.centerX ?? fallback.centerX),
            velocity: Number(this._glassNavVisualState?.velocity ?? 0),
            width: Number(fallback.width || 76),
            height: Number(fallback.height || 44),
            y: Number(fallback.y || 8)
        };
    },

    setGlassNavIndicatorState: function(geometry, state = {}) {
        const centerX = Number(state.centerX ?? geometry.centerX);
        const velocity = Number(state.velocity ?? 0);
        const stretch = Number(state.stretch ?? 1);
        const press = Number(state.press ?? this._glassNavPressed ?? 0);
        const width = Number(state.width ?? geometry.width);
        const height = Number(state.height ?? geometry.height);
        const x = centerX - (width / 2);
        const origin = 'center';
        // Local metaballs: an opaque mask joins the body and two trailing
        // droplets before applying translucent color. Text is never filtered.
        const flow = this._glassNavReducedMotionMedia?.matches ? 0 : Math.tanh(velocity / 320);
        const liquid = Math.abs(flow);
        const direction = Math.sign(flow);
        const bodyWidth = width * (1 - liquid * 0.25);
        const bodyHeight = height * (1 - liquid * 0.08 - press * 0.02);
        const radius = liquid * 8.5;
        const dropRadius = liquid * 3.6;
        const constrain = (localX, r) => Math.max(70 - centerX + r + 4,
            Math.min(70 + geometry.nav.clientWidth - centerX - r - 4, localX));
        const tailX = constrain(70 - direction * (17 + liquid * 23), radius);
        const dropX = constrain(70 - direction * (27 + liquid * 29), dropRadius);
        const set = (selector, attrs) => {
            const element = geometry.indicator.querySelector?.(selector);
            if (element) Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, Number(value).toFixed(3)));
        };
        set('[data-water-body]', { x: 70 - bodyWidth / 2, y: 32 - bodyHeight / 2,
            width: bodyWidth, height: bodyHeight, rx: 14 + liquid * 6 });
        set('[data-water-tail]', { cx: tailX, cy: 32 - flow * 2, r: radius });
        set('[data-water-drop]', { cx: dropX, cy: 32 + flow * 4, r: dropRadius });
        geometry.indicator.querySelector?.('[data-water-shine]')?.setAttribute('d',
            `M ${70 - bodyWidth / 2 + 7} ${34 - bodyHeight / 2} Q 70 ${27 - bodyHeight / 2} ${70 + bodyWidth / 2 - 7} ${34 - bodyHeight / 2}`);
        geometry.nav.style.setProperty('--nav-water-flow', flow.toFixed(4));
        geometry.nav.style.setProperty('--nav-water-energy', liquid.toFixed(4));
        const scaleX = 1, scaleY = 1;

        geometry.nav.style.setProperty('--nav-glass-x', `${x.toFixed(3)}px`);
        geometry.nav.style.setProperty('--nav-glass-y', `${Math.round(geometry.y)}px`);
        geometry.nav.style.setProperty('--nav-glass-width', `${Math.round(width)}px`);
        geometry.nav.style.setProperty('--nav-glass-height', `${Math.round(height)}px`);
        geometry.nav.style.setProperty('--nav-glass-scale-x', scaleX.toFixed(3));
        geometry.nav.style.setProperty('--nav-glass-scale-y', scaleY.toFixed(3));
        geometry.nav.style.setProperty('--nav-glass-origin', origin);
        geometry.nav.style.setProperty('--nav-glass-opacity', '1');
        geometry.nav.style.setProperty('--nav-glass-press', String(Math.min(1, Math.max(0, press)).toFixed(3)));

        this._glassNavVisualState = {
            centerX,
            velocity
        };
    },

    placeGlassNavIndicator: function(geometry) {
        if (!geometry) return;

        this.setGlassNavIndicatorState(geometry, {
            centerX: geometry.centerX,
            velocity: 0,
            stretch: 1,
            press: 0,
            direction: 1
        });
        this._glassNavGeometry = {
            centerX: geometry.centerX,
            width: geometry.width,
            height: geometry.height,
            y: geometry.y
        };
    },

    updateGlassNavIndicator: function(options = {}) {
        const geometry = this.getGlassNavIndicatorGeometry();
        if (!geometry) return;

        const reducedMotion = Boolean(this._glassNavReducedMotionMedia?.matches);
        const sameButton = this._glassNavActiveButton === geometry.activeBtn;
        const running = this._glassNavAnimationFrame != null;
        const sameGeometry = this._glassNavGeometry && ['centerX', 'width', 'height', 'y']
            .every(key => Math.abs(this._glassNavGeometry[key] - geometry[key]) < 0.1);
        const shouldAnimate = this._glassNavInitialized
            && !document.body.classList.contains('keyboard-open')
            && !reducedMotion
            && (options.animate === true || running || !sameButton);

        // Measurements and repeated clicks must not interrupt an in-flight spring.
        if (shouldAnimate && sameButton && sameGeometry) return;

        if (!shouldAnimate) {
            if (this._glassNavAnimationFrame !== null) {
                cancelAnimationFrame(this._glassNavAnimationFrame);
                this._glassNavAnimationFrame = null;
            }
            this.placeGlassNavIndicator(geometry);
            this._glassNavInitialized = true;
            this._glassNavActiveButton = geometry.activeBtn;
            return;
        }

        if (this._glassNavAnimationFrame !== null) {
            cancelAnimationFrame(this._glassNavAnimationFrame);
            this._glassNavAnimationFrame = null;
        }

        const start = this.getCurrentGlassNavVisualState();
        const target = geometry.centerX;
        const initialVelocity = Number.isFinite(start.velocity) ? start.velocity : 0;
        let position = Number.isFinite(start.centerX) ? start.centerX : target;
        let velocity = initialVelocity;
        let lastTime = performance.now();
        const direction = target >= position ? 1 : -1;
        const distance = Math.abs(target - position);

        if (distance < 1) {
            this.placeGlassNavIndicator(geometry);
            this._glassNavActiveButton = geometry.activeBtn;
            return;
        }

        const navStep = Math.max(1, geometry.activeBtn.offsetWidth || 1);
        const distanceSteps = Math.min(4, Math.max(1, distance / navStep));
        const omega = 14.8 + distanceSteps * 0.4;
        const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
        const maxStretch = Math.min(1.10, 1.03 + distanceSteps * 0.018);

        this._glassNavActiveButton = geometry.activeBtn;
        this._glassNavGeometry = {
            centerX: geometry.centerX,
            width: geometry.width,
            height: geometry.height,
            y: geometry.y
        };

        const step = (now) => {
            const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
            lastTime = now;
            // Exact critically damped spring: same trajectory at 30/60/120 Hz.
            // Retargeting starts from the current position and velocity.
            const offset = position - target;
            const impulse = velocity + omega * offset;
            const decay = Math.exp(-omega * dt);
            position = target + (offset + impulse * dt) * decay;
            velocity = (velocity - omega * impulse * dt) * decay;
            const minCenter = geometry.width / 2 + 2;
            const maxCenter = Math.max(minCenter, geometry.nav.clientWidth - minCenter);
            const boundedPosition = clamp(position, minCenter, maxCenter);
            if (position !== boundedPosition) velocity = 0;
            position = boundedPosition;
            const remaining = Math.abs(target - position);
            const speed = Math.abs(velocity);
            const energy = clamp((speed / 980) + (remaining / Math.max(1, distance)) * 0.18, 0, 1);
            const stretch = 1 + ((maxStretch - 1) * energy);

            this.setGlassNavIndicatorState(geometry, {
                centerX: position,
                velocity,
                stretch,
                direction
            });

            if (remaining < 0.22 && speed < 3.5) {
                this._glassNavAnimationFrame = null;
                this.placeGlassNavIndicator(geometry);
                return;
            }

            this._glassNavAnimationFrame = requestAnimationFrame(step);
        };

        this._glassNavAnimationFrame = requestAnimationFrame(step);
    },

    scheduleGlassNavIndicatorUpdate: function(options = {}) {
        this._glassNavPendingAnimate = this._glassNavPendingAnimate || options.animate === true;
        if (this._glassNavFrame !== null) {
            cancelAnimationFrame(this._glassNavFrame);
        }

        this._glassNavFrame = requestAnimationFrame(() => {
            this._glassNavFrame = null;
            const animate = Boolean(this._glassNavPendingAnimate);
            this._glassNavPendingAnimate = false;
            this.updateGlassNavIndicator({ animate });
        });
    },

    bindGlassNavIndicatorGeometry: function() {
        if (this._glassNavGeometryBound) return;
        this._glassNavGeometryBound = true;

        this._glassNavReducedMotionMedia = window.matchMedia?.('(prefers-reduced-motion: reduce)') || null;

        const schedule = () => this.scheduleGlassNavIndicatorUpdate({ animate: false });
        window.addEventListener('resize', schedule, { passive: true });
        window.addEventListener('orientationchange', schedule, { passive: true });
        this._glassNavReducedMotionMedia?.addEventListener?.('change', schedule);

        if (window.ResizeObserver && this.$bottomNav) {
            this._glassNavResizeObserver = new ResizeObserver(schedule);
            this._glassNavResizeObserver.observe(this.$bottomNav);
            this.getBottomNavItems().forEach(({ btn }) => {
                if (btn) this._glassNavResizeObserver.observe(btn);
            });
        }

        this.getBottomNavItems().forEach(({ btn }) => {
            btn?.addEventListener?.('pointerdown', () => {
                this._glassNavPressed = 1;
                this.$bottomNav?.style.setProperty('--nav-glass-press', '1');
            }, { passive: true });
        });
        const clearPress = () => {
            this._glassNavPressed = 0;
            this.$bottomNav?.style.setProperty('--nav-glass-press', '0');
        };
        window.addEventListener('pointerup', clearPress, { passive: true });
        window.addEventListener('pointercancel', clearPress, { passive: true });

        schedule();
    },

    showAprilMessageIfNeeded: function() {
    const aprilMessage = document.getElementById('april-message');
    if (!aprilMessage) return;

    const today = this.getTodayDateStr();

    // Mostrar solo el 1 de abril de 2026
    if (today !== '2026-04-01') return;

    aprilMessage.classList.remove('hidden');

    setTimeout(() => {
        aprilMessage.classList.add('hidden');
    }, 4000);
},
    
    // ========================================
    // COMUNICACIÓN CON SERVICE WORKER
    // ========================================
   setupSWCommunication: function() {
    if (!('serviceWorker' in navigator)) {
        console.warn('[App] Service Worker no soportado');
        return;
    }

    // Escuchar mensajes del Service Worker
    navigator.serviceWorker.addEventListener('message', (event) => {
        const { data } = event;
        
        switch (data.type) {
            case 'SW_ACTIVATED':
                console.log('[App] Service Worker actualizado:', data.version);
                break;

            case 'CHECK_READ_STATUS':
                // El SW pregunta si ya se leyó hoy (para notificaciones)
                const todayStr = this.getTodayDateStr();
                const isReadToday = this.isRead(todayStr);
                
                console.log('[App] SW preguntando estado de lectura. Leído hoy:', isReadToday);
                
                if (event.ports && event.ports[0]) {
                    event.ports[0].postMessage({ 
                        isReadToday: isReadToday,
                        timestamp: Date.now()
                    });
                }
                break;
                
            case 'NAVIGATE_TO':
                // Navegar a una ruta específica desde notificación
                if (data.url) {
                    const path = data.url.replace('./', '').replace('#', '');
                    console.log('[App] Navegando a:', path);
                    this.navigate(path || 'home');
                    
                    // Si navegamos a home, resetear la fecha de visualización
                    if (path === 'home' || !path) {
                        this.homeViewingDate = null;
                    }
                }
                break;
                
            case 'SYNC_COMPLETE':
                console.log('[App] Sincronización completada');
                this.showToast('✅ Datos sincronizados');
                break;
                
            case 'NOTIFICATION_TESTED':
                console.log('[App] Notificación de prueba completada');
                break;
                
            default:
                console.log('[App] Mensaje del SW:', data.type || data);
        }
    });
    
   navigator.serviceWorker.ready.then(() => {
    this.sendToSW({ type: 'APP_READY' });

    if (navigator.serviceWorker.controller) {
        console.log('[App] SW activo y controlando la página');
    } else {
        console.log('[App] SW listo, pero aún sin controller en esta carga');
    }
});
},
    
    sendToSW: function(message) {
        if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage(message);
        }
    },
    
    // ========================================
    // SISTEMA DE RACHAS (MEJORADO)
    // ========================================
    loadStreak: function() {
        const savedStreak = this.storage.get('su-voz-streak', {});
        this.streak = { ...DEFAULT_STREAK, ...savedStreak };
    },
    
   saveStreak: function() {
    this.storage.set('su-voz-streak', this.streak);
    this.updateStreakUI();

    this.sendToSW({
        type: 'STREAK_UPDATED',
        streak: this.streak.current
    });
},
    
    updateStreak: function(dateStr) {
        try {
            recordPractice(localStorage, 'reading', dateStr);
            this.updateStreakUI();
        } catch (error) {
            console.error('[Mi camino] No se pudo guardar la práctica:', error);
            this.showToast('La lectura se guardó, pero no pudimos registrar la constancia. Exporta un respaldo.');
        }
    },

    showCelebration: function(days) {
        const messages = {
            7: '🎉 ¡Una semana completa! Sigue así.',
            30: '🏆 ¡Un mes de constancia! Increíble.',
            100: '🌟 ¡100 días! Eres un ejemplo de dedicación.'
        };
        
        if (messages[days]) {
            this.showToast(messages[days]);
            
            // Confeti sutil si está disponible
            if (typeof confetti === 'function') {
                confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
            }
        }
    },
    
   getYesterdayDateStr,
    
    updateStreakUI: function() {
        if (!this.$streakIndicator || !this.$streakCount) return;
        try {
            const journey = getJourney(localStorage);
            this.$streakIndicator.style.display = journey.state.hideStreak ? 'none' : 'flex';
            this.$streakCount.textContent = `${journey.current} ${journey.current === 1 ? 'día' : 'días'}`;
            this.$streakIndicator.setAttribute('aria-label', `Ver historial personal. Racha de práctica registrada: ${journey.current} días`);
        } catch (error) {
            this.$streakCount.textContent = 'Historial personal';
        }
    },

    // ========================================
// SISTEMA DE RACHAS MEJORADO: PERGAMINO DEL PEREGRINO
// ========================================

// Datos de hitos por libro (empieza con Deuteronomio)
hitosPorLibro: {
    'deu': {
        nombreCompleto: 'Deuteronomio',
        totalCapitulos: 34,
        tema: 'El llamado a la obediencia y al amor',
        hitos: [
            { capitulo: 1,  icono: '🏕️', titulo: 'Campamento base', descripcion: 'El pueblo está listo para entrar. Moisés comienza a recordar.' },
            { capitulo: 5,  icono: '🗻', titulo: 'Los Diez Mandamientos', descripcion: 'La Ley santa de Dios resuena de nuevo.' },
            { capitulo: 6,  icono: '📜', titulo: 'El Gran Shemá', descripcion: '“Oye, Israel: Jehová nuestro Dios, Jehová uno es.”' },
            { capitulo: 8,  icono: '🍞', titulo: 'No solo de pan', descripcion: 'Él te sustentó con maná en el desierto.' },
            { capitulo: 11, icono: '⛰️', titulo: 'Entre Gerizim y Ebal', descripcion: 'La bendición y la maldición ante tus ojos.' },
            { capitulo: 17, icono: '🏛️', titulo: 'Mitad del camino', descripcion: 'Instrucciones para reyes y jueces justos.' },
            { capitulo: 18, icono: '🔮', titulo: 'Profeta como Moisés', descripcion: 'Dios levantará un profeta de entre tus hermanos.' },
            { capitulo: 28, icono: '⚡', titulo: 'Bendiciones y maldiciones', descripcion: 'La vida y la muerte, la bendición y la maldición.' },
            { capitulo: 30, icono: '❤️', titulo: 'Escoge la vida', descripcion: 'Ama a Jehová tu Dios, obedece Su voz.' },
            { capitulo: 31, icono: '💪', titulo: 'Esfuérzate y sé valiente', descripcion: 'Moisés pasa el liderazgo a Josué.' },
            { capitulo: 32, icono: '🎵', titulo: 'Cántico de Moisés', descripcion: 'La Roca, cuya obra es perfecta.' },
            { capitulo: 34, icono: '👑', titulo: 'Fin del Peregrinaje', descripcion: 'Moisés contempla la tierra prometida. ¡Libro completado!' }
        ],
        colores: {
            inicio: '#8B4513',
            medio: '#DAA520',
            final: '#FFD700',
            completado: '#FFD700'
        }
    }
    // Aquí se añadirán más libros cuando corresponda: 'jos', 'jdg', etc.
},

// Obtener libro actual basado en la lectura mostrada en Inicio
getLibroActual: function(dateStr = this.getTodayDateStr(), reading = null) {
    const targetDate = dateStr || this.getTodayDateStr();
    const targetReading = reading || findReadingByDate(this.data, targetDate);
    const metadata = this.getReadingMetadataByDate(targetDate);
    
    if (!targetReading) return null;

    const libroPorId = findBookById(
        metadata?.bookId || targetReading.bookId,
        this.bibleBooks
    );

    if (libroPorId) return libroPorId;

    return findBookByReference(targetReading.reference, this.bibleBooks);
},

// Obtener capítulo actual
getCapituloActual: function() {
    const hoy = this.getTodayDateStr();
    const lecturaHoy = findReadingByDate(this.data, hoy);
    
    return getChapterFromReading(lecturaHoy);
},

// Calcular progreso en el libro actual
getProgresoLibro: function(libroId) {
    const readDates = this.getReadDates();
    const metadataByDate = new Map(
        this.readingIndex.map(reading => [reading.date, reading])
    );
    const readings = this.data.length > 0
        ? this.data.map(reading => ({
            ...reading,
            bookId: reading.bookId || metadataByDate.get(reading.date)?.bookId
        }))
        : this.readingIndex;

    return calculateProgressForBookId(
        libroId,
        this.bibleBooks,
        readings,
        readDates
    );
},

// Verificar si alcanzó un hito hoy
verificarHitoDelDia: function() {
    const libroActual = this.getLibroActual();
    if (!libroActual) return;
    
    const capitulo = this.getCapituloActual();
    if (!capitulo) return;
    
    // Obtener hitos para este libro (si existen en el mapa, si no, mostrar progreso simple)
    const hitosLibro = this.hitosPorLibro[libroActual.id]?.hitos;
    
    if (!hitosLibro) return;
    
    const hitoDelDia = hitosLibro.find(h => h.capitulo === capitulo);
    
    if (hitoDelDia) {
        // Mostrar solo una vez por hito
        const keyHito = `hito_${libroActual.id}_${capitulo}`;
        if (!localStorage.getItem(keyHito)) {
            this.mostrarBannerHito(hitoDelDia, libroActual.nombre);
            localStorage.setItem(keyHito, 'visto');
        }
    }
    
    // Verificar si completó el libro
    const progreso = this.getProgresoLibro(libroActual.id);
    if (progreso.porcentaje === 100) {
        const keyLibroCompleto = `libro_completo_${libroActual.id}`;
        if (!localStorage.getItem(keyLibroCompleto)) {
            this.mostrarBannerLibroCompleto(libroActual, progreso);
            localStorage.setItem(keyLibroCompleto, 'visto');
        }
    }
},

// Banner para hitos dentro del libro
mostrarBannerHito: function(hito, nombreLibro) {
    const libroActual = this.getLibroActual();
    const totalCapitulos = libroActual ? libroActual.capitulosTotales : 34;
    
    const banner = document.createElement('div');
    banner.className = 'hito-banner';
    banner.innerHTML = `
        <div class="hito-banner-content">
            <div class="hito-banner-icono">${hito.icono}</div>
            <div class="hito-banner-titulo">${hito.titulo}</div>
            <div class="hito-banner-libro">${nombreLibro} · Capítulo ${hito.capitulo} de ${totalCapitulos}</div>
            ...
        </div>
    `;
    document.body.appendChild(banner);
    
    setTimeout(() => { if (banner) banner.remove(); }, 8000);
},

// Banner épico al completar un libro
mostrarBannerLibroCompleto: function(libro, progreso) {
    const banner = document.createElement('div');
    banner.className = 'libro-completo-banner';
    banner.innerHTML = `
        <div class="libro-completo-content">
            <div class="libro-completo-icono">👑</div>
            <div class="libro-completo-titulo">¡${libro.nombre} Completado!</div>
            <div class="libro-completo-subtitulo">Has meditado en los ${progreso.total} capítulos</div>
            <div class="libro-completo-versiculo">"Esfuérzate y sé valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas."</div>
            <div class="libro-completo-ref">— Josué 1:9</div>
            ${this.obtenerMensajeLibro(libro.id)}
            <button class="btn-primary libro-completo-btn" onclick="this.closest('.libro-completo-banner').remove()">
                🎉 Amén, Gloria a Dios
            </button>
        </div>
    `;
    document.body.appendChild(banner);
    
    if ('vibrate' in navigator) navigator.vibrate([50, 100, 50, 100, 50]);
    
    setTimeout(() => { if (banner) banner.remove(); }, 10000);
},

obtenerMensajeLibro: function(libroId) {
    const mensajes = {
        'deu': '<p style="margin:10px 0;color:#e2c28b;">Has escuchado el eco del Shemá. La obediencia a Su voz es tu tesoro.</p>'
    };
    return mensajes[libroId] || '';
},

// Método helper para saber cuántos capítulos se han meditado
getProgresoLibroVisual: function(dateStr = this.getHomeViewingDate(), reading = null) {
    const libroActual = this.getLibroActual(dateStr, reading);
    if (!libroActual) return '';
    
    const progreso = this.getProgresoLibro(libroActual.id);
    const startChapter = progreso.startChapter || 1;
    const endChapter = progreso.endChapter || progreso.total;
    const total = progreso.total;
    const leidos = progreso.leidos.length;
    const capituloActual = getChapterFromReading(reading);
    
    // Crear visualización de los capítulos como un scroll horizontal
    let html = '<div class="pergamino-libro">';

    // Subtítulo adaptado para rangos de lectura (ej. Salmos 100-150)
    let subtituloText = `Capítulo ${capituloActual || startChapter} de ${endChapter}`;
    if (startChapter > 1) {
        subtituloText += ` (${leidos} de ${total} con lectura registrada)`;
    }
    html += `
        <div class="pergamino-encabezado">
            <div class="pergamino-icono-libro" aria-hidden="true">
                <svg viewBox="0 0 24 24" focusable="false">
                    <path d="M4 5.5c0-.8.7-1.5 1.5-1.5H10c1.1 0 2 .9 2 2v14c0-1.1-.9-2-2-2H5.5C4.7 18 4 17.3 4 16.5v-11Z"></path>
                    <path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H14c-1.1 0-2 .9-2 2v14c0-1.1.9-2 2-2h4.5c.8 0 1.5-.7 1.5-1.5v-11Z"></path>
                </svg>
            </div>
            <div class="pergamino-texto">
                <div class="pergamino-titulo">${progreso.libroNombre}</div>
                <div class="pergamino-subtitulo">${subtituloText}</div>
            </div>
            <div class="pergamino-marcador" aria-hidden="true">
                <svg viewBox="0 0 24 24" focusable="false">
                    <path d="M7 4.75C7 3.78 7.78 3 8.75 3h6.5C16.22 3 17 3.78 17 4.75V21l-5-3-5 3V4.75Z"></path>
                </svg>
            </div>
        </div>
    `;
    html += '<div class="pergamino-capitulos">';
    
    for (let i = startChapter; i <= endChapter; i++) {
        const leido = progreso.leidos.includes(i);
        const esActual = i === capituloActual;
        const clase = esActual ? 'capitulo-actual' : (leido ? 'capitulo-leido' : 'capitulo-pendiente');
        const titulo = leido ? `Capítulo ${i} - Con lectura registrada ✓` : `Capítulo ${i} - Pendiente`;
        
        html += `<span class="pergamino-capitulo ${clase}" title="${titulo}">${i}</span>`;
    }
    
    html += '</div>';
    
    // Barra de progreso
    const porcentaje = progreso.porcentaje;
    html += `
        <div class="pergamino-progreso">
            <div class="pergamino-barra-fondo">
                <div class="pergamino-barra-lleno" style="width:${porcentaje}%"></div>
            </div>
            <div class="pergamino-porcentaje"><span class="pergamino-porcentaje-numero">${porcentaje}%</span> <span class="pergamino-porcentaje-texto">con lectura registrada</span></div>
        </div>
    `;
    
    html += '</div>';
    
    return html;
},
    
    // ========================================
    // CONFIGURACIÓN (MEJORADA CON SW)
    // ========================================
    loadSettings: function() {
        const savedSettings = this.storage.get('su-voz-settings', {});
        this.settings = { ...DEFAULT_SETTINGS, ...savedSettings };
    },
    
   saveSettings: function() {
    this.storage.set('su-voz-settings', this.settings);

    if (this.settings.reminderDays) {
        localStorage.setItem('su-voz-reminder-days', JSON.stringify(this.settings.reminderDays));
    }
},

getDeviceId: function() {
    let deviceId = localStorage.getItem('su-voz-device-id');

    if (!deviceId) {
        deviceId = window.crypto?.randomUUID
            ? window.crypto.randomUUID()
            : `device-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        localStorage.setItem('su-voz-device-id', deviceId);
    }

    return deviceId;
},

getPlatformLabel: function() {
    return getPlatformLabel();
},
    
    loadFontSize: function() {
        const saved = localStorage.getItem('reading-size');
        const parsed = parseFloat(saved);

        if (saved && !Number.isNaN(parsed)) {
            this.settings.fontSize = parsed;
            document.documentElement.style.setProperty('--reading-size', parsed + 'rem');
        } else {
            document.documentElement.style.setProperty('--reading-size', this.settings.fontSize + 'rem');
        }
    },

renderReadingFontPicker: function(context = 'header') {
    const selected = this.settings.readingFont || DEFAULT_SETTINGS.readingFont;
    return `<fieldset class="reading-font-picker${context === 'daily' ? ' reading-font-picker-inline' : ''}"><legend>Fuente de lectura</legend>
        ${READING_FONTS.map(font => `<label class="reading-font-option" data-font="${font.id}">
            <input type="radio" name="reading-font-${context}" value="${font.id}" aria-label="${font.label}" data-reading-font ${font.id === selected ? 'checked' : ''}>
            <span${context === 'daily' ? ` title="${font.label}"` : ''}>${context === 'daily' && font.id === 'cormorant' ? 'Cormorant' : font.label}</span>
        </label>`).join('')}
    </fieldset>`;
},

applyReadingFont: function() {
    const font = READING_FONTS.find(item => item.id === this.settings.readingFont) || READING_FONTS[0];
    this.settings.readingFont = font.id;
    document.documentElement.style.setProperty('--font-reading-content', font.family);
    document.documentElement.style.setProperty('--reading-font-scale', String(font.scale));
    document.documentElement.style.setProperty('--reading-font-weight', String(font.weight));
    document.querySelectorAll('[data-reading-font]').forEach(input => {
        input.checked = input.value === font.id;
    });
},

loadReadingFont: function() {
    this.applyReadingFont();
    const controls = document.getElementById('reading-font-controls');
    if (controls) controls.innerHTML = this.renderReadingFontPicker('header');
},

setReadingFont: function(id) {
    if (!READING_FONTS.some(font => font.id === id)) return false;
    const anchor = this.currentView === 'bible-reading' ? this.captureBibleReaderScrollAnchor() : null;
    const settings = { ...this.settings, readingFont: id };
    if (!this.storage.set('su-voz-settings', settings)) {
        this.applyReadingFont();
        this.showToast('No se pudo guardar la fuente. Tu preferencia anterior se conserva.');
        return false;
    }
    this.settings = settings;
    this.applyReadingFont();
    if (anchor) this.restoreBibleReaderScrollAnchor(anchor);
    return true;
},

loadBibleReadingSettings: function() {
    const saved = this.storage.get('su-voz-bible-reading-settings', {});
    const textSize = ['small', 'normal', 'large'].includes(saved.textSize) ? saved.textSize : 'normal';
    const spacing = ['compact', 'comfortable'].includes(saved.spacing) ? saved.spacing : 'comfortable';

    this.bibleReadingSettings = {
        textSize,
        spacing,
        layout: saved.layout === 'verses' ? 'verses' : 'flow',
        focusMode: !!saved.focusMode
    };
},

saveBibleReadingSettings: function() {
    return this.storage.set('su-voz-bible-reading-settings', this.bibleReadingSettings);
},

getBibleReaderClassNames: function() {
    const settings = this.bibleReadingSettings || {};
    const textSize = ['small', 'normal', 'large'].includes(settings.textSize) ? settings.textSize : 'normal';
    const spacing = ['compact', 'comfortable'].includes(settings.spacing) ? settings.spacing : 'comfortable';

    return [
        'bible-reader-view',
        `bible-reader-text-${textSize}`,
        `bible-reader-spacing-${spacing}`,
        `bible-reader-layout-${settings.layout === 'verses' ? 'verses' : 'flow'}`,
        settings.focusMode ? 'bible-reader-focus-mode' : ''
    ].filter(Boolean).join(' ');
},

applyBibleReadingSettingsToDOM: function() {
    const readerView = this.$content?.querySelector('.bible-reader-view');

    if (!readerView) return;

    readerView.classList.remove(
        'bible-reader-text-small',
        'bible-reader-text-normal',
        'bible-reader-text-large',
        'bible-reader-spacing-compact',
        'bible-reader-spacing-comfortable',
        'bible-reader-layout-flow',
        'bible-reader-layout-verses',
        'bible-reader-focus-mode'
    );

    this.getBibleReaderClassNames()
        .split(' ')
        .filter(className => className !== 'bible-reader-view')
        .forEach(className => readerView.classList.add(className));
},

bindHeaderControlsToggle: function() {
    if (!this.$headerControlsBtn) return;

    const toggleHeaderControls = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.$headerControlsDropdown.classList.toggle('show');
    };

    this.$headerControlsBtn.addEventListener('click', toggleHeaderControls);



    // Cerrar al hacer clic fuera del dropdown
    document.addEventListener('click', (e) => {
        if (
            this.$headerControlsDropdown &&
            !this.$headerControlsDropdown.contains(e.target) &&
            !this.$headerControlsBtn.contains(e.target)
        ) {
            this.$headerControlsDropdown.classList.remove('show');
        }
    });
},
    
    // ========================================
    // NOTIFICACIONES (MEJORADAS CON SW)
    // ========================================
initNotifications: function() {
    if (!('Notification' in window)) {
        console.log('[App] Notificaciones no soportadas');
        return;
    }

    console.log('[App] API de notificaciones disponible');
},
    
showDailyReminder: function() {
    console.log('[App] showDailyReminder desactivado: ahora se usarán push remotos');
},

checkReminderOnOpen: function() {
    console.log('[App] checkReminderOnOpen desactivado: ahora se usarán push remotos');
},
    
    // ========================================
    // ESTADÍSTICAS (MEJORADAS)
    // ========================================
    getStats: function(journeyData = null) {
        const readDates = this.getReadDates();
        const planReadings = this.getCalendarReadings();
        const planDateSet = new Set(planReadings.map(reading => reading.date));
        const planReadingMap = new Map(planReadings.map(reading => [reading.date, reading]));
        const validReadDates = readDates.filter(date => planDateSet.has(date));
        const todayStr = this.getTodayDateStr();
        const groups = this.getCalendarBookGroups(planReadings);
        const readDateSet = new Set(validReadDates);
        let reflectionDays = 0;
        let prayerDays = 0;
        let totalHighlights = 0;
        let totalSelectionNotes = 0;
        const activityDays = {
            read: validReadDates,
            reflection: [],
            prayer: [],
            highlight: []
        };
        const moments = {
            selectionNotes: [],
            highlights: [],
            reflections: []
        };
        let momentOrder = 0;
        const getReadingMomentMeta = (date) => {
            const reading = planReadingMap.get(date);

            return {
                date,
                reference: reading?.reference || 'Lectura del día'
            };
        };

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);

            if (key && key.startsWith('su-voz-note-')) {
                const date = key.replace('su-voz-note-', '');
                const note = this.storage.get(key, null);

                if (!planDateSet.has(date) || !note) continue;

                const hasReflection = Boolean(
                    note.dios?.trim() ||
                    note.aprendizaje?.trim() ||
                    note.respuesta?.trim() ||
                    note.oracion?.trim()
                );
                const hasPrayer = Boolean(note.oracion?.trim());

                if (hasReflection) reflectionDays++;
                if (hasReflection) {
                    activityDays.reflection.push(date);
                    const fragment = [
                        note.dios,
                        note.aprendizaje,
                        note.respuesta,
                        note.oracion
                    ].find(value => String(value || '').trim());

                    if (fragment) {
                        moments.reflections.push({
                            ...getReadingMomentMeta(date),
                            type: 'Reflexión',
                            fragment: String(fragment).trim(),
                            order: momentOrder++
                        });
                    }
                }
                if (hasPrayer) {
                    prayerDays++;
                    activityDays.prayer.push(date);
                }
            }

            if (key && key.startsWith('su-voz-selection-notes-')) {
                const date = key.replace('su-voz-selection-notes-', '');

                if (!planDateSet.has(date)) continue;

                const selectionNotes = this.getSelectionNotes(date);
                totalSelectionNotes += selectionNotes.length;
                selectionNotes.slice().reverse().forEach(item => {
                    moments.selectionNotes.push({
                        ...getReadingMomentMeta(date),
                        type: 'Nota',
                        fragment: item.note || item.text || '',
                        order: momentOrder++
                    });
                });
            }

            if (key && key.startsWith('su-voz-highlights-')) {
                const date = key.replace('su-voz-highlights-', '');

                if (!planDateSet.has(date)) continue;

                const highlights = this.getHighlights(date);
                totalHighlights += highlights.length;
                if (highlights.length > 0) activityDays.highlight.push(date);
                highlights.slice().reverse().forEach(item => {
                    moments.highlights.push({
                        ...getReadingMomentMeta(date),
                        type: 'Resaltado',
                        fragment: item.text || '',
                        order: momentOrder++
                    });
                });
            }
        }

        const journey = journeyData || getJourney(localStorage, new Date(), this.journeyMonth);
        activityDays.read = journey.readDates;
        activityDays.reflection = [...new Set(journey.sessions.filter(session => Object.values(session.notes || {}).some(value => typeof value === 'string' && value.trim())).map(session => session.readingId))];
        activityDays.prayer = [...new Set(journey.sessions.filter(session => session.notes?.oracion?.trim()).map(session => session.readingId))];
        reflectionDays = journey.monthReflections;
        prayerDays = journey.monthPrayers;
        const stats = calculateReadingStats({
            readDates,
            planReadings,
            reflectionDays,
            prayerDays,
            totalHighlights,
            totalSelectionNotes
        });

        return {
            ...stats,
            activityDays,
            moments: {
                selectionNotes: moments.selectionNotes
                    .filter(item => item.fragment)
                    .sort((a, b) => b.date.localeCompare(a.date) || b.order - a.order)
                    .slice(0, 3),
                highlights: moments.highlights
                    .filter(item => item.fragment)
                    .sort((a, b) => b.date.localeCompare(a.date) || b.order - a.order)
                    .slice(0, 3),
                reflections: moments.reflections
                    .filter(item => item.fragment)
                    .sort((a, b) => b.date.localeCompare(a.date) || b.order - a.order)
                    .slice(0, 3)
            },
            books: groups.map(group => {
                const meta = this.getCalendarBookMeta(group, readDateSet, todayStr);
                const firstPending = group.items.find(item => !readDateSet.has(item.date));
                const completedItems = group.items.filter(item => readDateSet.has(item.date));
                const lastCompleted = completedItems[completedItems.length - 1];

                return {
                    id: group.id,
                    name: group.name,
                    total: meta.total,
                    completed: meta.completed,
                    percent: meta.total > 0 ? Math.round((meta.completed / meta.total) * 100) : 0,
                    state: meta.stateKey,
                    label: meta.stateLabel,
                    firstDate: meta.firstDate,
                    lastDate: meta.lastDate,
                    continueDate: firstPending?.date || group.items[0]?.date || '',
                    reviewDate: lastCompleted?.date || group.items[group.items.length - 1]?.date || ''
                };
            })
        };
    },
    
    // ========================================
    // FUNCIONES PRINCIPALES
    // ========================================
    markAsRead: function(dateStr) {
    const readDates = this.getReadDates();

    if (readDates.includes(dateStr)) return;

    readDates.push(dateStr);
    this.setReadDates(readDates);
    this.updateStreak(dateStr);

    // ======= NUEVO SISTEMA DE PERGAMINO =======
    // Verificar si la lectura de hoy alcanzó un hito del libro
    setTimeout(() => this.verificarHitoDelDia(), 500);
    // =========================================

    if ('vibrate' in navigator) {
        navigator.vibrate(50);
    }

    this.sendToSW({ type: 'READING_COMPLETED', date: dateStr });
    
    // Actualizar UI si estamos en home
    if (this.currentView === 'home') {
        this.renderHome().catch(error => {
            console.warn('[Readings] No se pudo refrescar Inicio después de marcar lectura:', error);
        });
    }
},

    getReadDates: function() {
    return this.storage.get('su-voz-read-dates', []);
    },

    setReadDates: function(readDates) {
    this.storage.set('su-voz-read-dates', readDates);
    },
    
    isRead: function(dateStr) {
    return isDateRead(this.getReadDates(), dateStr);
    },
    
    getHighlightsKey: function(dateStr) {
        return `su-voz-highlights-${dateStr}`;
    },

    getSelectionNotesKey: function(dateStr) {
    return `su-voz-selection-notes-${dateStr}`;
},

getSelectionNotes: function(dateStr) {
    const saved = this.storage.get(this.getSelectionNotesKey(dateStr), []);
    if (!Array.isArray(saved)) return [];

    return saved
        .map(item => ({
            text: (item?.text || '').replace(/\s+/g, ' ').trim(),
            note: (item?.note || '').trim()
        }))
        .filter(item => item.text.length >= 3 && item.note.length > 0);
},

getSelectionNoteByText: function(dateStr, selectedText) {
    const cleanText = (selectedText || '').replace(/\s+/g, ' ').trim().toLowerCase();
    return this.getSelectionNotes(dateStr).find(item => item.text.toLowerCase() === cleanText) || null;
},

saveSelectionNoteEntry: function(dateStr, selectedText, noteText) {
    const cleanText = (selectedText || '').replace(/\s+/g, ' ').trim();
    const cleanNote = (noteText || '').trim();

    if (!cleanText || cleanText.length < 3 || !cleanNote) return false;

    const notes = this.getSelectionNotes(dateStr);
    const normalizedText = cleanText.toLowerCase();

    const existingIndex = notes.findIndex(item => item.text.toLowerCase() === normalizedText);

    if (existingIndex >= 0) {
        notes[existingIndex].note = cleanNote;
    } else {
        notes.push({
            text: cleanText,
            note: cleanNote
        });
    }

    this.storage.set(this.getSelectionNotesKey(dateStr), notes);
    return true;
},

deleteSelectionNoteEntry: function(dateStr, selectedText) {
    const cleanText = (selectedText || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const notes = this.getSelectionNotes(dateStr);
    const filtered = notes.filter(item => item.text.toLowerCase() !== cleanText);

    if (filtered.length === notes.length) return false;

    if (filtered.length === 0) {
        this.storage.remove(this.getSelectionNotesKey(dateStr));
    } else {
        this.storage.set(this.getSelectionNotesKey(dateStr), filtered);
    }

    return true;
},

    getNoteKey: function(dateStr) {
    return `su-voz-note-${dateStr}`;
    },

    getDeepeningPanelUIStateKey: function(dateStr) {
        return `su-voz-deepening-ui-${dateStr}`;
    },

    getDeepeningPanelUIState: function(dateStr) {
        return this.storage.get(this.getDeepeningPanelUIStateKey(dateStr), {});
    },

    saveDeepeningPanelUIState: function(dateStr, uiState) {
        if (!uiState || !dateStr) return;
        this.storage.set(this.getDeepeningPanelUIStateKey(dateStr), {
            ...uiState,
            updatedAt: Date.now()
        });
    },

ensureCommunityCutoff: async function() {
    if (this.communityCutoff) return this.communityCutoff;
    const now = new Date();
    this.communityCutoff = new Date(now.getTime() - (15 * 24 * 60 * 60 * 1000));
    return this.communityCutoff;
},

getCommunityCutoff: function() {
    if (!this.communityCutoff) {
        const now = new Date();
        this.communityCutoff = new Date(now.getTime() - (15 * 24 * 60 * 60 * 1000));
    }

    return this.communityCutoff;
},

ensureCommunityFeedStates: function() {
    if (!this.communityFeedStates) {
        const createState = () => ({
            posts: [],
            lastVisible: null,
            hasMore: true,
            loadingMore: false,
            loaded: false,
            timestamp: 0
        });

        this.communityFeedStates = {
            recent: createState(),
            history: createState()
        };
    }

    return this.communityFeedStates;
},

communityDiscoveryFilter: 'all',

ensureCommunityDiscoveryStates: function() {
    if (!this.communityDiscoveryStates) {
        const createFilterState = () => ({
            posts: [],
            lastVisible: null,
            hasMore: true,
            loading: false,
            loaded: false,
            scrollY: 0,
            rangeKey: null,
            error: null
        });

        this.communityDiscoveryStates = {
            today: createFilterState(),
            yesterday: createFilterState(),
            week: createFilterState(),
            all: createFilterState()
        };
    }

    return this.communityDiscoveryStates;
},

getCommunityDiscoveryFilter: function() {
    const validFilters = ['today', 'yesterday', 'week', 'all'];
    return validFilters.includes(this.communityDiscoveryFilter) ? this.communityDiscoveryFilter : 'all';
},

setCommunityDiscoveryFilter: function(filter) {
    const validFilters = ['today', 'yesterday', 'week', 'all'];
    const targetFilter = validFilters.includes(filter) ? filter : 'all';
    this.communityDiscoveryFilter = targetFilter;
    return targetFilter;
},

getCommunityDiscoveryState: function(filter = this.getCommunityDiscoveryFilter()) {
    const targetFilter = ['today', 'yesterday', 'week', 'all'].includes(filter) ? filter : 'all';
    return this.ensureCommunityDiscoveryStates()[targetFilter];
},

saveCommunityDiscoveryScrollPosition: function(filter = this.getCommunityDiscoveryFilter()) {
    const state = this.getCommunityDiscoveryState(filter);
    const mainContainer = document.querySelector('.main-content') || window;
    state.scrollY = mainContainer.scrollTop || window.scrollY || 0;
},

restoreCommunityDiscoveryScrollPosition: function(filter = this.getCommunityDiscoveryFilter()) {
    const state = this.getCommunityDiscoveryState(filter);
    const targetY = state.scrollY || 0;
    requestAnimationFrame(() => {
        const mainContainer = document.querySelector('.main-content') || window;
        if (typeof mainContainer.scrollTo === 'function') {
            mainContainer.scrollTo({ top: targetY, behavior: 'instant' });
        } else {
            window.scrollTo(0, targetY);
        }
    });
},

getUserProfilesBatch: async function(uids = []) {
    if (!this.userProfilesCache) {
        this.userProfilesCache = {};
    }

    const uniqueUids = [...new Set(uids.filter(Boolean))];
    const missingUids = uniqueUids.filter(uid => this.userProfilesCache[uid] === undefined);

    if (!missingUids.length) {
        return this.userProfilesCache;
    }

    missingUids.forEach(uid => {
        try {
            const local = localStorage.getItem(`suvoz_avatar_profile_${uid}`);
            if (local) {
                this.userProfilesCache[uid] = JSON.parse(local);
            }
        } catch (e) {}
    });

    const db = window.firebaseDb;
    const fns = window.firebaseFns;
    if (!db || !fns?.doc || !fns?.getDoc) {
        return this.userProfilesCache;
    }

    try {
        await Promise.all(missingUids.map(async (uid) => {
            try {
                const profileRef = fns.doc(db, 'userProfiles', uid);
                const snap = await fns.getDoc(profileRef);
                if (snap && snap.exists()) {
                    const data = snap.data();
                    this.userProfilesCache[uid] = data;
                    try {
                        localStorage.setItem(`suvoz_avatar_profile_${uid}`, JSON.stringify(data));
                    } catch (e) {}
                }
            } catch (e) {
                // Conservar perfil de localStorage en caso de error de red
            }
        }));
    } catch (err) {
        console.warn('[Community] Error leyendo userProfiles:', err);
    }

    return this.userProfilesCache;
},

isValidCommunityIdentityProfile: function(profile) {
    return Boolean(
        profile &&
        typeof profile.displayName === 'string' &&
        typeof profile.normalizedName === 'string' &&
        typeof profile.avatarId === 'string' &&
        typeof profile.colorId === 'string'
    );
},

getCommunityIdentityStorageKey: function(uid = this.currentUser?.uid) {
    return uid ? `suvoz_community_identity_profile_${uid}` : 'suvoz_community_identity_profile';
},

getCommunityIdentityCallable: async function(name) {
    const firebaseReady = window.suVozFirebaseReady
        ? await this.withTimeout(window.suVozFirebaseReady, 15000, 'Firebase tardó demasiado en inicializar')
        : true;

    if (!firebaseReady || !window.firebaseFns?.getApp || !window.firebaseFns?.getFunctions || !window.firebaseFns?.httpsCallable) {
        throw new Error('Firebase Functions no está disponible');
    }

    const firebaseApp = window.firebaseFns.getApp();
    const functions = window.firebaseFns.getFunctions(firebaseApp, 'us-central1');
    return window.firebaseFns.httpsCallable(functions, name);
},

loadCurrentCommunityIdentityProfile: async function({ force = false } = {}) {
    const user = this.currentUser || await this.initAuth();
    if (!user?.uid) return null;

    if (!force && this.communityIdentityProfileLoaded) {
        return this.communityIdentityProfile;
    }

    try {
        const stored = localStorage.getItem(this.getCommunityIdentityStorageKey(user.uid));
        if (stored) {
            const localProfile = JSON.parse(stored);
            if (this.isValidCommunityIdentityProfile(localProfile)) {
                this.communityIdentityProfile = localProfile;
            }
        }
    } catch (error) {
        console.warn('[Community Identity] No se pudo leer el perfil local:', error);
    }

    const dbRef = window.firebaseDb;
    const fns = window.firebaseFns;
    if (!dbRef || !fns?.doc || !fns?.getDoc) {
        this.communityIdentityProfileLoaded = true;
        return this.communityIdentityProfile;
    }

    try {
        const snapshot = await fns.getDoc(fns.doc(dbRef, 'communityProfiles', user.uid));
        if (this.currentUser?.uid !== user.uid) return null;
        this.communityIdentityProfileLoaded = true;

        if (!snapshot.exists()) {
            this.communityIdentityProfile = null;
            return null;
        }

        const profile = {
            uid: user.uid,
            ...snapshot.data()
        };

        if (!this.isValidCommunityIdentityProfile(profile)) {
            this.communityIdentityProfile = null;
            return null;
        }

        this.communityIdentityProfile = profile;
        try {
            localStorage.setItem(this.getCommunityIdentityStorageKey(user.uid), JSON.stringify(profile));
        } catch (error) {}
        return profile;
    } catch (error) {
        if (this.currentUser?.uid !== user.uid) return null;
        this.communityIdentityProfileLoaded = true;
        if (this.isCommunityPermissionDeniedError(error)) {
            console.debug('[Community Identity] communityProfiles no disponible temporalmente por Rules de transición.');
            return this.communityIdentityProfile;
        }

        console.warn('[Community Identity] No se pudo leer communityProfiles:', error);
        return this.communityIdentityProfile;
    }
},

isCommunityPermissionDeniedError: function(error) {
    const code = String(error?.code || '').toLowerCase();
    const message = String(error?.message || error || '').toLowerCase();
    return code.includes('permission-denied') ||
        message.includes('permission-denied') ||
        message.includes('missing or insufficient permissions');
},

getCommunityIdentityInitialState: function() {
    const uid = this.currentUser?.uid;
    const identityProfile = this.communityIdentityProfile;
    const legacyProfile = uid ? this.userProfilesCache?.[uid] : null;
    const preferences = this.getCommunityPreferences();
    const legacyAvatar = window.AvatarPicker?.resolveAvatar(
        identityProfile?.avatarId ||
        legacyProfile?.avatarId ||
        legacyProfile?.avatarValue ||
        legacyProfile?.avatarIcon ||
        this.selectedAvatarValue ||
        this.selectedAvatarIcon
    );
    const legacyColor = window.AvatarPicker?.resolveColor(
        identityProfile?.colorId ||
        legacyProfile?.colorId ||
        legacyProfile?.avatarColor ||
        this.selectedAvatarColor
    );

    return {
        displayName: identityProfile?.displayName || legacyProfile?.displayName || preferences.name || '',
        avatarId: legacyAvatar?.id || 'dove',
        colorId: legacyColor?.id || 'blue-01'
    };
},

validateCommunityIdentityName: function(rawName) {
    if (!window.CommunityIdentity?.validateDisplayName) {
        return {
            valid: false,
            code: 'IDENTITY_UNAVAILABLE',
            message: 'La validación de nombres no está disponible',
            displayName: String(rawName || '').trim(),
            normalizedName: ''
        };
    }

    return window.CommunityIdentity.validateDisplayName(rawName);
},

setCommunityIdentityStatus: function(state, message) {
    const statusEl = document.getElementById('communityIdentityNameStatus');
    const saveBtn = document.querySelector('[data-action="save-community-identity"]');
    if (statusEl) {
        statusEl.className = `community-identity-status is-${state}`;
        statusEl.textContent = message || '';
    }
    if (saveBtn) {
        saveBtn.disabled = state !== 'available' || this.communityIdentitySaving || !navigator.onLine;
    }
},

scheduleCommunityNameAvailabilityCheck: function(rawName) {
    if (this.communityIdentityAvailabilityTimer) {
        clearTimeout(this.communityIdentityAvailabilityTimer);
        this.communityIdentityAvailabilityTimer = null;
    }

    const requestId = ++this.communityIdentityAvailabilityRequestId;
    const validation = this.validateCommunityIdentityName(rawName);
    this.communityIdentityAvailability = {
        ...validation,
        available: false
    };

    if (!validation.valid) {
        this.setCommunityIdentityStatus('invalid', validation.message || 'Nombre inválido');
        return;
    }

    if (!navigator.onLine) {
        this.setCommunityIdentityStatus('offline', 'Conéctate a internet para comprobar este nombre.');
        return;
    }

    this.setCommunityIdentityStatus('checking', 'Comprobando...');
    this.communityIdentityAvailabilityTimer = setTimeout(() => {
        this.checkCommunityNameAvailability(validation.displayName, requestId);
    }, 420);
},

checkCommunityNameAvailability: async function(displayName, requestId = ++this.communityIdentityAvailabilityRequestId) {
    try {
        await this.initAuth();
        const callable = await this.getCommunityIdentityCallable('checkCommunityNameAvailability');
        const response = await callable({ displayName });
        const result = response?.data || {};
        const currentInput = document.getElementById('communityIdentityNameInput');
        const currentValidation = this.validateCommunityIdentityName(currentInput?.value || '');

        if (
            requestId !== this.communityIdentityAvailabilityRequestId ||
            currentValidation.normalizedName !== result.normalizedName
        ) {
            return;
        }

        this.communityIdentityAvailability = result;

        if (result.available) {
            this.setCommunityIdentityStatus('available', '✓ Nombre disponible');
        } else if (result.code === 'NAME_RESERVED') {
            this.setCommunityIdentityStatus('invalid', '✕ Este nombre no está permitido');
        } else if (result.code === 'NAME_TAKEN') {
            this.setCommunityIdentityStatus('taken', '✕ Este nombre ya está en uso');
        } else {
            this.setCommunityIdentityStatus('invalid', result.message || '✕ Nombre inválido');
        }
    } catch (error) {
        if (requestId !== this.communityIdentityAvailabilityRequestId) {
            return;
        }

        console.warn('[Community Identity] No se pudo comprobar disponibilidad:', error);
        const message = navigator.onLine
            ? 'No se pudo comprobar este nombre'
            : 'Conéctate a internet para comprobar este nombre.';
        this.setCommunityIdentityStatus('offline', message);
    }
},

openCommunityIdentityModal: async function() {
    const user = this.currentUser || await this.initAuth();
    if (!user?.uid) {
        this.showToast('No se pudo identificar al usuario');
        return;
    }

    await this.getUserProfilesBatch([user.uid]);
    await this.loadCurrentCommunityIdentityProfile({ force: true });
    const initial = this.getCommunityIdentityInitialState();
    this.selectedCommunityAvatarId = initial.avatarId;
    this.selectedCommunityColorId = initial.colorId;
    this.communityIdentityAvailability = null;

    document.getElementById('communityIdentityModal')?.remove();
    const container = this.$content || document.body;
    container.insertAdjacentHTML('beforeend', this.renderCommunityIdentityModalHtml(initial));
    if (this.communityIdentityProfile?.normalizedName) {
        const validation = this.validateCommunityIdentityName(initial.displayName);
        this.communityIdentityAvailability = {
            ...validation,
            available: validation.valid
        };
        this.setCommunityIdentityStatus(
            validation.valid ? 'available' : 'invalid',
            validation.valid ? 'Nombre actual' : validation.message
        );
    } else {
        this.scheduleCommunityNameAvailabilityCheck(initial.displayName);
    }
},

renderCommunityIdentityModalHtml: function(initial = {}) {
    const avatars = window.AvatarPicker?.getAllAvatars?.() || [];
    const colors = window.AvatarPicker?.COLOR_OPTIONS || [];
    const resolvedAvatar = window.AvatarPicker?.resolveAvatar?.(initial.avatarId) || avatars[0] || { id: 'dove', icon: '🕊️' };
    const resolvedColor = window.AvatarPicker?.resolveColor?.(initial.colorId) || colors[0] || { id: 'blue-01', value: '#4A90D9' };
    const previewUri = window.AvatarGenerator?.generate?.('community-identity-preview', initial.displayName || 'Usuario', {
        avatarId: resolvedAvatar.id,
        avatarValue: resolvedAvatar.icon,
        avatarIcon: resolvedAvatar.icon,
        colorId: resolvedColor.id,
        avatarColor: resolvedColor.value
    }) || '';

    return `
        <div class="avatar-picker-overlay community-identity-overlay" id="communityIdentityModal" role="dialog" aria-modal="true" aria-labelledby="communityIdentityTitle">
            <div class="avatar-picker-modal community-identity-modal">
                <button type="button" class="avatar-picker-close" data-action="close-community-identity" aria-label="Cerrar">×</button>
                <h3 id="communityIdentityTitle">${this.communityIdentityProfile?.normalizedName ? 'Editar mi Distintivo' : 'Crea tu Distintivo'}</h3>
                <p class="community-identity-intro">Así aparecerás cuando participes en Comunidad.</p>

                <div class="avatar-picker-preview-container">
                    <div class="avatar-picker-preview-img" id="communityIdentityPreview" style="background-image: url('${previewUri}');"></div>
                    <span class="avatar-picker-preview-label" id="communityIdentityPreviewName">${this.escapeHtml(initial.displayName || 'Tu nombre')}</span>
                </div>

                <div class="avatar-picker-body">
                    <div class="avatar-picker-section">
                        <label class="avatar-picker-label" for="communityIdentityNameInput">Nombre</label>
                        <input
                            type="text"
                            id="communityIdentityNameInput"
                            class="profile-name-input"
                            placeholder="Escribe tu nombre..."
                            maxlength="24"
                            value="${this.escapeHtml(initial.displayName || '')}"
                        />
                        <div class="community-identity-status" id="communityIdentityNameStatus" role="status"></div>
                    </div>

                    <div class="avatar-picker-section">
                        <label class="avatar-picker-label">Avatar</label>
                        <div class="avatar-icon-grid">
                            ${avatars.map(avatar => `
                                <button type="button" class="avatar-icon-btn ${avatar.id === resolvedAvatar.id ? 'is-selected' : ''}" data-action="select-community-avatar" data-avatar-id="${this.escapeHtml(avatar.id)}" title="${this.escapeHtml(avatar.label || avatar.id)}">
                                    ${this.escapeHtml(avatar.icon)}
                                </button>
                            `).join('')}
                        </div>
                    </div>

                    <div class="avatar-picker-section">
                        <label class="avatar-picker-label">Color</label>
                        <div class="avatar-color-grid">
                            ${colors.map(color => `
                                <button type="button" class="avatar-color-btn ${color.id === resolvedColor.id ? 'is-selected' : ''}" data-action="select-community-color" data-color-id="${this.escapeHtml(color.id)}" aria-label="${this.escapeHtml(color.label)}" title="${this.escapeHtml(color.label)}" style="background-color: ${this.escapeHtml(color.value)};"></button>
                            `).join('')}
                        </div>
                    </div>
                </div>

                <div class="avatar-picker-actions">
                    <button type="button" class="btn-secondary" data-action="close-community-identity">Cancelar</button>
                    <button type="button" class="btn-primary" data-action="save-community-identity" disabled>Guardar Distintivo</button>
                </div>
            </div>
        </div>
    `;
},

updateCommunityIdentityPreview: function() {
    const nameInput = document.getElementById('communityIdentityNameInput');
    const previewEl = document.getElementById('communityIdentityPreview');
    const previewNameEl = document.getElementById('communityIdentityPreviewName');
    if (!previewEl || !window.AvatarPicker || !window.AvatarGenerator) return;

    const avatar = window.AvatarPicker.resolveAvatar(this.selectedCommunityAvatarId);
    const color = window.AvatarPicker.resolveColor(this.selectedCommunityColorId);
    const displayName = this.validateCommunityIdentityName(nameInput?.value || '').displayName || 'Usuario';
    const uri = window.AvatarGenerator.generate('community-identity-preview', displayName, {
        avatarId: avatar?.id,
        avatarValue: avatar?.icon,
        avatarIcon: avatar?.icon,
        colorId: color?.id,
        avatarColor: color?.value
    });

    previewEl.style.backgroundImage = `url('${uri}')`;
    if (previewNameEl) previewNameEl.textContent = displayName || 'Tu nombre';
},

saveCommunityIdentity: async function() {
    if (this.communityIdentitySaving) return;

    const nameInput = document.getElementById('communityIdentityNameInput');
    const validation = this.validateCommunityIdentityName(nameInput?.value || '');
    if (!validation.valid) {
        this.setCommunityIdentityStatus('invalid', validation.message || 'Nombre inválido');
        return;
    }

    if (!navigator.onLine) {
        this.setCommunityIdentityStatus('offline', 'Conéctate a internet para guardar tu distintivo.');
        return;
    }

    if (
        !this.communityIdentityAvailability?.available ||
        this.communityIdentityAvailability.normalizedName !== validation.normalizedName
    ) {
        const isSameCurrentName = this.communityIdentityProfile?.normalizedName === validation.normalizedName;
        if (isSameCurrentName) {
            this.communityIdentityAvailability = {
                ...validation,
                available: true
            };
        } else {
        this.scheduleCommunityNameAvailabilityCheck(validation.displayName);
        return;
        }
    }

    this.communityIdentitySaving = true;
    this.setCommunityIdentityStatus('checking', 'Guardando...');

    try {
        await this.initAuth();
        const callable = await this.getCommunityIdentityCallable('reserveCommunityNameAndProfile');
        const response = await callable({
            displayName: validation.displayName,
            avatarId: this.selectedCommunityAvatarId,
            colorId: this.selectedCommunityColorId
        });
        const profile = response?.data?.profile;

        if (!profile) {
            throw new Error('La función no devolvió un perfil válido');
        }

        this.communityIdentityProfile = profile;
        this.communityIdentityProfileLoaded = true;
        try {
            localStorage.setItem(this.getCommunityIdentityStorageKey(profile.uid), JSON.stringify(profile));
        } catch (error) {}

        this.saveCommunityPreferences({
            isAnonymous: false,
            name: profile.displayName
        });

        document.getElementById('communityIdentityModal')?.remove();
        this.showToast('Distintivo guardado correctamente');
        await this.renderCommunity({ showSkeleton: false, preserveAnchor: true });
    } catch (error) {
        const code = error?.code || error?.message || '';
        if (String(code).includes('already-exists') || String(code).includes('NAME_TAKEN')) {
            this.setCommunityIdentityStatus('taken', '✕ Este nombre ya está en uso');
        } else if (String(error?.message || '').includes('NAME_RESERVED')) {
            this.setCommunityIdentityStatus('invalid', '✕ Este nombre no está permitido');
        } else {
            console.warn('[Community Identity] No se pudo guardar el distintivo:', error);
            this.setCommunityIdentityStatus('invalid', 'No se pudo guardar el distintivo');
        }
    } finally {
        this.communityIdentitySaving = false;
    }
},

ensureCommunityIdentityForParticipation: async function() {
    const profile = await this.loadCurrentCommunityIdentityProfile();
    if (this.isValidCommunityIdentityProfile(profile)) {
        return true;
    }

    await this.openCommunityIdentityModal();
    this.showToast('Crea tu Distintivo para participar en Comunidad');
    return false;
},

getCommunityAuthorDisplayName: function(item, legacyProfile = null) {
    const snapshotName = item?.authorSnapshot?.displayName?.trim();
    if (snapshotName) return snapshotName;

    return legacyProfile?.displayName?.trim()
        || item?.name?.trim()
        || 'Hermano(a)';
},

isCommunityAnonymousIdentity: function(item) {
    return Boolean(
        item?.isAnonymous === true ||
        !item?.name ||
        item.name.trim().toLowerCase() === 'anónimo'
    );
},

getCommunityAuthorAvatarOptions: function(item, legacyProfile = null, isAnonymous = false) {
    const snapshot = item?.authorSnapshot || null;

    return {
        isAnonymous,
        avatarId: snapshot?.avatarId,
        colorId: snapshot?.colorId,
        avatarType: item?.avatarType || legacyProfile?.avatarType,
        avatarValue: item?.avatarValue || item?.avatarIcon || legacyProfile?.avatarValue || legacyProfile?.avatarIcon,
        avatarIcon: item?.avatarIcon || legacyProfile?.avatarIcon,
        avatarColor: item?.avatarColor || legacyProfile?.avatarColor
    };
},

isCommunityLegacyIdentityItem: function(item) {
    return Boolean(
        item?.ownerUid &&
        !item?.authorSnapshot &&
        !this.isCommunityAnonymousIdentity(item)
    );
},

isCommunityOwnPost: function(post) {
    return Boolean(
        (post?.ownerUid && post.ownerUid === this.currentUser?.uid) ||
        this.communityOwnedPosts?.[post?.id] === true
    );
},

isCommunityOwnReply: function(reply) {
    return Boolean(
        (reply?.ownerUid && reply.ownerUid === this.currentUser?.uid) ||
        this.communityOwnedReplies?.[reply?.id] === true
    );
},

loadCommunityOwnershipForItems: async function(posts = [], repliesSummary = {}) {
    const uid = this.currentUser?.uid;
    if (!this.currentUser?.uid || !navigator.onLine) {
        this.communityOwnedPosts = {};
        this.communityOwnedReplies = {};
        return;
    }

    const postIds = posts
        .filter(post => post?.isAnonymous === true && post?.schemaVersion === 3 && post?.id)
        .map(post => post.id);
    const replyIds = Object.values(repliesSummary)
        .flat()
        .filter(reply => reply?.isAnonymous === true && reply?.schemaVersion === 3 && reply?.id)
        .map(reply => reply.id);

    if (!postIds.length && !replyIds.length) {
        this.communityOwnedPosts = {};
        this.communityOwnedReplies = {};
        return;
    }

    try {
        const callable = await this.getCommunityIdentityCallable('getCommunityOwnership');
        const response = await callable({ postIds, replyIds });
        if (this.currentUser?.uid !== uid) return;
        this.communityOwnedPosts = response?.data?.posts || {};
        this.communityOwnedReplies = response?.data?.replies || {};
    } catch (error) {
        if (this.currentUser?.uid !== uid) return;
        console.warn('[Community] No se pudo comprobar ownership privado:', error);
        this.communityOwnedPosts = {};
        this.communityOwnedReplies = {};
    }
},

openAvatarPickerModal: async function() {
    if (!this.currentUser?.uid) {
        this.showToast('Inicia sesión para personalizar tu avatar');
        return;
    }

    const userProfile = this.userProfilesCache?.[this.currentUser.uid] || {};
    this.selectedAvatarValue = userProfile.avatarValue || userProfile.avatarIcon || '🕊️';
    this.selectedAvatarType = userProfile.avatarType || (window.AvatarPicker?.isPerson(this.selectedAvatarValue) ? 'person' : 'icon');
    this.selectedAvatarColor = userProfile.avatarColor || '#4A90D9';
    const currentDisplayName = userProfile.displayName || this.currentUser.displayName || '';

    const existingModal = document.getElementById('avatarPickerModal');
    if (existingModal) existingModal.remove();

    if (window.AvatarPicker) {
        const modalHtml = window.AvatarPicker.renderModalHtml({
            selectedType: this.selectedAvatarType,
            selectedValue: this.selectedAvatarValue,
            selectedColor: this.selectedAvatarColor,
            displayName: currentDisplayName
        });
        const container = this.$content || document.body;
        container.insertAdjacentHTML('beforeend', modalHtml);

        const modalEl = document.getElementById('avatarPickerModal');
        if (modalEl) {
            modalEl.addEventListener('click', (e) => {
                const closeBtn = e.target.closest('[data-action="close-avatar-picker"]');
                if (closeBtn || e.target === modalEl) {
                    modalEl.remove();
                    return;
                }

                const iconBtn = e.target.closest('.avatar-icon-btn');
                if (iconBtn) {
                    const icon = iconBtn.getAttribute('data-icon');
                    const dataType = iconBtn.getAttribute('data-type');
                    if (icon) {
                        this.selectedAvatarType = dataType === 'person' ? 'person' : (window.AvatarPicker?.isPerson(icon) ? 'person' : 'icon');
                        this.selectedAvatarValue = icon;
                        modalEl.querySelectorAll('.avatar-icon-btn').forEach(b => b.classList.remove('is-selected'));
                        iconBtn.classList.add('is-selected');
                        this.updateAvatarPickerPreview();
                    }
                    return;
                }

                const colorBtn = e.target.closest('.avatar-color-btn');
                if (colorBtn) {
                    const color = colorBtn.getAttribute('data-color');
                    if (color) {
                        this.selectedAvatarColor = color;
                        modalEl.querySelectorAll('.avatar-color-btn').forEach(b => b.classList.remove('is-selected'));
                        colorBtn.classList.add('is-selected');
                        this.updateAvatarPickerPreview();
                    }
                    return;
                }

                const saveBtn = e.target.closest('[data-action="save-avatar-selection"]');
                if (saveBtn) {
                    this.saveAvatarSelection();
                    return;
                }
            });
        }
    }
},

updateAvatarPickerPreview: function() {
    const previewEl = document.getElementById('avatarPickerPreview');
    if (!previewEl || !window.AvatarGenerator) return;

    const uri = window.AvatarGenerator.generate('preview', 'Usuario', {
        avatarType: this.selectedAvatarType,
        avatarValue: this.selectedAvatarValue,
        avatarIcon: this.selectedAvatarValue,
        avatarColor: this.selectedAvatarColor
    });

    previewEl.style.backgroundImage = `url('${uri}')`;
},

saveAvatarSelection: async function() {
    if (!this.currentUser?.uid) return;

    const saveBtn = document.getElementById('saveAvatarBtn');
    const nameInput = document.getElementById('profileNameInput');
    const rawName = nameInput ? nameInput.value : '';

    if (nameInput && rawName.length > 0 && !rawName.trim()) {
        this.showToast('El nombre no puede contener solo espacios');
        if (saveBtn) saveBtn.disabled = false;
        return;
    }

    const displayName = rawName.trim();
    if (saveBtn) saveBtn.disabled = true;

    const isPerson = this.selectedAvatarType === 'person' || window.AvatarPicker?.isPerson(this.selectedAvatarValue);
    const personObj = isPerson ? window.AvatarPicker?.getPerson(this.selectedAvatarValue) : null;

    const profileData = {
        userId: this.currentUser.uid,
        avatarType: isPerson ? 'person' : 'icon',
        avatarValue: this.selectedAvatarValue || '🕊️',
        avatarIcon: this.selectedAvatarValue || '🕊️',
        avatarColor: this.selectedAvatarColor || '#4A90D9',
        avatarLabel: isPerson ? (personObj?.label || 'Persona') : 'Símbolo',
        avatarCategory: isPerson ? 'Personas Ilustradas' : (window.AvatarPicker?.findCategoryForIcon(this.selectedAvatarValue) || 'Símbolos Bíblicos'),
        displayName: displayName,
        updatedAt: new Date().toISOString()
    };

    if (!this.userProfilesCache) this.userProfilesCache = {};
    this.userProfilesCache[this.currentUser.uid] = profileData;

    try {
        localStorage.setItem(`suvoz_avatar_profile_${this.currentUser.uid}`, JSON.stringify(profileData));
    } catch (e) {}

    try {
        if (window.AvatarPicker) {
            await window.AvatarPicker.saveToFirestore(
                this.currentUser.uid,
                profileData
            );
        }
    } catch (error) {
        console.warn('[AvatarPicker] Sincronización en la nube diferida:', error);
    }

    const modal = document.getElementById('avatarPickerModal');
    if (modal) modal.remove();

    this.showToast('Avatar guardado correctamente', 'success');
    this.renderCommunity({ forceRefresh: true });
},

getSavedPosts: function() {
    try {
        const raw = localStorage.getItem('suvoz_saved_posts');
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        return [];
    }
},

isPostSaved: function(postId) {
    return this.getSavedPosts().includes(postId);
},

toggleSavePost: async function(postId) {
    let saved = this.getSavedPosts();
    const isSaved = saved.includes(postId);

    if (isSaved) {
        saved = saved.filter(id => id !== postId);
        this.showToast('Removido de guardados', 'info');
    } else {
        saved.push(postId);
        this.showToast('Guardado para después 💾', 'success');
    }

    try {
        localStorage.setItem('suvoz_saved_posts', JSON.stringify(saved));
    } catch (e) {}

    if (this.currentUser?.uid) {
        try {
            const db = window.firebaseDb;
            const fns = window.firebaseFns;
            if (db && fns?.doc && fns?.setDoc) {
                const savedRef = fns.doc(db, 'savedPosts', `${this.currentUser.uid}_${postId}`);
                if (!isSaved) {
                    await fns.setDoc(savedRef, {
                        userId: this.currentUser.uid,
                        postId: postId,
                        createdAt: fns.serverTimestamp ? fns.serverTimestamp() : new Date()
                    }, { merge: true });
                } else if (fns.deleteDoc) {
                    await fns.deleteDoc(savedRef);
                }
            }
        } catch (err) {
            console.warn('[Community] Error al sincronizar guardados:', err);
        }
    }

    this.renderCommunity({ preserveOnError: true });
},

getFavoritePosts: function() {
    try {
        const raw = localStorage.getItem('suvoz_favorite_posts');
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        return [];
    }
},

isPostFavorite: function(postId) {
    return this.getFavoritePosts().includes(postId);
},

toggleFavoritePost: async function(postId) {
    let favs = this.getFavoritePosts();
    const isFav = favs.includes(postId);

    if (isFav) {
        favs = favs.filter(id => id !== postId);
        this.showToast('Removido de favoritos', 'info');
    } else {
        favs.push(postId);
        this.showToast('⭐ Agregado a favoritos', 'success');
    }

    try {
        localStorage.setItem('suvoz_favorite_posts', JSON.stringify(favs));
    } catch (e) {}

    const cardEl = document.querySelector(`[data-post-id="${postId}"]`);
    if (cardEl) {
        const favBtn = cardEl.querySelector('[data-action="favorite-post"]');
        if (favBtn) {
            favBtn.innerHTML = `${this.renderCommunityIcon('heart')}${!isFav ? 'En favoritos' : 'Marcar favorito'}`;
            favBtn.setAttribute('aria-pressed', String(!isFav));
        }
        const authorRow = cardEl.querySelector('.community-author-row');
        let starEl = cardEl.querySelector('.post-favorite-star');
        if (!isFav) {
            if (!starEl && authorRow) {
                authorRow.insertAdjacentHTML('beforeend', '<span class="post-favorite-star" title="En tus favoritos">⭐</span>');
            }
        } else if (starEl) {
            starEl.remove();
        }
    }

    if (this.currentUser?.uid) {
        try {
            const db = window.firebaseDb;
            const fns = window.firebaseFns;
            if (db && fns?.doc && fns?.setDoc) {
                const favRef = fns.doc(db, 'favoritePosts', `${this.currentUser.uid}_${postId}`);
                if (!isFav) {
                    await fns.setDoc(favRef, {
                        userId: this.currentUser.uid,
                        postId: postId,
                        createdAt: fns.serverTimestamp ? fns.serverTimestamp() : new Date()
                    }, { merge: true });
                } else if (fns.deleteDoc) {
                    await fns.deleteDoc(favRef);
                }
            }
        } catch (err) {
            console.warn('[Community] Error al sincronizar favoritos:', err);
        }
    }

    if (this.communityTabFilter === 'favorites' && isFav) {
        cardEl?.remove();
    }
},

copyPostText: function(postId) {
    const card = Array.from(document.querySelectorAll('.community-card')).find(c => c.getAttribute('data-post-id') === String(postId)) || document.querySelector(`[data-post-id="${postId}"]`);
    const textElement = card?.querySelector('.community-text');
    const text = (textElement?.textContent || '').trim();

    const self = this;
    function fallbackCopy(txt) {
        try {
            const textarea = document.createElement('textarea');
            textarea.value = txt;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            self.showToast('✅ Copiada');
        } catch (e) {
            self.showToast('No se pudo copiar el texto', 'error');
        }
    }

    if (text && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
            .then(() => this.showToast('✅ Copiada al portapapeles'))
            .catch(() => { fallbackCopy(text); });
    } else if (text) {
        fallbackCopy(text);
    } else {
        this.showToast('No hay texto para copiar', 'warning');
    }
},

sharePost: function(postId) {
    const card = Array.from(document.querySelectorAll('.community-card')).find(c => c.getAttribute('data-post-id') === String(postId)) || document.querySelector(`[data-post-id="${postId}"]`);
    const text = (card?.querySelector('.community-text')?.textContent || '').trim();
    const link = 'https://suvoz.app/#community';

    if (navigator.share) {
        navigator.share({ text: text, title: 'Reflexión de Comunidad', url: link })
            .then(() => {
                this.trackAnalyticsEvent('share', {
                    content_type: 'community_post',
                    method: 'native_share',
                    source: 'community'
                });
                this.showToast('🔗 Compartida');
            })
            .catch((err) => {
                if (err.name !== 'AbortError') {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(text + '\n\n' + link)
                            .then(() => {
                                this.trackAnalyticsEvent('share', {
                                    content_type: 'community_post',
                                    method: 'clipboard',
                                    source: 'community'
                                });
                                this.showToast('🔗 Enlace copiado');
                            })
                            .catch(() => this.showToast('🔗 Copia manual: ' + link));
                    }
                }
            });
    } else {
        // Desktop: copiar enlace
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text + '\n\n' + link)
                .then(() => {
                    this.trackAnalyticsEvent('share', {
                        content_type: 'community_post',
                        method: 'clipboard',
                        source: 'community'
                    });
                    this.showToast('🔗 Enlace copiado');
                })
                .catch(() => this.showToast('🔗 Copia manual: ' + link));
        } else {
            try {
                const textarea = document.createElement('textarea');
                textarea.value = text + '\n\n' + link;
                textarea.style.position = 'fixed';
                textarea.style.opacity = '0';
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
                this.trackAnalyticsEvent('share', {
                    content_type: 'community_post',
                    method: 'clipboard',
                    source: 'community'
                });
                this.showToast('🔗 Enlace copiado');
            } catch (e) {
                this.showToast('🔗 Copia manual: ' + link);
            }
        }
    }
},

closePostMenus: function(restoreFocus = false) {
    const trigger = document.querySelector('[data-action="toggle-post-menu"][aria-expanded="true"]');
    document.querySelectorAll('.post-menu-dropdown').forEach(menu => {
        menu.classList.remove('open');
        menu.style.display = 'none';
    });
    document.querySelectorAll('[data-action="toggle-post-menu"]').forEach(button => button.setAttribute('aria-expanded', 'false'));
    if (restoreFocus) trigger?.focus();
},

stopCommunitySpeech: function() {
    const previousPostId = this.currentlySpeakingPostId;
    this.communitySpeechToken = null;
    this.communitySpeechUtterance = null;
    this.currentlySpeakingPostId = null;
    if (previousPostId != null) this.updateSpeechMenuButton(previousPostId, false);
    if ('speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch (error) { console.warn('[Community Voice] No se pudo detener:', error); }
    }
    if (this.isNativeTextToSpeechAvailable()) return this.stopNativeTextToSpeech();
},

toggleSpeechPost: async function(postId) {
    this.closePostMenus(true);
    const native = this.isNativeTextToSpeechAvailable();
    const web = ('speechSynthesis' in window) && typeof SpeechSynthesisUtterance !== 'undefined';
    if (!native && !web) {
        this.showToast('Tu navegador no soporta síntesis de voz', 'warning');
        return;
    }
    if (String(this.currentlySpeakingPostId) === String(postId)) {
        this.stopCommunitySpeech();
        return;
    }
    const card = Array.from(document.querySelectorAll('.community-card')).find(c => c.getAttribute('data-post-id') === String(postId));
    const text = (card?.querySelector('.community-text')?.textContent || '').trim();
    if (!text) {
        this.showToast('No hay texto para leer', 'warning');
        return;
    }
    // Reset other readers without issuing competing asynchronous native stops.
    this.stopDailyReadingVoice(true, true);
    this.stopBibleChapterVoice(true, true);
    const stopped = this.stopCommunitySpeech();
    const token = {};
    this.communitySpeechToken = token;
    this.currentlySpeakingPostId = postId;
    this.updateSpeechMenuButton(postId, true);
    const active = () => this.communitySpeechToken === token;
    const clear = () => {
        if (!active()) return;
        this.communitySpeechToken = null;
        this.communitySpeechUtterance = null;
        this.currentlySpeakingPostId = null;
        this.updateSpeechMenuButton(postId, false);
    };
    const failed = error => {
        if (!active()) return;
        clear();
        console.warn('[Community Voice] No se pudo leer la reflexión:', error);
        this.showToast('No se pudo iniciar la lectura. Toca «Escuchar en voz alta» para reintentar.', 'warning');
    };
    if (native) {
        try {
            await stopped;
            const plugin = window.Capacitor.Plugins.TextToSpeech;
            for (const chunk of this.getNativeTextToSpeechChunks(text)) {
                if (!active()) return;
                this.updateSpeechMenuButton(postId, true, 'Leyendo reflexión…');
                await plugin.speak({text: chunk, lang: 'es-MX', rate: 0.92, pitch: 1, volume: 1, category: 'ambient', queueStrategy: 1});
            }
            clear();
        } catch (error) { failed(error); }
        return;
    }
    try {
        const utterance = new SpeechSynthesisUtterance(text);
        const voice = this.selectSpanishVoice(window.speechSynthesis.getVoices());
        if (voice) utterance.voice = voice;
        utterance.lang = voice?.lang || 'es-MX';
        utterance.rate = 0.92;
        utterance.pitch = 1;
        this.communitySpeechUtterance = utterance;
        utterance.onstart = () => { if (active()) {
            this.updateSpeechMenuButton(postId, true, 'Leyendo reflexión…');
            this.showToast('🗣️ Leyendo reflexión...');
        } };
        utterance.onend = clear;
        utterance.onerror = failed;
        // iOS must receive speak in the original tap, even before voices load.
        window.speechSynthesis.speak(utterance);
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
    } catch (error) { failed(error); }
},

updateSpeechMenuButton: function(postId, isSpeaking, label = 'Preparando lectura…') {
    const cardEl = Array.from(document.querySelectorAll('.community-card')).find(card => card.getAttribute('data-post-id') === String(postId));
    const speechBtn = cardEl?.querySelector('[data-action="speech-post"]');
    if (speechBtn) speechBtn.innerHTML = `${this.renderCommunityIcon?.(isSpeaking ? 'stop' : 'play') || ''}${isSpeaking ? 'Detener lectura' : 'Escuchar en voz alta'}`;
    if (!cardEl) return;
    let control = cardEl.querySelector('.community-voice-control');
    if (!isSpeaking) {
        if (control?.contains(document.activeElement)) cardEl.querySelector('[data-action="toggle-post-menu"]')?.focus();
        control?.remove();
        return;
    }
    if (!control) {
        control = document.createElement('div');
        control.className = 'community-voice-control';
        const status = document.createElement('span');
        status.setAttribute('role', 'status');
        const stop = document.createElement('button');
        stop.type = 'button';
        stop.dataset.action = 'speech-post';
        stop.dataset.postId = postId;
        stop.textContent = 'Detener lectura';
        control.append(status, stop);
        cardEl.querySelector('.community-text')?.after(control);
    }
    control.querySelector('[role="status"]').textContent = label;
},

formatCommunityRichText: function(text) {
    if (!text) return '';
    let raw = String(text);
    let unescaped = raw
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");

    return sanitizeCommunityHtml(unescaped);
},

applyRichFormatToComposer: function(format) {
    const editor = document.getElementById('community-reflection');
    if (!editor) return;

    editor.focus();

    if (format === 'verse') {
        this.openVersePickerModalForComposer(editor);
        return;
    }

    switch (format) {
        case 'bold':
            document.execCommand('bold', false, null);
            break;
        case 'italic':
            document.execCommand('italic', false, null);
            break;
        case 'underline':
            document.execCommand('underline', false, null);
            break;
        case 'blockquote':
            document.execCommand('formatBlock', false, 'blockquote');
            break;
    }

    editor.dispatchEvent(new Event('input', { bubbles: true }));
},

openVersePickerModalForComposer: function(editor) {
    if (!editor) return;
    const existingModal = document.getElementById('versePickerModal');
    if (existingModal) existingModal.remove();

    const todayContext = this.getCommunityTodayContext();
    const todayReading = this.getReadingMetadataByDate(todayContext.readingDate);
    const todayReference = todayContext.reference || (todayReading ? todayReading.reference : 'Lectura de hoy');
    const sampleVerse = todayReading?.verse || '';

    const modalHtml = `
        <div class="avatar-picker-overlay" id="versePickerModal" role="dialog" aria-modal="true" aria-labelledby="versePickerTitle">
            <div class="avatar-picker-modal" style="max-width: 460px;">
                <button type="button" class="avatar-picker-close" id="closeVersePickerBtn" aria-label="Cerrar">×</button>
                <h3 id="versePickerTitle">📖 Insertar Versículo de Hoy</h3>

                <div style="display: flex; flex-direction: column; gap: 12px; margin-top: 8px;">
                    <div style="font-size: 0.88rem; color: var(--text-muted);">
                        Pasaje del día: <strong style="color: var(--text-main);">${this.escapeHtml(todayReference)}</strong>
                    </div>

                    ${sampleVerse ? `
                        <div style="background: var(--surface-color-hover, rgba(0,0,0,0.04)); padding: 12px; border-radius: 12px; font-style: italic; font-size: 0.88rem; border-left: 3px solid var(--accent);">
                            "${this.escapeHtml(sampleVerse)}"
                        </div>
                    ` : ''}

                    <div style="display: flex; flex-direction: column; gap: 6px;">
                        <label for="customVerseRefInput" style="font-size: 0.85rem; font-weight: 600;">Referencia o versículo a citar:</label>
                        <input type="text" id="customVerseRefInput" class="community-input" value="${this.escapeHtml(todayReference)}" placeholder="Ej. Juan 3:16 o v. 4-5" />
                    </div>
                </div>

                <div class="avatar-picker-actions" style="margin-top: 16px;">
                    <button type="button" class="btn-secondary" id="cancelVersePickerBtn">Cancelar</button>
                    <button type="button" class="btn-primary" id="confirmVerseInsertBtn">Insertar en lo que estoy compartiendo</button>
                </div>
            </div>
        </div>
    `;

    const container = this.$content || document.body;
    container.insertAdjacentHTML('beforeend', modalHtml);

    const modalEl = document.getElementById('versePickerModal');
    if (!modalEl) return;

    const closeModal = () => modalEl.remove();

    document.getElementById('closeVersePickerBtn')?.addEventListener('click', closeModal);
    document.getElementById('cancelVersePickerBtn')?.addEventListener('click', closeModal);

    document.getElementById('confirmVerseInsertBtn')?.addEventListener('click', () => {
        const inputEl = document.getElementById('customVerseRefInput');
        const customRef = inputEl?.value.trim() || todayReference;
        const quoteHtml = sampleVerse
            ? `<blockquote style="margin: 8px 0;">"${this.escapeHtml(sampleVerse)}" — ${this.escapeHtml(customRef)}</blockquote>`
            : `<blockquote style="margin: 8px 0;">"${this.escapeHtml(customRef)}"</blockquote>`;

        editor.focus();

        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
            const range = sel.getRangeAt(0);
            range.deleteContents();
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = quoteHtml;
            const frag = document.createDocumentFragment();
            let node;
            while ((node = tempDiv.firstChild)) {
                frag.appendChild(node);
            }
            range.insertNode(frag);
        } else {
            editor.innerHTML += quoteHtml;
        }

        editor.dispatchEvent(new Event('input', { bubbles: true }));
        closeModal();
    });
},

getCommunityFeedState: function(mode = this.communityMode) {
    const normalizedMode = mode === 'history' ? 'history' : 'recent';
    return this.ensureCommunityFeedStates()[normalizedMode];
},

syncCommunityLegacyState: function() {
    const state = this.getCommunityFeedState();
    this.communityCache = state;
    this.communityLastVisible = state.lastVisible;
    this.communityHasMorePosts = state.hasMore;
    this.communityLoadingMore = state.loadingMore;
    this.communityPostsLoaded = state.loaded;
},

getCommunityTimestampMillis: function(value) {
    if (!value) return 0;
    if (typeof value.toMillis === 'function') return value.toMillis();
    if (typeof value.seconds === 'number') return value.seconds * 1000;
    if (value instanceof Date) return value.getTime();
    const parsed = new Date(value).getTime();
    return Number.isFinite(parsed) ? parsed : 0;
},

getCommunityModeForPost: function(post) {
    const activityMillis = this.getCommunityTimestampMillis(
        post?.lastActivityAt || post?.createdAt
    );
    return activityMillis >= this.getCommunityCutoff().getTime()
        ? 'recent'
        : 'history';
},

sortCommunityPostsByActivity: function(posts) {
    return [...posts].sort((a, b) => {
        const activityDifference =
            this.getCommunityTimestampMillis(b.lastActivityAt || b.createdAt) -
            this.getCommunityTimestampMillis(a.lastActivityAt || a.createdAt);

        return activityDifference || String(b.id || '').localeCompare(String(a.id || ''));
    });
},

async getCommunityPosts(options = {}) {
    try {
        const pageSize = options.pageSize || this.communityPageSize || 20;
        const mode = options.mode === 'history' ? 'history' : 'recent';
        const cutoff = this.getCommunityCutoff();
        const constraints = [
            where("lastActivityAt", mode === 'history' ? "<" : ">=", cutoff),
            orderBy("lastActivityAt", "desc")
        ];

        if (options.startAfterDoc) {
            constraints.push(startAfter(options.startAfterDoc));
        }

        constraints.push(limit(pageSize));

        const q = query(collection(db, "communityPosts"), ...constraints);
        const snapshot = await getDocs(q);
        const posts = snapshot.docs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data()
        }));

        return {
            posts,
            lastVisible: snapshot.docs[snapshot.docs.length - 1] || null,
            hasMore: snapshot.docs.length === pageSize
        };
    } catch (error) {
        console.error("Error cargando posts:", error);
        const firebaseUnavailable = !window.firebaseDb ||
            !window.firebaseFns?.getDocs ||
            String(error?.message || '').includes('Firebase no disponible');

        return {
            posts: [],
            lastVisible: null,
            hasMore: false,
            firebaseUnavailable
        };
    }
},

// ========================================
// MÉTODOS OPTIMIZADOS PARA COMUNIDAD
// ========================================

// Método con caché para posts
getCommunityPostsCached: async function(options = {}) {
    const CACHE_DURATION = 30000; // 30 segundos de caché
    const now = Date.now();
    const mode = options.mode === 'history' ? 'history' : this.communityMode;
    const state = this.getCommunityFeedState(mode);

    if (!this.currentUser?.uid) {
        throw new Error('Auth no disponible: falta currentUser.uid');
    }
    
    if (!options.forceRefresh &&
        state.loaded &&
        state.posts &&
        (
            (now - state.timestamp) < CACHE_DURATION ||
            state.posts.length > this.communityPageSize
        )) {
        console.log('[Community] Usando caché de posts');
        this.syncCommunityLegacyState();
        return state.posts;
    }
    
    console.log('[Community] Cargando primera página desde Firestore');
    const page = await this.getCommunityPosts({
        pageSize: this.communityPageSize,
        mode
    });

    if (page.firebaseUnavailable) {
        state.loaded = false;
        this.syncCommunityLegacyState();
        throw new Error('Firebase no disponible para cargar Comunidad');
    }

    state.posts = page.posts;
    state.lastVisible = page.lastVisible;
    state.hasMore = page.hasMore;
    state.loaded = true;
    state.timestamp = now;
    this.syncCommunityLegacyState();
    return state.posts;
},

getCommunityDiscoveryPosts: async function(options = {}) {
    const filter = this.setCommunityDiscoveryFilter(options.filter || this.communityDiscoveryFilter);
    const state = this.getCommunityDiscoveryState(filter);
    const isLoadMore = options.loadMore === true;
    const pageSize = options.pageSize || this.communityPageSize || 20;

    const range = getCommunityDiscoveryRange(filter);
    const currentRangeKey = filter === 'all'
        ? 'all'
        : `${filter}_${range.start ? range.start.getTime() : 0}`;

    // Invalidar caché local si cambió la frontera del día/semana (ej. aplicación abierta tras medianoche)
    if (!isLoadMore && state.loaded && state.rangeKey && state.rangeKey !== currentRangeKey) {
        state.posts = [];
        state.lastVisible = null;
        state.hasMore = true;
        state.loaded = false;
        state.rangeKey = null;
    }

    if (!isLoadMore && !options.forceRefresh && state.loaded && !state.error && state.rangeKey === currentRangeKey) {
        return {
            success: true,
            posts: state.posts,
            hasMore: state.hasMore,
            loaded: true,
            offline: false,
            empty: state.posts.length === 0
        };
    }

    if (isLoadMore) {
        if (state.loading || !state.hasMore) {
            return {
                success: true,
                posts: state.posts,
                hasMore: state.hasMore,
                loaded: state.loaded,
                offline: false,
                empty: state.posts.length === 0
            };
        }
    }

    state.loading = true;
    state.error = null;

    try {
        if (!navigator.onLine) {
            state.loading = false;
            if (state.loaded && state.posts.length > 0) {
                return {
                    success: true,
                    posts: state.posts,
                    hasMore: state.hasMore,
                    loaded: true,
                    offline: true,
                    empty: false
                };
            }
            return {
                success: false,
                code: 'offline',
                message: 'Necesitas conexión a internet para explorar Comunidad.',
                posts: [],
                hasMore: false,
                loaded: false,
                offline: true,
                empty: false
            };
        }

        const db = window.firebaseDb;
        const fns = window.firebaseFns;
        if (!db || !fns?.query || !fns?.collection) {
            state.loading = false;
            return {
                success: false,
                code: 'firebase-unavailable',
                message: 'Firebase no está disponible',
                posts: state.posts,
                hasMore: false,
                loaded: false,
                offline: false,
                empty: false
            };
        }

        let q;
        if (filter === 'all') {
            const mode = options.mode === 'history' ? 'history' : 'recent';
            const cutoff = this.getCommunityCutoff();
            const constraints = [
                fns.where("lastActivityAt", mode === 'history' ? "<" : ">=", cutoff),
                fns.orderBy("lastActivityAt", "desc")
            ];

            if (isLoadMore && state.lastVisible) {
                constraints.push(fns.startAfter(state.lastVisible));
            }

            constraints.push(fns.limit(pageSize));
            q = fns.query(fns.collection(db, "communityPosts"), ...constraints);
        } else {
            const Timestamp = fns.Timestamp || window.firebaseFns?.Timestamp;
            const toTimestamp = (date) => (Timestamp?.fromDate ? Timestamp.fromDate(date) : date);

            const constraints = [
                fns.where("createdAt", ">=", toTimestamp(range.start)),
                fns.where("createdAt", "<", toTimestamp(range.endExclusive)),
                fns.orderBy("createdAt", "desc")
            ];

            if (isLoadMore && state.lastVisible) {
                constraints.push(fns.startAfter(state.lastVisible));
            }

            constraints.push(fns.limit(pageSize));
            q = fns.query(fns.collection(db, "communityPosts"), ...constraints);
        }

        const snapshot = await fns.getDocs(q);
        const fetchedPosts = snapshot.docs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data()
        }));

        const lastDoc = snapshot.docs[snapshot.docs.length - 1] || null;
        const hasMore = snapshot.docs.length === pageSize;

        if (isLoadMore) {
            const existingIds = new Set(state.posts.map(p => p.id));
            const uniqueNewPosts = fetchedPosts.filter(p => !existingIds.has(p.id));
            state.posts = [...state.posts, ...uniqueNewPosts];
        } else {
            state.posts = fetchedPosts;
        }

        state.lastVisible = lastDoc;
        state.hasMore = hasMore;
        state.loaded = true;
        state.loading = false;
        state.rangeKey = currentRangeKey;
        state.error = null;

        return {
            success: true,
            posts: state.posts,
            hasMore: state.hasMore,
            loaded: true,
            offline: false,
            empty: state.posts.length === 0
        };
    } catch (error) {
        console.error(`[CommunityDiscovery] Error cargando filtro ${filter}:`, error);
        state.loading = false;
        state.error = error;

        return {
            success: false,
            code: 'error',
            message: error?.message || 'Error cargando publicaciones',
            posts: state.posts,
            hasMore: false,
            loaded: state.loaded,
            offline: !navigator.onLine,
            empty: false
        };
    }
},

getCommunityEcosPosts: async function(passageFilter, options = {}) {
    if (!passageFilter || (!passageFilter.date && !passageFilter.reference)) {
        return [];
    }

    if (!this.communityEcosFeedState) {
        this.communityEcosFeedState = {
            posts: [],
            lastVisible: null,
            hasMore: false,
            loadingMore: false,
            loaded: false,
            key: null,
            error: null
        };
    }

    const filterKey = `${passageFilter.date || ''}_${passageFilter.reference || ''}`;
    const state = this.communityEcosFeedState;
    const isLoadMore = options.loadMore === true;
    const pageSize = options.pageSize || 20;

    if (!isLoadMore && !options.forceRefresh && state.loaded && state.key === filterKey && !state.error) {
        return state.posts;
    }

    if (!isLoadMore) {
        state.key = filterKey;
        state.posts = [];
        state.lastVisible = null;
        state.hasMore = true;
        state.loaded = false;
        state.error = null;
    } else {
        if (state.loadingMore || !state.hasMore) {
            return state.posts;
        }
        state.loadingMore = true;
    }

    try {
        const filterDate = passageFilter.date;
        const filterRef = passageFilter.reference;
        let attempts = 0;
        const maxAttempts = isLoadMore ? 1 : 5;

        while (state.hasMore && attempts < maxAttempts) {
            attempts++;
            let fetchedPosts = [];
            let rawLastDoc = null;
            let rawHasMore = false;

            if (filterDate && window.firebaseDb && window.firebaseFns?.query) {
                const constraints = [
                    where("date", "==", filterDate),
                    orderBy("lastActivityAt", "desc")
                ];
                if (state.lastVisible) {
                    constraints.push(startAfter(state.lastVisible));
                }
                constraints.push(limit(pageSize));

                const qDate = query(collection(db, "communityPosts"), ...constraints);
                const snapDate = await getDocs(qDate);

                snapDate.docs.forEach(docSnap => {
                    fetchedPosts.push({ id: docSnap.id, ...docSnap.data() });
                });
                rawLastDoc = snapDate.docs[snapDate.docs.length - 1] || null;
                rawHasMore = snapDate.docs.length === pageSize;
            }

            state.lastVisible = rawLastDoc || state.lastVisible;
            state.hasMore = rawHasMore;

            // Policy A matching: Must have exact reading date. If reference is present, must be compatible.
            const matchedFetched = fetchedPosts.filter(p => {
                if (!p.date || p.date !== filterDate) return false;
                if (filterRef && p.reference) {
                    return this.passagesOverlap(filterRef, p.reference) || p.reference === filterRef;
                }
                return true;
            });

            if (matchedFetched.length > 0) {
                const existingIds = new Set(state.posts.map(p => p.id));
                const newPosts = matchedFetched.filter(p => !existingIds.has(p.id));
                state.posts = [...state.posts, ...newPosts];
                break;
            }
        }

        state.loaded = true;
        state.error = null;
        return state.posts;
    } catch (err) {
        console.error('[Community] Error consultando Ecos en Firestore:', err);
        state.error = err;
        state.loaded = true;
        return state.posts;
    } finally {
        state.loadingMore = false;
    }
},

loadMoreCommunityPosts: async function() {
    const filter = this.getCommunityDiscoveryFilter();
    const state = this.getCommunityDiscoveryState(filter);

    if (state.loading || !state.hasMore) {
        return state.posts;
    }

    try {
        const result = await this.getCommunityDiscoveryPosts({
            filter,
            loadMore: true,
            mode: this.communityMode
        });
        return result?.posts || state.posts;
    } catch (error) {
        console.error('[Community] Error cargando más posts:', error);
        return state.posts;
    }
},

getCommunityPostIdBatches: function(posts, batchSize = 10) {
    const ids = [...new Set(
        (posts || [])
            .map(post => post?.id)
            .filter(Boolean)
    )];
    const batches = [];

    for (let index = 0; index < ids.length; index += batchSize) {
        batches.push(ids.slice(index, index + batchSize));
    }

    return batches;
},

// Invalidar caché (llamar después de publicar/eliminar)
invalidateCommunityCache: function(mode = null) {
    const states = this.ensureCommunityFeedStates();
    const modes = mode ? [mode === 'history' ? 'history' : 'recent'] : ['recent', 'history'];

    modes.forEach(targetMode => {
        states[targetMode] = {
            posts: [],
            lastVisible: null,
            hasMore: true,
            loadingMore: false,
            loaded: false,
            timestamp: 0
        };
    });

    if (this.communityDiscoveryStates) {
        ['today', 'yesterday', 'week', 'all'].forEach(f => {
            this.communityDiscoveryStates[f] = {
                posts: [],
                lastVisible: null,
                hasMore: true,
                loading: false,
                loaded: false,
                scrollY: 0,
                rangeKey: null,
                error: null
            };
        });
    }

    this.communityEcosCache = {};
    this.syncCommunityLegacyState();
    console.log('[Community] Caché invalidada');
},

// Guardar posición de scroll
saveCommunityScrollPosition: function() {
    this.communityScrollTop = window.scrollY || window.pageYOffset || 0;
},

// Restaurar posición de scroll
restoreCommunityScrollPosition: function() {
    if (this.communityScrollTop && this.communityScrollTop > 0) {
        setTimeout(() => {
            window.scrollTo(0, this.communityScrollTop);
            console.log('[Community] Scroll restaurado a:', this.communityScrollTop);
        }, 100);
    }
},

captureCommunityViewportAnchor: function() {
    const cards = [...document.querySelectorAll('.community-card[data-post-id]')];
    const anchor = cards.find(card => card.getBoundingClientRect().bottom > 0);

    if (!anchor) {
        return {
            postId: null,
            top: 0,
            scrollY: window.scrollY || window.pageYOffset || 0
        };
    }

    return {
        postId: anchor.dataset.postId || null,
        top: anchor.getBoundingClientRect().top,
        scrollY: window.scrollY || window.pageYOffset || 0
    };
},

restoreCommunityViewportAnchor: function(anchor) {
    if (!anchor) return;

    requestAnimationFrame(() => {
        const element = anchor.postId
            ? document.querySelector(`.community-card[data-post-id="${CSS.escape(anchor.postId)}"]`)
            : null;

        if (!element) {
            window.scrollTo(0, anchor.scrollY || 0);
            return;
        }

        const difference = element.getBoundingClientRect().top - anchor.top;
        window.scrollBy(0, difference);
    });
},

renderCommunityInteractiveReferenceHtml: function(reference) {
    const rawRef = String(reference || '').trim();
    if (!rawRef) return '';

    return `
        <button
            type="button"
            class="community-reference-btn"
            data-action="open-community-bible-reference"
            data-reference="${this.escapeHtml(rawRef)}"
            aria-label="Abrir ${this.escapeHtml(rawRef)} en la Biblia"
            title="Abrir ${this.escapeHtml(rawRef)} en la Biblia"
        >
            <span>${this.escapeHtml(rawRef)}</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="community-ref-icon" aria-hidden="true">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                <polyline points="15 3 21 3 21 9"></polyline>
                <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
        </button>
    `;
},

openCommunityBibleReference: function(reference) {
    const rawRef = String(reference || '').trim();
    if (!rawRef) return;

    const parsed = this.parseBibleReferenceQuery(rawRef);
    if (!parsed || !parsed.bookId || !parsed.chapter) {
        console.warn('[Community] Referencia bíblica no reconocida:', reference);
        this.showToast('No se pudo encontrar el pasaje en la Biblia', 'info');
        return;
    }

    this.saveCommunityScrollPosition();
    this.navigateToVerse(parsed.bookId, parsed.chapter, parsed.verse, parsed.endVerse, RVR1960_VERSION_ID);
},

focusCommunityTarget: function(postId, replyId = null, highlight = false) {
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            const selector = replyId
                ? `.community-reply-item[data-reply-id="${CSS.escape(replyId)}"]`
                : `.community-card[data-post-id="${CSS.escape(postId)}"]`;
            const target = document.querySelector(selector);
            const card = document.querySelector(
                `.community-card[data-post-id="${CSS.escape(postId)}"]`
            );

            if (!target) return;

            target.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });

            if (highlight && card) {
                card.classList.add('is-notification-highlight');
                window.setTimeout(() => {
                    card.classList.remove('is-notification-highlight');
                }, 4200);
            }
        });
    });
},

prepareCommunityTargetPost: async function(postId) {
    if (!postId) return null;

    const snapshot = await getDoc(doc(db, 'communityPosts', postId));
    if (!snapshot.exists()) return null;

    const post = {
        id: snapshot.id,
        ...snapshot.data()
    };
    const mode = this.getCommunityModeForPost(post);
    this.communityMode = mode;
    const state = this.getCommunityFeedState(mode);

    if (!state.posts.some(item => item.id === post.id)) {
        state.posts = this.sortCommunityPostsByActivity([post, ...state.posts]);
    }

    this.syncCommunityLegacyState();
    return post;
},

promoteCommunityPostAfterReply: function(postId) {
    const states = this.ensureCommunityFeedStates();
    const sourcePost = [...states.recent.posts, ...states.history.posts]
        .find(post => post.id === postId);

    if (!sourcePost) return;

    const promotedPost = {
        ...sourcePost,
        lastActivityAt: this.communityServerNow || sourcePost.lastActivityAt
    };

    states.history.posts = states.history.posts.filter(post => post.id !== postId);

    if (states.recent.loaded) {
        states.recent.posts = this.sortCommunityPostsByActivity([
            promotedPost,
            ...states.recent.posts.filter(post => post.id !== postId)
        ]);
        states.recent.timestamp = Date.now();
        this.communityMode = 'recent';
    } else {
        states.history.posts = this.sortCommunityPostsByActivity([
            sourcePost,
            ...states.history.posts
        ]);
        this.communityMode = 'history';
    }

    this.syncCommunityLegacyState();
},

async addCommunityPost(post) {
    try {
        if (!navigator.onLine) {
            return {
                success: false,
                code: 'offline',
                message: 'Necesitas conexión a internet para publicar en Comunidad.'
            };
        }

        const validation = Sanitizer.validateText(post.text);
        if (!validation.valid) {
            this.showToast(validation.message);
            return {
                success: false,
                code: 'validation-failed',
                message: validation.message
            };
        }

        if (this.moderation && !(await this.moderation.ensureTerms())) return { success: false, message: 'Acepta las normas para publicar.' };
        const callable = await this.getCommunityIdentityCallable('createCommunityPost');
        const postPayload = {
            reference: Sanitizer.sanitizeReference(post.reference),
            text: Sanitizer.sanitizeText(post.text),
            date: post.date,
            isAnonymous: post.isAnonymous === true,
            termsVersion: this.moderation?.termsVersion
        };
        if (post.intent === 'dailyQuestionResponse') {
            postPayload.intent = 'dailyQuestionResponse';
        }
        const response = await callable(postPayload);
        const createdPost = response?.data || {};

        return createdPost.success && createdPost.id
            ? { success: true, id: createdPost.id }
            : { success: false, code: 'function-failed', message: 'No se pudo compartir lo que Dios te habló' };
    } catch (error) {
        const errorDetails = {
            name: error?.name || null,
            code: error?.code || null,
            message: error?.message || String(error),
            stack: error?.stack || null,
            platform: window.Capacitor?.getPlatform?.() || 'web',
            hasUser: Boolean(this.currentUser?.uid),
            postFields: Object.keys(post || {})
        };

        console.error('[Community] Error creando communityPosts:', errorDetails, error);
        if (String(errorDetails.message || '').includes('COMMUNITY_PROFILE_REQUIRED')) {
            await this.openCommunityIdentityModal();
        }
        return {
            success: false,
            code: errorDetails.code,
            message: String(errorDetails.message || '').includes('COMMUNITY_PROFILE_REQUIRED')
                ? 'Crea tu Distintivo para publicar con tu nombre'
                : errorDetails.message
        };
    }
},

async deleteCommunityPost(postId) {
    try {
        if (!navigator.onLine) {
            this.showToast('Necesitas conexión a internet para eliminar contenido.');
            return false;
        }

        const callable = await this.getCommunityIdentityCallable('deleteCommunityPost');
        await callable({ postId });

        return true;
    } catch (error) {
        console.error("Error eliminando post:", error);
        return false;
    }
},

getCommunityPrayerState: function() {
    if (!this.communityPrayerState) {
        this.communityPrayerState = {
            posts: [],
            lastVisible: null,
            hasMore: true,
            loading: false,
            loaded: false,
            error: null,
            mode: 'all'
        };
    }
    return this.communityPrayerState;
},

resetCommunityPrayerState: function() {
    this.communityPrayerState = {
        posts: [],
        lastVisible: null,
        hasMore: true,
        loading: false,
        loaded: false,
        error: null,
        mode: 'all'
    };
    this.prayerOwnershipMap = {};
},

getCommunityPrayerPostsCached: async function(options = {}) {
    const state = this.getCommunityPrayerState();
    const forceRefresh = options.forceRefresh === true;

    if (state.loaded && !forceRefresh) {
        return state.posts;
    }

    if (state.loading) {
        return state.posts;
    }

    state.loading = true;
    state.error = null;

    try {
        const pageSize = 20;
        const q = query(
            collection(db, "communityPrayerRequests"),
            where("status", "==", "active"),
            orderBy("createdAt", "desc"),
            limit(pageSize)
        );

        const snapshot = await getDocs(q);
        const rawDocs = snapshot.docs;
        const fetched = rawDocs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data()
        }));

        state.posts = fetched;
        state.lastVisible = rawDocs.length > 0 ? rawDocs[rawDocs.length - 1] : null;
        state.hasMore = rawDocs.length >= pageSize;
        state.loaded = true;
        state.loading = false;

        return state.posts;
    } catch (error) {
        console.error('[CommunityPrayer] Error consultando peticiones:', error);
        state.loading = false;
        state.error = error;
        if (!state.loaded) {
            state.posts = [];
        }
        throw error;
    }
},

loadMoreCommunityPrayerPosts: async function() {
    const state = this.getCommunityPrayerState();
    if (state.loading || !state.hasMore || !state.lastVisible) {
        return state.posts;
    }

    state.loading = true;

    try {
        const pageSize = 20;
        const q = query(
            collection(db, "communityPrayerRequests"),
            where("status", "==", "active"),
            orderBy("createdAt", "desc"),
            startAfter(state.lastVisible),
            limit(pageSize)
        );

        const snapshot = await getDocs(q);
        const rawDocs = snapshot.docs;
        const newPosts = rawDocs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data()
        }));

        const existingIds = new Set(state.posts.map(p => p.id));
        const filteredNew = newPosts.filter(p => !existingIds.has(p.id));

        state.posts = [...state.posts, ...filteredNew];
        state.lastVisible = rawDocs.length > 0 ? rawDocs[rawDocs.length - 1] : state.lastVisible;
        state.hasMore = rawDocs.length >= pageSize;
        state.loading = false;

        return state.posts;
    } catch (error) {
        console.error('[CommunityPrayer] Error cargando más peticiones:', error);
        state.loading = false;
        throw error;
    }
},

loadCommunityPrayerOwnership: async function(prayers = []) {
    const uid = this.currentUser?.uid;
    if (!this.currentUser?.uid || !Array.isArray(prayers) || prayers.length === 0) {
        this.prayerOwnershipMap = this.prayerOwnershipMap || {};
        return this.prayerOwnershipMap;
    }

    this.prayerOwnershipMap = this.prayerOwnershipMap || {};
    const missingIds = prayers.map(p => p.id).filter(id => typeof this.prayerOwnershipMap[id] !== 'boolean');

    if (missingIds.length === 0) {
        return this.prayerOwnershipMap;
    }

    try {
        const callable = await this.getCommunityIdentityCallable('getPrayerOwnership');
        for (let index = 0; index < missingIds.length; index += 50) {
            const res = await callable({ requestIds: missingIds.slice(index, index + 50) });
            if (this.currentUser?.uid !== uid) return this.prayerOwnershipMap;
            Object.assign(this.prayerOwnershipMap, res?.data?.requests || {});
        }
        return this.prayerOwnershipMap;
    } catch (error) {
        console.error('[CommunityPrayer] Error resolviendo ownership:', error);
        return this.prayerOwnershipMap;
    }
},

loadCommunityPrayerCommitments: async function(prayers = []) {
    const uid = this.currentUser?.uid;
    if (!this.currentUser?.uid || !Array.isArray(prayers) || prayers.length === 0) {
        this.prayerCommitmentMap = this.prayerCommitmentMap || {};
        return this.prayerCommitmentMap;
    }

    this.prayerCommitmentMap = this.prayerCommitmentMap || {};
    const missingIds = prayers.map(p => p.id).filter(id => typeof this.prayerCommitmentMap[id] !== 'boolean');

    if (missingIds.length === 0) {
        return this.prayerCommitmentMap;
    }

    try {
        const callable = await this.getCommunityIdentityCallable('getPrayerCommitmentStatus');
        for (let index = 0; index < missingIds.length; index += 50) {
            const res = await callable({ requestIds: missingIds.slice(index, index + 50) });
            if (this.currentUser?.uid !== uid) return this.prayerCommitmentMap;
            Object.assign(this.prayerCommitmentMap, res?.data?.commitments || {});
        }
        return this.prayerCommitmentMap;
    } catch (error) {
        console.error('[CommunityPrayer] Error cargando compromisos de oración:', error);
        return this.prayerCommitmentMap;
    }
},

formatPrayerCountText: function(count) {
    if (!count || count <= 0) return '';
    if (count === 1) return '1 persona está orando';
    return `${count} personas están orando`;
},

formatAnsweredPrayerCountText: function(count) {
    if (!count || count <= 0) return '';
    if (count === 1) return '1 persona oró';
    return `${count} personas oraron`;
},

togglePrayerCommitment: async function(requestId) {
    if (!requestId) return;

    if (!this.currentUser?.uid) {
        this.showToast('Debes iniciar sesión para indicar que estás orando.');
        return;
    }

    if (!navigator.onLine) {
        this.showToast('Necesitas conexión a internet para indicar que estás orando.');
        return;
    }

    this.prayerCommitmentPendingIds = this.prayerCommitmentPendingIds || new Set();
    if (this.prayerCommitmentPendingIds.has(requestId)) {
        return; // Prevent duplicate rapid taps
    }

    const pendingIds = this.prayerCommitmentPendingIds;
    pendingIds.add(requestId);
    this.prayerCommitmentMap = this.prayerCommitmentMap || {};
    const isCurrentlyActive = this.prayerCommitmentMap[requestId] === true;

    // Optimistic local state update across all views
    const state = this.getCommunityPrayerState();
    const uid = this.currentUser.uid;
    const prayer = [...(state.posts || []), ...Object.values(this.communityPersonalPrayerStates || {}).flatMap(item => item.posts)].find(p => p.id === requestId);
    const prevCount = prayer ? (prayer.prayingCount || 0) : 0;
    const nextActive = !isCurrentlyActive;
    const nextCount = nextActive ? prevCount + 1 : Math.max(0, prevCount - 1);

    this.updatePrayerRequestLocalState(requestId, nextActive, nextCount);
    this.updatePrayerCardPendingUi(requestId, true);

    try {
        const callable = await this.getCommunityIdentityCallable('togglePrayerCommitment');
        const res = await callable({ requestId });
        if (this.currentUser?.uid !== uid) return;

        if (res?.data?.success) {
            const serverActive = res.data.active === true;
            const serverCount = typeof res.data.prayingCount === 'number' ? res.data.prayingCount : nextCount;

            this.updatePrayerRequestLocalState(requestId, serverActive, serverCount);
        } else {
            throw new Error('Toggle returned unsuccessful');
        }
    } catch (error) {
        if (this.currentUser?.uid !== uid) return;
        console.error('[CommunityPrayer] Error en toggle de compromiso:', error);
        // Rollback global state across all views
        this.updatePrayerRequestLocalState(requestId, isCurrentlyActive, prevCount);
        this.showToast('No se pudo actualizar. Inténtalo nuevamente.');
    } finally {
        pendingIds.delete(requestId);
        if (this.currentUser?.uid === uid) this.updatePrayerCardPendingUi(requestId, false);
    }
},

updatePrayerRequestLocalState: function(requestId, active, count) {
    this.prayerCommitmentMap = this.prayerCommitmentMap || {};
    this.prayerCommitmentMap[requestId] = active;

    // Update in prayer state posts array
    const state = this.getCommunityPrayerState();
    for (const cache of [state, ...Object.values(this.communityPersonalPrayerStates || {})]) {
        const prayer = cache.posts?.find(item => item.id === requestId);
        if (prayer) prayer.prayingCount = count;
    }

    this.updatePrayerCardCommitmentUi(requestId, active, count);
},

updatePrayerCardPendingUi: function(requestId, isPending) {
    const cardElements = document.querySelectorAll(`[data-request-id="${requestId}"]`);
    cardElements.forEach(cardEl => {
        const btnEl = cardEl.querySelector('[data-action="toggle-prayer-commitment"]');
        if (btnEl) {
            btnEl.disabled = isPending;
            btnEl.setAttribute('aria-busy', isPending ? 'true' : 'false');
        }
    });
},

updatePrayerCardCommitmentUi: function(requestId, active, count) {
    const cardElements = document.querySelectorAll(`[data-request-id="${requestId}"]`);
    if (!cardElements || cardElements.length === 0) return;

    cardElements.forEach(cardEl => {
        const btnEl = cardEl.querySelector('[data-action="toggle-prayer-commitment"]');
        if (btnEl) {
            btnEl.setAttribute('aria-pressed', active ? 'true' : 'false');
            btnEl.setAttribute('aria-label', active ? 'Estás orando por esta petición' : 'Indicar que estás orando por esta petición');
            btnEl.classList.toggle('is-active', active);
            const labelEl = btnEl.querySelector('.community-prayer-btn-label');
            if (labelEl) {
                labelEl.textContent = active ? 'Orando' : 'Estoy orando';
            }
        }

        const countEl = cardEl.querySelector('.community-prayer-count');
        if (countEl) {
            if (count > 0) {
                countEl.textContent = this.formatPrayerCountText(count);
                countEl.style.display = 'inline-flex';
            } else {
                countEl.textContent = '';
                countEl.style.display = 'none';
            }
        } else if (count > 0) {
            const barEl = cardEl.querySelector('.prayer-commitment-bar');
            if (barEl) {
                const newCountSpan = document.createElement('span');
                newCountSpan.className = 'community-prayer-count';
                newCountSpan.textContent = this.formatPrayerCountText(count);
                barEl.appendChild(newCountSpan);
            }
        }
    });
},

addCommunityPrayerPost: async function(prayerData) {
    try {
        if (!navigator.onLine) {
            return {
                success: false,
                code: 'offline',
                message: 'Necesitas conexión a internet para pedir oración.'
            };
        }

        const validation = Sanitizer.validateText(prayerData.text);
        if (!validation.valid) {
            this.showToast(validation.message);
            return {
                success: false,
                code: 'validation-failed',
                message: validation.message
            };
        }

        if (this.moderation && !(await this.moderation.ensureTerms())) return { success: false, message: 'Acepta las normas para publicar.' };
        const callable = await this.getCommunityIdentityCallable('createPrayerRequest');
        const response = await callable({
            text: Sanitizer.sanitizeText(prayerData.text, 800),
            isAnonymous: prayerData.isAnonymous === true,
            termsVersion: this.moderation?.termsVersion
        });
        const created = response?.data || {};

        if (created.success && created.id) {
            this.clearCommunityPrayerDraft();
            this.resetCommunityPrayerState();
            this.communityPersonalPrayerStates = {};
            return { success: true, id: created.id };
        }

        return {
            success: false,
            code: 'function-failed',
            message: 'No se pudo publicar tu petición de oración'
        };
    } catch (error) {
        const errorDetails = {
            name: error?.name || null,
            code: error?.code || null,
            message: error?.message || String(error)
        };

        console.error('[CommunityPrayer] Error en createPrayerRequest:', errorDetails);
        if (String(errorDetails.message || '').includes('COMMUNITY_PROFILE_REQUIRED')) {
            await this.openCommunityIdentityModal();
        }
        return {
            success: false,
            code: errorDetails.code,
            message: String(errorDetails.message || '').includes('COMMUNITY_PROFILE_REQUIRED')
                ? 'Crea tu Distintivo para pedir oración con tu nombre'
                : errorDetails.message
        };
    }
},

deleteCommunityPrayerPost: async function(requestId) {
    try {
        if (!navigator.onLine) {
            this.showToast('Necesitas conexión a internet para eliminar tu petición.');
            return false;
        }

        const callable = await this.getCommunityIdentityCallable('deletePrayerRequest');
        await callable({ requestId });
        this.communityPersonalPrayerStates = {};

        if (this.communityPrayerState?.posts) {
            this.communityPrayerState.posts = this.communityPrayerState.posts.filter(p => p.id !== requestId);
        }
        if (this.prayerOwnershipMap) {
            delete this.prayerOwnershipMap[requestId];
        }

        this.showToast('Petición de oración eliminada.');
        return true;
    } catch (error) {
        console.error('[CommunityPrayer] Error eliminando petición:', error);
        this.showToast('No se pudo eliminar la petición de oración.');
        return false;
    }
},

markCommunityPrayerAnswered: async function(requestId, answeredText) {
    try {
        if (!navigator.onLine) {
            this.showToast('Necesitas conexión a internet para actualizar la petición.');
            return false;
        }

        const callable = await this.getCommunityIdentityCallable('markPrayerRequestAnswered');
        await callable({
            requestId,
            answeredText: answeredText ? Sanitizer.sanitizeText(answeredText, 400) : null
        });
        this.communityPersonalPrayerStates = {};
        this.resetCommunityPrayerTestimonyState();

        if (this.communityPrayerState?.posts) {
            this.communityPrayerState.posts = this.communityPrayerState.posts.filter(p => p.id !== requestId);
        }

        this.showToast('¡Gloria a Dios! Petición marcada como respondida.');
        return true;
    } catch (error) {
        console.error('[CommunityPrayer] Error en markPrayerRequestAnswered:', error);
        this.showToast('No se pudo actualizar la petición.');
        return false;
    }
},

loadCommunityPrayerDraftState: function() {
    try {
        const raw = localStorage.getItem('su_voz_community_prayer_draft');
        if (!raw) return { text: '', isAnonymous: false };
        const parsed = JSON.parse(raw);
        return {
            text: typeof parsed.text === 'string' ? parsed.text : '',
            isAnonymous: Boolean(parsed.isAnonymous)
        };
    } catch (e) {
        return { text: '', isAnonymous: false };
    }
},

saveCommunityPrayerDraftState: function(draft) {
    try {
        localStorage.setItem('su_voz_community_prayer_draft', JSON.stringify({
            text: draft.text || '',
            isAnonymous: Boolean(draft.isAnonymous),
            updatedAt: Date.now()
        }));
    } catch (e) {}
},

clearCommunityPrayerDraft: function() {
    try {
        localStorage.removeItem('su_voz_community_prayer_draft');
    } catch (e) {}
},

getAnonymousPrayerAvatarUri: function() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><circle cx="50" cy="50" r="50" fill="#1C3047"/><circle cx="50" cy="50" r="46" fill="none" stroke="#C7AD78" stroke-width="2" opacity="0.6"/><path d="M50 25 C55 35, 65 40, 65 52 C65 62, 58 68, 50 68 C42 68, 35 62, 35 52 C35 40, 45 35, 50 25 Z" fill="#C7AD78" opacity="0.85"/><path d="M50 72 L50 82" stroke="#C7AD78" stroke-width="3" stroke-linecap="round"/></svg>`;
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
},

renderCommunityPrayerComposerCardHtml: function() {
    const identityState = this.communityIdentityProfile || (this.currentUser?.uid ? this.userProfilesCache?.[this.currentUser.uid] : null);
    const userDisplayName = identityState?.displayName || 'Hermano(a)';
    const avatarUri = (typeof AvatarGenerator !== 'undefined' && userDisplayName)
        ? AvatarGenerator.generate(this.currentUser?.uid || 'user', userDisplayName, {
            avatarId: identityState?.avatarId,
            colorId: identityState?.colorId
        })
        : '';

    return `
        <div class="community-composer-card community-prayer-composer-card" role="region" aria-label="Pedir oración">
            <div class="community-composer-layout">
                ${userDisplayName ? `
                    <div class="community-composer-identity">
                        <span class="community-composer-identity-avatar" style="background-image: url('${avatarUri}');" aria-hidden="true"></span>
                        <span class="community-composer-identity-name">${this.escapeHtml(userDisplayName)}</span>
                    </div>
                ` : ''}
                <div class="community-composer-question">¿Necesitas oración hoy?</div>
                <div class="community-composer-bottom-row">
                    <div class="community-composer-subtitle">Comparte tu petición para que la comunidad te acompañe en fe.</div>
                    <button class="community-composer-btn community-prayer-btn" type="button" data-action="open-community-prayer-form" aria-label="Pedir oración">
                        ${readingIcon('heart')}
                        <span>Pedir oración</span>
                    </button>
                </div>
            </div>
        </div>
    `;
},

renderCommunityPrayerFormCardHtml: function(options = {}) {
    const draftState = this.loadCommunityPrayerDraftState();
    const draftText = draftState.text || '';

    return `
        <div class="community-form-card community-prayer-form-card" role="region" aria-label="Editor de petición de oración">
            <div class="community-form-title">Pedir oración</div>
            <div class="community-form-subtitle">Comparte tu petición para que la comunidad pueda acompañarte en oración.</div>

            <div class="community-privacy-notice" role="note">
                💬 <strong>Consejo de fraternidad:</strong> Evita compartir apellidos, teléfonos, direcciones u otros datos personales tuyos o de terceros.
            </div>

            <div class="community-editor-wrapper">
                <textarea
                    class="community-textarea community-prayer-textarea"
                    id="community-prayer-text"
                    aria-label="Escribe tu petición de oración"
                    placeholder="¿Por qué te gustaría que oráramos?…"
                    maxlength="800"
                    rows="4"
                >${this.escapeHtml(draftText)}</textarea>

                <div class="community-editor-meta">
                    <div class="community-char-counter" id="community-prayer-char-counter">${draftText.length} / 800</div>
                </div>
            </div>

            <div class="community-form-identity-section">
                <div class="community-form-group community-check-group">
                    <label class="community-check-label" for="community-prayer-anonymous">
                        <input
                            type="checkbox"
                            id="community-prayer-anonymous"
                            ${draftState.isAnonymous ? 'checked' : ''}
                        >
                        <span class="community-toggle-switch" aria-hidden="true">
                            <span class="community-toggle-knob"></span>
                        </span>
                        <span class="community-check-text">Publicar como Anónimo</span>
                    </label>
                </div>
            </div>

            <div class="community-form-actions">
                ${draftText.length > 0 ? `
                    <button class="community-discard-draft" type="button" data-action="discard-community-prayer-draft">
                        Descartar borrador
                    </button>
                ` : ''}
                <button class="btn-secondary community-cancel-btn" type="button" data-action="cancel-community-prayer-form">
                    Cerrar
                </button>
                <button class="btn-primary community-submit-btn" type="button" data-action="publish-community-prayer">
                    Publicar petición
                </button>
            </div>
        </div>
    `;
},

renderCommunityPrayerCardHtml: function(prayer) {
    const isAnonymous = prayer.isAnonymous === true;
    const authorSnapshot = prayer.authorSnapshot || {};
    const authorName = isAnonymous ? 'Anónimo' : (prayer.name || authorSnapshot.displayName || 'Hermano(a)');
    const isOwner = this.prayerOwnershipMap && this.prayerOwnershipMap[prayer.id] === true;
    const prayingCount = typeof prayer.prayingCount === 'number' ? prayer.prayingCount : 0;
    const isCommitmentActive = this.prayerCommitmentMap && this.prayerCommitmentMap[prayer.id] === true;

    let avatarUri = '';
    if (isAnonymous) {
        avatarUri = this.getAnonymousPrayerAvatarUri();
    } else {
        avatarUri = typeof AvatarGenerator !== 'undefined'
            ? AvatarGenerator.generate('prayer_' + prayer.id, authorName, {
                avatarId: authorSnapshot.avatarId,
                colorId: authorSnapshot.colorId
            })
            : '';
    }

    const createdDateStr = this.formatCommunityPrayerTimestamp(prayer.createdAt);

    return `
        <article class="community-card prayer-card" data-request-id="${this.escapeHtml(prayer.id)}">
            <header class="prayer-card-header">
                <div class="prayer-card-author">
                    <span class="prayer-card-avatar ${isAnonymous ? 'is-anonymous' : ''}" style="background-image: url('${avatarUri}');" aria-hidden="true"></span>
                    <div class="prayer-card-author-info">
                        <div class="prayer-card-author-name">
                            <span>${this.escapeHtml(authorName)}</span>
                        </div>
                        ${createdDateStr ? `<time class="prayer-card-date">${this.escapeHtml(createdDateStr)}</time>` : ''}
                    </div>
                </div>
            </header>

            <div class="prayer-card-body">
                <p class="prayer-card-text">${this.escapeHtml(prayer.text || '')}</p>

                ${prayer.status !== 'answered' ? `<div class="prayer-commitment-bar">
                    <button
                        type="button"
                        class="prayer-commitment-btn ${isCommitmentActive ? 'is-active' : ''}"
                        data-action="toggle-prayer-commitment"
                        data-request-id="${this.escapeHtml(prayer.id)}"
                        aria-pressed="${isCommitmentActive ? 'true' : 'false'}"
                        aria-label="${isCommitmentActive ? 'Estás orando por esta petición' : 'Indicar que estás orando por esta petición'}"
                    >
                        <span class="prayer-commitment-icon" aria-hidden="true">${readingIcon('heart')}</span>
                        <span class="community-prayer-btn-label">${isCommitmentActive ? 'Orando' : 'Estoy orando'}</span>
                    </button>
                    ${prayingCount > 0 ? `
                        <span class="community-prayer-count">${this.escapeHtml(this.formatPrayerCountText(prayingCount))}</span>
                    ` : ''}
                </div>` : ''}
            </div>

            ${prayer.status === 'answered' ? `
                <div class="prayer-answered-badge" role="status">
                    <span class="prayer-answered-icon">✓</span>
                    <span>Oración respondida</span>
                    ${prayer.answeredText ? `<div class="prayer-answered-text">${this.escapeHtml(prayer.answeredText)}</div>` : ''}
                </div>
            ` : ''}

            ${!isOwner ? this.renderCommunitySafetyControls('prayer', prayer.id) : ''}
            ${isOwner ? `
                <footer class="prayer-card-footer">
                    <div class="prayer-owner-actions">
                        <button type="button" class="prayer-action-btn prayer-action-delete" data-action="delete-community-prayer" data-request-id="${this.escapeHtml(prayer.id)}">
                            ${readingIcon('trash')} Eliminar
                        </button>
                        ${prayer.status !== 'answered' ? `<button type="button" class="prayer-action-btn prayer-action-answered" data-action="mark-community-prayer-answered" data-request-id="${this.escapeHtml(prayer.id)}">
                            ${readingIcon('complete')} Marcar como respondida
                        </button>` : ''}
                    </div>
                </footer>
            ` : ''}
        </article>
    `;
},

getCommunityPrayerTestimonyState: function() {
    if (!this.communityPrayerTestimonyState) {
        this.communityPrayerTestimonyState = {
            posts: [],
            lastVisible: null,
            hasMore: true,
            loading: false,
            loaded: false,
            error: null
        };
    }
    return this.communityPrayerTestimonyState;
},

resetCommunityPrayerTestimonyState: function() {
    this.communityPrayerTestimonyState = {
        posts: [],
        lastVisible: null,
        hasMore: true,
        loading: false,
        loaded: false,
        error: null
    };
},

getCommunityPrayerTestimoniesCached: async function(options = {}) {
    const state = this.getCommunityPrayerTestimonyState();
    const forceRefresh = options.forceRefresh === true;

    if (state.loaded && !forceRefresh) {
        return state.posts;
    }

    if (state.loading) {
        return state.posts;
    }

    state.loading = true;
    state.error = null;

    try {
        const pageSize = 20;
        const q = query(
            collection(db, "communityPrayerRequests"),
            where("status", "==", "answered"),
            orderBy("createdAt", "desc"),
            limit(pageSize)
        );

        const snapshot = await getDocs(q);
        const rawDocs = snapshot.docs;
        const fetched = rawDocs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data()
        }));

        state.posts = fetched;
        state.lastVisible = rawDocs.length > 0 ? rawDocs[rawDocs.length - 1] : null;
        state.hasMore = rawDocs.length >= pageSize;
        state.loaded = true;
        state.loading = false;

        return state.posts;
    } catch (error) {
        console.error('[CommunityPrayer] Error consultando testimonios:', error);
        state.loading = false;
        state.error = error;
        if (!state.loaded) {
            state.posts = [];
        }
        throw error;
    }
},

loadMoreCommunityPrayerTestimonies: async function() {
    const state = this.getCommunityPrayerTestimonyState();
    if (state.loading || !state.hasMore || !state.lastVisible) {
        return state.posts;
    }

    state.loading = true;

    try {
        const pageSize = 20;
        const q = query(
            collection(db, "communityPrayerRequests"),
            where("status", "==", "answered"),
            orderBy("createdAt", "desc"),
            startAfter(state.lastVisible),
            limit(pageSize)
        );

        const snapshot = await getDocs(q);
        const rawDocs = snapshot.docs;
        const newPosts = rawDocs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data()
        }));

        const existingIds = new Set(state.posts.map(p => p.id));
        const filteredNew = newPosts.filter(p => !existingIds.has(p.id));

        state.posts = [...state.posts, ...filteredNew];
        state.lastVisible = rawDocs.length > 0 ? rawDocs[rawDocs.length - 1] : state.lastVisible;
        state.hasMore = rawDocs.length >= pageSize;
        state.loading = false;

        return state.posts;
    } catch (error) {
        console.error('[CommunityPrayer] Error cargando más testimonios:', error);
        state.loading = false;
        throw error;
    }
},

renderCommunityPrayerTestimonyCardHtml: function(prayer) {
    const isAnonymous = prayer.isAnonymous === true;
    const authorSnapshot = prayer.authorSnapshot || {};
    const authorName = isAnonymous ? 'Anónimo' : (prayer.name || authorSnapshot.displayName || 'Hermano(a)');
    const prayingCount = typeof prayer.prayingCount === 'number' ? prayer.prayingCount : 0;

    let avatarUri = '';
    if (isAnonymous) {
        avatarUri = this.getAnonymousPrayerAvatarUri();
    } else {
        avatarUri = typeof AvatarGenerator !== 'undefined'
            ? AvatarGenerator.generate('prayer_testimony_' + prayer.id, authorName, {
                avatarId: authorSnapshot.avatarId,
                colorId: authorSnapshot.colorId
            })
            : '';
    }

    const createdDateStr = this.formatCommunityPrayerTimestamp(prayer.createdAt);
    const answeredDateStr = this.formatCommunityPrayerTimestamp(prayer.answeredAt);

    const hasTestimony = typeof prayer.answeredText === 'string' && prayer.answeredText.trim().length > 0;

    return `
        <article class="community-card prayer-card prayer-testimony-card" data-request-id="${this.escapeHtml(prayer.id)}">
            <header class="prayer-card-header">
                <div class="prayer-card-author">
                    <span class="prayer-card-avatar ${isAnonymous ? 'is-anonymous' : ''}" style="background-image: url('${avatarUri}');" aria-hidden="true"></span>
                    <div class="prayer-card-author-info">
                        <div class="prayer-card-author-name">
                            <span>${this.escapeHtml(authorName)}</span>
                        </div>
                        ${createdDateStr ? `<time class="prayer-card-date">Pedido el ${this.escapeHtml(createdDateStr)}</time>` : ''}
                    </div>
                </div>
                <div class="prayer-answered-badge" role="status">
                    <span class="prayer-answered-icon">✓</span>
                    <span>Oración respondida</span>
                </div>
            </header>

            <div class="prayer-card-body">
                <div class="prayer-original-text-label">Petición original:</div>
                <p class="prayer-card-text">${this.escapeHtml(prayer.text || '')}</p>

                ${hasTestimony ? `
                    <div class="prayer-testimony-box">
                        <div class="prayer-testimony-label">Testimonio</div>
                        <p class="prayer-testimony-text">${this.escapeHtml(prayer.answeredText.trim())}</p>
                    </div>
                ` : ''}
            </div>

            <footer class="prayer-card-footer prayer-testimony-footer">
                ${this.prayerOwnershipMap?.[prayer.id] !== true ? this.renderCommunitySafetyControls('prayer', prayer.id) : ''}
                ${answeredDateStr ? `<span class="prayer-answered-date">Respondida el ${this.escapeHtml(answeredDateStr)}</span>` : ''}
                ${prayingCount > 0 ? `
                    <div class="prayer-testimony-prayed-count">
                        <span aria-hidden="true">🙏</span>
                        <span>${this.escapeHtml(this.formatAnsweredPrayerCountText(prayingCount))}</span>
                    </div>
                ` : ''}
            </footer>
        </article>
    `;
},

renderCommunityPrayerAnsweredModalHtml: function() {
    if (!this.prayerAnsweredModalRequestId) return '';

    return `
        <div class="community-modal-backdrop" id="community-prayer-answered-modal" role="dialog" aria-modal="true" aria-labelledby="prayer-answered-title">
            <div class="community-modal-card">
                <div class="community-modal-header">
                    <h3 id="prayer-answered-title" class="community-modal-title">Oración respondida</h3>
                    <button class="community-modal-close" type="button" data-action="close-prayer-answered-modal" aria-label="Cerrar modal">×</button>
                </div>
                <div class="community-modal-body">
                    <p class="community-modal-desc">
                        Nos alegra saber que esta petición ha sido respondida. Si deseas, puedes compartir brevemente lo que Dios hizo.
                    </p>
                    <div class="community-privacy-notice" role="note" style="margin-bottom: 12px;">
                        Evita compartir nombres completos o información privada de otras personas.
                    </div>
                    <div class="community-editor-wrapper">
                        <textarea
                            class="community-textarea community-modal-textarea"
                            id="community-prayer-answered-input"
                            placeholder="Comparte tu testimonio (opcional)…"
                            maxlength="400"
                            rows="3"
                            aria-label="Comparte tu testimonio (opcional)"
                        ></textarea>
                        <div class="community-editor-meta">
                            <div class="community-char-counter" id="community-prayer-answered-counter">0 / 400</div>
                        </div>
                    </div>
                </div>
                <div class="community-modal-actions">
                    <button class="btn-secondary community-modal-cancel-btn" type="button" data-action="close-prayer-answered-modal">
                        Cancelar
                    </button>
                    <button class="btn-primary community-modal-submit-btn" type="button" data-action="submit-prayer-answered-modal" data-request-id="${this.escapeHtml(this.prayerAnsweredModalRequestId)}">
                        Marcar como respondida
                    </button>
                </div>
            </div>
        </div>
    `;
},

renderCommunityPrayerDeleteModalHtml: function() {
    if (!this.prayerDeleteModalRequestId) return '';

    return `
        <div class="community-modal-backdrop" id="community-prayer-delete-modal" role="dialog" aria-modal="true" aria-labelledby="prayer-delete-title">
            <div class="community-modal-card">
                <div class="community-modal-header">
                    <h3 id="prayer-delete-title" class="community-modal-title">Eliminar petición</h3>
                    <button class="community-modal-close" type="button" data-action="close-prayer-delete-modal" aria-label="Cerrar modal">×</button>
                </div>
                <div class="community-modal-body">
                    <p class="community-modal-desc">¿Deseas eliminar esta petición de oración?</p>
                    <p class="community-modal-subdesc">Esta acción no se puede deshacer.</p>
                </div>
                <div class="community-modal-actions">
                    <button class="btn-secondary community-modal-cancel-btn" type="button" data-action="close-prayer-delete-modal">
                        Cancelar
                    </button>
                    <button class="btn-danger community-modal-delete-btn" type="button" data-action="submit-prayer-delete-modal" data-request-id="${this.escapeHtml(this.prayerDeleteModalRequestId)}">
                        Eliminar
                    </button>
                </div>
            </div>
        </div>
    `;
},

async getRepliesByPostId(postId) {
    try {
        const q = query(collection(db, "communityReplies"), where("postId", "==", postId), orderBy("createdAt", "asc"));
        const snapshot = await getDocs(q);

        return snapshot.docs
            .map(docSnap => ({
                id: docSnap.id,
                ...docSnap.data()
            }))
            .filter(reply => reply.postId === postId);
    } catch (error) {
        console.error("Error cargando respuestas:", error);
        throw error;
    }
},

async getRepliesSummary(posts) {
    const summary = {};

    posts.forEach(post => {
        summary[post.id] = [];
    });

    if (!posts.length) return summary;

    try {
        const batches = this.getCommunityPostIdBatches(posts);
        const snapshots = await Promise.all(
            batches.map(batch => getDocs(
                query(collection(db, "communityReplies"), where("postId", "in", batch))
            ))
        );

        snapshots.forEach(snapshot => {
            snapshot.docs.forEach(docSnap => {
                const reply = {
                    id: docSnap.id,
                    ...docSnap.data()
                };

                if (!summary[reply.postId]) return;
                summary[reply.postId].push(reply);
            });
        });

        Object.keys(summary).forEach(postId => {
            summary[postId].sort((a, b) => {
                const aValue = a.createdAt?.seconds || 0;
                const bValue = b.createdAt?.seconds || 0;
                return aValue - bValue;
            });
        });

        return summary;
    } catch (error) {
        console.error("Error cargando resumen de respuestas:", error);
        return summary;
    }
},

async addCommunityReply(reply) {
    try {
        if (!navigator.onLine) {
            return { success: false, code: 'offline', message: 'Necesitas conexión a internet para publicar en Comunidad.' };
        }

        const cleanText = Sanitizer.sanitizeText(reply.text || '');

        if (!cleanText) {
            return { success: false, message: 'Escribe una respuesta' };
        }

        if (cleanText.length < 3) {
            return { success: false, message: 'Escribe una respuesta un poco más amplia' };
        }

        if (cleanText.length > this.replyCharLimit) {
            return { success: false, message: `Máximo ${this.replyCharLimit} caracteres` };
        }

        if (this.moderation && !(await this.moderation.ensureTerms())) return { success: false, message: 'Acepta las normas para responder.' };
        const callable = await this.getCommunityIdentityCallable('createCommunityReply');
        const response = await callable({
            postId: reply.postId,
            text: cleanText,
            date: reply.date,
            isAnonymous: reply.isAnonymous === true,
            termsVersion: this.moderation?.termsVersion
        });
        const createdReply = response?.data || {};

        if (!createdReply.success || !createdReply.id) {
            return { success: false, code: 'function-failed', message: 'No se pudo guardar la respuesta' };
        }

        return { success: true, id: createdReply.id };
    } catch (error) {
        console.error("Error guardando respuesta:", error);
        if (String(error?.message || '').includes('COMMUNITY_PROFILE_REQUIRED')) {
            await this.openCommunityIdentityModal();
            return { success: false, message: 'Crea tu Distintivo para responder con tu nombre' };
        }
        return { success: false, message: 'No se pudo guardar la respuesta' };
    }
},

async deleteCommunityReply(replyId) {
    try {
        if (!navigator.onLine) {
            this.showToast('Necesitas conexión a internet para eliminar contenido.');
            return false;
        }

        const callable = await this.getCommunityIdentityCallable('deleteCommunityReply');
        await callable({ replyId });
        return true;
    } catch (error) {
        console.error("Error eliminando respuesta:", error);
        return false;
    }
},

toggleReplyForm(postId) {
    this.openReplyPostId = this.openReplyPostId === postId ? null : postId;
},

updateReplyDraft(postId, value) {
    const cleanValue = (value || '').slice(0, this.replyCharLimit);
    this.replyDrafts[postId] = cleanValue;
},

getReplyDraft(postId) {
    return this.replyDrafts[postId] || '';
},

clearReplyDraft(postId) {
    delete this.replyDrafts[postId];
},

getCommunityDraftKey: function() {
    return 'su-voz-community-draft-v2';
},

getCommunityLegacyDraftKey: function() {
    return 'su-voz-community-draft';
},

getCommunityPreferencesKey: function() {
    return 'su-voz-community-preferences-v1';
},

getDefaultCommunityPreferences: function() {
    return {
        version: 1,
        isAnonymous: true,
        name: ''
    };
},

getCommunityPreferences: function() {
    const stored = this.storage.get(
        this.getCommunityPreferencesKey(),
        this.getDefaultCommunityPreferences()
    );
    const defaults = this.getDefaultCommunityPreferences();

    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) {
        return defaults;
    }

    return {
        version: 1,
        isAnonymous: stored.isAnonymous !== false,
        name: typeof stored.name === 'string' ? stored.name.slice(0, 30) : ''
    };
},

saveCommunityPreferences: function(updates = {}) {
    const current = this.getCommunityPreferences();
    const next = {
        ...current,
        ...updates,
        version: 1
    };

    next.isAnonymous = next.isAnonymous !== false;
    next.name = typeof next.name === 'string' ? next.name.slice(0, 30) : '';
    this.storage.set(this.getCommunityPreferencesKey(), next);
    this.setUserCommunityPreferences({
        isAnonymous: next.isAnonymous,
        name: next.name
    });
    return next;
},

getUserCommunityPreferences: function() {
    const prefs = localStorage.getItem('communityPrefs');
    if (prefs) {
        try {
            return JSON.parse(prefs);
        } catch (e) {
            console.warn('[Community] Error parsing communityPrefs', e);
        }
    }
    const legacy = this.getCommunityPreferences();
    return {
        isAnonymous: legacy.isAnonymous !== false,
        name: legacy.name || null,
        lastUpdated: new Date().toISOString()
    };
},

setUserCommunityPreferences: function(prefs) {
    if (!prefs || typeof prefs !== 'object') return;
    const current = this.getUserCommunityPreferences();
    const updated = {
        ...current,
        ...prefs,
        lastUpdated: new Date().toISOString()
    };
    localStorage.setItem('communityPrefs', JSON.stringify(updated));
},

initializeCommunitySafety: function() {
    if (!this.moderation && typeof window.ModerationSystem !== 'undefined') {
        this.moderation = new window.ModerationSystem();
    }
},

initializeCommunityPremium: async function() {
    try {
        if (typeof window.AvatarGenerator !== 'undefined') this.avatarGenerator = window.AvatarGenerator;
        if (typeof window.RichTextEditor !== 'undefined') this.richTextEditor = window.RichTextEditor;
        if (typeof window.VoiceReflectionRecorder !== 'undefined') this.voiceRecorder = new window.VoiceReflectionRecorder();
        if (typeof window.LiveCommunityFeed !== 'undefined') this.liveFeed = new window.LiveCommunityFeed();
        this.initializeCommunitySafety();
        if (typeof window.UserMetrics !== 'undefined') this.userMetrics = new window.UserMetrics();
        if (typeof window.NotificationCenter !== 'undefined') {
            this.notificationCenter ||= new window.NotificationCenter();
            this.notificationCenter.initialize();
        }
        if (typeof window.PerformanceOptimizer !== 'undefined') this.performanceOptimizer = new window.PerformanceOptimizer();
        if (typeof window.AccessibilityManager !== 'undefined') {
            this.accessibilityManager = new window.AccessibilityManager();
            this.accessibilityManager.applyARIA();
            this.accessibilityManager.handleKeyboardNavigation();
        }
        if (typeof window.I18nManager !== 'undefined') {
            this.i18n = new window.I18nManager();
            this.i18n.updateUI();
        }
    } catch (error) {
        console.warn('Error en módulos premium:', error);
    }
},

getDefaultCommunityDraftState: function() {
    const preferences = this.getCommunityPreferences();
    return {
        version: 2,
        text: '',
        isAnonymous: preferences.isAnonymous,
        name: preferences.name,
        intent: 'reflection',
        formOpen: false,
        readingDate: null,
        reference: null,
        updatedAt: null
    };
},

normalizeCommunityDraftState: function(value) {
    const defaults = this.getDefaultCommunityDraftState();

    if (typeof value === 'string') {
        return {
            ...defaults,
            text: value.slice(0, 1200),
            formOpen: Boolean(value.trim())
        };
    }

    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return defaults;
    }

    return {
        version: 2,
        text: typeof value.text === 'string' ? value.text.slice(0, 1200) : '',
        isAnonymous: value.isAnonymous !== false,
        name: typeof value.name === 'string' ? value.name.slice(0, 30) : '',
        intent: ['reflection', 'dailyQuestionResponse'].includes(value.intent) ? value.intent : 'reflection',
        formOpen: value.formOpen === true,
        readingDate: typeof value.readingDate === 'string' ? value.readingDate : null,
        reference: typeof value.reference === 'string' ? value.reference.slice(0, 100) : null,
        updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : null
    };
},

loadCommunityDraftState: function({ force = false } = {}) {
    if (this.communityDraftState && !force) {
        return this.communityDraftState;
    }

    let stored = this.storage.get(this.getCommunityDraftKey(), null);
    const legacyDraft = this.storage.get(this.getCommunityLegacyDraftKey(), null);

    if (!stored && typeof legacyDraft === 'string' && legacyDraft.trim()) {
        stored = legacyDraft;
        this.storage.remove(this.getCommunityLegacyDraftKey());
    }

    this.communityDraftState = this.normalizeCommunityDraftState(stored);
    return this.communityDraftState;
},

getCommunityDraft: function() {
    return this.loadCommunityDraftState().text;
},

hasCommunityDraftContent: function(draft = this.loadCommunityDraftState()) {
    return Boolean(draft.text.trim());
},

getCommunityTodayContext: function() {
    const readingDate = this.getTodayDateStr();
    const reading = this.getReadingMetadataByDate(readingDate);
    const reference = reading?.reference || 'Lectura del día';
    const isToday = readingDate === this.getTodayDateStr();
    const dateLabel = this.formatCommunityReadingDateLabel(readingDate);
    const dailyQuestion = reading?.dailyQuestion || null;

    return {
        readingDate,
        reference,
        dateLabel,
        contextLabel: isToday ? 'Lectura de hoy' : `Lectura del ${dateLabel.toLowerCase()}`,
        isToday,
        isHistorical: !isToday,
        dailyQuestion,
        metadata: reading
    };
},

isCommunityDraftContextOutdated: function(draft = this.loadCommunityDraftState(), todayContext = this.getCommunityTodayContext()) {
    if (!this.hasCommunityDraftContent(draft)) return false;

    const draftDate = draft.readingDate || null;
    const draftReference = draft.reference || null;

    return Boolean(
        (draftDate && draftDate !== todayContext.readingDate)
        || (draftReference && draftReference !== todayContext.reference)
    );
},

ensureCommunityDraftContext: function(draft = this.loadCommunityDraftState()) {
    const todayContext = this.getCommunityTodayContext();
    const hasDraftText = this.hasCommunityDraftContent(draft);

    if (!hasDraftText) {
        draft.readingDate = todayContext.readingDate;
        draft.reference = todayContext.reference;
        return draft;
    }

    if (!draft.readingDate) draft.readingDate = todayContext.readingDate;
    if (!draft.reference) draft.reference = todayContext.reference;

    return draft;
},

persistCommunityDraftState: function({ force = false } = {}) {
    if (this.communityDraftSaveTimer) {
        clearTimeout(this.communityDraftSaveTimer);
        this.communityDraftSaveTimer = null;
    }

    const draft = this.loadCommunityDraftState();
    if (!force && !this.hasCommunityDraftContent(draft) && !draft.formOpen) {
        return;
    }

    draft.updatedAt = new Date().toISOString();
    this.storage.set(this.getCommunityDraftKey(), draft);
    this.saveCommunityPreferences({
        isAnonymous: draft.isAnonymous,
        name: draft.name
    });
},

scheduleCommunityDraftSave: function() {
    if (this.communityDraftSaveTimer) {
        clearTimeout(this.communityDraftSaveTimer);
    }

    this.communityDraftSaveTimer = setTimeout(() => {
        this.communityDraftSaveTimer = null;
        this.persistCommunityDraftState({ force: true });
    }, 350);
},

updateCommunityDraftState: function(updates = {}, { immediate = false } = {}) {
    const draft = this.loadCommunityDraftState();
    Object.assign(draft, updates);
    draft.version = 2;

    if (immediate) {
        this.persistCommunityDraftState({ force: true });
    } else {
        this.scheduleCommunityDraftSave();
    }

    return draft;
},

restoreCommunityComposerState: function() {
    const draft = this.loadCommunityDraftState({ force: true });
    this.communityFormOpen = draft.formOpen;
    draft.formOpen = this.communityFormOpen;
    this.communityDraftRestoredNoticePending =
        this.communityFormOpen && this.hasCommunityDraftContent(draft);

    if (this.communityDraftRestoredNoticeTimer) {
        clearTimeout(this.communityDraftRestoredNoticeTimer);
        this.communityDraftRestoredNoticeTimer = null;
    }
},

armCommunityDraftRestoredNoticeDismissal: function() {
    if (!this.communityDraftRestoredNoticePending) return;

    if (this.communityDraftRestoredNoticeTimer) {
        clearTimeout(this.communityDraftRestoredNoticeTimer);
    }

    this.communityDraftRestoredNoticeTimer = setTimeout(() => {
        this.communityDraftRestoredNoticePending = false;
        this.communityDraftRestoredNoticeTimer = null;
        document.querySelector('.community-draft-restored')?.remove();
    }, 5000);
},

flushCommunityDraftFromDOM: function() {
    const reflectionInput = document.getElementById('community-reflection');
    const anonymousInput = document.getElementById('community-anonymous');
    const nameInput = document.getElementById('community-name');

    if (!reflectionInput && !anonymousInput && !nameInput && !this.communityDraftState) {
        return;
    }

    const updates = {
        formOpen: this.communityFormOpen
    };

    if (reflectionInput) updates.text = (reflectionInput.innerHTML || '').slice(0, 3000);
    if (anonymousInput) updates.isAnonymous = anonymousInput.checked;
    if (nameInput) updates.name = nameInput.value.slice(0, 30);

    this.updateCommunityDraftState(updates, { immediate: true });
},

bindCommunityDraftLifecycle: function() {
    if (this.communityDraftLifecycleBound) return;
    this.communityDraftLifecycleBound = true;

    const flush = () => this.flushCommunityDraftFromDOM();

    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flush();
    });

    const AppPlugin = this.getCapacitorPlugin('App');
    const listenerPromise = AppPlugin?.addListener?.('appStateChange', ({ isActive }) => {
        if (!isActive) flush();
    });
    listenerPromise?.catch?.(error => {
        console.warn('[Community] No se pudo registrar persistencia nativa:', error);
    });
},

discardCommunityDraft: function() {
    if (this.communityDraftSaveTimer) {
        clearTimeout(this.communityDraftSaveTimer);
        this.communityDraftSaveTimer = null;
    }

    const preferences = this.getCommunityPreferences();
    this.storage.remove(this.getCommunityDraftKey());
    this.storage.remove(this.getCommunityLegacyDraftKey());
    this.communityDraftState = {
        ...this.getDefaultCommunityDraftState(),
        isAnonymous: preferences.isAnonymous,
        name: preferences.name,
        formOpen: true
    };
    this.communityFormOpen = true;
    this.communityDraftRestoredNoticePending = false;
    if (this.communityDraftRestoredNoticeTimer) {
        clearTimeout(this.communityDraftRestoredNoticeTimer);
        this.communityDraftRestoredNoticeTimer = null;
    }
},

clearCommunityDraft: function() {
    if (this.communityDraftSaveTimer) {
        clearTimeout(this.communityDraftSaveTimer);
        this.communityDraftSaveTimer = null;
    }

    this.storage.remove(this.getCommunityDraftKey());
    this.storage.remove(this.getCommunityLegacyDraftKey());
    this.communityDraftState = null;
    this.communityDraftRestoredNoticePending = false;
    if (this.communityDraftRestoredNoticeTimer) {
        clearTimeout(this.communityDraftRestoredNoticeTimer);
        this.communityDraftRestoredNoticeTimer = null;
    }
},

   getEmptyCommunityReactionState: function() {
    return {
        counts: {
         useful: 0,
         thanks: 0
        },
        
        userReactions: {
            useful: false,
            thanks: false
        }
    };
},

getReactionDocId: function(postId, userId) {
    return `${postId}_${userId}`;
},

renderCommunitySafetyControls: function(type, id) {
    if (!this.moderation) return '';
    const target = `data-content-type="${this.escapeHtml(type)}" data-content-id="${this.escapeHtml(id)}"`;
    return `<div class="community-safety-actions" role="group" aria-label="Seguridad de Comunidad"><button type="button" data-action="report-community-content" ${target}>Denunciar</button><button type="button" data-action="block-community-author" ${target}>Bloquear autor</button></div>`;
},

renderCommunityReactionBar: function(postId, reactionData = null) {
    const state = reactionData || this.getEmptyCommunityReactionState();

  const reactions = [
    { key: 'useful', label: 'Me habló' },
    { key: 'thanks', label: 'Gracias' }
];

    return `
        <div class="community-reaction-bar" data-post-id="${postId}">
            ${reactions.map(item => `
                <button
                    class="community-reaction-btn ${state.userReactions[item.key] ? 'is-active' : ''}"
                    type="button"
                    data-action="community-reaction-toggle"
                    data-post-id="${postId}"
                    data-reaction="${item.key}"
                    aria-label="${item.label}"
                    aria-pressed="${state.userReactions[item.key] === true}"
                    title="${item.label}"
                >
                    <span class="community-reaction-icon">${this.getReactionIcon(item.key)}</span>
                    <span class="community-reaction-label">${item.label}</span>
                    <span class="community-reaction-count">${state.counts[item.key] || 0}</span>
                </button>
            `).join('')}
        </div>
    `;
},

renderReplyBlock: function(post, replies = []) {
    const replyCount = typeof post.replyCount === 'number' ? post.replyCount : (replies ? replies.length : 0);
    const replyCountLabel = replyCount === 0
        ? 'Conversación (0)'
        : (replyCount === 1 ? '1 respuesta · Ver conversación' : `${replyCount} respuestas · Ver conversación`);

    return `
        <div class="community-reply-block">
            <div class="community-reply-toolbar">
                <button
                    class="community-reply-toggle"
                    type="button"
                    data-action="open-community-thread"
                    data-post-id="${post.id}"
                    aria-label="Abrir conversación de este eco"
                >
                    <span class="community-reply-icon">${readingIcon('chat')}</span>
                    <span>${replyCountLabel}</span>
                </button>
            </div>
        </div>
    `;
},

openCommunityThread: function(postId) {
    if (!postId) return;
    this.saveCommunityScrollPosition();
    window.location.hash = `#community-thread/${postId}`;
},

renderCommunityThread: async function(postId) {
    if (!postId) {
        window.location.hash = '#community';
        return;
    }

    this.currentView = 'community-thread';
    this.updateNavUI();

    this.$content.innerHTML = `
        <div class="community-container community-premium community-thread-container">
            <div class="community-thread-header">
                <button type="button" class="community-thread-back-btn" data-action="back-to-community">
                    ← Volver a Comunidad
                </button>
            </div>
            <div class="skeleton-loading">
                <div class="skeleton-card"></div>
                <div class="skeleton-card"></div>
            </div>
        </div>
    `;

    try {
        const user = await this.initAuth();
        if (!user?.uid) {
            throw new Error('No se pudo identificar al usuario');
        }

        const db = window.firebaseDb;
        const fns = window.firebaseFns;
        if (!db || !fns) {
            throw new Error('Firebase no está disponible');
        }

        let post = null;
        const feedState = this.getCommunityFeedState();
        if (feedState) {
            post = feedState.recent?.posts?.find(p => p.id === postId) ||
                   feedState.history?.posts?.find(p => p.id === postId) || null;
        }

        if (!post) {
            const postDocRef = fns.doc(db, "communityPosts", postId);
            const postSnap = await fns.getDoc(postDocRef);
            if (postSnap.exists()) {
                post = { id: postSnap.id, ...postSnap.data() };
            }
        }

        if (!post) {
            this.$content.innerHTML = `
                <div class="community-container community-premium community-thread-container">
                    <div class="community-thread-header">
                        <button type="button" class="community-thread-back-btn" data-action="back-to-community">
                            ← Volver a Comunidad
                        </button>
                    </div>
                    <div class="community-thread-empty">
                        <p>Esta reflexión no existe o ha sido eliminada.</p>
                        <p class="subtext">
                            <button type="button" class="btn-primary" style="margin-top:12px; width:auto;" data-action="back-to-community">
                                Volver a Comunidad
                            </button>
                        </p>
                    </div>
                </div>
            `;
            return;
        }

        const repliesQuery = fns.query(
            fns.collection(db, "communityReplies"),
            fns.where("postId", "==", postId)
        );
        const replySnaps = await fns.getDocs(repliesQuery);
        let replies = replySnaps.docs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data()
        }));

        replies.sort((a, b) => {
            const aSec = a.createdAt?.seconds || 0;
            const bSec = b.createdAt?.seconds || 0;
            return aSec - bSec;
        });

        const authorUids = [post]
            .concat(replies)
            .filter(item => this.isCommunityLegacyIdentityItem(item))
            .map(item => item.ownerUid);

        await this.getUserProfilesBatch(authorUids);
        await this.loadCurrentCommunityIdentityProfile();
        await this.loadCommunityOwnershipForItems([post], { [postId]: replies });
        try { await this.moderation?.refresh({ post: [post], reply: replies }); }
        catch (error) { console.warn('[Community] Seguridad no disponible:', error.code || error.message); }
        if (this.currentView !== 'community-thread' || window.location.hash !== `#community-thread/${postId}`) return;
        if (post.moderationStatus === 'hidden' || (this.moderation && !this.moderation.isVisible(post, 'post'))) {
            this.$content.innerHTML = '<section class="community-container community-premium"><p>Esta reflexión no está disponible.</p><button type="button" data-action="back-to-community">Volver a Comunidad</button></section>';
            return;
        }
        replies = replies.filter(reply => reply.moderationStatus !== 'hidden' && (!this.moderation || this.moderation.isVisible(reply, 'reply')));
        const reactionSummary = await this.getCommunityReactionSummary([post]);
        const reactionData = reactionSummary[post.id] || null;

        post.isOwner = this.isCommunityOwnPost(post);
        replies.forEach(reply => {
            reply.isOwner = this.isCommunityOwnReply(reply);
        });

        // Guard against race conditions if user navigated away or switched threads during async loading
        const currentHash = (window.location.hash || '').substring(1);
        if (this.currentView !== 'community-thread' || currentHash !== `community-thread/${postId}`) {
            return;
        }

        this.communityThreadState = {
            postId: post.id,
            post: post,
            replies: replies,
            loading: false,
            error: null
        };

        const replyPreferences = this.getUserCommunityPreferences();
        const replyIsAnonymous = replyPreferences.isAnonymous !== false;

        const isPostAnon = this.isCommunityAnonymousIdentity(post);
        const postProfile = this.isCommunityLegacyIdentityItem(post) && post.ownerUid ? this.userProfilesCache?.[post.ownerUid] : null;
        const postAuthorName = isPostAnon
            ? 'Anónimo'
            : this.getCommunityAuthorDisplayName(post, postProfile);
        const postAvatarSvg = typeof AvatarGenerator !== 'undefined'
            ? AvatarGenerator.renderHtml(post.avatarSeed || post.ownerUid || post.id, postAuthorName, {
                ...this.getCommunityAuthorAvatarOptions(post, postProfile, isPostAnon)
            })
            : '';

        const replyCount = typeof post.replyCount === 'number' ? post.replyCount : replies.length;
        const replyCountLabel = replyCount === 1 ? '1 respuesta' : `${replyCount} respuestas`;

        const html = `
            <div class="community-container community-premium community-thread-container">
                <div class="community-thread-header">
                    <button type="button" class="community-thread-back-btn" data-action="back-to-community">
                        ← Volver a Comunidad
                    </button>
                </div>

                <div class="community-card community-thread-main-card" data-post-id="${this.escapeHtml(post.id)}">
                    <div class="community-card-header">
                        <div class="community-author-info">
                            ${postAvatarSvg}
                            <div>
                                <div class="community-author-name">${this.escapeHtml(postAuthorName)}</div>
                                <div class="community-post-date">${this.formatDateEs(post.date || post.createdAt)}</div>
                            </div>
                        </div>
                        ${this.isCommunityOwnPost(post) ? `
                            <button type="button" class="community-delete-btn" data-action="delete-community-post" data-post-id="${this.escapeHtml(post.id)}" aria-label="Eliminar publicación">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"></path>
                                </svg>
                            </button>
                        ` : ''}
                    </div>

                    <div class="community-card-body">
                        ${post.intent === 'dailyQuestionResponse' ? `
                            <div class="community-post-intent-badge">
                                <div class="community-intent-badge-header">
                                    <span class="daily-question-badge-icon" aria-hidden="true">💡</span>
                                    <span>Respuesta a la Pregunta del día</span>
                                </div>
                                ${this.getReadingMetadataByDate(post.date)?.dailyQuestion ? `
                                    <div class="community-post-question-quote">
                                        “${this.escapeHtml(this.getReadingMetadataByDate(post.date).dailyQuestion)}”
                                    </div>
                                ` : ''}
                            </div>
                        ` : ''}
                        <div class="community-post-text">${this.formatCommunityRichText(post.text || '')}</div>
                        ${post.reference ? `
                            <div class="community-ref">Escuchó en ${this.renderCommunityInteractiveReferenceHtml(post.reference)}</div>
                        ` : ''}
                    </div>

                    <div class="community-card-footer">
                        ${this.renderCommunityReactionBar(post.id, reactionData)}
                        ${!this.isCommunityOwnPost(post) ? this.renderCommunitySafetyControls('post', post.id) : ''}
                    </div>
                </div>

                <div class="community-thread-divider">
                    Conversación edificante · <span id="threadReplyCountLabel">${replyCountLabel}</span>
                </div>

                <div class="community-thread-stream" id="communityThreadStream">
                    ${replies.length === 0 ? `
                        <div class="community-thread-empty" id="communityThreadEmpty">
                            <p>Aún no hay respuestas en esta conversación.</p>
                            <p class="subtext">Sé el primero en compartir cómo este eco te edificó.</p>
                        </div>
                    ` : replies.map(reply => {
                        const replyProfile = this.isCommunityLegacyIdentityItem(reply) && reply.ownerUid ? this.userProfilesCache?.[reply.ownerUid] : null;
                        const isReplyAnon = this.isCommunityAnonymousIdentity(reply);
                        const replyAuthorName = isReplyAnon
                            ? 'Anónimo'
                            : this.getCommunityAuthorDisplayName(reply, replyProfile);
                        const replyAvatarSvg = typeof AvatarGenerator !== 'undefined'
                            ? AvatarGenerator.renderHtml(reply.avatarSeed || reply.ownerUid || reply.id, replyAuthorName, {
                                ...this.getCommunityAuthorAvatarOptions(reply, replyProfile, isReplyAnon)
                            })
                            : '';

                        return `
                            <div class="community-thread-reply-card" data-reply-id="${this.escapeHtml(reply.id)}">
                                <div class="community-thread-reply-header">
                                    <div class="community-thread-reply-author">
                                        ${replyAvatarSvg}
                                        <div>
                                            <div class="community-thread-reply-author-name">${this.escapeHtml(replyAuthorName)}</div>
                                            <div class="community-thread-reply-date">${this.formatDateEs(reply.date || reply.createdAt)}</div>
                                        </div>
                                    </div>
                                    ${this.isCommunityOwnReply(reply) ? `
                                        <button
                                            type="button"
                                            class="community-thread-reply-delete-btn"
                                            data-action="delete-thread-reply"
                                            data-reply-id="${this.escapeHtml(reply.id)}"
                                            data-post-id="${this.escapeHtml(post.id)}"
                                        >
                                            Eliminar
                                        </button>
                                    ` : ''}
                                </div>
                                <div class="community-thread-reply-text">${this.escapeHtml(reply.text || '')}</div>
                                ${!this.isCommunityOwnReply(reply) ? this.renderCommunitySafetyControls('reply', reply.id) : ''}
                            </div>
                        `;
                    }).join('')}
                </div>

                <div class="community-thread-composer" id="communityThreadComposer">
                    <div class="community-thread-composer-title">Comparte cómo este eco te edificó</div>
                    <textarea
                        class="community-thread-textarea"
                        id="communityThreadTextarea"
                        placeholder="Escribe una respuesta edificante..."
                        maxlength="${this.replyCharLimit || 500}"
                        style="font-size: 16px;"
                    ></textarea>

                    <div class="community-thread-composer-footer">
                        <label class="reply-anonymous-toggle">
                            <input
                                type="checkbox"
                                id="communityThreadAnonCheckbox"
                                class="reply-anonymous-checkbox"
                                ${replyIsAnonymous ? 'checked' : ''}
                            >
                            <span id="communityThreadAnonLabel">Responder como anónimo</span>
                        </label>

                        <div class="community-thread-composer-actions">
                            <span class="community-reply-counter" id="communityThreadCounter">0/${this.replyCharLimit || 500}</span>
                            <button
                                type="button"
                                class="btn-primary"
                                data-action="publish-thread-reply"
                                data-post-id="${this.escapeHtml(post.id)}"
                            >
                                Responder
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.$content.innerHTML = html;

        const textarea = document.getElementById('communityThreadTextarea');
        const counter = document.getElementById('communityThreadCounter');
        if (textarea && counter) {
            textarea.addEventListener('input', () => {
                const len = textarea.value.length;
                counter.textContent = `${len}/${this.replyCharLimit || 500}`;
            });
        }

        const anonCheckbox = document.getElementById('communityThreadAnonCheckbox');
        if (anonCheckbox) {
            anonCheckbox.addEventListener('change', () => {
                this.setUserCommunityPreferences({ isAnonymous: anonCheckbox.checked });
            });
        }

    } catch (error) {
        console.error('[CommunityThread] Error cargando conversación:', error);
        this.$content.innerHTML = `
            <div class="community-container community-premium community-thread-container">
                <div class="community-thread-header">
                    <button type="button" class="community-thread-back-btn" data-action="back-to-community">
                        ← Volver a Comunidad
                    </button>
                </div>
                <div class="community-thread-empty">
                    <p>No se pudo cargar la conversación en este momento.</p>
                    <p class="subtext">
                        <button type="button" class="btn-primary" style="margin-top:12px; width:auto;" data-action="back-to-community">
                            Volver a Comunidad
                        </button>
                    </p>
                </div>
            </div>
        `;
    }
},

getReactionIcon: function(type) {
    const icons = {
        thanks: `
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 20s-6.5-4.35-9-8.28C1.2 8.9 2.3 5.5 5.6 4.4c2.1-.7 4.2.1 5.4 1.9 1.2-1.8 3.3-2.6 5.4-1.9 3.3 1.1 4.4 4.5 2.6 7.32C18.5 15.65 12 20 12 20z"/>
            </svg>
        `,
        useful: `
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 10V5.5A2.5 2.5 0 0 0 11.5 3L8 10v11h9.2a2 2 0 0 0 2-1.64l1.1-7A2 2 0 0 0 18.3 10H14z"/>
                <path d="M8 10H4a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h4"/>
            </svg>
        `
    };

    return icons[type] || '';
},

setReactionButtonLoading: function(buttonEl, isLoading) {
    if (!buttonEl) return;

    buttonEl.disabled = isLoading;

    if (isLoading) {
        buttonEl.classList.add('is-loading');
    } else {
        buttonEl.classList.remove('is-loading');
    }
},

updateSingleReactionButtonUI: function(buttonEl, shouldActivate) {
    if (!buttonEl) return;

    const countEl = buttonEl.querySelector('.community-reaction-count');
    let count = Number(countEl?.textContent || 0);

    if (shouldActivate) {
        buttonEl.classList.add('is-active');
        count += 1;
    } else {
        buttonEl.classList.remove('is-active');
        count = Math.max(0, count - 1);
    }

    if (countEl) {
        countEl.textContent = String(count);
    }
},

getCommunityReactionSummary: async function(posts) {
    const summary = {};

    posts.forEach(post => {
        summary[post.id] = this.getEmptyCommunityReactionState();
    });

    if (!posts.length) return summary;

    try {
        const batches = this.getCommunityPostIdBatches(posts);
        const snapshots = await Promise.all(
            batches.map(batch => getDocs(
                query(collection(db, "communityReactions"), where("postId", "in", batch))
            ))
        );

        snapshots.forEach(snapshot => {
            snapshot.docs.forEach(docSnap => {
                const data = docSnap.data();
                const postId = data.postId;
                const userId = data.userId;
                const reactions = data.reactions || {};

                if (!summary[postId] || typeof userId !== 'string' || !userId || docSnap.id !== this.getReactionDocId(postId, userId)) return;

                Object.keys(summary[postId].counts).forEach(key => {
                    if (reactions[key] === true) {
                        summary[postId].counts[key] += 1;

                        if (userId === this.currentUser?.uid) {
                            summary[postId].userReactions[key] = true;
                        }
                    }
                });
            });
        });

        return summary;
    } catch (error) {
        console.error("Error cargando reacciones:", error);
        return summary;
    }
},

toggleCommunityReaction: async function(postId, reaction) {
    if (!this.currentUser?.uid) {
        return { success: false, message: 'No se pudo identificar al usuario' };
    }

    try {
        const reactionRef = doc(
            db,
            "communityReactions",
            this.getReactionDocId(postId, this.currentUser.uid)
        );

        const existingSnap = await getDoc(reactionRef);

        const emptyReactions = {
            useful: false,
            thanks: false
        };

        let currentReactions = { ...emptyReactions };

        if (existingSnap.exists()) {
            const existingData = existingSnap.data();
            currentReactions = {
                ...emptyReactions,
                ...(existingData.reactions || {})
            };
        }

        currentReactions[reaction] = !currentReactions[reaction];

        const hasAnyReaction = Object.values(currentReactions).some(value => value === true);

        if (!hasAnyReaction) {
            await deleteDoc(reactionRef);
            return { success: true, removed: true };
        }

        await setDoc(reactionRef, {
            postId,
            userId: this.currentUser.uid,
            reactions: currentReactions,
            updatedAt: serverTimestamp()
        });

        return { success: true, removed: false };
    } catch (error) {
        console.error("Error al reaccionar:", error);
        return {
            success: false,
            message: error?.message || 'No se pudo guardar la reacción'
        };
    }
},

markCommunityAsSeen: async function() {
    this.communityUnreadCount = 0;
    this.updateCommunityBadge();

    if (this._communityMarkSeenPromise) {
        return this._communityMarkSeenPromise;
    }

    this._communityMarkSeenPromise = (async () => {
        const user = this.currentUser || await this.initAuth();

        if (!user?.uid) {
            console.warn('[Community] No se pudo marcar la actividad como vista: falta autenticación');
            return;
        }

        await setDoc(doc(db, 'userActivity', user.uid), {
            unreadCommunityCount: 0,
            lastCommunitySeenAt: serverTimestamp()
        }, { merge: true });
    })()
        .catch(error => {
            console.error('[Community] Error marcando como visto:', error);
        })
        .finally(() => {
            this._communityMarkSeenPromise = null;
        });

    return this._communityMarkSeenPromise;
},

subscribeToCommunityActivity: async function() {
    const generation = this._communityActivityGeneration = (this._communityActivityGeneration || 0) + 1;
    const user = this.currentUser || await this.initAuth();

    if (!user?.uid) {
        console.warn('[Community] No se pudo escuchar la actividad: falta autenticación');
        return;
    }

    if (this._communityActivityUnsubscribe) {
        this._communityActivityUnsubscribe();
        this._communityActivityUnsubscribe = null;
    }

    const activityRef = doc(db, 'userActivity', user.uid);
    const activitySnapshot = await getDoc(activityRef);
    if (generation !== this._communityActivityGeneration || this.currentUser?.uid !== user.uid) return;

    if (!activitySnapshot.exists()) {
        await setDoc(activityRef, {
            unreadCommunityCount: 0,
            lastCommunitySeenAt: serverTimestamp()
        });
    }
    if (generation !== this._communityActivityGeneration || this.currentUser?.uid !== user.uid) return;

    this._communityActivityUnsubscribe = onSnapshot(
        activityRef,
        snapshot => {
            if (generation !== this._communityActivityGeneration || this.currentUser?.uid !== user.uid) return;
            const rawCount = snapshot.exists()
                ? snapshot.data()?.unreadCommunityCount
                : 0;
            const count = Number.isInteger(rawCount) && rawCount > 0
                ? rawCount
                : 0;

            this.communityUnreadCount = count;
            this.updateCommunityBadge();

            if (this.currentView === 'community' && count > 0) {
                const updates = this.$content.querySelector('.community-live-update');
                if (updates) updates.hidden = false;
            }
        },
        error => {
            console.error('[Community] Error escuchando actividad:', error);
        }
    );
},

updateCommunityBadge: function() {
    const count = Math.max(0, Number(this.communityUnreadCount) || 0);

    if (this.$communityBadge) {
        if (count > 0) {
            this.$communityBadge.hidden = false;
            this.$communityBadge.dataset.count = String(count);
            this.$communityBadge.textContent = count > 99 ? '99+' : String(count);
        } else {
            this.$communityBadge.hidden = true;
            this.$communityBadge.textContent = '0';
            delete this.$communityBadge.dataset.count;
        }
    }

    this.syncAppBadge(count);
},

syncAppBadge: function(count) {
    try {
        if (count > 0 && 'setAppBadge' in navigator) {
            Promise.resolve(navigator.setAppBadge(count)).catch(error => {
                console.warn('[Community] No se pudo actualizar el badge de la PWA:', error);
            });
            return;
        }

        if (count === 0 && 'clearAppBadge' in navigator) {
            Promise.resolve(navigator.clearAppBadge()).catch(error => {
                console.warn('[Community] No se pudo limpiar el badge de la PWA:', error);
            });
        }
    } catch (error) {
        console.warn('[Community] Badging API no disponible:', error);
    }
},
    
   getHighlights: function(dateStr) {
    const saved = this.storage.get(this.getHighlightsKey(dateStr), []);

    if (!Array.isArray(saved)) return [];

    return saved.map(item => {
        if (typeof item === 'string') {
            return { text: item, color: 'yellow' };
        }

        return {
            text: (item.text || '').trim(),
            color: item.color || 'yellow'
        };
    }).filter(item => item.text.length >= 3);
},
    
    hasHighlights: function(dateStr) {
        return this.getHighlights(dateStr).length > 0;
    },
    
    saveHighlights: function(dateStr, highlights) {
    const normalizedMap = new Map();

    highlights.forEach(item => {
        if (!item || !item.text) return;

        const text = item.text.trim();
        const color = item.color || 'yellow';

        if (text.length < 3) return;

        const key = `${text}__${color}`;
        normalizedMap.set(key, { text, color });
    });

    const normalized = Array.from(normalizedMap.values());

    this.storage.set(this.getHighlightsKey(dateStr), normalized);
    this.sendToSW({ type: 'HIGHLIGHTS_UPDATED', date: dateStr });
},
    
   getNote: function(dateStr) {
    if (this.pendingMeditationNotes?.[dateStr]) return this.pendingMeditationNotes[dateStr];
    const defaultNote = { dios: '', aprendizaje: '', respuesta: '', oracion: '' };
    if (this.currentMeditationSessionId) {
        const session = MeditationSessionStorage.get(this.currentMeditationSessionId);
        if (session && session.readingId === dateStr && session.notes) return session.notes;
    }
    return this.storage.get(this.getNoteKey(dateStr), defaultNote);
  },
    
   hasNote: function(dateStr) {
    const note = this.getNote(dateStr);
    return (note.dios?.trim().length > 0) ||
           (note.aprendizaje?.trim().length > 0) ||
           (note.respuesta?.trim().length > 0) ||
           (note.oracion?.trim().length > 0);
    },
    
    saveNote: function(dateStr, noteObj) {
        if (typeof NotebookAnalytics !== 'undefined') {
            noteObj = NotebookAnalytics.updateTimestamps(noteObj);
        }

        this.pendingMeditationNotes = this.pendingMeditationNotes || {};
        this.pendingMeditationNotes[dateStr] = noteObj;
        if (!this.storage.set(this.getNoteKey(dateStr), noteObj)) {
            throw new Error('No se pudo guardar la meditación. Conserva el texto y libera espacio en el dispositivo.');
        }
        
        if (this.currentMeditationSessionId) {
            const session = MeditationSessionStorage.get(this.currentMeditationSessionId);
            if (session && session.readingId === dateStr) {
                session.notes = noteObj;
                session.updatedAt = Date.now();
                this.attachMeditationMetadataSync(session);
                MeditationSessionStorage.save(session);
                this.invalidateMeditationLibraryCache();
            }
        }
        delete this.pendingMeditationNotes[dateStr];
        this.sendToSW({ type: 'NOTE_SAVED', date: dateStr });
    },

    getDevotionalSteps: function() {
        return [
            {
                id: 'dios',
                label: 'Dios',
                title: 'Cómo se muestra Dios aquí',
                icon: '👑',
                context: 'Observa al Padre, al Hijo y al Espíritu Santo en el pasaje.',
                questions: [
                    '¿Qué obras o acciones de Dios aparecen?',
                    '¿Qué revela este texto acerca de su carácter?',
                    '¿Qué declara Dios o qué se dice de Él?'
                ],
                placeholder: '¿Qué revela este texto acerca de Dios?'
            },
            {
                id: 'aprendizaje',
                label: 'Enseñanza',
                title: 'La enseñanza de este pasaje',
                icon: '📖',
                context: 'Busca la enseñanza principal del texto.',
                questions: [
                    '¿Qué intenta comunicar el pasaje?',
                    '¿Qué aprendes de los personajes o circunstancias?',
                    '¿Es una enseñanza positiva, una advertencia o una corrección?'
                ],
                placeholder: '¿Qué ejemplo, advertencia o enseñanza encuentro aquí?'
            },
            {
                id: 'respuesta',
                label: 'Práctica',
                title: 'Lo que pondré en práctica',
                icon: '✅',
                context: 'Escribe una respuesta concreta para hoy.',
                questions: [
                    '¿Qué debo hacer, cambiar o recordar?',
                    '¿Con quién? ¿Qué? ¿Cómo? ¿Dónde? ¿Cuándo?',
                    'Evita respuestas generales; busca algo específico.'
                ],
                placeholder: '¿Qué debo hacer, cambiar o recordar hoy?'
            },
            {
                id: 'oracion',
                label: 'Oración',
                title: 'Mi oración delante de Dios',
                icon: '🙏',
                context: 'Responde a Dios en oración.',
                questions: [
                    'Agradece por la palabra recibida.',
                    'Pide ayuda específica para obedecer.',
                    'Presenta delante de Dios tu decisión o entrega.'
                ],
                placeholder: 'Pídele a Dios que te ayude a vivir y obedecer lo que has comprendido hoy.'
            }
        ];
    },

    getActiveDevotionalStep: function() {
        const steps = this.getDevotionalSteps();
        return steps.findIndex(step => step.id === this.activeNoteField) >= 0
            ? this.activeNoteField
            : steps[0].id;
    },

    setActiveDevotionalStep: function(stepId) {
        const steps = this.getDevotionalSteps();
        if (steps.some(step => step.id === stepId)) {
            this.activeNoteField = stepId;
        }
    },

    // Fase 8: Refactorización de renderizado en sub-funciones
    _renderDevotionalHeader: function(globalStats, activeIndex, totalSteps) {
        const progress = (globalStats.completedSteps / globalStats.totalSteps) * 100;
        return `
            <!-- Fase 7: Autoguardado y Progreso Global -->
            <div class="devotional-analytics-header">
                <div><span class="notebook-save-status" id="notebook-save-status">Tus cambios se guardan aquí</span> <button class="notebook-library-link" type="button" data-action="open-my-meditations">Ver mis meditaciones</button></div>
                <div class="notebook-global-progress" id="notebook-global-progress">${globalStats.completedSteps} de ${globalStats.totalSteps} completadas</div>
            </div>

            <div class="devotional-flow-header">
                <div>
                    <div class="devotional-step-count">Paso ${activeIndex + 1} de ${totalSteps}</div>
                    <div class="devotional-flow-title">Profundiza en Su Voz</div>
                </div>
                <div class="devotional-progress" aria-hidden="true">
                    <span class="devotional-progress-fill" style="width: ${progress}%" id="devotional-progress-fill"></span>
                </div>
            </div>
        `;
    },

    _renderDevotionalStepper: function(steps, activeStep, note, readingDate) {
        return `
            <div class="devotional-stepper" role="tablist" aria-label="Pasos de reflexión">
                ${steps.map((step, index) => {
                    const stepStats = typeof NotebookAnalytics !== 'undefined'
                        ? NotebookAnalytics.getStepStats(note[step.id], this.devotionalReferences ? this.devotionalReferences[step.id] : [])
                        : { isComplete: false };
                    return `
                    <button
                        class="devotional-step-tab devotional-chip ${step.id === activeStep.id ? 'active is-active' : ''} ${stepStats.isComplete ? 'completed is-complete' : ''}"
                        type="button"
                        data-action="devotional-step"
                        data-step="${step.id}"
                        data-date="${readingDate}"
                        role="tab"
                        id="tab-${step.id}"
                        aria-selected="${step.id === activeStep.id ? 'true' : 'false'}">
                        <span class="devotional-step-index">${index + 1}</span>
                        <span class="devotional-step-label">${step.label}</span>
                    </button>
                `}).join('')}
            </div>
        `;
    },

    _renderDevotionalStepCard: function(activeStep, note, readingDate, activeStepStats) {
        return `
            <div class="note-section devotional-step-card active" data-note-section="${activeStep.id}" data-devotional-card="true">
                <div class="note-title">${activeStep.icon} ${activeStep.title}</div>
                <p class="devotional-step-context">${activeStep.context}</p>
                <ul class="devotional-question-list">
                    ${activeStep.questions.map(question => `<li>${question}</li>`).join('')}
                </ul>
                <textarea
                    class="note-textarea devotional-textarea active"
                    data-field="${activeStep.id}"
                    data-note-date="${readingDate}"
                    placeholder="${activeStep.placeholder}">${this.escapeHtml(note[activeStep.id] || '')}</textarea>
                
                <!-- Fase 7: Contadores del Paso -->
                <div class="devotional-step-footer" id="devotional-step-footer-${activeStep.id}">
                    <div class="devotional-step-counters">
                        <span id="step-word-count-${activeStep.id}">${activeStepStats.words} palabras</span> • 
                        <span id="step-char-count-${activeStep.id}">${activeStepStats.chars} caracteres</span>
                    </div>
                    <div class="devotional-step-refs-summary" id="step-refs-summary-${activeStep.id}">
                        ${activeStepStats.refsCount > 0 ? `${activeStepStats.refsCount} referencia${activeStepStats.refsCount > 1 ? 's' : ''}` : ''}
                    </div>
                </div>
            </div>
        `;
    },

    _renderDevotionalNav: function(activeIndex, totalSteps, readingDate) {
        return `
            <div class="devotional-nav">
                <button class="devotional-nav-btn devotional-prev-btn" type="button" data-action="devotional-prev" data-date="${readingDate}" ${activeIndex === 0 ? 'disabled' : ''}>Anterior</button>
                <button class="devotional-nav-btn devotional-nav-btn-primary devotional-next-btn" type="button" data-action="devotional-next" data-date="${readingDate}" ${activeIndex === totalSteps - 1 ? 'disabled' : ''}>Siguiente</button>
            </div>
        `;
    },

    renderDevotionalGuide: function(reading) {
        const startRender = performance.now();
        const steps = this.getDevotionalSteps();
        const activeStepId = this.getActiveDevotionalStep();
        const activeIndex = Math.max(0, steps.findIndex(step => step.id === activeStepId));
        const activeStep = steps[activeIndex];
        const note = this.getNote(reading.date);
        
        const globalStats = typeof NotebookAnalytics !== 'undefined' 
            ? NotebookAnalytics.getGlobalStats(note, this.devotionalReferences) 
            : { completedSteps: 0, totalSteps: steps.length };
            
        const activeStepRefs = this.devotionalReferences && this.devotionalReferences[activeStepId] ? this.devotionalReferences[activeStepId] : [];
        const activeStepStats = typeof NotebookAnalytics !== 'undefined'
            ? NotebookAnalytics.getStepStats(note[activeStepId], activeStepRefs)
            : { words: 0, chars: 0, refsCount: 0, isComplete: false };

        const html = `
            <div class="note-box devotional-flow" data-devotional-flow="v42">
                <div class="note-privacy">🔒 Estas reflexiones se guardan aquí. Puedes sincronizarlas de forma privada desde Ajustes.</div>
                
                ${this._renderDevotionalHeader(globalStats, activeIndex, steps.length)}
                ${this._renderDevotionalStepper(steps, activeStep, note, reading.date)}
                ${this._renderDevotionalStepCard(activeStep, note, reading.date, activeStepStats)}
                ${this._renderDevotionalNav(activeIndex, steps.length, reading.date)}

                <div class="note-actions devotional-actions">
                    <button class="btn-secondary" data-action="complete-session" data-date="${reading.date}">✅ Marcar como completada</button>
                    <button class="btn-secondary" data-action="delete-note" data-date="${reading.date}">Archivar meditación</button>
                </div>
            </div>
        `;
        
        if (typeof NotebookDiagnostics !== 'undefined') NotebookDiagnostics.logTime('renderTime', performance.now() - startRender);
        return html;
    },
    
    migrateLegacyNotebookToSessions: function() {
        const migratedFlag = localStorage.getItem('su-voz-legacy-migrated');
        if (migratedFlag === 'true') return;
        
        console.log('[App] Ejecutando migración de Cuadernillo a Sesiones de Meditación...');
        
        const representedDates = new Set(MeditationSessionStorage.getAllMetadata().map(session => session.readingId));
        // Buscar todas las notas legacy (su-voz-note-YYYY-MM-DD)
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('su-voz-note-')) {
                const dateStr = key.replace('su-voz-note-', '');
                if (representedDates.has(dateStr)) continue;
                const noteObj = this.storage.get(key) || {};
                
                // Si la nota está totalmente vacía (sin texto ni refs), ignorarla
                const hasText = Object.values(noteObj).some(val => typeof val === 'string' && val.trim().length > 0);
                const refs = NotebookStorage.load(dateStr) || {};
                const hasRefs = Object.values(refs).some(arr => Array.isArray(arr) && arr.length > 0);
                
                if (hasText || hasRefs) {
                    const sessionId = crypto.randomUUID();
                    const uiState = NotebookUIStateStorage.load(dateStr) || { pinnedReferences: {} };
                    
                    const session = {
                        id: sessionId,
                        readingId: dateStr,
                        createdAt: noteObj._createdAt || Date.now(),
                        updatedAt: noteObj._lastEditedAt || Date.now(),
                        completedAt: null,
                        status: 'draft',
                        favorite: false,
                        title: `Meditación ${dateStr}`,
                        bibleVersion: this.currentBibleVersion || 'rv1909',
                        bookId: null,
                        chapter: null,
                        verseStart: null,
                        verseEnd: null,
                        notes: noteObj,
                        references: refs
                    };
                    
                    this.attachMeditationMetadataSync(session);
                    MeditationSessionStorage.save(session);
                    this.invalidateMeditationLibraryCache();
                    MeditationSessionUIStateStorage.save(sessionId, uiState);
                    representedDates.add(dateStr);
                    console.log(`[App] Migrada sesión: ${dateStr} -> ${sessionId}`);
                }
            }
        }
        
        localStorage.setItem('su-voz-legacy-migrated', 'true');
    },

    openMeditationSession: function(sessionId) {
        this.currentMeditationSessionId = sessionId;
        const session = MeditationSessionStorage.get(sessionId);
        if (session) {
            this.openNoteDate = session.readingId; // Mantener compatibilidad temporal
            this.devotionalReferences = session.references || {};
            const uiState = MeditationSessionUIStateStorage.load(sessionId);
            this.pinnedReferences = uiState.pinnedReferences || {};
            
            // Las referencias históricas conservan la edición de su sesión, incluso si cambia el lector.
            this.sessionOverrideBibleVersion = session.bibleVersion || null;

            this.resolveMeditationMetadata(session, { persist: true }).catch(error => {
                console.warn('[MeditationMetadata] No se pudo normalizar la meditación abierta:', error);
            });
        }
        this.activeNoteField = null;
    },

    toggleNote: function(readingDate, readingObj = null) {
        // En lugar de solo alternar openNoteDate, buscamos o creamos una sesión
        const isClosing = this.openNoteDate === readingDate;
        if (isClosing) {
            this.openNoteDate = null;
            this.currentMeditationSessionId = null;
            this.sessionOverrideBibleVersion = null;
            this.activeNoteField = null;
            return;
        }

        // Buscar si ya existe una sesión (draft) para este readingId
        const index = MeditationSessionStorage.getAllMetadata();
        let sessionMeta = index.find(m => m.readingId === readingDate && m.status === 'draft');
        
        // Si hay una completada y no hay draft, abrimos la completada (para lectura)
        if (!sessionMeta) {
            sessionMeta = index.find(m => m.readingId === readingDate && m.status !== 'archived');
        }

        if (sessionMeta) {
            this.openMeditationSession(sessionMeta.id);
        } else {
            // Crear nueva sesión
            const newId = crypto.randomUUID();
            let bookId = null, chapter = null, verseStart = null, verseEnd = null, title = `Reflexión ${readingDate}`;
            if (readingObj) {
                bookId = readingObj.bookId;
                chapter = readingObj.chapter;
                verseStart = readingObj.verse;
                title = `${readingObj.book} ${readingObj.chapter}`;
            }
            const session = {
                id: newId,
                readingId: readingDate,
                createdAt: Date.now(),
                updatedAt: Date.now(),
                completedAt: null,
                status: 'draft',
                favorite: false,
                title: title,
                bibleVersion: this.getDailyReadingVersionId(readingObj) || RVR1960_VERSION_ID,
                bookId: bookId,
                chapter: chapter,
                verseStart: verseStart,
                verseEnd: verseEnd,
                notes: { dios: '', aprendizaje: '', respuesta: '', oracion: '' },
                references: {}
            };
            this.attachMeditationMetadataSync(session, readingObj);
            MeditationSessionStorage.save(session);
            this.invalidateMeditationLibraryCache();
            MeditationSessionUIStateStorage.save(newId, { pinnedReferences: {} });
            this.openMeditationSession(newId);
        }
    },

    getOrCreateSlidingNotebookPanel: function() {
        let panel = document.querySelector('.sliding-notebook-panel');

        if (!panel) {
            panel = document.createElement('section');
            panel.className = 'sliding-notebook-panel';
            panel.setAttribute('aria-label', 'Cuadernillo de meditación');
            panel.innerHTML = `
                <header class="sliding-notebook-header">
                    <div class="sliding-notebook-grab-handle" aria-hidden="true"></div>
                    <div class="sliding-notebook-title">Mi meditación</div>
                    <button class="sliding-notebook-close" type="button" data-action="close-sliding-notebook" aria-label="Cerrar editor de meditación">×</button>
                </header>

                <div class="sliding-notebook-body"></div>
            `;
            this.$content.appendChild(panel);
        }

        this.slidingNotebookPanel = panel;
        return panel;
    },

    openSlidingNotebook: function(reading) {
        if (!reading) return;

        const panel = this.getOrCreateSlidingNotebookPanel();
        const header = panel.querySelector('.sliding-notebook-header');
        const body = panel.querySelector('.sliding-notebook-body');

        if (!header || !body) return;

        const isLibraryEditor = document.body.classList.contains('meditation-library-editor-open');
        const previousBodyScrollTop = isLibraryEditor ? body.scrollTop : 0;
        body.innerHTML = this.renderDevotionalGuide(reading);
        document.body.classList.add('deepening-mode');

        if (isLibraryEditor) {
            panel.style.transform = 'translateY(0)';
            panel.style.transition = '';
            body.scrollTop = previousBodyScrollTop;
            return;
        }

        if (window.NotebookGestureController) {
            window.NotebookGestureController.init(panel, header);
            window.NotebookGestureController.show();
        }
    },

    getMeditationLearningReturn: function() {
        if (this.meditationLearningReturn) return this.meditationLearningReturn;
        try {
            const context = JSON.parse(window.sessionStorage?.getItem('su-voz-meditation-learning-return') || 'null');
            if (context && /^\d{4}-\d{2}-\d{2}$/.test(context.date)
                && typeof context.sessionId === 'string' && context.sessionId.length <= 128
                && ['dios', 'ensenanza', 'aplicacion', 'oracion'].includes(context.lesson)) {
                return this.meditationLearningReturn = context;
            }
        } catch { /* The meditation is independent of this optional return shortcut. */ }
        return null;
    },

    openMeditationLearning: async function(lesson, date) {
        if (!['dios', 'ensenanza', 'aplicacion', 'oracion'].includes(lesson) || this.openNoteDate !== date) return false;
        const context = { date, lesson, sessionId: this.currentMeditationSessionId, state: window.DeepeningShell.getState() };
        if (!context.sessionId || await window.DeepeningShell.unmount() === false) return false;
        this.meditationLearningReturn = context;
        try { window.sessionStorage?.setItem('su-voz-meditation-learning-return', JSON.stringify(context)); }
        catch { /* Keep the return in memory; no meditation text is copied here. */ }
        this.navigate('workshop', lesson);
        return true;
    },

    returnToMeditationFromLearning: async function() {
        const context = this.getMeditationLearningReturn();
        if (!context || this.meditationLearningReturning) return false;
        this.meditationLearningReturning = true;
        try {
            const cached = this.monthlyReadingsCache?.[context.date.slice(0, 7)]?.find(item => item.date === context.date)
                || this.data?.find(item => item.date === context.date);
            const reading = cached || await this.getReadingByDate(context.date);
            const session = MeditationSessionStorage.get(context.sessionId);
            if (!reading || !session || session.readingId !== context.date || session.status === 'archived') {
                this.showToast('No se pudo abrir esa meditación. Puedes encontrarla en Mis meditaciones.');
                return false;
            }
            const hash = `#reading/${context.date}`;
            history.pushState(null, '', hash);
            const navigation = this.handleRoute();
            navigation.catch(() => {});
            if (window.location.hash !== hash) { await navigation; return false; }
            this.openMeditationSession(context.sessionId);
            // Focus inside the return tap; awaiting the route first loses iOS keyboard activation.
            const shell = this.openDeepeningShell(reading, { ...context.state, focusEditor: true });
            await navigation;
            if (!shell || window.location.hash !== hash) return false;
            this.meditationLearningReturn = null;
            try { window.sessionStorage?.removeItem('su-voz-meditation-learning-return'); } catch { /* Optional shortcut only. */ }
            return true;
        } catch (error) {
            this.showToast('No se pudo volver a la meditación. Reintenta cuando tengas conexión; tu reflexión se conserva.');
            return false;
        } finally {
            this.meditationLearningReturning = false;
        }
    },

    openDeepeningShell: function(reading, returnState = null) {
        if (!reading || !window.DeepeningShell) {
            this.openSlidingNotebook(reading);
            return;
        }

        const readingText = this.getDailyReadingText(reading);
        const commentaryRange = parseCommentaryReference(reading.reference);
        const readingHtml = this.renderVerseText(readingText, reading.date) + this.renderDailyReadingCopyright(reading);
        const versions = [
            { id: 'rvr60', label: 'RVR60' },
            { id: 'ntv', label: 'NTV' },
            { id: 'tla', label: 'TLA' }
        ].filter(version => reading.versions?.[version.id]);

        this.meditationOriginHash = window.location.hash || '#home';
        return window.DeepeningShell.mount({
            reading,
            readingHtml,
            versions,
            currentVersion: reading.versions?.[returnState?.reading?.version] ? returnState.reading.version : this.currentVersion,
            initialNote: this.getNote(reading.date),
            initialUIState: returnState?.meditation || this.getDeepeningPanelUIState(reading.date),
            initialReadingState: returnState?.reading,
            initialSaveError: Boolean(this.pendingMeditationNotes?.[reading.date]),
            focusEditor: returnState?.focusEditor === true,
            renderIcon: readingIcon,
            onLearn: lesson => this.openMeditationLearning(lesson, reading.date),
            onCommentaryOpen: commentaryRange ? ({ anchor, onClose }) => {
                const mountRoot = document.getElementById('deepening-root');
                if (!mountRoot || mountRoot.hidden) return;
                this.getCommentaryPanel().open({ anchor, range: commentaryRange, mountRoot,
                    returnLabel: 'Seguir meditando', onClose,
                    isCurrent: () => window.DeepeningShell?.isMounted?.() && !mountRoot.hidden });
            } : null,
            onCommentaryClose: () => this.commentaryPanel?.close({ restoreFocus: false }),
            onBackup: () => this.exportAllData(),
            getReadingHtml: versionId => this.renderVerseText(
                this.getDailyReadingText(reading, versionId),
                reading.date
            ) + this.renderDailyReadingCopyright(reading, versionId),
            onVersionChange: () => {
                if (this.dailyReadingVoiceRequest || (this.dailyReadingVoice.date === reading.date && this.dailyReadingVoice.status !== 'idle')) {
                    this.stopDailyReadingVoice(true);
                }
            },
            onVoiceToggle: versionId => {
                const rawText = this.getDailyReadingText(reading, versionId);
                const cleanText = this.getCleanDailyReadingText(reading, rawText);
                this.pauseOrResumeDailyReadingVoice(reading.date, cleanText, versionId);
            },
            onVoiceStop: () => this.stopDailyReadingVoice(),
            getVoiceState: () => {
                const isSameReading = this.dailyReadingVoice.date === reading.date;
                return {
                    status: isSameReading ? this.dailyReadingVoice.status : 'idle',
                    date: this.dailyReadingVoice.date
                };
            },
            onAutoSave: (note, uiState, metadata = {}) => {
                if (!note) {
                    this.stopDailyReadingVoice(true);
                    return;
                }

                if (metadata.noteChanged) {
                    this.saveNote(reading.date, note);
                }

                if (metadata.noteChanged || metadata.uiChanged) {
                    this.saveDeepeningPanelUIState(reading.date, uiState);
                }
            },
            onSaveError: () => this.showToast('No se pudo guardar. Tu texto sigue abierto; reintenta o guarda un respaldo.', 7000),
            onRestore: () => {
                if (this.openNoteDate === reading.date) {
                    this.toggleNote(reading.date, reading);
                }
                if (this.currentView === 'calendar') this.renderCalendar();
            }
        });
    },

    closeSlidingNotebook: function() {
        if (document.body.classList.contains('meditation-library-editor-open')) {
            const panel = document.querySelector('.sliding-notebook-panel');
            if (panel) {
                panel.style.transform = 'translateY(100%)';
            }
            document.body.classList.remove('deepening-mode');
            return;
        }

        if (window.NotebookGestureController) {
            window.NotebookGestureController.hide();
        }

        document.body.classList.remove('deepening-mode');
    },
   deleteNote: function(dateStr) {
        if (this.currentMeditationSessionId) {
            const session = MeditationSessionStorage.get(this.currentMeditationSessionId);
            if (session && session.readingId === dateStr) {
                session.status = 'archived';
                session.updatedAt = Date.now();
                this.attachMeditationMetadataSync(session);
                MeditationSessionStorage.save(session);
                this.invalidateMeditationLibraryCache();
                
                this.openNoteDate = null;
                this.currentMeditationSessionId = null;
                this.sessionOverrideBibleVersion = null;
                this.activeNoteField = null;
                
                this.showToast('Meditación archivada');
            }
        }
    },
    
    changeFontSize: function(delta) {
        let current = this.settings.fontSize;
         current += delta;

        if (current < 0.9) current = 0.9;
        if (current > 1.6) current = 1.6;

        this.settings.fontSize = current;
        localStorage.setItem('reading-size', current);
        document.documentElement.style.setProperty('--reading-size', current + 'rem');

        this.storage.set('su-voz-settings', this.settings);
    },
    
   scheduleRender: function() {
    if (this.renderScheduled) return;
    this.renderScheduled = true;

    requestAnimationFrame(() => {
        this.handleRoute().catch(error => {
            console.error('[Route] Error en render programado:', error);
        }).finally(() => {
            this.renderScheduled = false;
        });
    });
},
    
    showToast: function(message, duration = 3000) {
        // Eliminar toast existente
        const existing = document.querySelector('.toast-message');
        if (existing) existing.remove();
        
        const toast = document.createElement('div');
        toast.className = 'toast-message';
        toast.textContent = message;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.add('show');
        }, 10);
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    },

    getVerseImageFormat(formatKey) {
    return getVerseImageFormat(formatKey);
},

validateVerseImageState: function() {
    const safeState = validateVerseImageState({
        template: this.verseImageTemplate,
        format: this.verseImageFormat,
        textSize: this.verseImageTextSize
    });

    this.verseImageTemplate = safeState.template;
    this.verseImageFormat = safeState.format;
    this.verseImageTextSize = safeState.textSize;

    return safeState;
},

applyVerseImageFormat: function() {
    const canvas = this.$verseImageCanvas;

    if (!canvas) return;

    this.validateVerseImageState();

    const format = this.getVerseImageFormat(this.verseImageFormat);

    canvas.width = format.width;
    canvas.height = format.height;

    canvas.dataset.format = format.key;

    const previewWrap = canvas.closest('.verse-image-preview-wrap');

    if (previewWrap) {
        previewWrap.classList.remove(
            'format-post',
            'format-story',
            'format-square'
        );

        previewWrap.classList.add(`format-${format.key}`);
    }
},

    renderVerseImagePreview: function() {
    const canvas = this.$verseImageCanvas;
    if (!canvas) return null;
        
    this.applyVerseImageFormat();
        
    const ctx = canvas.getContext('2d');
    const selectedText = (this.verseImageText || this.currentSelectedText || '').replace(/\s+/g, ' ').trim();
    const reference = this.verseImageReference || this.getSelectedTextReferenceLabelSync();
    const versionLabel = this.verseImageVersionLabel || this.getSelectedTextVersionLabel();
    const sourceLabel = this.verseImageSource === 'bible'
        ? 'Pasaje bíblico'
        : 'Lectura bíblica diaria';
    this.validateVerseImageState();
    this.verseImageShowLink = true;

    const template = this.getVerseImageTemplate(this.verseImageTemplate);

    if (template.key === 'sinai') {
        const backgroundImage = this.getLoadedVerseImageBackground(template.backgroundImage);

        if (template.backgroundImage && !backgroundImage) {
            this.loadVerseImageBackground(template.backgroundImage).then((image) => {
                if (image && this.verseImageTemplate === 'sinai') {
                    this.renderVerseImagePreview();
                }
            });
        }

        try {
            this.drawVerseImageBackgroundSinai(ctx, canvas, template, backgroundImage);
        } catch (error) {
            console.warn('[Verse image] No se pudo dibujar Sinaí. Usando fondo estándar.', error);
            this.drawVerseImageBackgroundPremium(ctx, canvas, template);
        }
    } else {
        this.drawVerseImageBackgroundPremium(ctx, canvas, template);
    }

    this.drawVerseImageTextPremium(ctx, canvas, selectedText, reference, template, versionLabel, sourceLabel);

    canvas.classList.remove('is-refreshing');
    void canvas.offsetWidth;
    canvas.classList.add('is-refreshing');

    return canvas;
},

getVerseImageTemplate(templateKey) {
    return getVerseImageTemplate(templateKey);
},

getLoadedVerseImageBackground: function(src) {
    if (!src || !this._verseImageBackgroundCache) return null;

    const entry = this._verseImageBackgroundCache[src];

    return entry?.status === 'loaded' ? entry.image : null;
},

loadVerseImageBackground: function(src) {
    if (!src || typeof Image === 'undefined') {
        return Promise.resolve(null);
    }

    this._verseImageBackgroundCache = this._verseImageBackgroundCache || {};

    const cached = this._verseImageBackgroundCache[src];

    if (cached?.status === 'loaded') return Promise.resolve(cached.image);
    if (cached?.status === 'failed') return Promise.resolve(null);
    if (cached?.promise) return cached.promise;

    const promise = new Promise((resolve) => {
        const image = new Image();

        image.onload = () => {
            this._verseImageBackgroundCache[src] = {
                status: 'loaded',
                image
            };
            resolve(image);
        };

        image.onerror = () => {
            this._verseImageBackgroundCache[src] = {
                status: 'failed',
                image: null
            };
            resolve(null);
        };

        image.src = src;
    });

    this._verseImageBackgroundCache[src] = {
        status: 'loading',
        promise
    };

    return promise;
},

drawImageCover: function(ctx, image, canvas) {
    const imageRatio = image.naturalWidth / image.naturalHeight;
    const canvasRatio = canvas.width / canvas.height;
    const drawHeight = imageRatio > canvasRatio
        ? canvas.height
        : canvas.width / imageRatio;
    const drawWidth = imageRatio > canvasRatio
        ? canvas.height * imageRatio
        : canvas.width;
    const drawX = (canvas.width - drawWidth) / 2;
    const drawY = (canvas.height - drawHeight) / 2;

    ctx.drawImage(image, drawX, drawY, drawWidth, drawHeight);
},

drawVerseImageBackgroundPremium: function(ctx, canvas, template) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, template.background[0]);
    gradient.addColorStop(0.52, template.background[1]);
    gradient.addColorStop(1, template.background[2]);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.globalAlpha = 0.9;

    ctx.fillStyle = template.accent;
    ctx.beginPath();
    ctx.arc(900, 230, 310, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(155, 1090, 380, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    ctx.save();
    ctx.strokeStyle = template.border;
    ctx.lineWidth = 2;

   const frameX = 105;
const frameY = canvas.height * 0.10;
const frameW = canvas.width - 210;
const frameH = canvas.height * 0.78;

for (let i = 0; i < 7; i++) {
    ctx.globalAlpha = 0.06 + i * 0.018;

    this.roundRect(
        ctx,
        frameX + i * 10,
        frameY + i * 10,
        frameW - i * 20,
        frameH - i * 20,
        46
    );

    ctx.stroke();
}

    ctx.restore();

    const cardX = 88;
const cardY = canvas.height * 0.088;
const cardW = canvas.width - 176;
const cardH = canvas.height * 0.825;
const cardRadius = 52;

ctx.fillStyle = template.card;
this.roundRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
ctx.fill();

ctx.strokeStyle = template.border;
ctx.lineWidth = 2.5;
this.roundRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
ctx.stroke();

ctx.fillStyle = template.accent;
this.roundRect(
    ctx,
    cardX + 118,
    cardY + 76,
    cardW - 236,
    5,
    5
);
ctx.fill();
},

drawVerseImageBackgroundSinai: function(ctx, canvas, template, backgroundImage = null) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (backgroundImage) {
        this.drawImageCover(ctx, backgroundImage, canvas);
        ctx.fillStyle = 'rgba(3,8,20,0.60)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const textShade = ctx.createLinearGradient(0, canvas.height * 0.16, 0, canvas.height * 0.84);
        textShade.addColorStop(0, 'rgba(3,8,20,0.18)');
        textShade.addColorStop(0.32, 'rgba(3,8,20,0.44)');
        textShade.addColorStop(0.62, 'rgba(3,8,20,0.40)');
        textShade.addColorStop(1, 'rgba(3,8,20,0.18)');

        ctx.fillStyle = textShade;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
        const verticalGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
        verticalGradient.addColorStop(0, '#030814');
        verticalGradient.addColorStop(0.34, template.background[0]);
        verticalGradient.addColorStop(0.68, template.background[1]);
        verticalGradient.addColorStop(1, template.background[2]);

        ctx.fillStyle = verticalGradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    const distantLight = ctx.createRadialGradient(
        canvas.width * 0.5,
        canvas.height * 0.28,
        canvas.width * 0.04,
        canvas.width * 0.5,
        canvas.height * 0.28,
        canvas.width * 0.72
    );
    distantLight.addColorStop(0, 'rgba(223,189,120,0.24)');
    distantLight.addColorStop(0.36, 'rgba(223,189,120,0.10)');
    distantLight.addColorStop(1, 'rgba(223,189,120,0)');

    ctx.fillStyle = distantLight;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = 'rgba(255,247,232,0.18)';
    ctx.lineWidth = 1;

    for (let y = canvas.height * 0.18; y < canvas.height * 0.86; y += 34) {
        ctx.beginPath();
        ctx.moveTo(canvas.width * 0.14, y);
        ctx.lineTo(canvas.width * 0.86, y + Math.sin(y * 0.018) * 8);
        ctx.stroke();
    }

    ctx.fillStyle = 'rgba(255,247,232,0.16)';

    for (let i = 0; i < 70; i++) {
        const x = ((i * 149) % 860) + 110;
        const y = ((i * 211) % Math.floor(canvas.height * 0.70)) + canvas.height * 0.12;
        const radius = i % 5 === 0 ? 1.4 : 0.75;

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();

    const vignette = ctx.createRadialGradient(
        canvas.width * 0.5,
        canvas.height * 0.46,
        canvas.width * 0.18,
        canvas.width * 0.5,
        canvas.height * 0.46,
        canvas.width * 0.78
    );
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(0.62, backgroundImage ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.16)');
    vignette.addColorStop(1, backgroundImage ? 'rgba(0,0,0,0.66)' : 'rgba(0,0,0,0.58)');

    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const frameX = 105;
    const frameY = canvas.height * 0.10;
    const frameW = canvas.width - 210;
    const frameH = canvas.height * 0.78;

    ctx.save();
    ctx.strokeStyle = 'rgba(226,191,122,0.17)';
    ctx.lineWidth = 2;

    for (let i = 0; i < 5; i++) {
        ctx.globalAlpha = 0.08 + i * 0.016;
        this.roundRect(
            ctx,
            frameX + i * 11,
            frameY + i * 11,
            frameW - i * 22,
            frameH - i * 22,
            46
        );
        ctx.stroke();
    }

    ctx.restore();

    const cardX = 88;
    const cardY = canvas.height * 0.088;
    const cardW = canvas.width - 176;
    const cardH = canvas.height * 0.825;
    const cardRadius = 52;

    ctx.fillStyle = 'rgba(255,250,240,0.058)';
    this.roundRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
    ctx.fill();

    ctx.strokeStyle = 'rgba(226,191,122,0.14)';
    ctx.lineWidth = 2;
    this.roundRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
    ctx.stroke();

    ctx.fillStyle = 'rgba(226,191,122,0.22)';
    this.roundRect(
        ctx,
        cardX + 118,
        cardY + 76,
        cardW - 236,
        5,
        5
    );
    ctx.fill();
},

getVerseImageLayout: function(canvas) {
    const safeState = this.validateVerseImageState();
    const format = canvas.dataset.format || safeState.format;

    const layouts = {
        post: {
            headerY: 250,
            quoteY: 345,
            textCenterYShort: 585,
            textCenterYMedium: 625,
            textCenterYLong: 655,
            textMaxWidth: 620,
            textFontSize: 48,
            lineHeight: 60,
            referenceY: 930,
            subtitleY: 1005,
            dividerY: 1052,
            linkY: 1115
        },

        story: {
            headerY: 350,
            quoteY: 470,
            textCenterYShort: 820,
            textCenterYMedium: 875,
            textCenterYLong: 930,
            textMaxWidth: 680,
            textFontSize: 54,
            lineHeight: 68,
            referenceY: 1370,
            subtitleY: 1460,
            dividerY: 1515,
            linkY: 1595
        },

    square: {
    headerY: 220,
    quoteY: 315,

    textCenterYShort: 535,
    textCenterYMedium: 560,
    textCenterYLong: 545,

    textMaxWidth: 720,

    textFontSize: 48,
    lineHeight: 58,

    referenceY: 785,
    subtitleY: 840,
    dividerY: 880,
    linkY: 935
    }
    };

   const layout = { ...(layouts[format] || layouts.post) };

const textSize = safeState.textSize;

const sizeProfiles = {
    compact: {
        fontDelta: -6,
        lineDelta: -8,
        widthDelta: 70
    },

    normal: {
        fontDelta: 0,
        lineDelta: 0,
        widthDelta: 0
    },

    large: {
        fontDelta: 6,
        lineDelta: 7,
        widthDelta: -55
    }
};

const profile = sizeProfiles[textSize] || sizeProfiles.normal;

layout.textFontSize += profile.fontDelta;
layout.lineHeight += profile.lineDelta;
layout.textMaxWidth += profile.widthDelta;

return layout;
},

drawVerseImageTextPremium: function(ctx, canvas, text, reference, template, versionLabel = '', sourceLabel = 'Lectura bíblica diaria') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    const layout = this.getVerseImageLayout(canvas);
    const isSinaiTemplate = template.key === 'sinai';
    const headerFont = isSinaiTemplate
        ? '600 26px "Cormorant Garamond", Georgia, serif'
        : '500 26px Inter, Arial, sans-serif';
    const quoteFont = isSinaiTemplate
        ? '96px "Cormorant Garamond", Georgia, serif'
        : '96px Merriweather, Georgia, serif';
    const verseFont = isSinaiTemplate
        ? `600 ${layout.textFontSize}px "Cormorant Garamond", Georgia, serif`
        : `500 ${layout.textFontSize}px "Cormorant Garamond", serif`;
    const referenceFont = isSinaiTemplate
        ? '600 34px "Cormorant Garamond", Georgia, serif'
        : '600 34px Inter, Arial, sans-serif';
    const subtitleFont = isSinaiTemplate
        ? '500 24px "Cormorant Garamond", Georgia, serif'
        : '500 24px Inter, Arial, sans-serif';
    const linkFont = isSinaiTemplate
        ? '500 20px "Cormorant Garamond", Georgia, serif'
        : '500 20px Inter, Arial, sans-serif';
    ctx.shadowColor = isSinaiTemplate ? 'rgba(0,0,0,0.38)' : 'transparent';
    ctx.shadowBlur = isSinaiTemplate ? 7 : 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = isSinaiTemplate ? 2 : 0;

    ctx.fillStyle = template.muted;
    ctx.font = headerFont;
    ctx.fillText('SU VOZ A DIARIO', canvas.width / 2, layout.headerY);

    ctx.fillStyle = template.accent;
    ctx.font = quoteFont;
    ctx.fillText('“', canvas.width / 2, layout.quoteY);

   ctx.fillStyle = template.quote;

/* Tipografía mucho más elegante */
ctx.font = verseFont;

const cleanText = text.length > 430
    ? `${text.slice(0, 430).trim()}…`
    : text;

/* Más aire visual */
const lines = this.getCanvasTextLines(ctx, cleanText, layout.textMaxWidth);

const maxLines = 11;

const finalLines = lines.length > maxLines
    ? [...lines.slice(0, maxLines - 1), `${lines[maxLines - 1]}…`]
    : lines;

/* Interlineado editorial */
const lineHeight = isSinaiTemplate
    ? layout.lineHeight + 4
    : layout.lineHeight;

const totalHeight = finalLines.length * lineHeight;

/* Ajuste dinámico según cantidad de líneas */
let centerY = layout.textCenterYShort;

if (finalLines.length >= 7) {
    centerY = layout.textCenterYMedium;
}

if (finalLines.length >= 9) {
    centerY = layout.textCenterYLong;
}

const startY = centerY - totalHeight / 2;

finalLines.forEach((line, index) => {
    ctx.fillText(
        line,
        canvas.width / 2,
        startY + index * lineHeight
    );
});

    ctx.fillStyle = template.reference;
    ctx.font = referenceFont;
    const referenceWithVersion = versionLabel
        ? `${reference} · ${versionLabel}`
        : reference;

    ctx.fillText(referenceWithVersion, canvas.width / 2, layout.referenceY);
    
    ctx.fillStyle = template.muted;
    ctx.font = subtitleFont;
    ctx.fillText(sourceLabel, canvas.width / 2, layout.subtitleY);
    
   if (this.verseImageShowLink) {
    if (isSinaiTemplate) {
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
    }

    ctx.fillStyle = template.border;
    this.roundRect(ctx, 360, layout.dividerY, 360, 2, 2);
    ctx.fill();

    if (isSinaiTemplate) {
        ctx.shadowColor = 'rgba(0,0,0,0.32)';
        ctx.shadowBlur = 5;
        ctx.shadowOffsetY = 1;
    }

    ctx.fillStyle = template.muted;
    ctx.font = linkFont;
    ctx.fillText(
        'suvoz.app',
        canvas.width / 2,
        layout.linkY
    );
}

ctx.shadowColor = 'transparent';
ctx.shadowBlur = 0;
ctx.shadowOffsetX = 0;
ctx.shadowOffsetY = 0;
},

    openVerseImageEditor: async function() {
    if (!this.$verseImagePanel || !this.$verseImageCanvas) {
        this.showToast('El editor de imagen no está disponible');
        return;
    }

const selectedText = (this.currentSelectedText || '').replace(/\s+/g, ' ').trim();

if (!selectedText) {
    this.showToast('Selecciona un texto primero');
    return;
}

	this.verseImageText = selectedText;
	this.verseImageReference = await this.getSelectedTextReferenceLabel();
this.verseImageVersionLabel = this.getSelectedTextVersionLabel();
this.verseImageSource = this.getSelectedTextSource();

this.hideSelectionPanel();

setTimeout(() => {
    this.validateVerseImageState();

    this.$verseTemplateButtons.forEach(button => {
        button.classList.toggle(
            'is-active',
            button.dataset.template === this.verseImageTemplate
        );
    });

    this.renderVerseImagePreview();

    this.$verseImagePanel.classList.add('visible');
    this.$verseImagePanel.setAttribute('aria-hidden', 'false');

    document.body.classList.add('verse-image-open');
}, 180);

return;
},

closeVerseImageEditor: function() {
    if (!this.$verseImagePanel) return;

    this.$verseImagePanel.classList.remove('visible');
    this.$verseImagePanel.setAttribute('aria-hidden', 'true');

    document.body.classList.remove('verse-image-open');
},

getVerseImageBlob: function() {
    return new Promise((resolve) => {
        const canvas = this.renderVerseImagePreview();

        if (!canvas) {
            resolve(null);
            return;
        }

        canvas.toBlob((blob) => {
            resolve(blob);
        }, 'image/png', 0.95);
    });
},

blobToBase64: function(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            const result = String(reader.result || '');
            const separatorIndex = result.indexOf(',');

            if (separatorIndex < 0) {
                reject(new Error('No se pudo codificar la imagen'));
                return;
            }

            resolve(result.slice(separatorIndex + 1));
        };
        reader.onerror = () => reject(reader.error || new Error('No se pudo leer la imagen'));
        reader.readAsDataURL(blob);
    });
},

shareImageBlobNative: async function(blob, fileName, title, text) {
    const Filesystem = this.getCapacitorPlugin('Filesystem');
    const Share = this.getCapacitorPlugin('Share');

    if (!Filesystem?.writeFile || !Filesystem?.getUri || !Share?.share) {
        throw new Error('Los plugins nativos para compartir imágenes no están disponibles');
    }

    const base64Data = await this.blobToBase64(blob);
    const path = `shared-images/${Date.now()}-${fileName}`;

    await Filesystem.writeFile({
        path,
        data: base64Data,
        directory: 'CACHE',
        recursive: true
    });

    const { uri } = await Filesystem.getUri({
        path,
        directory: 'CACHE'
    });

    if (!uri) {
        throw new Error('No se obtuvo la ruta temporal de la imagen');
    }

    await Share.share({
        title,
        text,
        files: [uri],
        dialogTitle: 'Compartir imagen'
    });
},

saveImageBlobNative: async function(blob, fileName) {
    const ImageSaver = this.getCapacitorPlugin('ImageSaver');

    if (!ImageSaver?.saveImage) {
        throw new Error('El guardado nativo de imágenes no está disponible');
    }

    const base64Data = await this.blobToBase64(blob);
    const result = await ImageSaver.saveImage({
        data: base64Data,
        fileName,
        mimeType: 'image/png',
        album: 'Su Voz a Diario'
    });

    if (!result?.uri) {
        throw new Error('Android no confirmó el guardado de la imagen');
    }

    return result;
},

shareImageBlobWeb: async function(blob, fileName, title, text) {
    const file = new File([blob], fileName, { type: 'image/png' });

    if (!navigator.share ||
        !navigator.canShare ||
        !navigator.canShare({ files: [file] })) {
        return false;
    }

    await navigator.share({
        title,
        text,
        files: [file]
    });

    return true;
},

isSecureFileShareContext: function() {
    const hostname = String(window.location.hostname || '').toLowerCase();
    const isLocalhost = hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname === '::1';

    return window.isSecureContext ||
        window.location.protocol === 'https:' ||
        isLocalhost;
},

downloadImageBlobWeb: function(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
},

restoreImageEditorInteractionState: function() {
    const panelIsVisible = this.$verseImagePanel?.classList.contains('visible');
    const sheet = this.$verseImagePanel?.querySelector('.verse-image-sheet');

    this.$selectionPanel?.classList.remove('visible', 'note-mode', 'note-view-mode');
    document.body.classList.remove('selection-panel-open', 'keyboard-open');

    if (document.body.style.overflow === 'hidden') {
        document.body.style.removeProperty('overflow');
    }

    if (document.documentElement.style.overflow === 'hidden') {
        document.documentElement.style.removeProperty('overflow');
    }

    if (this.$verseImagePanel) {
        this.$verseImagePanel.style.removeProperty('pointer-events');
    }

    if (sheet) {
        sheet.style.removeProperty('pointer-events');
        sheet.style.removeProperty('overflow-y');
    }

    if (panelIsVisible) {
        this.$verseImagePanel.setAttribute('aria-hidden', 'false');
        document.body.classList.add('verse-image-open');
        return;
    }

    document.body.classList.remove('verse-image-open');
},

downloadVerseImage: async function() {
    const blob = await this.getVerseImageBlob();

    if (!blob) {
        this.showToast('No se pudo crear la imagen');
        return;
    }

    const reference = this.verseImageReference || await this.getSelectedTextReferenceLabel();
    const safeReference = reference
        .replace(/[^\wáéíóúÁÉÍÓÚñÑ-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase();

    const fileName = safeReference
        ? `su-voz-${safeReference}.png`
        : 'su-voz-a-diario.png';

    try {
        if (this.isCapacitorAndroid()) {
            await this.saveImageBlobNative(blob, fileName);
            this.showToast('Imagen guardada en Galería');
            return;
        }

        if (isIOSDevice()) {
            if (!this.isSecureFileShareContext()) {
                this.showToast(
                    'En iPhone, la descarga directa desde navegador puede estar limitada. Prueba desde suvoz.app o usa Compartir para guardar la imagen.',
                    6000
                );
                return;
            }

            const shared = await this.shareImageBlobWeb(
                blob,
                fileName,
                reference,
                'Guarda esta imagen en Fotos desde el menú Compartir'
            );

            if (!shared) {
                this.showToast(
                    'En iPhone, la descarga directa desde navegador puede estar limitada. Prueba desde suvoz.app o usa Compartir para guardar la imagen.',
                    6000
                );
                return;
            }

            this.showToast('Si elegiste “Guardar imagen”, la imagen ya quedó guardada en Fotos.', 4500);
            return;
        }

        this.downloadImageBlobWeb(blob, fileName);
        this.showToast('Imagen descargada');
    } catch (error) {
        if (error?.name === 'AbortError') {
            console.log('[Verse Image] Guardado cancelado por el usuario');
            return;
        }

        if (isIOSDevice()) {
            console.warn('[Verse Image] No se pudo abrir el guardado de iOS:', error);
            this.showToast(
                'En iPhone, la descarga directa desde navegador puede estar limitada. Prueba desde suvoz.app o usa Compartir para guardar la imagen.',
                6000
            );
            return;
        }

        console.error('[Verse Image] Error guardando:', error);
        this.showToast('No se pudo guardar la imagen');
    } finally {
        this.restoreImageEditorInteractionState();
    }
},

shareVerseImageFromEditor: async function() {
    const blob = await this.getVerseImageBlob();

    if (!blob) {
        this.showToast('No se pudo crear la imagen');
        return;
    }

    const reference = this.verseImageReference || await this.getSelectedTextReferenceLabel();
    const fileName = 'su-voz-a-diario.png';

    try {
        if (this.isCapacitorAndroid()) {
            await this.shareImageBlobNative(
                blob,
                fileName,
                reference,
                `${reference} · https://suvoz.app`
            );
            this.trackAnalyticsEvent('share', {
                content_type: 'verse_image',
                method: 'native_share',
                source: this.verseImageSource || 'home'
            });

            this.closeVerseImageEditor();
            this.hideSelectionPanel();
            window.getSelection()?.removeAllRanges();
            return;
        }

        if (isIOSDevice() && !this.isSecureFileShareContext()) {
            this.showToast(
                'Para compartir archivos desde iPhone, prueba desde la versión publicada en HTTPS.',
                5500
            );
            return;
        }

        const shared = await this.shareImageBlobWeb(
            blob,
            fileName,
            reference,
            `${reference} · https://suvoz.app`
        );

        if (!shared) {
            const message = isIOSDevice()
                ? 'Para compartir archivos desde iPhone, prueba desde la versión publicada en HTTPS.'
                : 'Tu navegador no permite compartir archivos';

            this.showToast(message, 5500);
            return;
        }

        this.trackAnalyticsEvent('share', {
            content_type: 'verse_image',
            method: 'native_share',
            source: this.verseImageSource || 'home'
        });
        this.showToast('Imagen compartida');
    } catch (error) {
        if (error?.name === 'AbortError') {
            console.log('[Verse Image] Compartir cancelado por el usuario');
            return;
        }

        console.error('[Verse Image] Error compartiendo:', error);
        this.showToast('No se pudo compartir la imagen');
    } finally {
        this.restoreImageEditorInteractionState();
    }
},

    shareSelectedTextAsImage: async function() {
    const selectedText = (this.currentSelectedText || '').replace(/\s+/g, ' ').trim();

    if (!selectedText) {
        this.showToast('Selecciona un texto primero');
        return;
    }

    const reference = await this.getSelectedTextReferenceLabel();
    const versionLabel = this.getSelectedTextVersionLabel();

    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;

    const ctx = canvas.getContext('2d');

    this.drawVerseImageBackground(ctx, canvas);
    this.drawVerseImageContent(ctx, canvas, selectedText, reference, versionLabel);

    canvas.toBlob(async (blob) => {
        if (!blob) {
            this.showToast('No se pudo crear la imagen');
            return;
        }

        try {
            const fileName = 'su-voz-a-diario.png';

            if (this.isCapacitorAndroid()) {
                await this.shareImageBlobNative(blob, fileName, reference, reference);
                this.trackAnalyticsEvent('share', {
                    content_type: 'verse_image',
                    method: 'native_share',
                    source: this.getSelectedTextSource() === 'bible' ? 'reading' : 'home'
                });
            } else {
                const shared = await this.shareImageBlobWeb(
                    blob,
                    fileName,
                    reference,
                    reference
                );

                if (!shared) {
                    this.showToast('Tu navegador no permite compartir archivos');
                    return;
                }
                this.trackAnalyticsEvent('share', {
                    content_type: 'verse_image',
                    method: 'native_share',
                    source: this.getSelectedTextSource() === 'bible' ? 'reading' : 'home'
                });
            }

            this.hideSelectionPanel();
            window.getSelection()?.removeAllRanges();
        } catch (error) {
            if (error?.name === 'AbortError') {
                console.log('[Share Image] Compartir cancelado por el usuario');
                return;
            }

            console.error('[Share Image] Error:', error);
            this.showToast('No se pudo compartir la imagen');
        }
    }, 'image/png', 0.95);
},

getSelectedTextReferenceLabelSync: function() {
    if (this.getSelectedTextSource() === 'bible') {
        return this.getBibleSelectionReferenceLabel();
    }

    const dateStr = this.currentSelectionDate || this.homeViewingDate || this.getTodayDateStr();
    const reading = this.data.find(item => item.date === dateStr);

    if (reading?.reference) {
        return reading.reference;
    }

    return 'Su voz a diario';
},

getSelectedTextReferenceLabel: async function() {
    if (this.getSelectedTextSource() === 'bible') {
        return this.getBibleSelectionReferenceLabel();
    }

    const dateStr = this.currentSelectionDate || this.homeViewingDate || this.getTodayDateStr();
    const reading = await this.getReadingByDate(dateStr);

    if (reading?.reference) {
        return reading.reference;
    }

    return this.getSelectedTextReferenceLabelSync();
},

getSelectedTextSource: function() {
    const dateStr = this.currentSelectionDate || '';

    return dateStr.startsWith('bible-') ? 'bible' : 'home';
},

getSelectedTextVersionLabel: function() {
    if (this.getSelectedTextSource() === 'bible') {
        return this.currentBibleChapterData?.versionLabel ||
            this.getBibleVersionLabel(this.currentBibleVersion);
    }

    return this.getBibleVersionLabel(this.currentVersion);
},

buildVerseCopyText: function({ text, book, chapter, verse, version } = {}) {
    const cleanText = String(text || '').trim();
    const cleanBook = String(book || '').trim();
    const cleanChapter = String(chapter || '').trim();
    const cleanVerse = String(verse || '').trim();
    const cleanVersion = String(version || '').trim();
    const reference = [
        cleanBook,
        cleanChapter && cleanVerse ? `${cleanChapter}:${cleanVerse}` : cleanChapter
    ]
        .filter(Boolean)
        .join(' ');

    if (reference && cleanVersion) {
        return `${cleanText}\n\n${reference} — ${cleanVersion}`;
    }

    if (reference) {
        return `${cleanText}\n\n${reference}`;
    }

    if (cleanVersion) {
        return `${cleanText}\n\n${cleanVersion}`;
    }

    return cleanText;
},

getSelectedVerseCopyData: async function() {
    const verseItem = this.currentSelectedVerse;
    const text = (
        verseItem?.getAttribute('data-verse-text') ||
        verseItem?.querySelector('.verse-text-content, .verse-text')?.textContent ||
        this.currentSelectedText ||
        ''
    )
        .replace(/\s+/g, ' ')
        .trim();
    const verse = String(
        verseItem?.getAttribute('data-verse-display') ||
        verseItem?.getAttribute('data-verse-number') ||
        ''
    ).trim();
    const version = this.getSelectedTextVersionLabel() || 'Biblia';

    if (this.getSelectedTextSource() === 'bible') {
        const readingKey = parseBibleReadingKey(this.currentSelectionDate);
        const bookId = readingKey?.bookId || '';
        const book = this.bibleBooks.find(item => item.id === bookId);

        return {
            text,
            book: book?.name || bookId || 'Biblia',
            chapter: readingKey?.chapter || '',
            verse,
            version: version || 'RV1909'
        };
    }

    const dateStr = this.currentSelectionDate || this.homeViewingDate || this.getTodayDateStr();
    const reading = await this.getReadingByDate(dateStr);
    const referenceMatch = String(reading?.reference || '').match(/^(.+?)\s+(\d+):/);
    let chapter = referenceMatch?.[2] || '';

    if (chapter && verseItem && this.activeSelectionSurface) {
        let currentChapter = Number(chapter);
        let previousVerse = null;
        const verseItems = Array.from(
            this.activeSelectionSurface.querySelectorAll('.verse-selectable')
        );

        for (const item of verseItems) {
            const itemVerse = Number(item.getAttribute('data-verse-number'));

            if (Number.isFinite(itemVerse)) {
                if (previousVerse !== null && itemVerse <= previousVerse) {
                    currentChapter += 1;
                }

                previousVerse = itemVerse;
            }

            if (item === verseItem) {
                chapter = String(currentChapter);
                break;
            }
        }
    }

    return {
        text,
        book: referenceMatch?.[1] || '',
        chapter,
        verse,
        version: version || 'Biblia'
    };
},

copyTextToClipboard: async function(text) {
    if (navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            return;
        } catch (error) {
            console.warn('[Clipboard] Se usará el método alternativo:', error);
        }
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);

    try {
        textarea.select();

        if (!document.execCommand('copy')) {
            throw new Error('No se pudo copiar el texto');
        }
    } finally {
        textarea.remove();
    }
},

getBibleVersionLabel: function(versionKey) {
    const normalized = String(versionKey || '').trim().toLowerCase();
    const labels = {
        rvr60: 'RVR1960',
        'rvr60-strong': 'RVR1960 + Strong',
        ntv: 'NTV',
        tla: 'TLA',
        rv1909: 'Reina-Valera 1909',
        nbla: 'NBLA',
        nvi: 'NVI',
        'biblia-libre': 'Biblia Libre'
    };

    return labels[normalized] || String(versionKey || '').trim().toUpperCase();
},

getBibleSelectionReferenceLabel: function() {
    const dateStr = this.currentSelectionDate || '';
    const readingKey = parseBibleReadingKey(dateStr);

    if (!readingKey) {
        return 'Biblia';
    }

    const { bookId, chapter } = readingKey;
    const book = this.bibleBooks.find(item => item.id === bookId);
    const bookName = book?.name || bookId;
    const extractVerseNumbers = element => {
        const rawList = String(element?.getAttribute('data-verse-numbers') || '').trim();
        if (rawList) {
            const parsed = rawList.split(',').map(Number).filter(Number.isFinite);
            if (parsed.length) return parsed;
        }
        const single = Number(element?.getAttribute('data-verse-number'));
        return Number.isFinite(single) ? [single] : [];
    };

    const selectedVerses = Array.from(new Set(
        Array.from(this.activeSelectionSurface?.querySelectorAll('.verse-selected') || [])
            .flatMap(extractVerseNumbers)
    )).sort((a, b) => a - b);

    if (!selectedVerses.length && this.currentSelectedVerse) {
        selectedVerses.push(...extractVerseNumbers(this.currentSelectedVerse));
        selectedVerses.sort((a, b) => a - b);
    }

    if (!selectedVerses.length) {
        return `${bookName} ${chapter}`;
    }

    const firstVerse = selectedVerses[0];
    const lastVerse = selectedVerses[selectedVerses.length - 1];
    const verseLabel = firstVerse === lastVerse
        ? String(firstVerse)
        : `${firstVerse}-${lastVerse}`;

    return `${bookName} ${chapter}:${verseLabel}`;
},

drawVerseImageBackground: function(ctx, canvas) {
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);

    gradient.addColorStop(0, '#0f172a');
    gradient.addColorStop(0.48, '#2b2118');
    gradient.addColorStop(1, '#111827');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(255,255,255,0.055)';
    ctx.beginPath();
    ctx.arc(880, 210, 260, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(214,181,109,0.13)';
    ctx.beginPath();
    ctx.arc(170, 1120, 340, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    this.roundRect(ctx, 74, 108, 932, 1134, 42);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    this.roundRect(ctx, 74, 108, 932, 1134, 42);
    ctx.stroke();
},

drawVerseImageContent: function(ctx, canvas, text, reference, versionLabel = '') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = 'rgba(248,243,234,0.96)';
    ctx.font = '54px Merriweather, Georgia, serif';

    const lines = this.getCanvasTextLines(ctx, `“${text}”`, 790);
    const maxLines = 9;
    const finalLines = lines.length > maxLines
        ? [...lines.slice(0, maxLines - 1), lines[maxLines - 1] + '…']
        : lines;

    const lineHeight = 74;
    const totalHeight = finalLines.length * lineHeight;
    let startY = 620 - totalHeight / 2;

    finalLines.forEach((line, index) => {
        ctx.fillText(line, canvas.width / 2, startY + index * lineHeight);
    });

    ctx.fillStyle = '#d6b56d';
    ctx.font = '700 38px Inter, Arial, sans-serif';
    const referenceWithVersion = versionLabel
        ? `${reference} · ${versionLabel}`
        : reference;

    ctx.fillText(referenceWithVersion, canvas.width / 2, 1035);

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '500 30px Inter, Arial, sans-serif';
    ctx.fillText('Su voz a diario', canvas.width / 2, 1138);

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '24px Inter, Arial, sans-serif';
    ctx.fillText('Lectura bíblica diaria', canvas.width / 2, 1182);
},

getCanvasTextLines: function(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';

    words.forEach(word => {
        const testLine = currentLine ? `${currentLine} ${word}` : word;

        if (ctx.measureText(testLine).width > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
        } else {
            currentLine = testLine;
        }
    });

    if (currentLine) {
        lines.push(currentLine);
    }

    return lines;
},

roundRect: function(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
},
    
   exportReflectionPDF: async function(dateStr) {
    const reading = await this.getReadingByDate(dateStr);
    if (!reading) return;

    if (!window.jspdf || !window.jspdf.jsPDF) {
        this.showToast('No se pudo generar el PDF');
        return;
    }

    const note = this.getNote(dateStr);
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    const marginLeft = 20;
    const marginTop = 20;
    const marginBottom = 20;
    const pageHeight = doc.internal.pageSize.getHeight();
    const pageWidth = doc.internal.pageSize.getWidth();
    const usableWidth = pageWidth - marginLeft * 2;

    let y = marginTop;

    const ensureSpace = (needed = 12) => {
        if (y + needed > pageHeight - marginBottom) {
            doc.addPage();
            y = marginTop;
        }
    };

    const addSectionTitle = (title) => {
        ensureSpace(12);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text(title, marginLeft, y);
        y += 6;
    };

    const addParagraph = (text) => {
        const content = (text && text.trim()) ? text : 'Sin contenido.';
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);

        const lines = doc.splitTextToSize(content, usableWidth);

        lines.forEach(line => {
            ensureSpace(6);
            doc.text(line, marginLeft, y);
            y += 6;
        });

        y += 4;
    };

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('Su voz a diario', marginLeft, y);

    y += 10;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.text(`Fecha: ${this.formatDateEs(dateStr)}`, marginLeft, y);

    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.text(`Pasaje: ${reading.reference}`, marginLeft, y);

    y += 14;
    doc.setFontSize(14);
    doc.text('Profundiza en Su Voz', marginLeft, y);
    y += 10;

    addSectionTitle('Lo que veo de Dios');
    addParagraph(note.dios);

    addSectionTitle('Lo que aprendo del pasaje');
    addParagraph(note.aprendizaje);

    addSectionTitle('Mi respuesta hoy');
    addParagraph(note.respuesta);

    addSectionTitle('Mi oración');
    addParagraph(note.oracion);

    doc.save(`meditacion-${dateStr}.pdf`);
    this.showToast('Se abrió el PDF para descargar');
    },

getSelectionSurfaceFromNode: function(node) {
    if (!node) return null;

    const element = node.nodeType === Node.ELEMENT_NODE
        ? node
        : node.parentElement;

    return element ? element.closest('.selection-surface') : null;
},

restoreHighlightsInDOM: function(dateStr) {
    const shell = document.querySelector(`.reading-text-shell[data-reading-date="${dateStr}"]`);
    const container = shell ? shell.querySelector('.selection-surface') : null;
    if (!container) return;

    const highlights = this.getHighlights(dateStr);
    if (!highlights.length) return;

    highlights.forEach(item => {
        this.highlightTextInElement(container, item.text, item.color);
    });
},

restoreHighlightsInDOMForVerses: function(dateStr) {
    const shell = document.querySelector(`.reading-text-shell[data-reading-date="${dateStr}"]`);
    const container = shell ? shell.querySelector('.verse-container') : null;
    if (!container) return;
    
    const selectionNotes = this.getSelectionNotes(dateStr);
    const normalize = str => (str || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const verseItems = container.querySelectorAll('.verse-item');
    
    // Restaurar íconos de nota
    selectionNotes.forEach(note => {
        const noteText = normalize(note.text);
        
        for (const verseItem of verseItems) {
            if (verseItem.classList.contains('verse-fragment-continuation')) continue;
            const verseText = normalize(verseItem.getAttribute('data-verse-full') || 
                                         verseItem.getAttribute('data-verse-text') || 
                                         verseItem.textContent || '');
            
            if (verseText === noteText || verseText.includes(noteText)) {
                verseItem.setAttribute('data-has-note', 'true');
                if (!verseItem.querySelector('.verse-note-icon')) {
                    const icon = document.createElement('button');
                    icon.className = 'verse-note-icon';
                    icon.type = 'button';
                    icon.innerHTML = readingIcon('meditation');
                    icon.setAttribute('aria-label', 'Abrir acciones de la nota guardada');
                    icon.title = 'Este versículo tiene una nota guardada';
                    verseItem.appendChild(icon);
                }
                break;
            }
        }
    });

// ✅ APLICAR COLORES DE RESALTADO GUARDADOS
const highlights = this.getHighlights(dateStr);
const normalizeText = str => (str || '').replace(/\s+/g, ' ').trim().toLowerCase();

highlights.forEach(hl => {
    const hlTextNormalized = normalizeText(hl.text);
    let matchedGroupKey = null;
    
    for (const verseItem of verseItems) {
        const verseFull = normalizeText(
            verseItem.getAttribute('data-verse-full') ||
            verseItem.getAttribute('data-verse-text') ||
            verseItem.textContent || ''
        );
        
        if (verseFull === hlTextNormalized) {
            verseItem.classList.add(`highlight-${hl.color}`);
            const groupKey = verseItem.getAttribute('data-verse-group-key');
            if (!groupKey) {
                break; // un versículo simple solo aparece una vez
            }
            matchedGroupKey = groupKey;
        } else if (matchedGroupKey && verseItem.getAttribute('data-verse-group-key') === matchedGroupKey) {
            verseItem.classList.add(`highlight-${hl.color}`);
        }
    }
});
},

restoreSelectionNotesInDOM: function(dateStr) {
    const shell = document.querySelector(`.reading-text-shell[data-reading-date="${dateStr}"]`);
    const container = shell ? shell.querySelector('.selection-surface') : null;
    if (!container) return;

    const selectionNotes = this.getSelectionNotes(dateStr);
    if (!selectionNotes.length) return;

    selectionNotes.forEach(item => {
        this.addSelectionNoteMarkerInElement(container, item.text, item.note);
    });
},

addSelectionNoteMarkerInElement: function(container, text, note = '') {
    if (!text || !text.trim()) return;

    const searchText = text.trim().toLowerCase();

    const walker = document.createTreeWalker(
        container,
        NodeFilter.SHOW_TEXT,
        {
            acceptNode: function(node) {
                if (!node.nodeValue || !node.nodeValue.trim()) {
                    return NodeFilter.FILTER_REJECT;
                }

                if (node.parentNode && node.parentNode.closest('.selection-note-anchor')) {
                    return NodeFilter.FILTER_REJECT;
                }

                return NodeFilter.FILTER_ACCEPT;
            }
        }
    );

    const matches = [];
    let node;

    while ((node = walker.nextNode())) {
        const original = node.nodeValue;
        const lower = original.toLowerCase();
        let startIndex = 0;
        let index;

        while ((index = lower.indexOf(searchText, startIndex)) !== -1) {
            matches.push({
                node,
                index,
                length: searchText.length
            });
            startIndex = index + searchText.length;
        }
    }

    for (let i = matches.length - 1; i >= 0; i--) {
        const { node, index, length } = matches[i];

        if (!node.parentNode) continue;

        const original = node.nodeValue;
        const before = original.slice(0, index);
        const match = original.slice(index, index + length);
        const after = original.slice(index + length);

        const fragment = document.createDocumentFragment();

        if (before) fragment.appendChild(document.createTextNode(before));

        const anchor = document.createElement('span');
        anchor.className = 'selection-note-anchor';
        anchor.textContent = match;
        anchor.setAttribute('data-selection-note', 'true');
        anchor.setAttribute('title', note || 'Este texto tiene una nota guardada');
        fragment.appendChild(anchor);

        if (after) fragment.appendChild(document.createTextNode(after));

        node.parentNode.replaceChild(fragment, node);
    }
},

highlightTextInElement: function(container, text, color = 'yellow') {
    if (!text || !text.trim()) return;

    const searchText = text.trim().toLowerCase();

    const walker = document.createTreeWalker(
        container,
        NodeFilter.SHOW_TEXT,
        {
            acceptNode: function(node) {
                if (!node.nodeValue || !node.nodeValue.trim()) {
                    return NodeFilter.FILTER_REJECT;
                }

                if (node.parentNode && node.parentNode.closest('mark.user-highlight')) {
                    return NodeFilter.FILTER_REJECT;
                }

                return NodeFilter.FILTER_ACCEPT;
            }
        }
    );

    const matches = [];
    let node;

    while ((node = walker.nextNode())) {
        const original = node.nodeValue;
        const lower = original.toLowerCase();
        let startIndex = 0;
        let index;

        while ((index = lower.indexOf(searchText, startIndex)) !== -1) {
            matches.push({
                node,
                index,
                length: searchText.length
            });
            startIndex = index + searchText.length;
        }
    }

    for (let i = matches.length - 1; i >= 0; i--) {
        const { node, index, length } = matches[i];

        if (!node.parentNode) continue;

        const original = node.nodeValue;
        const before = original.slice(0, index);
        const match = original.slice(index, index + length);
        const after = original.slice(index + length);

        const fragment = document.createDocumentFragment();

        if (before) fragment.appendChild(document.createTextNode(before));

        const mark = document.createElement('mark');
        mark.className = `user-highlight user-highlight-${color}`;
        mark.textContent = match;
        fragment.appendChild(mark);

        if (after) fragment.appendChild(document.createTextNode(after));

        node.parentNode.replaceChild(fragment, node);
    }
},

getSelectionHighlightState: function(selectedText, dateStr) {
    const cleanText = (selectedText || '').replace(/\s+/g, ' ').trim();
    const highlights = this.getHighlights(dateStr);

    const normalize = str => str.replace(/\s+/g, ' ').trim().toLowerCase();

const matching = highlights.filter(item =>
    normalize(item.text) === normalize(cleanText)
);

    return {
        exists: matching.length > 0,
        colors: [...new Set(matching.map(item => item.color))]
    };
},

removeSelectedHighlight: function(selectedText, dateStr, color = null) {
    const cleanText = (selectedText || '').replace(/\s+/g, ' ').trim();
    const normalize = str => (str || '').replace(/\s+/g, ' ').trim().toLowerCase();

    if (!cleanText || cleanText.length < 3) {
        this.showToast('Selecciona un texto válido');
        return;
    }

    const highlights = this.getHighlights(dateStr);
    const filtered = highlights.filter(item => {
        const sameText = normalize(item.text) === normalize(cleanText);

        if (!sameText) return true;
        if (color && item.color !== color) return true;

        return false;
    });

    if (filtered.length === highlights.length) {
        this.showToast('Ese texto no tiene un resaltado guardado');
        return;
    }

    if (filtered.length === 0) {
        this.storage.remove(this.getHighlightsKey(dateStr));
        this.sendToSW({ type: 'HIGHLIGHTS_UPDATED', date: dateStr });
    } else {
        this.saveHighlights(dateStr, filtered);
    }

    this.currentSelectionColorDraft = null;

    if (this.$selectionColorButtons.length) {
        this.$selectionColorButtons.forEach(btn => {
            btn.classList.remove('is-active');
        });
    }

    this.showToast(
        color
            ? `Resaltado ${this.getHighlightColorLabel(color)} eliminado`
            : 'Resaltado eliminado'
    );

    this.hideSelectionPanel();
    window.getSelection()?.removeAllRanges();
    this.rerenderCurrentReadingView(dateStr, true);
},
    
hideSelectionPanel: function(clearStoredSelection = true) {
    if (this.$selectionPanel) {
        this.$selectionPanel.classList.remove('visible');
        this.$selectionPanel.classList.remove('note-mode');
        this.$selectionPanel.classList.remove('note-view-mode');
    }
    
    if (this.$selectionSheet) {
        this.$selectionSheet.style.bottom = '0px';
        this.$selectionSheet.style.maxHeight = '';
    }
    
    document.body.classList.remove('selection-panel-open');
    document.body.classList.remove('keyboard-open');
    
    // ✅ RESTAURAR la posición del scroll guardada
    if (this._savedScrollY !== undefined && this._savedScrollY !== null) {
        window.scrollTo(0, this._savedScrollY);
        this._savedScrollY = null;
    }
    
    this.clearVerseSelection();
    this.selectionPanelLocked = false;
    
    if (clearStoredSelection) {
        this.currentSelectedText = null;
        this.currentSelectionDate = null;
        this.activeSelectionSurface = null;
        this.currentSelectionColorDraft = null;
    }
},

openSelectionNoteViewer: function(verseItem) {
    if (!verseItem || !this.$selectionPanel) return;

    // Obtener la fecha correcta desde el shell más cercano
    const surface = verseItem.closest('.selection-surface');
    const shell = surface ? surface.closest('.reading-text-shell') : null;
    const dateStr = shell ? shell.getAttribute('data-reading-date') : null;

    if (!dateStr) {
        this.showToast('No se pudo determinar la fecha de la lectura');
        return;
    }

    const textEl = verseItem.querySelector('.verse-text-content');
    const selectedText = (
        verseItem.getAttribute('data-verse-full') ||
        verseItem.getAttribute('data-verse-text') ||
        textEl?.textContent ||
        verseItem.textContent ||
        ''
    )
        .replace('📝', '')
        .replace(/\s+/g, ' ')
        .trim();

    const noteEntry = this.getSelectionNoteByText(dateStr, selectedText);

    if (!noteEntry) {
        this.showToast('No se encontró la nota');
        return;
    }

    this.clearVerseSelection();
    verseItem.classList.add('verse-selected');

    this.currentSelectedVerse = verseItem;
    this.currentSelectedText = selectedText;
    this.currentSelectionDate = dateStr;
    this.selectionPanelLocked = true;
    this._savedScrollY = window.scrollY;

    this.renderSelectionNoteViewer(noteEntry);

    const notePanel = document.getElementById('noteViewPanel');
    if (notePanel) {
        notePanel.classList.add('visible');
    }

    document.body.classList.add('selection-panel-open');

    if ('vibrate' in navigator) {
        navigator.vibrate(8);
    }
},

renderSelectionNoteViewer: function(noteEntry) {
    const quoted = document.getElementById('selectionNoteQuoted');
    const body = document.getElementById('selectionNoteBody');

    if (quoted) quoted.textContent = noteEntry.text || '';
    if (body) body.textContent = noteEntry.note || '';

    if (this.$selectionNote) {
        this.$selectionNote.value = noteEntry.note || '';
    }
},

deleteSelectionNoteFromViewer: function() {
    const dateStr = this.currentSelectionDate;
    const selectedText = this.currentSelectedText;

    if (!dateStr || !selectedText) {
        this.showToast('No hay nota activa');
        return;
    }

    const deleted = this.deleteSelectionNoteEntry(dateStr, selectedText);

    if (!deleted) {
        this.showToast('No se pudo quitar la nota');
        return;
    }

    this.showToast('Nota eliminada');

    this.hideSelectionPanel();
    window.getSelection()?.removeAllRanges();

    this.rerenderCurrentReadingView(dateStr, true);
},

saveSelectionNoteFromPanel: function() {
    const dateStr = this.currentSelectionDate;
    const selectedText = (this.currentSelectedText || '').replace(/\s+/g, ' ').trim();
    const noteText = (this.$selectionNote?.value || '').trim();

    if (!dateStr || !selectedText) {
        this.showToast('No hay selección activa');
        return;
    }

    if (!noteText) {
        const deleted = this.deleteSelectionNoteEntry(dateStr, selectedText);

        if (deleted) {
            this.showToast('Nota eliminada');
        } else {
            this.showToast('Escribe una nota');
            return;
        }

        this.hideSelectionPanel();
        window.getSelection()?.removeAllRanges();
        this.rerenderCurrentReadingView(dateStr, true);
        return;
    }

    const saved = this.saveSelectionNoteEntry(dateStr, selectedText, noteText);

    if (!saved) {
        this.showToast('No se pudo guardar la nota');
        return;
    }

    this.showToast('Nota guardada');
    // Actualizar ícono de nota en el versículo actual
if (this.currentSelectedVerse) {
    this.currentSelectedVerse.setAttribute('data-has-note', 'true');
    if (!this.currentSelectedVerse.querySelector('.verse-note-icon')) {
        const icon = document.createElement('span');
        icon.className = 'verse-note-icon';
        icon.textContent = '📝';
        icon.title = 'Este versículo tiene una nota guardada';
        this.currentSelectedVerse.appendChild(icon);
    }
}
    this.hideSelectionPanel();
    window.getSelection()?.removeAllRanges();
    this.rerenderCurrentReadingView(dateStr, true);
},

bindVerseImageEditorEvents: function() {
    if (this._verseImageEditorEventsBound) return;

    document.addEventListener('click', async (e) => {
        const closeBtn = e.target.closest('[data-action="close-verse-image-panel"]');

        if (closeBtn) {
            e.preventDefault();
            this.closeVerseImageEditor();
            return;
        }

        const templateBtn = e.target.closest('.verse-template-btn');

        if (templateBtn) {
            e.preventDefault();

            this.verseImageTemplate = templateBtn.dataset.template || 'midnight';
            this.validateVerseImageState();

            this.$verseTemplateButtons.forEach(button => {
                button.classList.toggle(
                    'is-active',
                    button.dataset.template === this.verseImageTemplate
                );
            });

            this.renderVerseImagePreview();
            return;
        }

        const formatBtn = e.target.closest('.verse-format-btn');

if (formatBtn) {
    e.preventDefault();

    this.verseImageFormat = formatBtn.dataset.format || 'post';
    this.validateVerseImageState();

    this.$verseFormatButtons.forEach(button => {
        button.classList.toggle(
            'is-active',
            button.dataset.format === this.verseImageFormat
        );
    });

    this.applyVerseImageFormat();
    this.renderVerseImagePreview();
    return;
    }

    const textSizeBtn = e.target.closest('.verse-text-size-btn');

if (textSizeBtn) {
    e.preventDefault();

    this.verseImageTextSize = textSizeBtn.dataset.textSize || 'normal';
    this.validateVerseImageState();

    this.$verseTextSizeButtons.forEach(button => {
        button.classList.toggle(
            'is-active',
            button.dataset.textSize === this.verseImageTextSize
        );
    });

    this.renderVerseImagePreview();
    return;
    }

    });

    this.$verseImageDownloadBtn?.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        await this.downloadVerseImage();
    });

    this.$verseImageShareBtn?.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        await this.shareVerseImageFromEditor();
    });

    this._verseImageEditorEventsBound = true;
},

bindSelectionPanelEvents: function() {
    if (this._selectionPanelEventsBound) return;

    this.$selectionPanel?.addEventListener('click', event => {
        const commentary = event.target.closest('[data-action="commentary-for-selection"]');
        if (commentary) {
            event.preventDefault();
            event.stopPropagation();
            this.openBibleCommentary(commentary);
            return;
        }
        if (!event.target.closest('[data-action="listen-bible-selection"]')) return;
        event.preventDefault();
        event.stopPropagation();
        this.playBibleVoiceFromSelection();
    });
    document.addEventListener('selectionchange', () => {
        clearTimeout(this._bibleNativeSelectionTimer);
        if (this.currentView !== 'bible-reading') return;
        this._bibleNativeSelectionTimer = setTimeout(() => this.captureBibleVoiceSelection(), 120);
    });

    if (this.$selectionBackdrop) {
        this.$selectionBackdrop.addEventListener('click', () => {
            this.hideSelectionPanel();
            window.getSelection()?.removeAllRanges();
        });
    }

    if (this.$selectionCloseBtn) {
        this.$selectionCloseBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.hideSelectionPanel();
            window.getSelection()?.removeAllRanges();
        });
    }

    if (this.$selectionCopyBtn) {
        this.$selectionCopyBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();

            try {
                const copyData = await this.getSelectedVerseCopyData();
                const copyText = this.buildVerseCopyText(copyData);

                await this.copyTextToClipboard(copyText);
                this.trackAnalyticsEvent('share', {
                    content_type: 'verse',
                    method: 'clipboard',
                    source: this.getSelectedTextSource() === 'bible' ? 'reading' : 'home'
                });
                this.showToast('Texto copiado');
            } catch (error) {
                this.showToast('No se pudo copiar');
            }

            this.hideSelectionPanel();
            window.getSelection()?.removeAllRanges();
        });
    }

if (this.$selectionShareImageBtn) {
    this.$selectionShareImageBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (!this.currentSelectedText || !this.currentSelectedText.trim()) {
            this.showToast('Selecciona un texto primero');
            return;
        }

        await this.openVerseImageEditor();
    });
}

    this.$selectionMeditationBtn?.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.meditateOnSelectedPassage();
    });



    if (this.$selectionNoteBtn) {
    this.$selectionNoteBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        this.selectionPanelLocked = true;
        this.expandSelectionPanelForNote(true);

        setTimeout(() => {
            this.$selectionNote?.focus();
        }, 120);
    });
}

    if (this.$selectionClearBtn) {
        this.$selectionClearBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();

            const state = this.getSelectionHighlightState(this.currentSelectedText, this.currentSelectionDate);

            if (!state.exists) {
                this.showToast('No se encontró un resaltado guardado para esa selección');
                this.hideSelectionPanel();
                window.getSelection()?.removeAllRanges();
                return;
            }

            if (state.colors.length === 1) {
                this.removeSelectedHighlight(this.currentSelectedText, this.currentSelectionDate, state.colors[0]);
                return;
            }

            this.removeSelectedHighlight(this.currentSelectedText, this.currentSelectionDate);
        });
    }

    if (this.$selectionSaveNoteBtn) {
    this.$selectionSaveNoteBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        this.saveSelectionNoteFromPanel();
    });
}

    if (this.$selectionNote) {
    this.$selectionNote.addEventListener('focus', () => {
        this.selectionPanelLocked = true;
        this.expandSelectionPanelForNote(true);
        this.scheduleKeyboardViewportUpdate([0, 80, 220]);
    });

    this.$selectionNote.addEventListener('blur', () => {
        setTimeout(() => {
            const stillInsidePanel =
                this.$selectionPanel &&
                document.activeElement &&
                this.$selectionPanel.contains(document.activeElement);

            if (!stillInsidePanel) {
                this.selectionPanelLocked = false;
                this.expandSelectionPanelForNote(false);
                this.scheduleKeyboardViewportUpdate([0, 120, 300]);
            }
        }, 180);
    });
}

if (this.$selectionColorButtons.length) {
    this.$selectionColorButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();

            const color = btn.getAttribute('data-color');
            if (!color) return;

            this.saveSelectedHighlight(this.currentSelectedText, color, this.currentSelectionDate);
        });
    });
}

if (this.$selectionPanel) {
    this.$selectionPanel.addEventListener('pointerdown', () => {
        this.selectionPanelLocked = true;
    });
}

document.addEventListener('click', (e) => {
    const noteIcon = e.target.closest('.verse-note-icon');
    if (!noteIcon) return;

    e.preventDefault();
    e.stopPropagation();

    const verseItem = noteIcon.closest('.verse-item');

    this.openSelectionNoteViewer(verseItem);
}, true);

const editSelectionNoteBtn = document.getElementById('editSelectionNoteBtn');
if (editSelectionNoteBtn) {
    editSelectionNoteBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        const notePanel = document.getElementById('noteViewPanel');

        notePanel?.classList.remove('visible');

        if (this.$selectionPanel) {
            this.$selectionPanel.classList.add('visible');
            this.$selectionPanel.classList.add('note-mode');
            this.$selectionPanel.classList.remove('note-view-mode');
        }

        document.body.classList.add('selection-panel-open');

        this.selectionPanelLocked = true;

        if (this.$selectionNote) {
            const existingNote = this.getSelectionNoteByText(
                this.currentSelectionDate,
                this.currentSelectedText
            );

            this.$selectionNote.value = existingNote?.note || '';
        }

        this.positionSelectionSheet();

        setTimeout(() => {
            this.$selectionNote?.focus();
        }, 180);
    });
}

const deleteSelectionNoteBtn = document.getElementById('deleteSelectionNoteBtn');
if (deleteSelectionNoteBtn) {
    deleteSelectionNoteBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();

    const notePanel = document.getElementById('noteViewPanel');

    this.deleteSelectionNoteFromViewer();

    // Cierra panel visual
    notePanel?.classList.remove('visible');

    document.body.classList.remove('selection-panel-open');
});
}

// ========================================
// CIERRE PANEL DE NOTA (NUEVO)
// ========================================

const noteViewPanel = document.getElementById('noteViewPanel');
const closeNoteViewPanel = document.getElementById('closeNoteViewPanel');
const noteBackdrop = noteViewPanel?.querySelector('.note-view-backdrop');

const closeNoteViewer = () => {
    if (noteViewPanel) {
        noteViewPanel.classList.remove('visible');
    }

    document.body.classList.remove('selection-panel-open');

    this.clearVerseSelection();
};

// Botón X
closeNoteViewPanel?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    closeNoteViewerWithAnimation();
});

// Tap fuera (fondo oscuro)
noteBackdrop?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    closeNoteViewerWithAnimation();
});

// ========================================
// SWIPE PARA CERRAR PANEL DE NOTA
// ========================================

const noteViewSheet = noteViewPanel?.querySelector('.note-view-sheet');

let noteStartY = 0;
let noteCurrentY = 0;
let noteDragging = false;

const closeNoteViewerWithAnimation = () => {
    if (!noteViewPanel || !noteViewSheet) return;

    noteViewSheet.style.transition = 'transform 0.24s cubic-bezier(0.32, 0.72, 0, 1)';
    noteViewSheet.style.transform = 'translateY(100%)';

    setTimeout(() => {
        noteViewPanel.classList.remove('visible');
        noteViewSheet.style.transition = '';
        noteViewSheet.style.transform = '';
        document.body.classList.remove('selection-panel-open');
        this.clearVerseSelection();
    }, 240);
};

noteViewSheet?.addEventListener('touchstart', (e) => {
    noteStartY = e.touches[0].clientY;
    noteCurrentY = noteStartY;
    noteDragging = true;

    noteViewSheet.style.transition = 'none';
}, { passive: true });

noteViewSheet?.addEventListener('touchmove', (e) => {
    if (!noteDragging) return;

    noteCurrentY = e.touches[0].clientY;
    const diff = Math.max(0, noteCurrentY - noteStartY);

    noteViewSheet.style.transform = `translateY(${diff}px)`;
}, { passive: true });

noteViewSheet?.addEventListener('touchend', () => {
    if (!noteDragging) return;

    const diff = Math.max(0, noteCurrentY - noteStartY);
    noteDragging = false;

    if (diff > 90) {
        closeNoteViewerWithAnimation();
        return;
    }

    noteViewSheet.style.transition = 'transform 0.28s cubic-bezier(0.32, 0.72, 0, 1)';
    noteViewSheet.style.transform = 'translateY(0)';

    setTimeout(() => {
        noteViewSheet.style.transition = '';
    }, 280);
});
    
    this._selectionPanelEventsBound = true;
},

expandSelectionPanelForNote: function(expand = true) {
    if (!this.$selectionPanel) return;

    if (expand) {
        this.$selectionPanel.classList.add('note-mode');

        setTimeout(() => {
            this.$selectionNote?.focus();
        }, 120);
    } else {
        this.$selectionPanel.classList.remove('note-mode');
    }
},

renderViewHeader: function(title, subtitle = '', meta = '') {
    return `
        <section class="view-hero">
            ${meta ? `<div class="view-hero-meta">${this.escapeHtml(meta)}</div>` : ''}
            <div class="view-hero-kicker">Su Voz a Diario</div>
            <h2>${this.escapeHtml(title)}</h2>
            ${subtitle ? `<p>${this.escapeHtml(subtitle)}</p>` : ''}
        </section>
    `;
},

renderDailyVersionSelector: function(reading = null) {
    const available = version => !reading || Boolean(reading.versions?.[version]?.trim() || (version === 'rvr60' && reading.text?.trim()));
    const displayedVersion = available(this.currentVersion) ? this.currentVersion : ['rvr60', 'ntv', 'tla'].find(available);

    const versions = [
        {
            id: 'rvr60',
            label: 'RVR60',
            icon: `
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m3.5 8 4.25 3.25L12 5l4.25 6.25L20.5 8l-1.35 9H4.85L3.5 8Z"></path>
                    <path d="M5 19h14"></path>
                </svg>
            `
        },
        {
            id: 'ntv',
            label: 'NTV',
            icon: `
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 3.75h9.5L19 7.25v13H6a2 2 0 0 1-2-2V5.75a2 2 0 0 1 2-2Z"></path>
                    <path d="M15 3.75v4h4M8 12h7M8 16h7"></path>
                </svg>
            `
        },
        {
            id: 'tla',
            label: 'TLA',
            icon: `
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3.5 5.5A3.5 3.5 0 0 1 7 4h5v15H7a3.5 3.5 0 0 0-3.5 1.5v-15Z"></path>
                    <path d="M20.5 5.5A3.5 3.5 0 0 0 17 4h-5v15h5a3.5 3.5 0 0 1 3.5 1.5v-15Z"></path>
                </svg>
            `
        }
    ];

    return `
        <div class="reading-version-selector" role="group" aria-label="Versión de la lectura diaria">
            ${versions.map(version => {
                const isActive = version.id === displayedVersion;

                return `
                    <button
                        class="reading-version-pill version-btn${isActive ? ' active' : ''}"
                        type="button"
                        data-version="${version.id}"
                        aria-label="Leer en versión ${version.label}"
                        ${available(version.id) ? '' : 'disabled title="Esta versión no está disponible para este pasaje"'}
                        aria-pressed="${isActive}"
                    >
                        <span class="reading-version-icon">${version.icon}</span>
                        <span>${version.label}</span>
                    </button>
                `;
            }).join('')}
        </div>
        ${reading && displayedVersion !== this.currentVersion ? `<p class="reading-version-availability" role="status">${this.currentVersion.toUpperCase()} no está disponible para este pasaje. Se muestra ${displayedVersion?.toUpperCase() || 'la versión disponible'}.</p>` : ''}
    `;
},
    
    // ========================================
    // NAVEGACIÓN Y RENDERIZADO
    // ========================================
    loadData: async function() {
        try {
            const response = await fetch('data/readings.json');
            if (!response.ok) throw new Error('Error al cargar lecturas');
            this.data = await response.json();
            this.data.sort((a, b) => new Date(a.date) - new Date(b.date));

            try {
                await this.loadReadingIndex();
            } catch (indexError) {
                console.warn('[Readings] No se pudo cargar el índice liviano. Se usará readings.json como fallback.', indexError);
            }
        } catch (error) {
            console.error('Error loading data:', error);
            this.$content.innerHTML = `
                <div class="empty-state">
                    <h3>⚠️ No se pudieron cargar las lecturas</h3>
                    <p>Por favor, verifica tu conexión a internet.</p>
                    <button class="btn-primary" onclick="location.reload()">Reintentar</button>
                </div>
            `;
        }
    },

    loadReadingIndex: async function() {
        if (this.readingIndexLoaded) {
            return this.readingIndex;
        }

        if (this.readingIndexLoadPromise) {
            return this.readingIndexLoadPromise;
        }

        this.readingIndexLoadPromise = fetch('data/readings/index.json')
            .then(response => {
                if (!response.ok) {
                    throw new Error(`Error al cargar índice de lecturas: ${response.status}`);
                }

                return response.json();
            })
            .then(index => {
                if (!Array.isArray(index)) {
                    throw new Error('El índice de lecturas no es un arreglo');
                }

                this.readingIndex = index;
                this.readingIndexLoaded = true;
                return this.readingIndex;
            })
            .finally(() => {
                this.readingIndexLoadPromise = null;
            });

        return this.readingIndexLoadPromise;
    },

    loadMonthlyReadings: async function(month, file) {
        const monthKey = String(month || '').trim();
        const filePath = String(file || `data/readings/${monthKey}.json`).trim();

        if (!monthKey || !filePath) {
            throw new Error('Mes o archivo mensual inválido');
        }

        if (this.monthlyReadingsCache[monthKey]) {
            return this.monthlyReadingsCache[monthKey];
        }

        if (this.monthlyReadingsLoadPromises[monthKey]) {
            return this.monthlyReadingsLoadPromises[monthKey];
        }

        this.monthlyReadingsLoadPromises[monthKey] = fetch(filePath)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`Error al cargar lecturas de ${monthKey}: ${response.status}`);
                }

                return response.json();
            })
            .then(readings => {
                if (!Array.isArray(readings)) {
                    throw new Error(`El archivo mensual ${filePath} no es un arreglo`);
                }

                this.monthlyReadingsCache[monthKey] = readings;
                return readings;
            })
            .finally(() => {
                delete this.monthlyReadingsLoadPromises[monthKey];
            });

        return this.monthlyReadingsLoadPromises[monthKey];
    },

    getReadingByDate: async function(dateStr) {
        const targetDate = String(dateStr || '').trim();

        if (!targetDate) return null;

        try {
            const index = await this.loadReadingIndex();
            const indexEntry = index.find(item => item.date === targetDate);

            if (indexEntry) {
                const monthlyReadings = await this.loadMonthlyReadings(indexEntry.month, indexEntry.file);
                const reading = monthlyReadings.find(item => item.date === targetDate);

                if (reading) return reading;

                console.warn('[Readings] La lectura no existe dentro del archivo mensual:', targetDate, indexEntry.file);
            }
        } catch (error) {
            console.warn('[Readings] Falló la carga mensual. Se usará readings.json como fallback.', error);
        }

        return this.data.find(item => item.date === targetDate) || null;
    },

    getReadingMetadataByDate: function(dateStr) {
        const targetDate = String(dateStr || '').trim();

        if (!targetDate) return null;

        const metadataSource = this.readingIndexLoaded && Array.isArray(this.readingIndex) && this.readingIndex.length > 0
            ? this.readingIndex
            : (Array.isArray(this.data) ? this.data : []);

        const item = metadataSource.find(reading => reading.date === targetDate);

        if (!item) return null;

        const monthKey = item.month || String(item.date || '').slice(0, 7);
        const cachedMonthly = this.monthlyReadingsCache ? this.monthlyReadingsCache[monthKey] : null;
        const detailedItem = Array.isArray(cachedMonthly) ? cachedMonthly.find(reading => reading.date === targetDate) : null;

        const rawQuestion = (detailedItem && detailedItem.dailyQuestion) || item.dailyQuestion || null;
        const dailyQuestion = typeof rawQuestion === 'string' && rawQuestion.trim() ? rawQuestion.trim() : null;

        return {
            date: item.date,
            reference: item.reference,
            bookId: item.bookId || null,
            month: monthKey,
            file: item.file || null,
            dailyQuestion
        };
    },

isMountedAndVisible: function(element) {
    if (!element?.isConnected || element.hidden) return false;

    const styles = window.getComputedStyle(element);
    return styles.display !== 'none' && styles.visibility !== 'hidden';
},

setBodyStateClass: function(className, enabled) {
    const hasClass = document.body.classList.contains(className);
    if (hasClass !== enabled) {
        document.body.classList.toggle(className, enabled);
    }
},

reconcileBottomNavVisibilityState: function() {
    const versionPicker = document.getElementById('bible-version-picker-sheet');
    const readerPicker = this.$content?.querySelector('.bible-picker-sheet:not(.version-picker-sheet)');
    const versionPickerMounted = (
        this.currentView === 'bible-reading' &&
        this.bibleVersionPickerOpen &&
        this.isMountedAndVisible(versionPicker)
    );
    const readerPickerMounted = (
        this.currentView === 'bible-reading' &&
        this.bibleReaderPickerOpen &&
        this.isMountedAndVisible(readerPicker)
    );

    if (!versionPickerMounted) {
        this.bibleVersionPickerOpen = false;
        this.setBodyStateClass('bible-version-picker-open', false);
    } else {
        this.setBodyStateClass('bible-version-picker-open', true);
    }

    if (!readerPickerMounted) {
        this.bibleReaderPickerOpen = false;
        this.setBodyStateClass('bible-picker-open', false);
    } else {
        this.setBodyStateClass('bible-picker-open', true);
    }
},

scheduleBottomNavStateCheck: function() {
    if (this._bottomNavStateCheckScheduled) return;
    this._bottomNavStateCheckScheduled = true;

    queueMicrotask(() => {
        this._bottomNavStateCheckScheduled = false;
        this.reconcileBottomNavVisibilityState();
    });
},

bindBottomNavStateGuard: function() {
    if (this._bottomNavStateGuardBound || !window.MutationObserver) return;

    const bodyClassObserver = new MutationObserver(() => {
        this.scheduleBottomNavStateCheck();
    });

    bodyClassObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ['class']
    });

    const contentObserver = new MutationObserver(() => {
        this.scheduleBottomNavStateCheck();
    });

    contentObserver.observe(this.$content, {
        childList: true,
        subtree: true
    });

    this._bottomNavStateObserver = [bodyClassObserver, contentObserver];

    window.addEventListener('pageshow', () => this.scheduleBottomNavStateCheck());
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) this.scheduleBottomNavStateCheck();
    });

    this._bottomNavStateGuardBound = true;
    this.scheduleBottomNavStateCheck();
},

handleBibleCrossReferencePopState: function(event) {
    if (this.bibleCrossReferenceHistoryCleanup) {
        this.bibleCrossReferenceHistoryCleanup = false;
        return true;
    }

    const panelState = this.bibleCrossReferencePopover;
    const historyView = event?.state?.bibleCrossReference || null;

    if (!panelState) {
        if (historyView) {
            history.replaceState({
                ...(history.state || {}),
                bibleCrossReference: null
            }, '', window.location.href);
        }
        return false;
    }

    if (panelState.view === 'text' && historyView === 'list') {
        this.backToBibleCrossReferenceList({ fromHistory: true });
        return true;
    }

    if (panelState.view === 'list' && historyView === 'list') {
        this.bibleCrossReferenceHistoryDepth = Math.max(1, this.bibleCrossReferenceHistoryDepth - 1);
        return true;
    }

    this.closeBibleCrossReferencePopover({ restoreHistory: false });
    return true;
},

closeTransientBibleUI: function() {
    this.commentaryPanel?.close({ restoreFocus: false });
    this.strongStudyPanel?.close();
    this.closeBibleFootnotePopover();
    this.closeBibleCrossReferencePopover({ restoreHistory: false });
    this.bibleCrossReferenceHistoryDepth = 0;
    this.bibleReaderPickerOpen = false;
    this.bibleVersionPickerOpen = false;
    this.bibleReadingSettingsOpen = false;

    document.body.classList.remove(
        'bible-picker-open',
        'bible-version-picker-open'
    );

    this.$content?.querySelectorAll(
        '.bible-picker-sheet, #bible-version-picker-sheet, .bible-reading-settings-panel'
    ).forEach(element => element.remove());
},
    
    navigate: function(view, param = null) {
        let path = `#${view}`;
        if (param) path += `/${param}`;
        history.pushState(null, '', path);
        this.handleRoute().catch(error => {
            console.error('[Route] Error al navegar:', error);
        });
    },
    
    handleRoute: async function() {
    this.workshopView?.destroy();
    this.workshopView = null;
    this.stopDailyQuestionObservation();
    const rawHash = window.location.hash.substring(1) || 'home';
    const [routePath, queryString] = rawHash.split('?');
    const parts = routePath.split('/');
    const view = parts[0];
    const param = parts[1] || null;
    const oldView = this.currentView;
    if (window.DeepeningShell?.isMounted?.() && (window.location.hash || '#home') !== (this.meditationOriginHash || '#home')) {
        if (await window.DeepeningShell.unmount() === false) {
            history.replaceState(null, '', this.meditationOriginHash || '#home');
            return;
        }
    }
    this._bibleReaderEpoch = (this._bibleReaderEpoch || 0) + 1;
    this.closeTransientBibleUI();
    if (this.currentlySpeakingPostId != null && view !== oldView) this.stopCommunitySpeech();

    if ((oldView === 'home' || oldView === 'reading') && view !== oldView) {
        this.stopDailyReadingVoice(true);
    }

    if (oldView === 'bible-reading' && view !== 'bible-reading') {
        clearTimeout(this._bibleVerseClickTimer);
        clearTimeout(this._bibleNativeSelectionTimer);
        this.bibleSpeechPoint = null;
        if (this._bibleScrollSaveTimer) {
            clearTimeout(this._bibleScrollSaveTimer);
            this._bibleScrollSaveTimer = null;
        }
        this.saveBibleReadingScrollPosition();
        this.bibleSuppressScrollSave = true;
        this.stopBibleChapterVoice(true);
    }

    this._bibleScrollRestoreCancel?.();
    this._bibleAnchorRestoreCancel?.();
    this.continuousReader?.dispose();
    this.continuousReader = null;
    if (this._bibleScrollSaveTimer) clearTimeout(this._bibleScrollSaveTimer);
    this._bibleScrollSaveTimer = null;

    // ✅ GUARDAR SCROLL AL SALIR DE COMUNIDAD
    if (this.currentView === 'community' && view !== 'community') {
    this.saveCommunityScrollPosition();
    this.flushCommunityDraftFromDOM();
    }
    
this.hideSelectionPanel();

if (
    this.libraryEditorSessionId &&
    (view !== 'meditations-history' || (param && param !== this.libraryEditorSessionId))
) {
    this.closeMeditationLibraryEditor({ refreshDetail: false });
}

if (this.currentView === 'calendar' && view !== 'calendar') {
    this.saveCalendarScroll();
}

if (view !== 'settings' && oldView !== 'settings') {
    this.previousView = oldView;
}

	this.currentView = view;
	const usesSuVozHoyLayout = view === 'home' || view === 'reading';
	this.$content.classList.toggle('su-voz-hoy-view', usesSuVozHoyLayout);
	document.body.classList.toggle('su-voz-hoy-background', usesSuVozHoyLayout);
	this.$content.classList.toggle('community-view', view === 'community');
	document.body.classList.toggle('community-background', view === 'community');
	document.body.classList.toggle('workshop-background', view === 'workshop');
	this.updateNavUI();
    
    document.querySelectorAll('.version-btn').forEach(btn => {
        const isActive = btn.getAttribute('data-version') === this.currentVersion;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
    });
    
    this.$content.classList.remove('fade-in');
    void this.$content.offsetWidth;
    this.$content.classList.add('fade-in');
    
   if (view === 'home') {
    if (!this.homeViewingDate) {
        this.homeViewingDate = this.getTodayDateStr();
    }
    await this.renderHome();
		} else if (view === 'bible') {
		    if (this.shouldAutoRestoreBibleReading(oldView) && this.restoreBibleLastLocation()) {
		        if (oldView === 'calendar') {
		            document.documentElement.classList.add('no-smooth-scroll');
		            document.body.classList.add('no-smooth-scroll');
		            this.bibleNoSmoothRestoreFromCalendar = true;
		        }
		        this.currentView = 'bible-reading';
		        this.bibleRestoreScrollPending = true;
	            this.bibleSuppressScrollSave = true;
		        this.updateNavUI();
		        await this.renderBibleReading();
	    } else {
	        this.renderBible();
            this.scrollWindowInstantly(0);
	    }
	} else if (view === 'bible-search') {
    this.$content.innerHTML = this.renderBibleSearch();
    requestAnimationFrame(() => {
        const searchInput = document.getElementById('bible-search-input');
        searchInput?.focus();
    });
} else if (view === 'bible-memory') {
    this.$content.innerHTML = this.renderBibleMemoryView();

	} else if (view === 'bible-reading') {
	    if (!this.selectedBibleBook || !this.selectedBibleChapter) {
	        this.bibleRestoreScrollPending = true;
            this.bibleSuppressScrollSave = true;
	        this.restoreBibleLastLocation();
	    }
	    await this.renderBibleReading();
} else if (view === 'meditations-history') {
    this.trackAnalyticsEvent('meditation_library_visit', { library_action: param ? 'open' : 'list' });
    if (param) {
        await this.renderMeditationDetail(param);
    } else {
        this.$content.innerHTML = this.renderMeditationsHistory();
    }
} else if (view === 'calendar') {
    this.renderCalendar();
    if (oldView !== 'calendar') this.restoreCalendarPosition();
} else if (view === 'community') {
    const communityEntryPoint = this._pendingCommunityEntryPoint || (param ? 'notification' : 'direct');
    this._pendingCommunityEntryPoint = null;

    if (oldView !== 'community') {
        this.restoreCommunityComposerState();
        this.communityCutoff = null;
        this.communityServerNow = null;
        this.communityFeedStates = null;
        this.syncCommunityLegacyState();
    }

    const queryParams = new URLSearchParams(queryString || '');
    this.communitySection = queryParams.get('section') === 'prayer' ? 'prayer' : 'reflections';
    const prayerCandidate = queryParams.get('prayer');
    const notificationPrayerId = this.communitySection === 'prayer' && /^[A-Za-z0-9_-]{1,128}$/.test(prayerCandidate || '') ? prayerCandidate : null;
    const filterParam = queryParams.get('filter');
    if (filterParam) {
        this.setCommunityDiscoveryFilter(filterParam);
    } else if (oldView !== 'community' && oldView !== 'community-thread') {
        this.setCommunityDiscoveryFilter('all');
    }

    let notificationPostId = null;
    if (param) {
        try {
            notificationPostId = decodeURIComponent(param);
        } catch (error) {
            console.warn('[Community] Identificador de notificación inválido:', param);
        }
    }
    if (notificationPostId) {
        this.communityTargetPostId = notificationPostId;
    }
    const communityRendered = await this.renderCommunity({
        targetPostId: notificationPostId,
        prayerTargetId: notificationPrayerId,
        highlightTarget: Boolean(notificationPostId),
        resetScrollTop: oldView !== 'community' && !notificationPostId
    });
    this.trackAnalyticsEvent('community_open', {
        entry_point: communityEntryPoint
    });
    if (oldView === 'community' || oldView === 'community-thread') {
        this.restoreCommunityDiscoveryScrollPosition();
    }
    if (communityRendered) await this.markCommunityAsSeen();
} else if (view === 'community-thread') {
    if (oldView === 'community') {
        this.saveCommunityScrollPosition();
        this.saveCommunityDiscoveryScrollPosition();
    }
    await this.renderCommunityThread(param);
} else if (view === 'workshop') {
    this.workshopView = mountWorkshop(this, param || '', workshopScripture);
} else if (view === 'stats') {
    this.renderStats();
} else if (view === 'settings') {
    this.renderSettings();
} else if (view === 'reading' && param) {
    this.scrollWindowInstantly(0);
    await this.renderReading(param);
    this.resetReadingScrollPosition();
    requestAnimationFrame(() => {
        this.resetReadingScrollPosition();
        requestAnimationFrame(() => {
            this.resetReadingScrollPosition();
        });
    });
} else {
    this.currentView = 'home';
    this.updateNavUI();
    await this.renderHome();
}

if (view === 'reading' && new URLSearchParams(queryString || '').get('from') === 'workshop') {
    const back = document.createElement('a');
    back.className = 'wt-return';
    back.href = getWorkshopReturnHref(localStorage);
    back.textContent = 'Volver a Aprender';
    (this.$content.querySelector('.home-hero-stage .view-hero') || this.$content).prepend(back);
}
this.scheduleBottomNavStateCheck();
},
    
updateNavUI: function() {
    const navBtns = this.getBottomNavItems();
    
    navBtns.forEach(({ btn, views }) => {
        if (btn) {
            if (views.includes(this.currentView)) {
                btn.classList.add('active');
                btn.setAttribute('aria-current', 'page');
            } else {
                btn.classList.remove('active');
                btn.removeAttribute('aria-current');
            }
        }
    });
    this.scheduleGlassNavIndicatorUpdate({ animate: true });
},
    
    formatDateEs,
    
    formatDateForCompare,

    getReadingIndexByDate: function(dateStr) {
    return this.data.findIndex(item => item.date === dateStr);
},

getHomeViewingDate: function() {
    return this.homeViewingDate || this.getTodayDateStr();
},

renderDailyReadingCopyright: function(reading, version = this.currentVersion) {
    if (!reading) return '';
    const versions = reading.versions || {};
    // Follow the same fallback as getDailyReadingText: credit the text actually shown.
    const displayed = typeof versions[version] === 'string' && versions[version].trim()
        ? version : versions.rvr60 ? 'rvr60' : versions.ntv ? 'ntv' : reading.text ? 'rvr60' : null;
    const notices = {
        rvr60: 'Reina-Valera 1960® · © Sociedades Bíblicas en América Latina, 1960. Renovado © Sociedades Bíblicas Unidas, 1988. Reina-Valera 1960® es una marca registrada de Sociedades Bíblicas Unidas y se puede usar solamente bajo licencia.',
        tla: 'Traducción en lenguaje actual® · © Sociedades Bíblicas Unidas, 2002, 2004. Traducción en lenguaje actual® es una marca registrada de Sociedades Bíblicas Unidas y puede ser usada solo bajo licencia.',
        ntv: 'Santa Biblia, Nueva Traducción Viviente (NTV) · © 2010 Tyndale House Foundation. Todos los derechos reservados.'
    };
    return notices[displayed] ? `<p class="reading-copyright" data-translation="${displayed}">${this.escapeHtml(notices[displayed])}</p>` : '';
},

getDailyReadingVersionId: function(reading, version = this.currentVersion) {
    if (!reading) return null;
    const versions = reading.versions || {};
    if (typeof versions[version] === 'string' && versions[version].trim()) return version;
    return versions.rvr60 ? 'rvr60' : versions.ntv ? 'ntv' : reading.text ? 'rvr60' : null;
},

getDailyReadingText: function(reading, version = this.currentVersion) {
    if (!reading) return '';

    const versions = reading.versions || {};
    const selectedText = versions[version];

    if (typeof selectedText === 'string' && selectedText.trim()) {
        return selectedText;
    }

    return versions.rvr60 || versions.ntv || reading.text || '';
},

updateDailyVersionButtons: function() {
    document.querySelectorAll('.version-btn').forEach(btn => {
        const isActive = btn.getAttribute('data-version') === this.currentVersion;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
    });
},

updateVisibleDailyReadingText: async function() {
    const shell = this.$content?.querySelector('.reading-text-shell[data-reading-date]');
    const textContainer = shell?.querySelector('.reading-text');
    const date = shell?.getAttribute('data-reading-date') || this.getHomeViewingDate();

    if (!textContainer || !date) return false;

    const reading = await this.getReadingByDate(date);
    if (!reading) return false;

    const readingText = this.getDailyReadingText(reading, this.currentVersion);
    const scrollX = window.scrollX || window.pageXOffset || 0;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const restoreScroll = () => window.scrollTo(scrollX, scrollY);

    this.stopDailyReadingVoice(true);
    this.hideSelectionPanel();
    this.clearVerseSelection();

    if (reading.versions?.[this.currentVersion]?.trim()) this.$content.querySelector('.reading-version-availability')?.remove();
    textContainer.innerHTML = this.renderVerseText(readingText, reading.date);
    shell.querySelector('.reading-copyright')?.remove();
    shell.insertAdjacentHTML('beforeend', this.renderDailyReadingCopyright(reading));
    this.restoreHighlightsInDOMForVerses(reading.date);
    this.restoreSelectionNotesInDOM(reading.date);
    this.updateDailyReadingVoiceUI();
    restoreScroll();
    requestAnimationFrame(restoreScroll);

    return true;
},

handleDailyVersionChange: async function(selectedVersion) {
    if (!DAILY_READING_VERSIONS.includes(selectedVersion)) return;

    this.currentVersion = selectedVersion;
    localStorage.setItem('current-version', this.currentVersion);
    this.updateDailyVersionButtons();

    const updated = await this.updateVisibleDailyReadingText();

    if (!updated) {
        console.warn('[Readings] No se pudo actualizar la lectura visible al cambiar versión.');
    }

    this.showToast(`Versión cambiada a ${this.currentVersion.toUpperCase()}`);
},

changeHomeDay: async function(direction) {
    const currentDate = this.getHomeViewingDate();
    const currentIndex = this.getReadingIndexByDate(currentDate);

    if (currentIndex === -1) return;

    const newIndex = currentIndex + direction;

    if (newIndex < 0 || newIndex >= this.data.length) return;

    this.stopDailyReadingVoice(true);
    this.homeViewingDate = this.data[newIndex].date;
    await this.renderHome();
},

getCleanDailyReadingText: function(reading, rawText = '') {
    if (!reading) return '';

    const sourceText = rawText || this.getDailyReadingText(reading);
    const tempDiv = document.createElement('div');

    tempDiv.innerHTML = sourceText
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/<\/(p|div|li|h[1-6])>/gi, '. ');

    const passageText = (tempDiv.textContent || '')
        .replace(/\s+/g, ' ')
        .replace(/\s+([,.;:!?])/g, '$1')
        .trim();

    return [reading.reference, passageText].filter(Boolean).join('. ');
},

isNativeTextToSpeechAvailable: function() {
    return !!(window.Capacitor?.Plugins?.TextToSpeech);
},

getNativeTextToSpeechChunks: function(text, maxLength = 2800) {
    const cleanText = (text || '').replace(/\s+/g, ' ').trim();
    if (!cleanText) return [];

    const sentences = cleanText.match(/[^.!?;:]+[.!?;:]?|[^.!?;:]+$/g) || [cleanText];
    const chunks = [];
    let current = '';

    sentences.forEach(sentence => {
        const normalized = sentence.trim();
        if (!normalized) return;

        if ((current + ' ' + normalized).trim().length <= maxLength) {
            current = (current + ' ' + normalized).trim();
            return;
        }

        if (current) chunks.push(current);

        if (normalized.length <= maxLength) {
            current = normalized;
            return;
        }

        for (let i = 0; i < normalized.length; i += maxLength) {
            chunks.push(normalized.slice(i, i + maxLength));
        }

        current = '';
    });

    if (current) chunks.push(current);
    return chunks;
},

speakWithNativeTextToSpeech: async function(text) {
    const plugin = window.Capacitor?.Plugins?.TextToSpeech;
    if (!plugin) return false;

    const chunks = this.getNativeTextToSpeechChunks(text);
    if (!chunks.length) return false;

    await plugin.stop();

    for (const chunk of chunks) {
        await plugin.speak({
            text: chunk,
            lang: 'es-MX',
            rate: 0.92,
            pitch: 1.0,
            volume: 1.0,
            category: 'ambient',
            queueStrategy: 1
        });
    }

    return true;
},

stopNativeTextToSpeech: async function() {
    const plugin = window.Capacitor?.Plugins?.TextToSpeech;
    if (!plugin) return;

    try {
        await plugin.stop();
    } catch (error) {
        console.warn('[Native TTS] No se pudo detener:', error);
    }
},

selectSpanishVoice: function(voices = []) {
    return voices.find(voice => voice.lang === 'es-MX')
        || voices.find(voice => voice.lang === 'es-ES')
        || voices.find(voice => voice.lang?.toLowerCase().startsWith('es'))
        || null;
},

renderDailyReadingVoiceControl: function(reading, compact = false) {
    if (!this.isNativeTextToSpeechAvailable() && (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined')) {
        return `
            <div class="daily-reading-voice daily-reading-voice-unsupported" role="note">
                La lectura en voz alta no está disponible en este navegador.
            </div>
        `;
    }

    const isSameReading = this.dailyReadingVoice.date === reading.date;
    const status = isSameReading ? this.dailyReadingVoice.status : 'idle';
    const isReading = status === 'speaking';
    const isPaused = status === 'paused';
    const label = compact ? (isReading ? 'Pausar' : (isPaused ? 'Continuar' : 'Escuchar')) : isReading
        ? 'Escuchando lectura'
        : (isPaused ? 'Continuar lectura' : 'Escuchar lectura');
    const icon = isReading ? 'pause' : 'play';
    const ariaLabel = isReading
        ? 'Pausar lectura en voz alta'
        : (isPaused ? 'Continuar lectura en voz alta' : 'Escuchar lectura en voz alta');

    return `
        <div class="daily-reading-voice" data-voice-date="${reading.date}"${compact ? ' data-voice-compact="true"' : ''}>
            <button
                class="daily-reading-voice-main reading-command reading-command-audio"
                type="button"
                data-action="daily-reading-voice-toggle"
                data-date="${reading.date}"
                aria-label="${ariaLabel}"
            >
                <span class="daily-reading-voice-icon daily-reading-voice-icon-${icon}" aria-hidden="true">${readingIcon(icon)}</span>
                <span class="daily-reading-voice-label">${label}</span>
            </button>
            ${compact || isReading || isPaused ? `
                <button
                    class="daily-reading-voice-stop reading-command reading-command-stop"
                    type="button"
                    data-action="daily-reading-voice-stop"
                    aria-label="Detener lectura en voz alta"
                    title="Detener"
                    ${!isReading && !isPaused ? 'disabled' : ''}
                >
                    ${readingIcon('stop')}
                </button>
            ` : ''}
        </div>
    `;
},

getBibleChapterVoiceVerses: function(chapterData, bookName, chapterNumber) {
    if (!Array.isArray(chapterData?.verses)) return [];

    const chapterTitle = `${bookName} capítulo ${chapterNumber}.`;

    const verses = chapterData.verses
        .map((verse, index) => {
            const text = normalizeBibleVoiceText(verse?.text);

            if (!text) return null;

            return {
                number: Number(verse.number) || index + 1,
                text
            };
        })
        .filter(Boolean);

    return verses.map((verse, index) => ({
        ...verse,
        spokenText: index === 0 ? `${chapterTitle} ${verse.text}` : verse.text
    }));
},

getBibleChapterVoiceStatus: function(key = null) {
    if (key && this.bibleChapterVoice.key !== key) return 'idle';
    return this.bibleChapterVoice.status || 'idle';
},

renderBibleChapterVoiceControl: function(bookName, chapterNumber) {
    if (!this.isNativeTextToSpeechAvailable() && (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined')) {
        return `
            <div class="daily-reading-voice daily-reading-voice-unsupported" role="note">
                La lectura en voz alta no está disponible en este navegador.
            </div>
        `;
    }

    const key = `${bookName}-${chapterNumber}`;
    const reference = `${bookName} ${chapterNumber}`;
    const status = this.getBibleChapterVoiceStatus(key);
    const isPlaying = status === 'playing';
    const isPaused = status === 'paused';
    const label = isPlaying
        ? 'Pausar capítulo'
        : (isPaused ? 'Reanudar capítulo' : 'Escuchar capítulo');
    const icon = isPlaying ? 'pause' : 'play';
    const ariaLabel = isPlaying
        ? 'Pausar capítulo en voz alta'
        : (isPaused ? 'Reanudar capítulo en voz alta' : 'Escuchar capítulo en voz alta');

    return `
        <div class="daily-reading-voice" data-bible-voice-key="${this.escapeHtml(key)}">
            <button
                class="daily-reading-voice-main"
                type="button"
                data-action="bible-chapter-voice-toggle"
                data-key="${this.escapeHtml(key)}"
                data-reference="${this.escapeHtml(reference)}"
                aria-label="${ariaLabel}"
            >
                <span class="daily-reading-voice-icon daily-reading-voice-icon-${icon}" aria-hidden="true"></span>
                <span class="daily-reading-voice-label">${label}</span>
            </button>
            ${isPlaying || isPaused ? `
                <button
                    class="daily-reading-voice-stop"
                    type="button"
                    data-action="bible-chapter-voice-stop"
                    aria-label="Detener capítulo en voz alta"
                    title="Detener"
                >
                    <span aria-hidden="true"></span>
                </button>
            ` : ''}
        </div>
    `;
},

createBibleChapterVoiceToken: function() {
    return {
        id: Symbol('bible-chapter-voice'),
        cancelWait: null
    };
},

isBibleChapterVoiceTokenActive: function(token) {
    return !!token
        && this.bibleChapterVoice.executionToken === token
        && this.bibleChapterVoice.status === 'playing';
},

invalidateBibleChapterVoiceToken: function() {
    const token = this.bibleChapterVoice.executionToken;
    token?.cleanup?.();

    if (token?.cancelWait) {
        token.cancelWait();
        token.cancelWait = null;
    }

    this.bibleChapterVoice.executionToken = null;
},

stopBibleChapterSpeechEngine: function(silent = false) {
    if (this.isNativeTextToSpeechAvailable()) {
        this.stopNativeTextToSpeech();
    }

    if ('speechSynthesis' in window) {
        try {
            window.speechSynthesis.cancel();
        } catch (error) {
            if (!silent) console.warn('[Bible Voice] No se pudo detener el motor:', error);
        }
    }
},

speakBibleChapterVerse: async function(verse, token) {
    if (!this.isBibleChapterVoiceTokenActive(token)) return false;

    const fullText = String(verse?.spokenText || verse?.text || '').trim();
    const offset = Math.max(0, Math.min(fullText.length, Number(this.bibleChapterVoice.currentCharOffset) || 0));
    const text = fullText.slice(offset);
    if (!text) return true;
    const index = this.bibleChapterVoice.currentVerseIndex;
    const updateProgress = position => {
        if (!this.isBibleChapterVoiceTokenActive(token) || this.bibleChapterVoice.currentVerseIndex !== index) return;
        if (Number.isInteger(position) && position >= 0 && position < text.length) {
            this.bibleChapterVoice.currentCharOffset = offset + position;
        }
    };

    let speechPromise;

    if (this.isNativeTextToSpeechAvailable()) {
        const plugin = window.Capacitor.Plugins.TextToSpeech;
        let listener;
        const cleanup = () => {
            const handle = listener;
            listener = null;
            if (token.cleanup === cleanup) token.cleanup = null;
            if (handle) Promise.resolve(handle.remove()).catch(error => console.warn('[Bible Voice] No se pudo cerrar el seguimiento:', error));
        };
        token.cleanup = cleanup;
        speechPromise = (async () => {
            if (typeof plugin.addListener === 'function') {
                try {
                    listener = await plugin.addListener('onRangeStart', event => updateProgress(event.start));
                } catch (error) {
                    console.warn('[Bible Voice] Seguimiento por palabra no disponible:', error);
                }
            }
            if (!this.isBibleChapterVoiceTokenActive(token)) return { type: 'cancelled' };
            await plugin.speak({
            text,
            lang: 'es-MX',
            rate: 0.92,
            pitch: 1.0,
            volume: 1.0,
            category: 'ambient',
            queueStrategy: 0
            });
            return { type: 'completed' };
        })().catch(error => ({ type: 'error', error })).finally(cleanup);
    } else {
        if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
            throw new Error('La lectura en voz alta no está disponible en este navegador.');
        }

        const utterance = new SpeechSynthesisUtterance(text);
        const voices = window.speechSynthesis.getVoices();
        const spanishVoice = this.selectSpanishVoice(voices);

        if (spanishVoice) utterance.voice = spanishVoice;
        utterance.lang = spanishVoice?.lang || 'es-MX';
        utterance.rate = 0.92;
        utterance.pitch = 1;

        this.bibleChapterVoice.utterance = utterance;
        utterance.onboundary = event => updateProgress(event.charIndex);

        speechPromise = new Promise(resolve => {
            utterance.onend = () => resolve({ type: 'completed' });
            utterance.onerror = error => resolve({ type: 'error', error });
            window.speechSynthesis.speak(utterance);
        });
    }

    let cancelWait = null;
    const cancellationPromise = new Promise(resolve => {
        cancelWait = () => resolve({ type: 'cancelled' });
        token.cancelWait = cancelWait;
    });
    const result = await Promise.race([speechPromise, cancellationPromise]);

    if (token.cancelWait === cancelWait) {
        token.cancelWait = null;
    }

    if (result.type === 'error') {
        if (!this.isBibleChapterVoiceTokenActive(token)) return false;
        throw result.error;
    }

    return result.type === 'completed' && this.isBibleChapterVoiceTokenActive(token);
},

playBibleChapterVoiceSequence: async function(token) {
    try {
        while (this.isBibleChapterVoiceTokenActive(token)) {
            const index = this.bibleChapterVoice.currentVerseIndex;
            const verse = this.bibleChapterVoice.verses[index];

            if (!verse) break;

            this.updateBibleChapterVoiceUI();
            const completed = await this.speakBibleChapterVerse(verse, token);
            if (!completed || !this.isBibleChapterVoiceTokenActive(token)) return;

            this.bibleChapterVoice.currentVerseIndex = index + 1;
            this.bibleChapterVoice.currentCharOffset = 0;
        }

        if (!this.isBibleChapterVoiceTokenActive(token)) return;

        this.isBibleAudioPlaying = false;
        this.bibleChapterVoice = {
            utterance: null,
            status: 'idle',
            verses: [],
            currentVerseIndex: 0,
            executionToken: null,
            key: null,
            reference: null
        };
        this.updateBibleChapterVoiceUI();
        this.trackAnalyticsEvent('audio_complete', {
            audio_context: 'bible',
            bible_version: this.currentBibleVersion || RVR1960_VERSION_ID
        });
    } catch (error) {
        if (!this.isBibleChapterVoiceTokenActive(token)) return;

        console.warn('[Bible Voice] No se pudo leer el capítulo:', error);
        this.showToast('No se pudo continuar la lectura en voz alta');
        this.stopBibleChapterVoice(true);
    }
},

startBibleChapterVoice: function(key, verses, reference = '', point = {}) {
    if (!Array.isArray(verses) || !verses.length) return;

    this.stopDailyReadingVoice(true);
    this.stopBibleChapterVoice(true);

    const queue = verses.map(verse => ({ ...verse }));
    const startIndex = Math.max(0, queue.findIndex(verse => verse.number === Number(point.verseNumber)));
    const startOffset = Math.max(0, Math.min(queue[startIndex].text.length, Number(point.offset) || 0));
    if (startOffset) queue[startIndex].spokenText = queue[startIndex].text;
    const token = this.createBibleChapterVoiceToken();
    this.isBibleAudioPlaying = true;
    this.bibleChapterVoice = {
        utterance: null,
        status: 'playing',
        verses: queue,
        currentVerseIndex: startIndex,
        currentCharOffset: startOffset,
        executionToken: token,
        key,
        reference
    };
    this.updateBibleChapterVoiceUI();
    this.trackAnalyticsEvent('audio_start', {
        audio_context: 'bible',
        bible_version: this.currentBibleVersion || RVR1960_VERSION_ID
    });
    this.playBibleChapterVoiceSequence(token);
},

pauseBibleChapterVoice: function() {
    if (this.bibleChapterVoice.status !== 'playing') return;

    this.invalidateBibleChapterVoiceToken();
    this.stopBibleChapterSpeechEngine(true);
    this.isBibleAudioPlaying = false;
    this.bibleChapterVoice.utterance = null;
    this.bibleChapterVoice.status = 'paused';
    this.updateBibleChapterVoiceUI();
},

resumeBibleChapterVoice: function() {
    if (
        this.bibleChapterVoice.status !== 'paused'
        || !this.bibleChapterVoice.verses.length
    ) {
        return;
    }

    const token = this.createBibleChapterVoiceToken();
    this.bibleChapterVoice.executionToken = token;
    this.bibleChapterVoice.status = 'playing';
    this.bibleChapterVoice.utterance = null;
    this.isBibleAudioPlaying = true;
    this.updateBibleChapterVoiceUI();
    this.trackAnalyticsEvent('audio_start', {
        audio_context: 'bible',
        bible_version: this.currentBibleVersion || RVR1960_VERSION_ID
    });
    this.playBibleChapterVoiceSequence(token);
},

toggleBibleChapterVoice: function(key, verses, reference = '') {
    const status = this.getBibleChapterVoiceStatus(key);

    if (status === 'playing') {
        this.pauseBibleChapterVoice();
        return;
    }

    if (status === 'paused') {
        this.resumeBibleChapterVoice();
        return;
    }

    this.startBibleChapterVoice(key, verses, reference);
},

stopBibleChapterVoice: function(silent = false, skipEngine = false) {
    this.invalidateBibleChapterVoiceToken();
    this.bibleChapterVoice.status = 'stopped';
    if (!skipEngine) this.stopBibleChapterSpeechEngine(silent);
    this.isBibleAudioPlaying = false;
    this.bibleChapterVoice = {
        utterance: null,
        status: 'idle',
        verses: [],
        currentVerseIndex: 0,
        executionToken: null,
        key: null,
        reference: null
    };
    this.updateBibleChapterVoiceUI();
},

updateBibleChapterVoiceUI: function() {
    document.querySelectorAll('.bible-voice-current').forEach(verse => verse.classList.remove('bible-voice-current'));
    if (['playing', 'paused'].includes(this.bibleChapterVoice.status)) {
        const entry = this.continuousReader?.findVoice(this.bibleChapterVoice.key);
        const verseNumber = this.bibleChapterVoice.verses[this.bibleChapterVoice.currentVerseIndex]?.number;
        entry?.element.querySelector(`.verse-item[data-verse-number="${Number(verseNumber)}"]`)?.classList.add('bible-voice-current');
    }

    for (const control of document.querySelectorAll('.daily-reading-voice[data-bible-voice-key]')) {
        const mainBtn = control.querySelector('[data-action="bible-chapter-voice-toggle"]');

        if (mainBtn) {
            const key = control.getAttribute('data-bible-voice-key');
            const status = this.getBibleChapterVoiceStatus(key);
            const isPlaying = status === 'playing';
            const isPaused = status === 'paused';
            const icon = mainBtn.querySelector('.daily-reading-voice-icon');
            const label = mainBtn.querySelector('.daily-reading-voice-label');

            if (icon) {
                icon.className = `daily-reading-voice-icon daily-reading-voice-icon-${isPlaying ? 'pause' : 'play'}`;
            }

            if (label) {
                label.textContent = isPlaying
                    ? 'Pausar capítulo'
                    : (isPaused ? 'Reanudar capítulo' : 'Escuchar capítulo');
            }

            mainBtn.setAttribute(
                'aria-label',
                isPlaying
                    ? 'Pausar capítulo en voz alta'
                    : (isPaused ? 'Reanudar capítulo en voz alta' : 'Escuchar capítulo en voz alta')
            );

            const currentStopBtn = control.querySelector('[data-action="bible-chapter-voice-stop"]');
            if ((isPlaying || isPaused) && !currentStopBtn) {
                control.insertAdjacentHTML('beforeend', `
                    <button
                        class="daily-reading-voice-stop"
                        type="button"
                        data-action="bible-chapter-voice-stop"
                        aria-label="Detener capítulo en voz alta"
                        title="Detener"
                    >
                        <span aria-hidden="true"></span>
                    </button>
                `);
            } else if (!isPlaying && !isPaused && currentStopBtn) {
                currentStopBtn.remove();
            }
        }
    }

    this.updateBibleReaderContextBarUI();
},

getDailyReadingVoiceQueue: function(reading, version, fallbackText) {
    const host = document.createElement('div');
    const raw = this.getDailyReadingText(reading, version);
    host.innerHTML = raw ? this.renderVerseText(raw, reading.date) : '';
    const verses = Array.from(host.querySelectorAll('.verse-item')).map((element, verseIndex) => ({
        verseIndex, text: element.getAttribute('data-verse-text') || element.textContent
    })).filter(verse => verse.text?.trim());
    if (!verses.length) return [{ text: fallbackText, verseIndex: -1 }];
    return verses.flatMap((verse, index) => chunkDailyVoiceText(
        [index === 0 ? reading.reference : '', normalizeBibleVoiceText(verse.text)].filter(Boolean).join('. ')
    ).map(text => ({ text, verseIndex: verse.verseIndex })));
},

getDailyReadingNarrator: function() {
    if (!this.dailyReadingNarrator) this.dailyReadingNarrator = new DailyReadingNarrator({
        synthesis: window.speechSynthesis,
        Utterance: typeof SpeechSynthesisUtterance === 'undefined' ? null : SpeechSynthesisUtterance,
        native: this.isNativeTextToSpeechAvailable() ? window.Capacitor.Plugins.TextToSpeech : null,
        selectVoice: voices => this.selectSpanishVoice(voices),
        onState: state => { this.dailyReadingVoice = state; this.updateDailyReadingVoiceUI(); },
        onComplete: ({ date, version }) => this.trackAnalyticsEvent('audio_complete', {
            audio_context: 'daily_reading', reading_date: date, bible_version: version
        }),
        onError: () => this.showToast('No se pudo continuar la lectura en voz alta. Puedes volver a intentarlo.')
    });
    return this.dailyReadingNarrator;
},

startDailyReadingVoice: async function(date, text, version = this.currentVersion || 'rvr60') {
    if (!text?.trim()) return;
    if (!this.isNativeTextToSpeechAvailable() && (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined')) {
        this.showToast('La lectura en voz alta no está disponible en este navegador');
        return;
    }
    this.stopBibleChapterVoice(true);
    this.stopDailyReadingVoice(true);
    const request = this.dailyReadingVoiceRequest = Symbol('daily-reading');
    try {
        const reading = await this.getReadingByDate(date);
        if (this.dailyReadingVoiceRequest !== request || !reading) return;
        const queue = this.getDailyReadingVoiceQueue(reading, version, text);
        this.dailyReadingFollow = true;
        this.bindDailyReadingFollow();
        this.trackAnalyticsOnce(`reading_start:${date}`, 'reading_start', this.getReadingAnalyticsParams(reading, 'home'));
        this.trackAnalyticsEvent('audio_start', {
            audio_context: 'daily_reading', reading_date: date, bible_version: version
        });
        this.getDailyReadingNarrator().start(date, queue, version);
    } catch {
        if (this.dailyReadingVoiceRequest !== request) return;
        this.stopDailyReadingVoice(true);
        this.showToast('No se pudo iniciar la lectura en voz alta. Puedes volver a intentarlo.');
    }
},

pauseOrResumeDailyReadingVoice: function(date, text, version = this.currentVersion || 'rvr60') {
    if (this.dailyReadingVoice.date === date && this.dailyReadingVoice.version === version && this.dailyReadingNarrator) {
        if (this.dailyReadingVoice.status === 'speaking') return this.dailyReadingNarrator.pause();
        if (this.dailyReadingVoice.status === 'paused') return this.dailyReadingNarrator.resume();
    }
    return this.startDailyReadingVoice(date, text, version);
},

stopDailyReadingVoice: function(silent = false, skipEngine = false) {
    this.dailyReadingVoiceRequest = null;
    if (this.dailyReadingNarrator) {
        this.dailyReadingNarrator.stop(!skipEngine);
        return;
    }
    if (!skipEngine) {
        if (this.isNativeTextToSpeechAvailable()) {
            this.stopNativeTextToSpeech();
        }

        if ('speechSynthesis' in window) {
            try {
                window.speechSynthesis.cancel();
            } catch (error) {
                if (!silent) console.warn('[Voice] No se pudo detener la lectura:', error);
            }
        }

    }
    this.dailyReadingVoice = { utterance: null, status: 'idle', date: null };
    this.updateDailyReadingVoiceUI();
},

bindDailyReadingFollow: function() {
    if (this.dailyReadingFollowBound) return;
    this.dailyReadingFollowBound = true;
    const suspend = () => { this.dailyReadingFollow = false; };
    window.addEventListener('wheel', suspend, { passive: true });
    window.addEventListener('touchmove', suspend, { passive: true });
    window.addEventListener('pointerdown', event => {
        if (event.target?.closest('.daily-reading-flow .reading-text-shell')) suspend();
    }, { passive: true });
    window.addEventListener('keydown', event => {
        if (!event.target?.closest('input, textarea, select, [contenteditable="true"]')
            && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) suspend();
    });
},

updateDailyReadingVoicePosition: function() {
    const state = this.dailyReadingVoice;
    const shell = Array.from(document.querySelectorAll('.daily-reading-flow .reading-text-shell[data-reading-date]'))
        .find(element => element.getAttribute('data-reading-date') === state.date);
    const verse = state.status !== 'idle' && state.verseIndex >= 0
        ? shell?.querySelectorAll('.verse-item')[state.verseIndex] : null;
    if (verse === this.dailyReadingVoiceElement) return;
    this.dailyReadingVoiceElement?.classList.remove('daily-voice-current');
    this.dailyReadingVoiceElement = verse || null;
    if (!verse) return;
    verse.classList.add('daily-voice-current');
    if (state.status !== 'speaking' || !this.dailyReadingFollow || document.visibilityState === 'hidden'
        || document.body.classList.contains('deepening-shell-active') || window.getSelection()?.isCollapsed === false) return;
    const rect = verse.getBoundingClientRect();
    const toolbarBottom = document.querySelector('.daily-reading-entry')?.getBoundingClientRect().bottom || 128;
    if (rect.top < toolbarBottom + 12 || rect.top > window.innerHeight - 180) {
        verse.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
},

updateDailyReadingVoiceUI: function() {
    this.updateDailyReadingVoicePosition();
    document.dispatchEvent(new CustomEvent('suvoz:daily-reading-voice-change', {
        detail: { status: this.dailyReadingVoice.status, date: this.dailyReadingVoice.date }
    }));

    const control = document.querySelector('.daily-reading-voice[data-voice-date]');
    if (!control) return;

    const mainBtn = control.querySelector('[data-action="daily-reading-voice-toggle"]');
    if (!mainBtn) return;

    const isSameReading = this.dailyReadingVoice.date === control.getAttribute('data-voice-date');
    const status = isSameReading ? this.dailyReadingVoice.status : 'idle';
    const isReading = status === 'speaking';
    const isPaused = status === 'paused';
    const compact = control.getAttribute('data-voice-compact') === 'true';
    const icon = mainBtn.querySelector('.daily-reading-voice-icon');
    const label = mainBtn.querySelector('.daily-reading-voice-label');

    if (icon) {
        icon.className = `daily-reading-voice-icon daily-reading-voice-icon-${isReading ? 'pause' : 'play'}`;
        icon.innerHTML = readingIcon(isReading ? 'pause' : 'play');
    }

    if (label) {
        label.textContent = compact ? (isReading ? 'Pausar' : (isPaused ? 'Continuar' : 'Escuchar')) : isReading
            ? 'Escuchando lectura'
            : (isPaused ? 'Continuar lectura' : 'Escuchar lectura');
    }

    mainBtn.setAttribute(
        'aria-label',
        isReading
            ? 'Pausar lectura en voz alta'
            : (isPaused ? 'Continuar lectura en voz alta' : 'Escuchar lectura en voz alta')
    );

    const currentStopBtn = control.querySelector('[data-action="daily-reading-voice-stop"]');
    if ((isReading || isPaused) && !currentStopBtn) {
        control.insertAdjacentHTML('beforeend', `
            <button
                class="daily-reading-voice-stop reading-command reading-command-stop"
                type="button"
                data-action="daily-reading-voice-stop"
                aria-label="Detener lectura en voz alta"
                title="Detener"
            >
                ${readingIcon('stop')}
            </button>
        `);
    } else if (!compact && !isReading && !isPaused && currentStopBtn) {
        currentStopBtn.remove();
    }
    if (compact && currentStopBtn) currentStopBtn.disabled = !isReading && !isPaused;
},

    formatCommunityDateLabel: function(dateStr) {
    const today = this.getTodayDateStr();
    const yesterday = this.getYesterdayDateStr();

    if (dateStr === today) return 'Hoy';
    if (dateStr === yesterday) return 'Ayer';

    const date = new Date(dateStr + 'T12:00:00');
    return date.toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'short'
    });
},

formatCommunityReadingDateLabel: function(dateStr) {
    if (!dateStr) return '';

    const date = new Date(`${dateStr}T12:00:00`);
    if (Number.isNaN(date.getTime())) return '';

    return date.toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'short'
    }).replace('.', '').toUpperCase();
},


// ========================================
// NUEVO SISTEMA DE VERSÍCULOS SELECCIONABLES
// ========================================

renderVerseText: function(htmlContent, dateStr) {
    // Crear un contenedor temporal para parsear el HTML
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlContent;
    
    // Respetar los marcadores HTML de las lecturas locales y de API.Bible.
    // Los números dentro del texto (144.000, 2220, etc.) no son versículos.
    const verses = [];
    const verseSpans = tempDiv.querySelectorAll('sup, .v, [data-verse]');
    
    if (verseSpans.length > 0) {
        // Si hay marcadores de versículo, separar por ellos
        let currentVerse = '';
        let currentVerseNum = '';
        
        const walker = document.createTreeWalker(
            tempDiv,
            NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
            null
        );
        
        let node;
        while ((node = walker.nextNode())) {
            if (node.nodeType === Node.ELEMENT_NODE &&
                node.matches('sup, .v, [data-verse]')) {
                if (currentVerse) {
                    verses.push({
                        number: currentVerseNum,
                        text: currentVerse.trim()
                    });
                }
                currentVerseNum = node.textContent.trim();
                currentVerse = '';
            } else if (node.nodeType === Node.TEXT_NODE &&
                !node.parentElement?.closest('sup, .v, [data-verse]')) {
                currentVerse += node.textContent;
            }
        }
        
        if (currentVerse) {
            verses.push({
                number: currentVerseNum,
                text: currentVerse.trim()
            });
        }
    } else {
        // Si no hay marcadores, intentar separar por números de versículo en el texto
        const plainText = tempDiv.textContent;
        const versePattern = /(\d+)\s+([^\d]+?)(?=\s*\d+\s+|$)/g;
        let match;
        
        while ((match = versePattern.exec(plainText)) !== null) {
            verses.push({
                number: match[1],
                text: match[2].trim()
            });
        }
    }
    
    // Si no se pudieron extraer versículos, mostrar el texto completo
    if (verses.length === 0) {
        const plainText = htmlContent.replace(/<[^>]+>/g, '').trim();
        return `<div class="verse-item verse-selectable" data-verse-text="${this.escapeHtml(plainText)}">${htmlContent}</div>`;
    }
    
    // Renderizar cada versículo como un elemento seleccionable
// Obtener los resaltados guardados para esta fecha
const highlights = this.getHighlights(dateStr);
const normalize = str => (str || '').replace(/\s+/g, ' ').trim().toLowerCase();

// Renderizar cada versículo como un elemento seleccionable
return verses.map(verse => {
    // Verificar si este versículo tiene una nota guardada
    const verseFullText = verse.number + ' ' + verse.text;
    const cleanVerseText = verseFullText.replace(/\s+/g, ' ').trim();
    const existingNote = this.getSelectionNoteByText(dateStr, cleanVerseText);
    const hasNote = existingNote !== null;
    
    // ✅ NUEVO: Verificar si este versículo tiene resaltados guardados
    const verseHighlight = highlights.find(h => {
    const highlightText = normalize(h.text);
    const currentVerseText = normalize(verseFullText);
    return highlightText === currentVerseText;
});
    
    const highlightClass = verseHighlight ? `highlight-${verseHighlight.color}` : '';
    
    return `
        <div class="verse-item verse-selectable ${highlightClass}" 
             data-verse-number="${verse.number}"
             data-verse-text="${this.escapeHtml(verse.text)}"
             data-verse-full="${this.escapeHtml(verseFullText)}"
             data-has-note="${hasNote}">
            <span class="verse-number">${verse.number}</span>
            <span class="verse-text-content">${this.escapeHtml(verse.text)}</span>
            ${hasNote ? '<span class="verse-note-icon" title="Este versículo tiene una nota guardada">📝</span>' : ''}
        </div>
    `;
}).join('');
},

renderBibleVerseText: function(htmlContent, dateStr) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlContent;

    const blocks = [];
    let currentVerse = null;

    const pushCurrentVerse = () => {
        if (!currentVerse) return;

        const cleanNumber = this.normalizeBibleText(currentVerse.number);
        const cleanText = this.normalizeBibleText(currentVerse.text);

        if (cleanText) {
            blocks.push({
                type: 'verse',
                number: cleanNumber,
                text: cleanText
            });
        }

        currentVerse = null;
    };

    const addTextToCurrentVerse = (text) => {
    if (!currentVerse) return;
    const cleanText = this.normalizeBibleText(text);
    if (!cleanText) return;
    currentVerse.text += ` ${cleanText}`;
    };

    const processNode = (node) => {
        if (!node) return;

        if (node.nodeType === Node.TEXT_NODE) {
            const text = this.normalizeBibleText(node.nodeValue);
            if (text) {
                addTextToCurrentVerse(text);
            }
            return;
        }

        if (node.nodeType !== Node.ELEMENT_NODE) return;

        // Si es título, lo cerramos como bloque independiente
        if (this.isBibleTitleNode(node)) {
            pushCurrentVerse();

            const titleText = this.normalizeBibleText(node.textContent);
            if (titleText) {
                blocks.push({
                    type: 'title',
                    text: titleText
                });
            }
            return;
        }

        // Si es marcador de versículo
    const classList = Array.from(node.classList || []);
const isVerseMarker =
    classList.includes('v') ||
    node.hasAttribute('data-verse') ||
    /^v\d*$/i.test(node.className || '');

if (isVerseMarker) {
    
            pushCurrentVerse();

            currentVerse = {
                number: this.normalizeBibleText(node.textContent),
                text: ''
            };
            return;
        }

        // Recorrer hijos normalmente
        Array.from(node.childNodes).forEach(child => processNode(child));
    };

    Array.from(tempDiv.childNodes).forEach(node => processNode(node));
    pushCurrentVerse();

    if (!blocks.length) {
    const plainText = this.normalizeBibleText(tempDiv.textContent);
    return plainText ? `
        <div class="verse-item verse-selectable" data-verse-text="${this.escapeHtml(plainText)}">
            <span class="verse-text-content">${this.escapeHtml(plainText)}</span>
        </div>
    ` : `
        <p style="text-align: center; color: var(--text-muted);">No se pudo procesar el contenido.</p>
    `;
}

    const highlights = this.getHighlights(dateStr);
    const normalize = str => this.normalizeBibleText(str).toLowerCase();

    return blocks.map(block => {
        if (block.type === 'title') {
            return `
                <div class="bible-section-title" aria-label="Título de sección">
                    ${this.escapeHtml(block.text)}
                </div>
            `;
        }

        const verseFullText = `${block.number} ${block.text}`.trim();
        const existingNote = this.getSelectionNoteByText(dateStr, verseFullText);
        const hasNote = existingNote !== null;

        const verseHighlight = highlights.find(h => {
    const highlightText = normalize(h.text);
    const currentVerseText = normalize(verseFullText);
    return highlightText === currentVerseText;
});

        const highlightClass = verseHighlight ? `highlight-${verseHighlight.color}` : '';

        return `
            <div class="verse-item verse-selectable ${highlightClass}"
                 data-verse-number="${this.escapeHtml(block.number)}"
                 data-verse-text="${this.escapeHtml(block.text)}"
                 data-verse-full="${this.escapeHtml(verseFullText)}"
                 data-has-note="${hasNote}">
                <span class="verse-number">${this.escapeHtml(block.number)}</span>
                <span class="verse-text-content">${this.escapeHtml(block.text)}</span>
                ${hasNote ? '<span class="verse-note-icon" title="Este versículo tiene una nota guardada">📝</span>' : ''}
            </div>
        `;
    }).join('');
},

isBibleTitleNode: function(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;

    const classList = Array.from(node.classList || []);

    // API.Bible suele usar clases de títulos/subtítulos tipo s, s1, s2, ms, ms1, etc.
    // También contemplamos headings HTML por seguridad.
    if (classList.some(cls => /^(s|s1|s2|s3|s4|ms|ms1|ms2|d|sp|sr)$/i.test(cls))) {
        return true;
    }

    const tag = node.tagName?.toLowerCase();
    if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(tag)) {
        return true;
    }

    // Si trae atributo de estilo semántico, también lo tomamos como título
    const dataType = (node.getAttribute('data-type') || '').toLowerCase();
    if (dataType.includes('title') || dataType.includes('heading')) {
        return true;
    }

    return false;
},

normalizeBibleText: function(text) {
    return (text || '').replace(/\s+/g, ' ').trim();
},

getBibleChapterCrossReferences: async function(bookId, chapter, versionId = this.currentBibleVersion) {
    if (String(versionId || '').trim().toLowerCase() !== RV1909_VERSION_ID) {
        return null;
    }

    try {
        return await crossReferencesRepository.getForChapter(bookId, chapter);
    } catch (error) {
        console.warn('[Bible] No se pudieron cargar las referencias cruzadas:', error);
        return null;
    }
},

getBibleChapterSectionHeadings: async function(bookId, chapter, versionId = this.currentBibleVersion) {
    if (String(versionId || '').trim().toLowerCase() !== RV1909_VERSION_ID) {
        return null;
    }

    try {
        return await sectionHeadingsRepository.getForChapter(bookId, chapter);
    } catch (error) {
        console.warn('[Bible] No se pudieron cargar los encabezados de sección:', error);
        return null;
    }
},

getBibleChapterFootnotes: async function(bookId, chapter, versionId = this.currentBibleVersion) {
    if (String(versionId || '').trim().toLowerCase() !== RV1909_VERSION_ID) {
        return null;
    }

    try {
        return await footnotesRepository.getForChapter(bookId, chapter);
    } catch (error) {
        console.warn('[Bible] No se pudieron cargar las notas al pie:', error);
        return null;
    }
},

hydrateBibleChapterFootnotes: async function({
    bookId,
    chapter,
    versionId,
    requestedBook,
    crossReferencesByVerse,
    sectionHeadingsByVerse,
    footnotesPromise
} = {}) {
    try {
        const footnotesByVerse = await footnotesPromise;
        if (!footnotesByVerse) return;

        if (
            this.currentView !== 'bible-reading'
            || this.selectedBibleBook !== bookId
            || Number(this.selectedBibleChapter) !== Number(chapter)
            || this.currentBibleVersion !== versionId
        ) {
            return;
        }

        const chapterData = await getBibleChapter(
            bookId,
            chapter,
            versionId,
            { crossReferencesByVerse, sectionHeadingsByVerse, footnotesByVerse }
        );

        if (
            this.currentView !== 'bible-reading'
            || this.selectedBibleBook !== bookId
            || Number(this.selectedBibleChapter) !== Number(chapter)
            || this.currentBibleVersion !== versionId
        ) {
            return;
        }

        const currentShell = this.$content?.querySelector('.reading-text-shell');
        if (!currentShell) return;

        const anchor = this.captureBibleReaderScrollAnchor();
        const readingDateKey = createBibleReadingKey(
            chapterData.versionId,
            bookId,
            chapter
        );

        this.currentBibleChapterData = chapterData;
        currentShell.outerHTML = `
            <div class="reading-text-shell" data-reading-date="${this.escapeHtml(readingDateKey)}">
                <div class="reading-text bible-api-content selection-surface">
                    ${chapterData.content || '<p style="text-align: center; color: var(--text-muted);">No se pudo cargar el contenido.</p>'}
                </div>
            </div>
        `;

        this.restoreHighlightsInDOMForVerses(readingDateKey);
        this.restoreBibleReaderScrollAnchor(anchor);
    } catch (error) {
        console.warn('[Bible] No se pudieron hidratar las notas al pie:', error);
    }
},

getPositiveBibleCrossReferences: function(references) {
    return (Array.isArray(references) ? references : [])
        .filter(reference => Number(reference?.votes) > 0)
        .slice()
        .sort((a, b) => {
            const voteDifference = Number(b.votes || 0) - Number(a.votes || 0);
            return voteDifference || String(a.id || '').localeCompare(String(b.id || ''));
        });
},

getBibleCrossReferencesForVerse: async function(bookId, chapter, verse) {
    const references = await crossReferencesRepository.getForVerse(bookId, chapter, verse);
    return this.getPositiveBibleCrossReferences(references);
},

getBibleCrossReferenceAbbreviation: function(bookId) {
    const normalizedBookId = String(bookId || '').trim().toLowerCase();
    return BIBLE_CROSS_REFERENCE_ABBREVIATIONS[normalizedBookId]
        || this.getBibleBookById(normalizedBookId)?.name
        || normalizedBookId;
},

formatBibleCrossReferenceLabel: function(reference, { compact = false } = {}) {
    if (reference?.label) return String(reference.label);
    const start = reference?.start;
    const end = reference?.end || start;

    if (!start || !end) return '';

    const startBook = this.getBibleBookById(start.bookId);
    const endBook = this.getBibleBookById(end.bookId);
    const startName = compact
        ? this.getBibleCrossReferenceAbbreviation(start.bookId)
        : (startBook?.name || start.bookId);
    const endName = compact
        ? this.getBibleCrossReferenceAbbreviation(end.bookId)
        : (endBook?.name || end.bookId);
    const dash = String.fromCharCode(0x2013);

    if (start.bookId === end.bookId && start.chapter === end.chapter) {
        return `${startName} ${start.chapter}:${start.verse}${end.verse !== start.verse ? `${dash}${end.verse}` : ''}`;
    }

    const startLabel = `${startName} ${start.chapter}:${start.verse}`;
    const endLabel = `${endName} ${end.chapter}:${end.verse}`;

    return endLabel === startLabel ? startLabel : `${startLabel}${dash}${endLabel}`;
},

formatBibleCrossReferenceAccessibleLabel: function(reference) {
    return this.formatBibleCrossReferenceLabel(reference)
        .replace(/–/g, ' al ');
},

getBibleCrossReferencePassage: async function(reference, versionId = this.currentBibleVersion || RVR1960_VERSION_ID) {
    const cacheKey = `${versionId}:${reference?.id || ''}`;

    if (this.bibleCrossReferencePassageCache.has(cacheKey)) {
        return this.bibleCrossReferencePassageCache.get(cacheKey);
    }

    const start = reference?.start;
    const end = reference?.end || start;

    if (!start || !end) return null;

    if (reference.titleOnly) {
        const chapterData = await bibleRepository.getChapter(versionId, start.bookId, start.chapter);
        const passage = Object.freeze({
            verses: Object.freeze([]),
            headings: Object.freeze(chapterData.verses[0]?.subtitle ? [chapterData.verses[0].subtitle] : []),
            isTruncated: false
        });
        this.bibleCrossReferencePassageCache.set(cacheKey, passage);
        return passage;
    }

    const chapterCache = new Map();
    const passageVerses = [];

    const loadChapter = async (bookId, chapter) => {
        const chapterKey = `${bookId}.${chapter}`;

        if (!chapterCache.has(chapterKey)) {
            chapterCache.set(
                chapterKey,
                bibleRepository.getChapter(versionId, bookId, chapter)
            );
        }

        return chapterCache.get(chapterKey);
    };

    const appendVerses = (chapterData, firstVerse, lastVerse) => {
        const verses = Array.isArray(chapterData?.verses) ? chapterData.verses : [];
        const first = Math.max(1, Number(firstVerse) || 1);
        const last = Number(lastVerse) || Infinity;

        for (const verse of verses) {
            const numbers = verse.verseNumbers?.length ? verse.verseNumbers : [verse.number];
            if (!numbers.some(number => number >= first && number <= last)) continue;
            const text = this.normalizeBibleText(
                String(verse?.text || '').replace(/\[\[REF:[fc]:[^\]]+\]\]/g, '')
            );

            if (!text) continue;

            passageVerses.push({
                bookName: chapterData.bookName,
                chapter: chapterData.chapter,
                number: verse.number,
                verseNumbers: numbers,
                displayNumber: verse.displayNumber || String(verse.number),
                text
            });
        }
    };

    if (start.bookId === end.bookId) {
        const firstChapter = Math.min(start.chapter, end.chapter);
        const lastChapter = Math.max(start.chapter, end.chapter);

        for (let chapter = firstChapter; chapter <= lastChapter; chapter += 1) {
            const chapterData = await loadChapter(start.bookId, chapter);
            const firstVerse = chapter === start.chapter ? start.verse : 1;
            const lastVerse = chapter === end.chapter ? end.verse : null;
            appendVerses(chapterData, firstVerse, lastVerse);
        }
    } else {
        const firstBookIndex = this.bibleBooks.findIndex(book => book.id === start.bookId);
        const lastBookIndex = this.bibleBooks.findIndex(book => book.id === end.bookId);
        if (firstBookIndex < 0 || lastBookIndex < firstBookIndex) return null;
        for (let bookIndex = firstBookIndex; bookIndex <= lastBookIndex; bookIndex += 1) {
            const book = this.bibleBooks[bookIndex];
            const firstChapter = bookIndex === firstBookIndex ? start.chapter : 1;
            const lastChapter = bookIndex === lastBookIndex ? end.chapter : book.chapters;
            for (let chapter = firstChapter; chapter <= lastChapter; chapter += 1) {
                const chapterData = await loadChapter(book.id, chapter);
                appendVerses(chapterData,
                    bookIndex === firstBookIndex && chapter === start.chapter ? start.verse : 1,
                    bookIndex === lastBookIndex && chapter === end.chapter ? end.verse : null);
            }
        }
    }

    const passage = Object.freeze({
        verses: Object.freeze(passageVerses),
        isTruncated: false
    });

    this.bibleCrossReferencePassageCache.set(cacheKey, passage);
    return passage;
},

renderBibleCrossReferencePassage: function(state) {
    const reference = state.selectedReference;
    const passage = state.passage;
    const visibleVerses = passage?.verses || [];
    const verseCount = visibleVerses.reduce((count, verse) => count + (verse.verseNumbers?.length || 1), 0);
    const hasGroupedVerses = visibleVerses.some(verse => verse.verseNumbers?.length > 1);
    const spansChapters = reference.start.bookId !== reference.end.bookId
        || reference.start.chapter !== reference.end.chapter;
    const fullLabel = this.formatBibleCrossReferenceLabel(reference);
    const passageHtml = state.loading
        ? '<p class="bible-crossref-panel-loading">Cargando el texto…</p>'
        : reference?.titleOnly && passage?.headings?.length
            ? `<div class="bible-crossref-passage" role="region" tabindex="0" aria-label="Título del salmo">${passage.headings.map(text => `<p>${this.escapeHtml(text)}</p>`).join('')}</div>`
        : visibleVerses.length
            ? `<div class="bible-crossref-passage" role="region" tabindex="0" aria-label="Texto de ${this.escapeHtml(fullLabel)}">
                ${visibleVerses.map(verse => `
                    <p class="bible-crossref-passage-verse">
                        <sup>${spansChapters ? `${this.escapeHtml(verse.bookName)} ${verse.chapter}:` : ''}${this.escapeHtml(verse.displayNumber || String(verse.number))}</sup>${this.escapeHtml(verse.text)}
                    </p>
                `).join('')}
                ${hasGroupedVerses ? '<p class="bible-crossref-preview-note">Se muestran completos los versículos que esta traducción agrupa.</p>' : ''}
            </div>`
            : '<p class="bible-crossref-panel-loading">No se pudo cargar el texto.</p>';

    return `
        <div
            class="bible-crossref-panel-inner bible-crossref-panel-text"
            role="dialog"
            aria-modal="false"
            aria-label="Texto de ${this.escapeHtml(this.formatBibleCrossReferenceAccessibleLabel(reference))}"
            aria-busy="${state.loading ? 'true' : 'false'}"
        >
            <div class="bible-crossref-panel-head">
                <button
                    type="button"
                    class="bible-crossref-panel-back"
                    data-action="back-to-cross-reference-list"
                    aria-label="Regresar a las referencias"
                >← <span>Referencias</span></button>
                <button
                    type="button"
                    class="bible-crossref-panel-close"
                    data-action="close-cross-reference"
                    aria-label="Cerrar referencias cruzadas"
                    title="Cerrar"
                >×</button>
            </div>
            <strong class="bible-crossref-panel-reference">${this.escapeHtml(fullLabel)}</strong>
            ${state.versionId ? `<small class="bible-crossref-source-version">${this.escapeHtml(this.getBibleVersionLabel(state.versionId))}</small>` : ''}
            ${!state.loading && visibleVerses.length ? `<small class="bible-crossref-passage-count">${verseCount} ${verseCount === 1 ? 'versículo' : 'versículos'}</small>` : ''}
            ${passageHtml}
            ${state.loading ? '' : `
                <button
                    type="button"
                    class="bible-crossref-panel-action"
                    data-action="navigate-to-cross-reference"
                    data-book-id="${this.escapeHtml(reference.start.bookId)}"
                    data-chapter="${reference.start.chapter}"
                    data-verse="${reference.start.verse}"
                    data-end-verse="${reference.start.bookId === reference.end.bookId && reference.start.chapter === reference.end.chapter ? reference.end.verse : reference.start.verse}"
                    data-version-id="${this.escapeHtml(state.versionId || this.currentBibleVersion || RVR1960_VERSION_ID)}"
                    data-title-only="${reference.titleOnly ? 'true' : 'false'}"
                >
                    Ir al pasaje <span aria-hidden="true">→</span>
                </button>
            `}
        </div>
    `;
},

renderBibleCrossReferenceList: function(state) {
    const initialReferenceLimit = 8;
    const visibleReferences = state.showAllReferences
        ? state.references
        : state.references.slice(0, initialReferenceLimit);
    const hiddenCount = Math.max(0, state.references.length - initialReferenceLimit);
    const citationHtml = visibleReferences.map((reference, index) => {
        const compactLabel = this.formatBibleCrossReferenceLabel(reference, { compact: true });
        const accessibleLabel = this.formatBibleCrossReferenceAccessibleLabel(reference);
        const separator = index > 0 ? '<span class="bible-crossref-citation-separator" aria-hidden="true">; </span>' : '';

        return `${separator}<button
            type="button"
            class="bible-crossref-citation"
            data-action="select-cross-reference"
            data-reference-index="${index}"
            aria-label="Abrir ${this.escapeHtml(accessibleLabel)}"
            title="${this.escapeHtml(accessibleLabel)}"
        >${this.escapeHtml(compactLabel)}</button>`;
    }).join('');

    return `
        <div
            class="bible-crossref-panel-inner bible-crossref-panel-list"
            role="dialog"
            aria-modal="false"
            aria-label="${state.sourceAnnotation?.anchor === 'heading' ? 'Pasajes paralelos del título' : `Referencias cruzadas del versículo ${state.verse}`}"
        >
            <div class="bible-crossref-panel-head">
                <div class="bible-crossref-panel-heading">
                    <span class="bible-crossref-panel-letter" aria-hidden="true">${this.escapeHtml(state.letter)}</span>
                    <div>
                        <strong>${state.sourceAnnotation?.anchor === 'heading' ? 'Pasajes paralelos' : 'Referencias'}</strong>
                        <span>${state.sourceAnnotation?.anchor === 'heading' ? 'Título' : `Versículo ${state.verse}`}${state.versionId ? ` · ${this.escapeHtml(this.getBibleVersionLabel(state.versionId))}` : ''}</span>
                    </div>
                </div>
                <button
                    type="button"
                    class="bible-crossref-panel-close"
                    data-action="close-cross-reference"
                    aria-label="Cerrar referencias cruzadas"
                    title="Cerrar"
                >×</button>
            </div>
            <div class="bible-crossref-citations" role="list" aria-label="Citas bíblicas">
                ${citationHtml}
            </div>
            ${hiddenCount > 0 ? `
                <button
                    type="button"
                    class="bible-crossref-panel-more"
                    data-action="toggle-more-cross-references"
                    aria-expanded="${state.showAllReferences ? 'true' : 'false'}"
                >
                    ${state.showAllReferences ? 'Ver menos' : `Ver más <span>(${hiddenCount})</span>`}
                </button>
            ` : ''}
        </div>
    `;
},

renderBibleCrossReferencePanel: function(state) {
    return state.view === 'text'
        ? this.renderBibleCrossReferencePassage(state)
        : this.renderBibleCrossReferenceList(state);
},

positionBibleFootnotePopover: function(anchor, popover) {
    if (!anchor?.isConnected || !popover?.isConnected) return;
    if (this.currentView === 'bible-reading') {
        positionBibleStudyPanel(anchor, popover);
        return;
    }

    const visualViewport = window.visualViewport;
    const viewportLeft = Number(visualViewport?.offsetLeft) || 0;
    const viewportTop = Number(visualViewport?.offsetTop) || 0;
    const viewportWidth = Number(visualViewport?.width) || window.innerWidth;
    const viewportHeight = Number(visualViewport?.height) || window.innerHeight;
    const viewportRight = viewportLeft + viewportWidth;
    const viewportBottom = viewportTop + viewportHeight;
    const viewportPadding = Math.min(16, Math.max(10, viewportWidth * 0.04));
    const anchorRect = anchor.getBoundingClientRect();
    const anchorIsVisible = (
        anchorRect.bottom > viewportTop
        && anchorRect.top < viewportBottom
        && anchorRect.right > viewportLeft
        && anchorRect.left < viewportRight
    );

    if (!anchorIsVisible) {
        this.closeBibleFootnotePopover();
        return;
    }

    popover.style.visibility = 'hidden';
    popover.style.maxHeight = `${Math.max(120, viewportHeight - (viewportPadding * 2))}px`;

    const popoverRect = popover.getBoundingClientRect();
    const gap = 9;
    const spaceBelow = viewportBottom - anchorRect.bottom - gap - viewportPadding;
    const spaceAbove = anchorRect.top - viewportTop - gap - viewportPadding;
    const showBelow = spaceBelow >= popoverRect.height || spaceBelow >= spaceAbove;
    let top = showBelow
        ? anchorRect.bottom + gap
        : anchorRect.top - popoverRect.height - gap;
    let left = anchorRect.left + (anchorRect.width / 2) - (popoverRect.width / 2);

    left = Math.max(
        viewportLeft + viewportPadding,
        Math.min(left, viewportRight - popoverRect.width - viewportPadding)
    );
    top = Math.max(
        viewportTop + viewportPadding,
        Math.min(top, viewportBottom - popoverRect.height - viewportPadding)
    );

    const caretLeft = Math.max(
        18,
        Math.min(
            popoverRect.width - 18,
            anchorRect.left + (anchorRect.width / 2) - left
        )
    );

    popover.classList.toggle('is-below', showBelow);
    popover.classList.toggle('is-above', !showBelow);
    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
    popover.style.setProperty('--bible-footnote-caret-left', `${caretLeft}px`);
    popover.style.visibility = 'visible';
},

mountBibleFootnotePopover: function(anchor, number, text) {
    this.closeBibleFootnotePopover();
    this.closeBibleCrossReferencePopover();

    const popover = document.createElement('div');
    popover.className = 'bible-footnote-popover';
    popover.setAttribute('role', 'dialog');
    popover.setAttribute('aria-modal', 'false');
    popover.setAttribute('aria-label', `Nota al pie ${number}`);
    popover.setAttribute('tabindex', '-1');
    const verse = anchor.closest('.verse-item');
    const chapterTitle = anchor.closest('.reading-text-shell')?.querySelector('.continuous-chapter-title')?.textContent || '';
    const reference = chapterTitle && verse?.dataset.verseNumber ? `${chapterTitle}:${verse.dataset.verseNumber}` : '';
    popover.innerHTML = `
        <div class="bible-study-panel-heading"><div><strong>Nota ${number}</strong>${reference ? `<small>${this.escapeHtml(reference)}</small>` : ''}</div>
            <button type="button" class="bible-study-panel-close" aria-label="Cerrar nota" title="Cerrar nota">${readingIcon('close')}</button>
        </div>
        <div class="bible-footnote-popover-inner">
            <div class="bible-footnote-popover-number" aria-hidden="true">${getBibleFootnoteSuperscript(number)}</div>
            <div class="bible-footnote-popover-text">${this.escapeHtml(text)}</div>
        </div>
    `;
    document.body.appendChild(popover);
    popover.querySelector('.bible-study-panel-close').addEventListener('click', () => this.closeBibleFootnotePopover({ restoreFocus: true }));

    const updatePosition = () => {
        this.positionBibleFootnotePopover(anchor, popover);
    };
    const handleKeydown = event => {
        if (event.key === 'Escape') {
            event.preventDefault();
            this.closeBibleFootnotePopover({ restoreFocus: true });
        }
    };
    const handlePointerDown = event => {
        if (!popover.contains(event.target) && event.target !== anchor) {
            this.closeBibleFootnotePopover();
        }
    };
    const cleanup = () => {
        window.removeEventListener('resize', updatePosition);
        window.removeEventListener('scroll', updatePosition, true);
        window.visualViewport?.removeEventListener('resize', updatePosition);
        window.visualViewport?.removeEventListener('scroll', updatePosition);
        document.removeEventListener('pointerdown', handlePointerDown, true);
        popover.removeEventListener('keydown', handleKeydown);
    };

    const popoverState = {
        anchor,
        popover,
        updatePosition,
        cleanup
    };

    this.bibleFootnotePopover = popoverState;
    anchor.setAttribute('aria-expanded', 'true');
    popover.style.visibility = 'hidden';
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    window.visualViewport?.addEventListener('resize', updatePosition);
    window.visualViewport?.addEventListener('scroll', updatePosition);
    document.addEventListener('pointerdown', handlePointerDown, true);
    popover.addEventListener('keydown', handleKeydown);
    updatePosition();
    requestAnimationFrame(() => {
        if (this.bibleFootnotePopover !== popoverState) return;
        updatePosition();
        popover.focus({ preventScroll: true });
    });

    return popoverState;
},

closeBibleFootnotePopover: function({ restoreFocus = false } = {}) {
    const state = this.bibleFootnotePopover;

    if (state) {
        state.cleanup?.();
        state.popover?.remove();
        state.anchor?.setAttribute('aria-expanded', 'false');
        if (restoreFocus && state.anchor?.isConnected) state.anchor.focus({ preventScroll: true });
    }

    this.bibleFootnotePopover = null;
    document.querySelectorAll('.bible-footnote-marker[aria-expanded="true"]').forEach(button => {
        button.setAttribute('aria-expanded', 'false');
    });
},

openBibleFootnote: function(marker) {
    this.strongStudyPanel?.close();
    if (!marker) return;

    if (this.bibleFootnotePopover?.anchor === marker) {
        this.closeBibleFootnotePopover();
        return;
    }

    const number = Number(marker.getAttribute('data-footnote-number'));
    if (!Number.isInteger(number) || number < 1) return;

    let text = '';
    try {
        text = decodeURIComponent(marker.getAttribute('data-footnote-text') || '');
    } catch (error) {
        console.warn('[Bible] No se pudo leer el texto de la nota al pie:', error);
        return;
    }

    if (!text) return;
    this.mountBibleFootnotePopover(marker, number, text);
},

positionBibleCrossReferencePopover: function(anchor, popover) {
    if (!anchor?.isConnected || !popover?.isConnected) return;
    if (this.currentView === 'bible-reading') {
        positionBibleStudyPanel(anchor, popover);
        return;
    }

    const visualViewport = window.visualViewport;
    const viewportLeft = Number(visualViewport?.offsetLeft) || 0;
    const viewportTop = Number(visualViewport?.offsetTop) || 0;
    const viewportWidth = Number(visualViewport?.width) || window.innerWidth;
    const viewportHeight = Number(visualViewport?.height) || window.innerHeight;
    const viewportRight = viewportLeft + viewportWidth;
    const viewportBottom = viewportTop + viewportHeight;
    const viewportPadding = Math.min(16, Math.max(10, viewportWidth * 0.04));
    const anchorRect = anchor.getBoundingClientRect();
    const anchorIsVisible = (
        anchorRect.bottom > viewportTop &&
        anchorRect.top < viewportBottom &&
        anchorRect.right > viewportLeft &&
        anchorRect.left < viewportRight
    );

    if (!anchorIsVisible) {
        this.closeBibleCrossReferencePopover();
        return;
    }

    const getVisibleRect = selector => {
        const element = document.querySelector(selector);
        if (!element) return null;

        const style = window.getComputedStyle(element);
        const rect = element.getBoundingClientRect();

        if (
            style.display === 'none' ||
            style.visibility === 'hidden' ||
            rect.width <= 0 ||
            rect.height <= 0
        ) {
            return null;
        }

        return rect;
    };

    const topObstacles = [
        getVisibleRect('.app-header'),
        getVisibleRect('.bible-reader-fixed-header')
    ].filter(Boolean);
    const bottomObstacles = [
        getVisibleRect('.bible-reader-context-bar'),
        getVisibleRect('.bottom-nav')
    ].filter(Boolean);

    let topBoundary = Math.max(
        viewportTop + viewportPadding,
        ...topObstacles.map(rect => rect.bottom + 8)
    );
    let bottomBoundary = Math.min(
        viewportBottom - viewportPadding,
        ...bottomObstacles.map(rect => rect.top - 8)
    );
    const minimumPanelHeight = 112;

    if (bottomBoundary - topBoundary < minimumPanelHeight) {
        topBoundary = viewportTop + viewportPadding;
        bottomBoundary = viewportBottom - viewportPadding;
    }

    const maxWidth = Math.max(0, Math.min(420, viewportWidth - viewportPadding * 2));
    const anchorCenter = anchorRect.left + anchorRect.width / 2;
    const gap = 10;

    popover.style.width = `${maxWidth}px`;
    popover.style.left = `${viewportLeft + viewportPadding}px`;
    popover.style.top = `${topBoundary}px`;
    popover.style.setProperty('--bible-crossref-max-height', 'none');
    popover.classList.remove('is-above', 'is-below');

    const measuredRect = popover.getBoundingClientRect();
    const availableBelow = Math.max(0, bottomBoundary - anchorRect.bottom - gap);
    const availableAbove = Math.max(0, anchorRect.top - topBoundary - gap);
    const fitsBelow = availableBelow >= measuredRect.height;
    const fitsAbove = availableAbove >= measuredRect.height;
    const placeBelow = fitsBelow || (!fitsAbove && availableBelow >= availableAbove);
    const availableHeight = placeBelow ? availableBelow : availableAbove;
    const panelHeight = Math.max(
        Math.min(measuredRect.height, availableHeight || measuredRect.height),
        Math.min(minimumPanelHeight, viewportHeight - viewportPadding * 2)
    );
    const unclampedTop = placeBelow
        ? anchorRect.bottom + gap
        : anchorRect.top - panelHeight - gap;
    const maxTop = Math.max(topBoundary, bottomBoundary - panelHeight);
    const top = Math.max(topBoundary, Math.min(unclampedTop, maxTop));
    const minLeft = viewportLeft + viewportPadding;
    const maxLeft = Math.max(minLeft, viewportRight - viewportPadding - measuredRect.width);
    const left = Math.max(
        minLeft,
        Math.min(anchorCenter - measuredRect.width / 2, maxLeft)
    );
    const caretLeft = Math.max(
        16,
        Math.min(anchorCenter - left, measuredRect.width - 16)
    );

    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
    popover.style.setProperty('--bible-crossref-caret-left', `${caretLeft}px`);
    popover.style.setProperty('--bible-crossref-max-height', `${panelHeight}px`);
    popover.classList.toggle('is-below', placeBelow);
    popover.classList.toggle('is-above', !placeBelow);

    const finalAnchorRect = anchor.getBoundingClientRect();
    const finalPopoverRect = popover.getBoundingClientRect();
    const finalCaretLeft = Math.max(
        16,
        Math.min(
            finalAnchorRect.left + finalAnchorRect.width / 2 - finalPopoverRect.left,
            finalPopoverRect.width - 16
        )
    );

    popover.style.setProperty('--bible-crossref-caret-left', `${finalCaretLeft}px`);
    popover.style.visibility = 'visible';
},

pushBibleCrossReferenceHistory: function(view) {
    const currentState = history.state && typeof history.state === 'object'
        ? history.state
        : {};

    history.pushState({
        ...currentState,
        bibleCrossReference: view
    }, '', window.location.href);
    this.bibleCrossReferenceHistoryDepth += 1;
},

mountBibleCrossReferencePopover: function(anchor, state) {
    this.closeBibleCrossReferencePopover({ restoreHistory: false });
    this.closeBibleFootnotePopover();

    const popover = document.createElement('div');
    popover.className = 'bible-crossref-popover';
    popover.setAttribute('data-bible-cross-reference-popover', 'true');
    popover.setAttribute('tabindex', '-1');
    popover.innerHTML = this.renderBibleCrossReferencePanel(state);
    document.body.appendChild(popover);

    const updatePosition = event => {
        // Scrolling the cited text must not remeasure or move its container.
        if (event?.type === 'scroll' && event.target instanceof Node && popover.contains(event.target)) return;
        this.positionBibleCrossReferencePopover(anchor, popover);
    };
    const handleKeydown = event => {
        if (event.key === 'Escape') {
            event.preventDefault();
            this.closeBibleCrossReferencePopover();
        }
    };
    const cleanup = () => {
        window.removeEventListener('resize', updatePosition);
        window.removeEventListener('scroll', updatePosition, true);
        window.visualViewport?.removeEventListener('resize', updatePosition);
        window.visualViewport?.removeEventListener('scroll', updatePosition);
        popover.removeEventListener('keydown', handleKeydown);
    };

    const popoverState = {
        anchor,
        popover,
        ...state,
        updatePosition,
        cleanup
    };

    this.bibleCrossReferencePopover = popoverState;
    anchor.setAttribute('aria-expanded', 'true');
    popover.style.visibility = 'hidden';
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    window.visualViewport?.addEventListener('resize', updatePosition);
    window.visualViewport?.addEventListener('scroll', updatePosition);
    popover.addEventListener('keydown', handleKeydown);
    updatePosition();
    requestAnimationFrame(() => {
        if (this.bibleCrossReferencePopover !== popoverState) return;
        updatePosition();
        popover.focus({ preventScroll: true });
    });

    return popoverState;
},

closeBibleCrossReferencePopover: function({ restoreHistory = true } = {}) {
    this.bibleCrossReferenceRequestId = (this.bibleCrossReferenceRequestId || 0) + 1;
    const state = this.bibleCrossReferencePopover;

    if (state) {
        state.cleanup?.();
        state.popover?.remove();
        state.anchor?.setAttribute('aria-expanded', 'false');
        if (restoreHistory && state.anchor?.isConnected) state.anchor.focus({ preventScroll: true });
    }

    this.bibleCrossReferencePopover = null;
    document.querySelectorAll('.bible-crossref-marker[aria-expanded="true"]').forEach(button => {
        button.setAttribute('aria-expanded', 'false');
    });

    const historyDepth = this.bibleCrossReferenceHistoryDepth;
    this.bibleCrossReferenceHistoryDepth = 0;

    if (restoreHistory && historyDepth > 0) {
        this.bibleCrossReferenceHistoryCleanup = true;
        history.go(-historyDepth);
    }
},

openBibleCrossReference: async function(button) {
    this.strongStudyPanel?.close();
    const state = this.bibleCrossReferencePopover;
    const reusePanelHistory = Boolean(state && state.anchor !== button);

    if (state?.anchor === button) {
        this.closeBibleCrossReferencePopover();
        return;
    }

    const bookId = button?.getAttribute('data-book-id');
    const chapter = Number(button?.getAttribute('data-chapter'));
    const verse = Number(button?.getAttribute('data-verse'));
    const versionId = button?.getAttribute('data-version-id') || this.currentBibleVersion || RVR1960_VERSION_ID;
    const activeVersion = this.currentBibleVersion;
    if (!button || !bookId || !Number.isInteger(chapter) || !Number.isInteger(verse)) return;
    const requestId = this.bibleCrossReferenceRequestId = (this.bibleCrossReferenceRequestId || 0) + 1;

    try {
        const encodedAnnotation = button.getAttribute('data-source-annotation');
        const sourceAnnotation = encodedAnnotation ? JSON.parse(decodeURIComponent(encodedAnnotation)) : null;
        const references = sourceAnnotation
            ? (Array.isArray(sourceAnnotation.references) ? sourceAnnotation.references : [])
            : await this.getBibleCrossReferencesForVerse(bookId, chapter, verse);
        if (!references.length || requestId !== this.bibleCrossReferenceRequestId ||
            button.isConnected === false || activeVersion !== this.currentBibleVersion) return;

        const popoverState = {
            bookId, chapter, verse, versionId, sourceAnnotation,
            letter: button.getAttribute('data-reference-letter') || 'a',
            references,
            view: 'list',
            selectedReference: null,
            passage: null,
            loading: false,
            showAllReferences: false
        };

        this.mountBibleCrossReferencePopover(button, popoverState);
        if (reusePanelHistory) {
            history.replaceState({
                ...(history.state || {}),
                bibleCrossReference: 'list'
            }, '', window.location.href);
            this.bibleCrossReferenceHistoryDepth = 1;
        } else {
            this.pushBibleCrossReferenceHistory('list');
        }
        this.bibleCrossReferencePopover.popover.focus({ preventScroll: true });
    } catch (error) {
        if (requestId !== this.bibleCrossReferenceRequestId || button.isConnected === false ||
            activeVersion !== this.currentBibleVersion) return;
        console.warn('[Bible] No se pudo mostrar el pasaje de referencia:', error);
        this.showToast('No se pudieron cargar las referencias.');
    }
},

toggleBibleCrossReferenceMore: function() {
    const state = this.bibleCrossReferencePopover;

    if (!state || state.view !== 'list') return;

    state.showAllReferences = !state.showAllReferences;
    state.popover.innerHTML = this.renderBibleCrossReferencePanel(state);
    state.updatePosition();
},

selectBibleCrossReferenceFromPopover: async function(referenceIndex) {
    const state = this.bibleCrossReferencePopover;
    const index = Number(referenceIndex);
    const reference = state?.references?.[index];

    if (!state || !reference || !Number.isInteger(index)) return;

    state.view = 'text';
    state.selectedReference = reference;
    state.passage = null;
    state.loading = true;
    this.pushBibleCrossReferenceHistory('text');
    state.popover.innerHTML = this.renderBibleCrossReferencePanel(state);
    state.updatePosition();
    state.popover.focus({ preventScroll: true });

    try {
        const passage = await this.getBibleCrossReferencePassage(reference, state.versionId || this.currentBibleVersion || RVR1960_VERSION_ID);

        if (this.bibleCrossReferencePopover !== state || state.selectedReference !== reference) return;

        state.passage = passage;
        state.loading = false;
        state.popover.innerHTML = this.renderBibleCrossReferencePanel(state);
        state.updatePosition();
        state.popover.focus({ preventScroll: true });
    } catch (error) {
        if (this.bibleCrossReferencePopover !== state || state.selectedReference !== reference) return;
        console.warn('[Bible] No se pudo mostrar el texto de la referencia:', error);
        state.loading = false;
        state.passage = null;
        state.popover.innerHTML = this.renderBibleCrossReferencePanel(state);
        state.updatePosition();
    }
},

backToBibleCrossReferenceList: function({ fromHistory = false } = {}) {
    const state = this.bibleCrossReferencePopover;

    if (!state || state.view !== 'text') return;

    state.view = 'list';
    state.selectedReference = null;
    state.passage = null;
    state.loading = false;
    state.popover.innerHTML = this.renderBibleCrossReferencePanel(state);
    state.updatePosition();
    state.popover.focus({ preventScroll: true });

    if (fromHistory) {
        this.bibleCrossReferenceHistoryDepth = Math.max(1, this.bibleCrossReferenceHistoryDepth - 1);
    } else if (this.bibleCrossReferenceHistoryDepth > 1) {
        history.back();
    }
},

navigateToBibleCrossReference: function(button) {
    const bookId = button?.getAttribute('data-book-id');
    const chapter = Number(button?.getAttribute('data-chapter'));
    const verse = Number(button?.getAttribute('data-verse'));
    if (!bookId || !Number.isInteger(chapter) || chapter < 1 || !Number.isInteger(verse) || verse < 1) return;
    const sourceBook = this.bibleBooks.find(book => book.id === this.selectedBibleBook);
    const origin = this.currentView === 'bible-reading' && sourceBook ? {
        view: 'bible-reading',
        label: `Volver a ${sourceBook.name} ${this.selectedBibleChapter}`,
        bookId: sourceBook.id,
        chapter: this.selectedBibleChapter,
        versionId: this.currentBibleVersion,
        anchor: this.captureBibleReaderScrollAnchor(),
        previous: this.bibleStudyReturn
    } : null;

    const versionId = button?.getAttribute('data-version-id') || this.bibleCrossReferencePopover?.versionId || this.currentBibleVersion;
    const titleOnly = button?.getAttribute('data-title-only') === 'true';
    const endVerse = Number(button?.getAttribute('data-end-verse'));
    this.closeBibleCrossReferencePopover({ restoreHistory: false });
    if (origin) this.bibleStudyReturn = origin;
    if (versionId) {
        this.currentBibleVersion = versionId;
        localStorage.setItem('current-bible-version', versionId);
    }
    this.navigateToVerse(bookId, chapter, titleOnly ? null : verse,
        !titleOnly && Number.isInteger(endVerse) && endVerse >= verse ? endVerse : null);
},

returnToBibleStudy: function() {
    const destination = this.bibleStudyReturn;
    if (!destination) return;
    if (destination.view === 'daily-reading') return this.returnToDailyReadingContext(destination);
    if (destination.view === 'bible-reading') {
        this.selectedBibleBook = destination.bookId;
        this.selectedBibleChapter = destination.chapter;
        this.currentBibleVersion = destination.versionId;
        localStorage.setItem('current-bible-version', destination.versionId);
        this.bibleStudyReturn = destination.previous || null;
        this.bibleStudyRestoreAnchor = destination.anchor;
        this.bibleRestoreScrollPending = false;
        this.targetVerse = destination.anchor?.verseNumber || null;
        this.navigate('bible-reading');
        return;
    }
    this.navigate(destination.view);
    requestAnimationFrame(() => requestAnimationFrame(() => {
        if (this.currentView === destination.view) window.scrollTo({ top: destination.scrollY, behavior: 'instant' });
    }));
},

getCommentaryPanel: function() {
    if (!this.commentaryPanel) this.commentaryPanel = new CommentaryPanel({ repository: commentaryRepository });
    return this.commentaryPanel;
},

openBibleCommentary: function(anchor) {
    if (this.currentView !== 'bible-reading'
        || !['rvr60', 'rvr60-strong'].includes(this.currentBibleVersion)) return false;
    const versionId = this.currentBibleVersion;
    const fromSelection = anchor?.getAttribute('data-action') === 'commentary-for-selection';
    const epoch = this._bibleReaderEpoch;
    const visible = this.captureBibleReaderScrollAnchor();
    const selectedKey = parseBibleReadingKey(this.currentSelectionDate);
    const selected = this.currentSelectedVerse?.isConnected && selectedKey?.bookId === 'rev'
        && selectedKey.versionId === versionId ? this.currentSelectedVerse : null;
    if (fromSelection ? !selected : this.selectedBibleBook !== 'rev') return false;
    const selectedVerses = selected ? Array.from(selected.closest('.reading-text-shell')?.querySelectorAll('.verse-selected') || [])
        .map(verse => Number(verse.getAttribute('data-verse-number'))).filter(Number.isInteger).sort((a, b) => a - b) : [];
    const chapter = Number(selected ? selectedKey.chapter : visible?.chapter || this.selectedBibleChapter);
    const firstVerse = selectedVerses[0] || Number(selected?.getAttribute('data-verse-number')) || visible?.verseNumber || 1;
    const lastVerse = selectedVerses.at(-1) || firstVerse;
    const range = { start: { bookId: 'rev', chapter, verse: firstVerse }, end: { bookId: 'rev', chapter, verse: lastVerse } };
    if (!isCommentaryRange(range)) return false;
    clearTimeout(this._bibleVerseClickTimer);
    this.strongStudyPanel?.close();
    this.closeBibleFootnotePopover();
    this.closeBibleCrossReferencePopover({ restoreHistory: false });
    const isCurrent = () => this.currentView === 'bible-reading'
        && this.currentBibleVersion === versionId && this._bibleReaderEpoch === epoch
        && (fromSelection ? selected?.isConnected : this.selectedBibleBook === 'rev');
    const selectionWasVisible = this.$selectionPanel?.classList.contains('visible');
    if (selectionWasVisible) {
        // Keep the selected verses and any unsaved selection note in place.
        // Only hide this sheet while reading the commentary above it.
        this.$selectionPanel.classList.remove('visible');
        document.body.classList.remove('selection-panel-open');
    }
    void this.getCommentaryPanel().open({ anchor, range,
        isCurrent,
        onClose: () => {
            if (!selectionWasVisible || !isCurrent()) return;
            this.$selectionPanel.classList.add('visible');
            document.body.classList.add('selection-panel-open');
            anchor?.focus({ preventScroll: true });
        } });
    return true;
},

getStrongStudyPanel: function() {
    if (!this.strongStudyPanel) this.strongStudyPanel = new StrongStudyPanel({
        repository: strongRepository,
        isContextCurrent: () => this.currentView === 'bible-reading' && this.currentBibleVersion === 'rvr60-strong',
        onBeforeOpen: () => {
            this.commentaryPanel?.close({ restoreFocus: false });
            this.closeBibleFootnotePopover();
            this.closeBibleCrossReferencePopover({ restoreHistory: false });
        }
    });
    return this.strongStudyPanel;
},

handleStrongStudyAction: function(target) {
    const trigger = target.closest('[data-action="open-strong-word"], [data-action="open-strong-dictionary"], [data-action="open-strong-verse"]');
    if (!trigger || this.currentBibleVersion !== 'rvr60-strong') return false;
    if (trigger.dataset.action === 'open-strong-word' && window.getSelection()?.toString().trim()) return true;
    clearTimeout(this._bibleVerseClickTimer);
    const panel = this.getStrongStudyPanel();
    if (trigger.dataset.action === 'open-strong-word') panel.openWord(trigger);
    else if (trigger.dataset.action === 'open-strong-verse') panel.openVerse(trigger);
    else panel.openDictionary(trigger);
    return true;
},

handleVerseClick: function(e) {
   if (this.handleStrongStudyAction(e.target)) { e.preventDefault?.(); e.stopPropagation?.(); return; }
   const footnoteMarker = e.target.closest('[data-action="open-bible-footnote"]');

if (footnoteMarker) {
    e.preventDefault();
    e.stopPropagation();
    this.openBibleFootnote(footnoteMarker);
    return;
}


    const crossReferenceMarker = e.target.closest('[data-action="open-cross-reference"]');
    if (crossReferenceMarker) {
        e.preventDefault();
        e.stopPropagation();
        this.openBibleCrossReference(crossReferenceMarker);
        return;
    }

    const verseItem = e.target.closest('.verse-selectable');
    if (!verseItem) return;
    if (this.currentView === 'bible-reading') {
        clearTimeout(this._bibleVerseClickTimer);
        if (!e.target.closest('.verse-number, .verse-note-icon') && window.getSelection()?.toString().trim()) {
            this.captureBibleVoiceSelection();
            return;
        }
        // Leave time for a double click to select a word natively.
        if (e.type === 'click' && e.detail === 1 && !e.target.closest('.verse-number, .verse-note-icon')) {
            this._bibleVerseClickTimer = setTimeout(() => {
                if (this.currentView === 'bible-reading' && verseItem.isConnected) {
                    this.handleVerseClick({ target: e.target, clientX: e.clientX, clientY: e.clientY });
                }
            }, 240);
            return;
        }
    }
    this.closeBibleCrossReferencePopover();
    
    const surface = verseItem.closest('.selection-surface');
    if (!surface) return;
    
    const shell = surface.closest('.reading-text-shell');
    const dateStr = shell?.getAttribute('data-reading-date');
    if (!dateStr) return;
    
    const verseText = verseItem.getAttribute('data-verse-full') || 
                      verseItem.getAttribute('data-verse-text') || 
                      verseItem.textContent.trim();
    
    // Limpiar selección anterior
    this.clearVerseSelection();
    
    // Marcar como seleccionado (incluyendo todos los fragmentos del mismo versículo)
    const verseGroupKey = verseItem.getAttribute('data-verse-group-key');
    if (verseGroupKey && typeof surface.querySelectorAll === 'function') {
        surface.querySelectorAll(`.verse-selectable[data-verse-group-key="${verseGroupKey}"]`).forEach(item => {
            item.classList.add('verse-selected');
        });
    } else {
        verseItem.classList.add('verse-selected');
    }
    
    // Guardar estado
    this.currentSelectedVerse = verseItem;
    this.currentSelectedText = verseText;
    this.currentSelectionDate = dateStr;
    this.activeSelectionSurface = surface;
    if (this.currentView === 'bible-reading') {
        this.bibleSpeechPoint = getBibleCaretPoint(e, verseItem) || {
            readingKey: dateStr, verseNumber: Number(verseItem.getAttribute('data-verse-number')), offset: 0
        };
    }
    
    // Mostrar panel
    this.showSelectionPanelForVerse();
    
    // Vibración sutil en móviles
    if ('vibrate' in navigator) {
        navigator.vibrate(10);
    }
},

captureBibleVoiceSelection: function() {
    if (this.currentView !== 'bible-reading') return;
    if (this.$selectionPanel?.classList.contains('visible')) return;
    const selection = window.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return;
    const range = selection.getRangeAt(0);
    const node = range.startContainer;
    const verse = (node.nodeType === 1 ? node : node.parentElement)?.closest('.verse-selectable');
    if (!verse || !this.$content?.contains(verse)) return;
    const point = getBibleVoicePoint(range, verse);
    if (!point?.readingKey) return;
    this.bibleSpeechPoint = point;
    this.updateBibleReaderContextBarUI();
},

playBibleVoiceFromSelection: function() {
    const point = this.bibleSpeechPoint;
    const context = this.getBibleReaderAudioContext(point?.readingKey);
    if (!point || !context || context.readingKey !== point.readingKey) return;
    this.hideSelectionPanel();
    window.getSelection()?.removeAllRanges();
    this.startBibleReaderContextVoice(context, point);
},

clearVerseSelection: function() {
    document.querySelectorAll('.verse-selected').forEach(el => {
        el.classList.remove('verse-selected');
    });
    this.currentSelectedVerse = null;
},

meditateOnSelectedPassage: async function() {
    if (this._addingBibleMeditation) return;
    const text = String(this.currentSelectedText || '').trim();
    if (!text) return;
    const bibleKey = parseBibleReadingKey(this.currentSelectionDate);
    const date = bibleKey ? this.getTodayDateStr() : this.currentSelectionDate;
    const label = bibleKey ? this.getBibleSelectionReferenceLabel() : 'Pasaje de la lectura';
    const selectedDailyVersion = this.currentVersion;
    this._addingBibleMeditation = true;
    try {
        const reading = await this.getReadingByDate(date);
        if (!reading) { this.showToast('No se pudo abrir la meditación de hoy. Tu selección permanece disponible.'); return; }
        const dailyVersion = this.getDailyReadingVersionId(reading, selectedDailyVersion) || RVR1960_VERSION_ID;
        const version = bibleKey?.versionId || dailyVersion;
        const quotation = `${label} (${this.getBibleVersionLabel(version)})\n«${text}»`;
        const existing = MeditationSessionStorage.getAllMetadata().find(item => item.readingId === date && item.status === 'draft');
        const session = existing ? MeditationSessionStorage.get(existing.id) : {
            id: this.generateUUID(), readingId: date, createdAt: Date.now(), updatedAt: Date.now(),
            completedAt: null, status: 'draft', favorite: false, title: `Meditación ${date}`,
            bibleVersion: dailyVersion, bookId: null, chapter: null,
            verseStart: null, verseEnd: null,
            notes: { dios: '', aprendizaje: '', respuesta: '', oracion: '' }, references: {}
        };
        if (!session) { this.showToast('No se pudo recuperar el borrador. Intenta de nuevo.'); return; }
        const previous = String(session.notes?.aprendizaje || '');
        if (!previous.includes(quotation)) {
            session.notes = { ...session.notes, aprendizaje: [previous, quotation].filter(Boolean).join('\n\n') };
            session.updatedAt = Date.now();
            this.attachMeditationMetadataSync(session, reading);
            MeditationSessionStorage.save(session);
            this.invalidateMeditationLibraryCache();
        }
        this.hideSelectionPanel();
        this.stopBibleChapterVoice();
        await this.openMeditationLibraryEditor(session.id, 'aprendizaje');
        this.showToast('Pasaje añadido a Enseñanza. Escribe cómo lo vivirás hoy.');
    } catch (error) {
        console.error('[BibleStudy] No se pudo guardar el pasaje:', error);
        this.showToast('No se pudo guardar el pasaje. Intenta de nuevo.');
    } finally {
        this._addingBibleMeditation = false;
    }
},

showSelectionPanelForVerse: function() {
    const panel = this.$selectionPanel;
    if (!panel) return;
    let listen = panel.querySelector('[data-action="listen-bible-selection"]');
    if (!listen && this.currentView === 'bible-reading') {
        panel.querySelector('.selection-actions-row')?.insertAdjacentHTML('afterbegin',
            `<button type="button" class="action-btn bible-selection-listen" data-action="listen-bible-selection" aria-label="Escuchar desde aquí">${readingIcon('play')}<span>Escuchar desde aquí</span></button>`);
        listen = panel.querySelector('[data-action="listen-bible-selection"]');
    }
    if (listen) listen.hidden = this.currentView !== 'bible-reading';
    let commentary = panel.querySelector('[data-action="commentary-for-selection"]');
    const selectedKey = parseBibleReadingKey(this.currentSelectionDate);
    const commentaryAvailable = this.currentView === 'bible-reading' && selectedKey?.bookId === 'rev'
        && selectedKey.versionId === this.currentBibleVersion
        && ['rvr60', 'rvr60-strong'].includes(this.currentBibleVersion);
    if (!commentary && commentaryAvailable) {
        panel.querySelector('.selection-actions-row')?.insertAdjacentHTML('afterbegin',
            '<button type="button" class="action-btn bible-selection-commentary" data-action="commentary-for-selection">Comentarios</button>');
        commentary = panel.querySelector('[data-action="commentary-for-selection"]');
    }
    if (commentary) commentary.hidden = !commentaryAvailable;
    
    // ✅ GUARDAR la posición actual del scroll
    this._savedScrollY = window.scrollY;
    
    const highlightState = this.getSelectionHighlightState(
        this.currentSelectedText, 
        this.currentSelectionDate
    );
    
    const existingSelectionNote = this.getSelectionNoteByText(
        this.currentSelectionDate, 
        this.currentSelectedText
    );
    
    if (this.$selectionNote) {
        this.$selectionNote.value = existingSelectionNote?.note || '';
    }


    
    this.currentSelectionColorDraft = highlightState.colors[0] || null;
    
    if (this.$selectionColorButtons.length) {
        this.$selectionColorButtons.forEach(btn => {
            const color = btn.getAttribute('data-color');
            btn.classList.toggle('is-active', highlightState.colors.includes(color));
        });
    }
    
    // Mostrar panel
    panel.classList.add('visible');
    document.body.classList.add('selection-panel-open');
    
    this.positionSelectionSheet();
},

positionSelectionSheet: function() {
    if (!this.$selectionSheet || !this.currentSelectedVerse) return;
    if (this.currentView === 'bible-reading') {
        this.$selectionSheet.style.bottom = '0px';
        return;
    }
    
    const verseRect = this.currentSelectedVerse.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const sheetHeight = this.$selectionSheet.offsetHeight || 220;
    
    // Calcular si el versículo está demasiado cerca del borde inferior
    const verseBottom = verseRect.bottom;
    const spaceBelow = viewportHeight - verseBottom;
    
    if (spaceBelow < sheetHeight + 20) {
        // Si no hay espacio suficiente abajo, hacer scroll para mostrar el versículo
        const scrollNeeded = verseRect.top - (viewportHeight - sheetHeight - 60);
        if (scrollNeeded > 0) {
            window.scrollBy({
                top: scrollNeeded,
                behavior: 'smooth'
            });
        }
    }
    
    // El sheet se queda en la posición fija (bottom: 0)
    this.$selectionSheet.style.bottom = '0px';
},

getHighlightColorLabel: function(color) {
    return getHighlightColorLabel(color);
},

saveSelectedHighlight: function(selectedText, color, dateStr) {
    const cleanText = (selectedText || '').replace(/\s+/g, ' ').trim();
    
    if (!cleanText || cleanText.length < 3) {
        this.showToast('Selecciona un texto válido');
        return;
    }
    
    const highlights = this.getHighlights(dateStr);
    const normalize = str => (str || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const cleanLower = normalize(cleanText);
    
    // Verificar si ya existe este resaltado con el mismo color
    const existingIndex = highlights.findIndex(item => 
        normalize(item.text) === cleanLower && item.color === color
    );
    
    if (existingIndex >= 0) {
        this.showToast(`Este texto ya está resaltado en ${this.getHighlightColorLabel(color)}`);
        return;
    }
    
    // Eliminar resaltados previos de otros colores para el mismo texto
    const filteredHighlights = highlights.filter(item => 
        normalize(item.text) !== cleanLower
    );
    
    // Agregar el nuevo resaltado
    filteredHighlights.push({ text: cleanText, color });
    
    // Guardar en localStorage
    this.saveHighlights(dateStr, filteredHighlights);
    
    this.currentSelectionColorDraft = color;
    
    // Actualizar botones de color en el panel
    if (this.$selectionColorButtons.length) {
        this.$selectionColorButtons.forEach(btn => {
            const btnColor = btn.getAttribute('data-color');
            btn.classList.toggle('is-active', btnColor === color);
        });
    }
    
    this.showToast(`Texto resaltado en ${this.getHighlightColorLabel(color)}`);
    
    // ✅ CORREGIDO: Aplicar clase CSS inmediatamente al versículo seleccionado
  this.hideSelectionPanel();
this.rerenderCurrentReadingView(dateStr, true);
},
    
   getTodayDateStr,



scrollWindowInstantly: function(top = 0) {
    const html = document.documentElement;
    const targetTop = Math.max(0, top);

    html.classList.add('no-smooth-scroll');
    document.body.classList.add('no-smooth-scroll');
    html.style.scrollBehavior = 'auto';
    document.body.style.scrollBehavior = 'auto';
    html.scrollTop = targetTop;
    document.body.scrollTop = targetTop;
    window.scrollTo(0, targetTop);

    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            html.style.scrollBehavior = '';
            document.body.style.scrollBehavior = '';
            html.classList.remove('no-smooth-scroll');
            document.body.classList.remove('no-smooth-scroll');
        });
    });
},

resetReadingScrollPosition: function() {
    if (window.DeepeningShell?.isMounted?.()) return;
    if (this.$content) {
        this.$content.scrollTop = 0;
    }

    document.body.scrollTop = 0;
    document.documentElement.scrollTop = 0;
    this.scrollWindowInstantly(0);
},

    saveCalendarScroll: function() {
    this.calendarScrollTop = window.scrollY || window.pageYOffset || 0;
},

restoreCalendarPosition: function() {
    if (this.currentView !== 'calendar') return;
    this.scrollWindowInstantly(this.calendarInitialized ? this.calendarScrollTop || 0 : 0);
    this.calendarInitialized = true;
},
    
getDailyReadingBibleContext: function(reading) {
    if (!reading) return null;
    const parsed = this.parseBibleReferenceQuery(reading.reference);
    const bookId = parsed?.bookId || reading.bookId || this.getLibroActual(reading.date, reading)?.id;
    const book = this.bibleBooks.find(item => item.id === bookId);
    const chapter = parsed?.chapter || Number(String(reading.reference || '').match(/(\d+)\s*:\s*\d+/)?.[1]);
    return book && Number.isInteger(chapter) && chapter >= 1 && chapter <= book.chapters ? { book, chapter } : null;
},

renderDailyReadingBibleContext: function(reading) {
    const context = this.getDailyReadingBibleContext(reading);
    if (!context) return '';
    return `<button class="daily-reading-bible-context" type="button" data-action="open-daily-bible" data-date="${this.escapeHtml(reading.date)}"
        aria-label="Leer ${this.escapeHtml(context.book.name)} ${context.chapter} completo en Biblia">
        ${readingIcon('read')}
        <span class="daily-reading-bible-position">Capítulo ${context.chapter} de ${context.book.chapters}</span>
        <span class="daily-reading-bible-link">Ver en Biblia</span>${readingIcon('next')}
    </button>`;
},

openDailyBibleChapter: function(date) {
    if (!['home', 'reading'].includes(this.currentView) || this.getHomeViewingDate() !== date) return false;
    const context = this.getDailyReadingBibleContext(this.getReadingMetadataByDate(date));
    if (!context) return false;
    this.bibleStudyReturn = { view: 'daily-reading', label: 'Volver a la lectura diaria', date,
        originView: this.currentView, scrollY: Math.max(0, window.scrollY || 0), previous: this.bibleStudyReturn };
    this.stopIntroVideo();
    this.bibleRestoreScrollPending = false;
    this.bibleStudyRestoreAnchor = null;
    this.navigateToVerse(context.book.id, context.chapter, null, null, RVR1960_VERSION_ID);
    return true;
},

returnToDailyReadingContext: async function(destination) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(destination?.date || '')) return false;
    const hash = destination.originView === 'reading' ? `#reading/${destination.date}` : '#home';
    this.homeViewingDate = destination.date;
    history.pushState(null, '', hash);
    try {
        await this.handleRoute();
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (window.location.hash !== hash || this.getHomeViewingDate() !== destination.date) return false;
        this.bibleStudyReturn = destination.previous || null;
        this.scrollWindowInstantly(destination.scrollY || 0);
        const link = Array.from(this.$content.querySelectorAll('[data-action="open-daily-bible"]'))
            .find(element => element.getAttribute('data-date') === destination.date);
        link?.focus({ preventScroll: true });
        return true;
    } catch {
        this.showToast('No se pudo volver al pasaje. Puedes abrirlo desde Su Voz Hoy o Calendario.');
        return false;
    }
},

renderDailyReadingEntry: function(reading) {
    return `
        <header class="daily-reading-heading">
            <h2 class="daily-reading-entry-reference">${this.escapeHtml(reading.reference)}</h2>
            ${this.renderDailyReadingBibleContext(reading)}
        </header>
        <div class="daily-reading-entry" role="group" aria-label="Controles del pasaje">
            <div class="daily-reading-entry-actions">
                <button type="button" class="reading-command reading-command-meditation" data-action="toggle-note" data-date="${reading.date}">${readingIcon('meditation')}<span>Meditación</span></button>
                ${this.renderDailyReadingVoiceControl(reading, true)}
            </div>
        </div>
    `;
},

renderDailyReadingActions: function(reading) {
    return `<div class="reading-command-group">
        <button type="button" class="reading-command reading-command-complete" data-action="mark-read" data-date="${reading.date}" ${this.isRead(reading.date) ? 'disabled' : ''}>
            ${readingIcon('complete')}<span>${this.isRead(reading.date) ? 'Leído hoy' : 'Marcar como leído'}</span>
        </button>
        <button type="button" class="reading-command reading-command-community" data-action="open-reading-community-ecos" data-date="${reading.date}" data-reference="${this.escapeHtml(reading.reference)}">
            ${readingIcon('community')}<span>Ecos de esta lectura</span>
        </button>
        <button type="button" class="reading-command reading-command-share" data-action="share-reading" data-date="${reading.date}">
            ${readingIcon('share')}<span>Compartir lectura</span>
        </button>
    </div>`;
},

loadIntroVideo: function(button) {
    const card = button?.closest('.intro-video-card[data-intro-date]');
    if (!card || !this.$content.contains(card)) return false;
    const config = getIntroVideoConfig(card.dataset.introDate);
    const videoId = getIntroVideoId(config);
    const frame = card.querySelector('.intro-video-frame');
    if (!config?.inlinePlayer || !videoId || !frame || frame.querySelector('iframe')) return false;
    if (navigator.onLine === false) {
        this.showToast('El video necesita conexión a internet. Puedes seguir leyendo sin conexión.');
        return false;
    }

    this.stopDailyReadingVoice(true);
    const player = document.createElement('iframe');
    player.title = config.title;
    player.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0`;
    player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    player.allowFullscreen = true;
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.replaceChildren(player);
    player.focus({ preventScroll: true });
    return true;
},

stopIntroVideo: function() {
    const card = this.$content.querySelector?.('.intro-video-card[data-intro-date]');
    if (!card?.querySelector('iframe')) return;
    const config = getIntroVideoConfig(card.dataset.introDate);
    if (config) card.outerHTML = renderIntroVideoHtml(config);
},

startReadingPassage: function(date) {
    const target = Array.from(this.$content.querySelectorAll('.reading-text-shell[data-reading-date]'))
        .find(element => element.getAttribute('data-reading-date') === date);
    if (!target) return;
    this.stopIntroVideo();
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start', behavior: 'auto' });
    const reading = this.getReadingMetadataByDate(date) || { date };
    this.trackAnalyticsOnce(`reading_start:${date}`, 'reading_start',
        this.getReadingAnalyticsParams(reading, this.currentView === 'home' ? 'home' : 'reading'));
},

   renderHome: async function() {
    this.stopDailyReadingVoice(true);

    const viewingDate = this.getHomeViewingDate();
    const reading = await this.getReadingByDate(viewingDate);
    
    // Verificar si está viendo el día de hoy
    const isToday = viewingDate === this.getTodayDateStr();
    
    // La lectura de hoy y las fechas anteriores comparten los mismos controles.
    if (isToday && reading) {
        const dateFormatted = this.formatDateEs(reading.date);
        const readingText = this.getDailyReadingText(reading);

        // Video intro (si aplica)
        const showIntroVideo = shouldShowIntroVideo(reading.date);
        const introVideoConfig = showIntroVideo ? getIntroVideoConfig(reading.date) : null;
        const introVideoHtml = introVideoConfig ? renderIntroVideoHtml(introVideoConfig) : '';

        const currentIndex = reading ? this.getReadingIndexByDate(reading.date) : -1;
        const hasPrev = currentIndex > 0;
        const hasNext = currentIndex >= 0 && currentIndex < this.data.length - 1;

        this.$content.innerHTML = `
            <section class="home-hero-stage">
                <div class="home-hero-art">
                    <img class="home-hero-art-light" src="imagendefondo.png" alt="" aria-hidden="true">
                    <img class="home-hero-art-dark" src="imagen%20modo%20oscuro.png" alt="" aria-hidden="true">
                </div>
                ${this.renderViewHeader(
                    'Lectura bíblica\ndel día',
                    'Un momento a diario para escuchar,\nmeditar y responder a la Palabra.',
                    dateFormatted.toUpperCase()
                )}
            </section>

            ${introVideoHtml}
            <section class="daily-reading-flow" aria-label="Pasaje del día">
            ${this.renderDailyReadingEntry(reading)}

            <div class="reading-card">
                ${this.renderDailyVersionSelector(reading)}
                ${this.renderReadingFontPicker('daily')}
                <div class="reading-text-shell" data-reading-date="${reading.date}" tabindex="-1" aria-label="Lectura de ${this.escapeHtml(reading.reference)}">
                    <div class="reading-text selection-surface verse-container" data-selection-surface="true">
                        ${this.renderVerseText(readingText, reading.date)}
                    </div>
                    ${this.renderDailyReadingCopyright(reading)}
                </div>
            </div>

            ${this.renderDailyReadingActions(reading)}
            </section>

            ${this.renderDailyQuestionCardHtml(reading.date)}

            <div class="home-reading-bar">
                <button class="home-reading-bar-btn" data-action="home-prev-day" ${hasPrev ? '' : 'disabled'} aria-label="Ver día anterior" title="Ver día anterior">←</button>
                <div class="home-reading-bar-title" title="${reading.reference}">${reading.reference}</div>
                <button class="home-reading-bar-btn" data-action="home-next-day" ${hasNext ? '' : 'disabled'} aria-label="Ver día siguiente" title="Ver día siguiente">→</button>
            </div>
        `;
        
        this.restoreHighlightsInDOMForVerses(reading.date);
        this.restoreSelectionNotesInDOM(reading.date);
        this.trackReadingVisible(reading, 'home');
        this.trackDailyQuestionVisible(reading);
        
    } else {
        // Si NO es hoy, usar la vista normal
        this.renderViewContent(reading, true);
    }
},
    
    renderReading: async function(dateStr) {
        this.homeViewingDate = dateStr;
        await this.renderHome();
    },

rerenderCurrentReadingView: async function(dateStr = null, force = false) {
    const panelOpen = this.$selectionPanel?.classList.contains('visible');

    if (!force && panelOpen) return;

    if (this.currentView === 'home') {
        await this.renderHome();
        return;
    }

    if (this.currentView === 'bible-reading') {
        const context = this.getBibleReaderAudioContext();
        if (context) {
            this.selectedBibleBook = context.book.id;
            this.selectedBibleChapter = context.chapter;
        }
        this.bibleStudyRestoreAnchor = this.captureBibleReaderScrollAnchor();
        await this.renderBibleReading();
        return;
    }

    const targetDate = dateStr || this.getTodayDateStr();
    await this.renderReading(targetDate);
},
    
    renderDailyQuestionCardHtml: function(dateStr) {
        const metadata = this.getReadingMetadataByDate(dateStr);
        const dailyQuestion = metadata?.dailyQuestion || null;

        if (!dailyQuestion) return '';

        return `
            <section class="daily-question-card" data-daily-question-date="${this.escapeHtml(metadata.date)}">
                <div class="daily-question-badge">
                    <span class="daily-question-badge-icon" aria-hidden="true">💡</span>
                    <span class="daily-question-badge-label">Pregunta del día</span>
                </div>
                <p class="daily-question-text">${this.escapeHtml(dailyQuestion)}</p>
                <div class="daily-question-actions">
                    <button type="button" class="reading-command reading-command-community" data-action="respond-daily-question" data-date="${this.escapeHtml(metadata.date)}" data-reference="${this.escapeHtml(metadata.reference || '')}">
                        ${readingIcon('community')}
                        <span>Responder la pregunta</span>
                    </button>
                </div>
            </section>
        `;
    },

    renderViewContent: function(reading, isHome = false) {
        
        if (!reading) {
            this.$content.innerHTML = `
                <div class="empty-state">
                    <h3>📖 No hay lectura programada para este día</h3>
                    <br>
                    <button class="btn-primary" data-nav="calendar">Ver calendario de lecturas</button>
                </div>
            `;
            return;
        }
        
        const dateFormatted = this.formatDateEs(reading.date);
        const readingText = this.getDailyReadingText(reading);

       const showIntroVideo = shouldShowIntroVideo(reading.date);
       const introVideoConfig = showIntroVideo ? getIntroVideoConfig(reading.date) : null;
       const introVideoHtml = introVideoConfig ? renderIntroVideoHtml(introVideoConfig) : '';
        
        const currentIndex = reading ? this.getReadingIndexByDate(reading.date) : -1;
        const hasPrev = currentIndex > 0;
        const hasNext = currentIndex >= 0 && currentIndex < this.data.length - 1;
        
        this.$content.innerHTML = `
    ${isHome ? `
    <section class="home-hero-stage">
        <div class="home-hero-art">
            <img class="home-hero-art-light" src="imagendefondo.png" alt="" aria-hidden="true">
            <img class="home-hero-art-dark" src="imagen%20modo%20oscuro.png" alt="" aria-hidden="true">
        </div>
        ${this.renderViewHeader(
                'Lectura bíblica\ndel día',
                'Un momento a diario para escuchar,\nmeditar y responder a la Palabra.',
            dateFormatted.toUpperCase()
        )}
    </section>
    ` : `
        <div class="reading-date-header">${dateFormatted.toUpperCase()}</div>
    `}

    ${introVideoHtml}
    <section class="daily-reading-flow" aria-label="Pasaje del día">
    ${this.renderDailyReadingEntry(reading)}
    
                <div class="reading-card">
                    ${isHome ? this.renderDailyVersionSelector(reading) : ''}
                    ${this.renderReadingFontPicker('daily')}
                    <div class="reading-text-shell" data-reading-date="${reading.date}" tabindex="-1" aria-label="Lectura de ${this.escapeHtml(reading.reference)}">
    <div class="reading-text selection-surface verse-container" data-selection-surface="true">
        ${this.renderVerseText(readingText, reading.date)}
    </div>
    ${this.renderDailyReadingCopyright(reading)}
</div>
               </div>

            ${this.renderDailyReadingActions(reading)}
            </section>

            ${this.renderDailyQuestionCardHtml(reading.date)}
            
            ${isHome ? `
    <div class="home-reading-bar">
        <button
            class="home-reading-bar-btn"
            data-action="home-prev-day"
            ${hasPrev ? '' : 'disabled'}
            aria-label="Ver día anterior"
            title="Ver día anterior"
        >
            ←
        </button>

        <div class="home-reading-bar-title" title="${reading.reference}">
            ${reading.reference}
        </div>

        <button
            class="home-reading-bar-btn"
            data-action="home-next-day"
            ${hasNext ? '' : 'disabled'}
            aria-label="Ver día siguiente"
            title="Ver día siguiente"
        >
            →
        </button>
    </div>
` : ''}
        `;
            this.restoreHighlightsInDOMForVerses(reading.date);
            this.restoreSelectionNotesInDOM(reading.date);
            this.trackReadingVisible(reading, isHome ? 'home' : 'reading');
            this.trackDailyQuestionVisible(reading);
    },
    
    escapeHtml,

// ========================================
// FUNCIONES DE BÚSQUEDA EN LA BIBLIA
// ========================================

// ========================================
// FUNCIÓN PARA FILTRAR POR TESTAMENTO
// ========================================
filterResultsByTestament: function(results, filter) {
    if (filter === 'all') return results;
    
    // Libros del Antiguo Testamento (Génesis a Malaquías)
    const oldTestamentBooks = ['gen', 'exo', 'lev', 'num', 'deu', 'jos', 'jdg', 'rut', 
        '1sa', '2sa', '1ki', '2ki', '1ch', '2ch', 'ezr', 'neh', 'est', 'job', 'psa', 
        'pro', 'ecc', 'sng', 'isa', 'jer', 'lam', 'ezk', 'dan', 'hos', 'jol', 'amo', 
        'oba', 'jon', 'mic', 'nam', 'hab', 'zep', 'hag', 'zec', 'mal'];
    
    // Libros del Nuevo Testamento (Mateo a Apocalipsis)
    const newTestamentBooks = ['mat', 'mrk', 'luk', 'jhn', 'act', 'rom', '1co', '2co', 
        'gal', 'eph', 'php', 'col', '1th', '2th', '1ti', '2ti', 'tit', 'phm', 'heb', 
        'jas', '1pe', '2pe', '1jn', '2jn', '3jn', 'jud', 'rev'];
    
    const targetBooks = filter === 'old' ? oldTestamentBooks : newTestamentBooks;
    
    return results.filter(result => {
        const ourBookId = this.bibleApiIdMap[result.bookId.toUpperCase()] || result.bookId.toLowerCase();
        return targetBooks.includes(ourBookId);
    });
},

// ========================================
// FUNCIÓN PARA EXTRAER CAPÍTULO Y VERSÍCULO
// ========================================
extractChapterVerse: function(result) {
    // Si ya tiene chapter y verse definidos, usarlos
    if (result.chapter && result.verse) {
        return {
            chapter: result.chapter,
            verse: result.verse
        };
    }
    
    // Si tiene reference, extraer de ahí (ej: "Juan 3:16")
    if (result.reference) {
        const match = result.reference.match(/(\d+):(\d+)/);
        if (match) {
            return {
                chapter: match[1],
                verse: match[2]
            };
        }
    }
    
    // Si tiene id en formato "JHN.3.16"
    if (result.id) {
        const parts = result.id.split('.');
        if (parts.length >= 3) {
            return {
                chapter: parts[1],
                verse: parts[2]
            };
        }
    }
    
    // Si no se pudo extraer, devolver valores por defecto
    return {
        chapter: '1',
        verse: '1'
    };
},

getLocalBibleSearchVersionId: function() {
    return ['rv1909', 'rvr60', 'rvr60-strong', 'ntv', 'tla'].includes(this.currentBibleVersion) ? this.currentBibleVersion : RVR1960_VERSION_ID;
},

renderBibleSearchResults: function() {
    const hasResults = this.bibleSearchResults.length > 0;
    const isLoading = this.bibleSearchLoading;
    const searchError = String(this.bibleSearchError || '').trim();
    const hasQuery = this.bibleSearchQuery && this.bibleSearchQuery.trim().length >= 2;
    const versionLabel = this.getBibleVersionLabel(this.currentBibleVersion);
    const searchVersionLabel = this.getBibleVersionLabel(this.getLocalBibleSearchVersionId());

    if (isLoading) {
        return `
            <div class="bible-search-loading" id="bible-search-results-container">
                <div class="spinner"></div>
                <p>Buscando en la Biblia...</p>
            </div>
        `;
    }

    if (searchError) {
        return `
            <div class="bible-search-placeholder bible-search-empty" id="bible-search-results-container" role="alert">
                <div class="bible-search-icon">⚠</div>
                <h3>No se pudo completar la búsqueda</h3>
                <p>${this.escapeHtml(searchError)}</p>
            </div>
        `;
    }

    if (hasResults) {
        return `
            <div class="bible-search-results-head" id="bible-search-results-container">
                <div class="bible-search-stats">
                    ${this.bibleSearchTotal} resultado${this.bibleSearchTotal === 1 ? '' : 's'} para “${this.escapeHtml(this.bibleSearchQuery)}”
                </div>
            </div>

            <div class="bible-search-results" aria-live="polite">
                ${this.bibleSearchResults.map(result => {
                    const book = this.getBibleBookById(result.bookId);
                    const bookName = book ? book.name : (result.bookName || result.bookId);
                    const chapter = Number(result.chapter || 0);
                    const hasVerse = !result.chapterOnly && result.verse != null && Number.isInteger(Number(result.verse)) && Number(result.verse) >= 1;
                    const verse = hasVerse ? Number(result.verse) : '';
                    const displayVerse = hasVerse ? String(result.displayNumber || verse) : '';
                    const referenceLabel = hasVerse
                        ? `${bookName} ${chapter}:${displayVerse}`
                        : `${bookName} ${chapter}`;

                    return `
                        <button
                            class="bible-search-result-item"
                            type="button"
                            data-action="navigate-to-verse"
                            data-version-id="${this.escapeHtml(result.versionId)}"
                            data-book-id="${result.bookId}"
                            data-chapter="${chapter}"
                            data-verse="${verse}"
                            ${result.supplementalContentId ? `data-supplemental-id="${this.escapeHtml(result.supplementalContentId)}"` : ''}
                        >
                            <span class="bible-search-result-reference">
                                ${this.escapeHtml(referenceLabel)} · ${this.escapeHtml(this.getBibleVersionLabel(result.versionId))}
                            </span>

                            <span class="bible-search-result-text">
                                ${this.highlightSearchTerm(result.text, this.bibleSearchQuery)}
                            </span>

                            <span class="bible-search-result-open">
                                Abrir pasaje
                            </span>
                        </button>
                    `;
                }).join('')}
            </div>

            ${this.renderBiblePagination()}
        `;
    }

    if (hasQuery) {
        return `
            <div class="bible-search-placeholder bible-search-empty" id="bible-search-results-container">
                <div class="bible-search-icon">⌕</div>
                <h3>No encontramos resultados</h3>
                <p>No encontramos resultados. Prueba con otra palabra o referencia.</p>
            </div>
        `;
    }

    return `
        <div class="bible-search-placeholder bible-search-start" id="bible-search-results-container">
            <div class="bible-search-icon">⌕</div>
            <h3>Empieza con una referencia o tema</h3>
            <p>Las referencias se abren en ${this.escapeHtml(versionLabel)}. Las búsquedas por palabra usan ${this.escapeHtml(searchVersionLabel)}.</p>

            <div class="bible-search-suggestions">
                <button class="suggestion-tag" type="button" data-action="search-suggestion" data-query="Juan 3:16">Juan 3:16</button>
                <button class="suggestion-tag" type="button" data-action="search-suggestion" data-query="Salmo 23">Salmo 23</button>
                <button class="suggestion-tag" type="button" data-action="search-suggestion" data-query="gracia">gracia</button>
                <button class="suggestion-tag" type="button" data-action="search-suggestion" data-query="pacto">pacto</button>
            </div>
        </div>
    `;
},

renderBibleSearch: function() {
    const searchVersionId = this.getLocalBibleSearchVersionId();
    if (this.bibleSearchResults.some(result => result.versionId !== searchVersionId)) {
        this.resetBibleSearchState();
    }
    const searchVersionLabel = this.getBibleVersionLabel(searchVersionId);
    const versionLabel = this.getBibleVersionLabel(this.currentBibleVersion);
    return `
        <div class="bible-search-view bible-search-modern">
            <div class="bible-search-hero">
                <div class="bible-search-topline">
                    <button
                        class="bible-search-back"
                        type="button"
                        data-action="back-to-bible-books"
                    >
                        ← Biblia
                    </button>

                    <span>${this.escapeHtml(versionLabel)}</span>
                </div>

                <h2>Buscar en la Biblia</h2>
                <p>Encuentra pasajes por referencia, palabra o tema y abre el versículo directamente.</p>
            </div>

            <div class="bible-search-panel">
                <div class="bible-search-input-wrapper">
                    <span class="bible-search-input-icon">🔍</span>

                    <input
                        type="search"
                        class="bible-search-input"
                        id="bible-search-input"
                        aria-label="Referencia, palabra o frase bíblica"
                        placeholder="Juan 3:16, gracia o &quot;no temas&quot;"
                        value="${escapeBibleHtml(this.bibleSearchQuery)}"
                        autocomplete="off"
                        inputmode="search"
                    />

                    <button
                        class="bible-search-clear"
                        type="button"
                        data-action="clear-search"
                        aria-label="Limpiar búsqueda"
                        ${this.bibleSearchQuery ? '' : 'hidden'}
                    >
                        ×
                    </button>
                </div>

                <p class="bible-search-index-note">
                    Las palabras se buscan en ${this.escapeHtml(searchVersionLabel)}. Usa comillas para una frase exacta, por ejemplo: “no temas”.
                </p>

                <label class="bible-study-book-filter">Buscar dentro de
                    <select id="bible-search-book" aria-label="Filtrar búsqueda por libro">
                        <option value="">Todos los libros</option>
                        ${this.bibleBooks.map(book => `<option value="${book.id}" ${this.bibleSearchBook === book.id ? 'selected' : ''}>${this.escapeHtml(book.name)}</option>`).join('')}
                    </select>
                </label>
                <div class="bible-search-filters">
                    <button
                        class="bible-filter-btn ${this.bibleSearchFilter === 'all' ? 'active' : ''}"
                        type="button"
                        data-action="set-bible-filter"
                        data-filter="all"
                    >
                        Todos
                    </button>

                    <button
                        class="bible-filter-btn ${this.bibleSearchFilter === 'old' ? 'active' : ''}"
                        type="button"
                        data-action="set-bible-filter"
                        data-filter="old"
                    >
                        Antiguo
                    </button>

                    <button
                        class="bible-filter-btn ${this.bibleSearchFilter === 'new' ? 'active' : ''}"
                        type="button"
                        data-action="set-bible-filter"
                        data-filter="new"
                    >
                        Nuevo
                    </button>
                </div>
            </div>

            <div class="bible-search-results-shell" id="bible-search-results-shell">
                ${this.renderBibleSearchResults()}
            </div>
        </div>
    `;
},

highlightSearchTerm: function(text, query) {
    if (!query || !text) return this.escapeHtml(text);

    const original = String(text);
    const tokens = this.tokenizeBibleText(query);

    if (!tokens.length) {
        return this.escapeHtml(original);
    }

    const escapedText = this.escapeHtml(original);
    const normalizedOriginal = this.normalizeBibleWord(original);

    if (!normalizedOriginal) {
        return escapedText;
    }

    let output = escapedText;

    for (const token of tokens) {
        const escapedToken = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(^|[^\\p{L}\\p{N}])(${escapedToken})(?=[^\\p{L}\\p{N}]|$)`, 'giu');

        output = output.replace(regex, (match, prefix, word) => {
            return `${prefix}<mark class="search-highlight">${word}</mark>`;
        });
    }

    return output;
},

normalizeBibleWord: function(text) {
    return (text || '')
        .toString()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
},

tokenizeBibleText: function(text) {
    const normalized = this.normalizeBibleWord(text);
    if (!normalized) return [];
    return normalized.split(' ').filter(Boolean);
},

loadLocalBibleSearchData: async function(versionId = this.getLocalBibleSearchVersionId()) {
    if (this.bibleSearchIndexReady && this.bibleSearchIndexVersion === versionId) return true;

    const provider = versionId === 'ntv'
        ? localNtvProvider
        : versionId === 'tla'
        ? localTlaProvider
        : ['rvr60', 'rvr60-strong'].includes(versionId) ? localRvr1960Provider : localRv1909Provider;
    const bible = await provider.loadBible();
    // A previous version's request must not replace the active search index.
    if (versionId !== this.getLocalBibleSearchVersionId()) return false;
    const verses = [];

    if ((versionId === 'ntv' || versionId === 'tla') && Array.isArray(bible?.books)) {
        const formatDisplayNumber = numbers => (
            numbers.length > 1 && numbers.every((value, index) => !index || value === numbers[index - 1] + 1)
                ? `${numbers[0]}-${numbers[numbers.length - 1]}`
                : numbers.join(',')
        );
        bible.books.forEach(sourceBook => {
            const bookId = provider.getCanonicalBookId(sourceBook?.id);
            const book = this.bibleBooks.find(item => item.id === bookId);
            if (!bookId || !book || !Array.isArray(sourceBook?.chapters)) return;
            const testament = this.getTestamentFromBookId(bookId);
            const bookOrder = this.bibleBooks.indexOf(book) + 1;

            sourceBook.chapters.forEach(sourceChapter => {
                if (Array.isArray(sourceChapter?.supplementalContent)) {
                    for (const content of sourceChapter.supplementalContent) {
                        if (content?.kind !== 'unnumberedScripture') continue;
                        const normalizedText = String(content.text || (content.lines || []).join('\n')).trim();
                        if (!normalizedText) continue;
                        verses.push({
                            id: content.id,
                            versionId,
                            bookId,
                            bookName: book.name,
                            testament,
                            bookOrder,
                            chapter: sourceChapter.number,
                            verse: null,
                            verseNumbers: [],
                            displayNumber: '',
                            chapterOnly: true,
                            supplementalContentId: content.id,
                            text: normalizedText
                        });
                    }
                }
                if (!Array.isArray(sourceChapter?.blocks)) return;
                const groups = new Map();
                for (const block of sourceChapter.blocks) {
                    if (block?.type !== 'verse' || !Array.isArray(block.verseNumbers) || !block.verseNumbers.length) continue;
                    const key = block.verseNumbers.join(',');
                    if (!groups.has(key)) {
                        groups.set(key, { numbers: [...block.verseNumbers], parts: [] });
                    }
                    groups.get(key).parts.push((block.lines || []).join('\n'));
                }
                for (const group of groups.values()) {
                    const normalizedText = group.parts.join('\n').trim();
                    if (!normalizedText) continue;
                    const firstVerse = group.numbers[0];
                    verses.push({
                        id: `${bookId}.${sourceChapter.number}.${firstVerse}`,
                        versionId,
                        bookId,
                        bookName: book.name,
                        testament,
                        bookOrder,
                        chapter: sourceChapter.number,
                        verse: firstVerse,
                        verseNumbers: group.numbers,
                        displayNumber: formatDisplayNumber(group.numbers),
                        text: normalizedText
                    });
                }
            });
        });
    } else {
        bible.forEach((sourceBook, sourceBookIndex) => {
            const bookId = provider.getCanonicalBookId(sourceBook?.abbrev);
            const book = this.bibleBooks.find(item => item.id === bookId);

            if (!bookId || !book || !Array.isArray(sourceBook?.chapters)) {
                console.warn('[BibleSearch] Libro local omitido del índice', {
                    sourceBookIndex,
                    abbreviation: sourceBook?.abbrev
                });
                return;
            }

            sourceBook.chapters.forEach((chapterVerses, chapterIndex) => {
                if (!Array.isArray(chapterVerses)) return;

                chapterVerses.forEach((text, verseIndex) => {
                    const normalizedText = String(text || '').trim();

                    if (!normalizedText) return;

                    verses.push({
                        id: `${bookId}.${chapterIndex + 1}.${verseIndex + 1}`,
                        versionId,
                        bookId,
                        bookName: book.name,
                        testament: this.getTestamentFromBookId(bookId),
                        bookOrder: this.bibleBooks.indexOf(book) + 1,
                        chapter: chapterIndex + 1,
                        verse: verseIndex + 1,
                        text: normalizedText
                    });
                });
            });
        });
    }

    this.bibleSearchData = verses;
    this.buildLocalBibleSearchIndex();
    this.bibleSearchIndexReady = true;
    this.bibleSearchIndexVersion = versionId;

    console.info('[BibleSearch] Índice local listo', {
        versionId,
        verseCount: verses.length
    });
    return true;
},

buildLocalBibleSearchIndex: function() {
    this.bibleSearchIndex = new Map();
    this.bibleSearchVerseMap = new Map();

    for (const verse of this.bibleSearchData) {
        if (!verse || !verse.id || !verse.text) continue;

        this.bibleSearchVerseMap.set(verse.id, verse);

        const uniqueWords = new Set(this.tokenizeBibleText(verse.text));

        for (const word of uniqueWords) {
            if (!this.bibleSearchIndex.has(word)) {
                this.bibleSearchIndex.set(word, []);
            }

            this.bibleSearchIndex.get(word).push(verse.id);
        }
    }
},

matchesBibleFilter: function(verse, filter = this.bibleSearchFilter) {
    if (this.bibleSearchBook && verse.bookId !== this.bibleSearchBook) return false;
    if (filter === 'all') return true;
    return verse.testament === filter;
},

searchLocalBible: function(query, filter = this.bibleSearchFilter) {
    const exactPhrase = /^["“].*["”]$/.test(String(query).trim());
    const normalizedQuery = this.normalizeBibleWord(String(query).trim().replace(/^["“]|["”]$/g, ''));

    if (!normalizedQuery || normalizedQuery.length < 2) {
        return [];
    }

    const tokens = normalizedQuery.split(' ').filter(Boolean);

    if (!tokens.length) {
        return [];
    }

    const tokenMatches = tokens.map(token => this.bibleSearchIndex.get(token) || []);

    if (tokenMatches.some(list => list.length === 0)) {
        return [];
    }

    let intersection = [...tokenMatches[0]];

    for (let i = 1; i < tokenMatches.length; i++) {
        const currentSet = new Set(tokenMatches[i]);
        intersection = intersection.filter(id => currentSet.has(id));
    }

    return intersection
        .map(id => this.bibleSearchVerseMap.get(id))
        .filter(Boolean)
        .filter(verse => this.matchesBibleFilter(verse, filter))
        .filter(verse => !exactPhrase || (` ${this.normalizeBibleWord(verse.text)} `).includes(` ${normalizedQuery} `))
        .sort((a, b) => {
            const orderA = Number(a.bookOrder || 999);
            const orderB = Number(b.bookOrder || 999);

            if (orderA !== orderB) return orderA - orderB;
            if (Number(a.chapter) !== Number(b.chapter)) return Number(a.chapter) - Number(b.chapter);
            return Number(a.verse) - Number(b.verse);
        });
},

applyBibleSearchPagination: function(allResults) {
    this.bibleSearchTotal = allResults.length;
    this.bibleSearchTotalPages = Math.max(1, Math.ceil(allResults.length / this.bibleSearchPageSize));

    if (this.bibleSearchPage > this.bibleSearchTotalPages) {
        this.bibleSearchPage = this.bibleSearchTotalPages;
    }

    const start = (this.bibleSearchPage - 1) * this.bibleSearchPageSize;
    const end = start + this.bibleSearchPageSize;

    this.bibleSearchResults = allResults.slice(start, end);
},

resetBibleSearchState: function() {
    this.bibleSearchQuery = '';
    this.bibleSearchBook = '';
    const bookSelect = document.getElementById('bible-search-book');
    if (bookSelect) bookSelect.value = '';
    this.bibleSearchResults = [];
    this.bibleSearchLoading = false;
    this.bibleSearchError = '';
    this.bibleSearchRequestId += 1;
    this.bibleSearchTotal = 0;
    this.bibleSearchTotalPages = 0;
    this.bibleSearchPage = 1;
},

renderBiblePagination: function() {
    if (this.bibleSearchTotalPages <= 1) return '';

    const current = this.bibleSearchPage;
    const total = this.bibleSearchTotalPages;

    let buttons = `
        <button
            class="btn-secondary bible-page-btn"
            type="button"
            data-action="go-bible-search-page"
            data-page="${current - 1}"
            ${current === 1 ? 'disabled' : ''}
        >
            ← Anterior
        </button>
    `;

    const start = Math.max(1, current - 2);
    const end = Math.min(total, current + 2);

    for (let page = start; page <= end; page++) {
        buttons += `
            <button
                class="bible-page-btn ${page === current ? 'active' : ''}"
                type="button"
                data-action="go-bible-search-page"
                data-page="${page}"
            >
                ${page}
            </button>
        `;
    }

    buttons += `
        <button
            class="btn-secondary bible-page-btn"
            type="button"
            data-action="go-bible-search-page"
            data-page="${current + 1}"
            ${current === total ? 'disabled' : ''}
        >
            Siguiente →
        </button>
    `;

    return `
        <div class="bible-pagination">
            ${buttons}
        </div>
    `;
},

performBibleSearch: async function(query, resetPage = true) {
    const inputQuery = String(query || '');
    const normalizedQuery = inputQuery.trim();
    const activeVersionId = String(this.currentBibleVersion || RVR1960_VERSION_ID)
        .trim()
        .toLowerCase();
    const searchVersionId = this.getLocalBibleSearchVersionId();
    const requestId = this.bibleSearchRequestId;
    this.bibleSearchQuery = inputQuery;
    this.bibleSearchError = '';

    if (resetPage) {
        this.bibleSearchPage = 1;
    }

    if (!normalizedQuery || normalizedQuery.length < 2) {
        this.bibleSearchResults = [];
        this.bibleSearchLoading = false;
        this.bibleSearchError = '';
        this.bibleSearchTotal = 0;
        this.bibleSearchTotalPages = 0;
        this.bibleSearchPage = 1;
        this.updateBibleSearchResults();
        return;
    }

    const referenceQuery = this.parseBibleReferenceQuery(normalizedQuery);

    if (referenceQuery) {
        this.bibleSearchLoading = false;
        this.bibleSearchResults = [];
        this.bibleSearchTotal = 0;
        this.bibleSearchTotalPages = 0;

        console.info('[BibleSearch] Referencia detectada', {
            query: normalizedQuery,
            versionId: activeVersionId,
            reference: referenceQuery,
            indexLoaded: this.bibleSearchIndexReady
        });

        this.navigateToVerse(
            referenceQuery.bookId,
            referenceQuery.chapter,
            referenceQuery.verse
        );
        return;
    }

    this.bibleSearchLoading = true;
    this.updateBibleSearchResults();

    console.info('[BibleSearch] Inicio', {
        query: normalizedQuery,
        searchVersionId,
        activeVersionId,
        source: 'local',
        page: this.bibleSearchPage
    });

    try {
        const loaded = await this.loadLocalBibleSearchData(searchVersionId);
        if (!loaded || requestId !== this.bibleSearchRequestId || activeVersionId !== this.currentBibleVersion) return;
        const allMatches = this.searchLocalBible(
            normalizedQuery,
            this.bibleSearchFilter
        );

        if (requestId !== this.bibleSearchRequestId) return;

        console.info('[BibleSearch] Respuesta', {
            query: normalizedQuery,
            searchVersionId,
            activeVersionId,
            source: 'local',
            resultCount: allMatches.length,
            results: allMatches
        });

        this.applyBibleSearchPagination(allMatches);
    } catch (error) {
        if (requestId !== this.bibleSearchRequestId) return;

        console.error('[BibleSearch] Error', {
            query: normalizedQuery,
            searchVersionId,
            activeVersionId,
            source: 'local',
            message: error?.message,
            code: error?.code,
            details: error?.details,
            error
        });
        this.bibleSearchResults = [];
        this.bibleSearchTotal = 0;
        this.bibleSearchTotalPages = 0;
        this.bibleSearchError = 'No se pudo completar la búsqueda local. Intenta de nuevo.';
        this.showToast(this.bibleSearchError);
    } finally {
        if (requestId !== this.bibleSearchRequestId) return;

        this.bibleSearchLoading = false;
        this.updateBibleSearchResults();
    }
},

goToBibleSearchPage: function(page) {
    const targetPage = Number(page);

    if (!Number.isInteger(targetPage)) return;
    if (targetPage < 1 || targetPage > this.bibleSearchTotalPages) return;

    this.bibleSearchPage = targetPage;
    this.bibleSearchRequestId += 1;
    this.performBibleSearch(this.bibleSearchQuery, false);

    requestAnimationFrame(() => {
        const container = document.getElementById('bible-search-results-container');
        if (container) {
            container.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
},

setBibleSearchFilter: function(filter) {
    if (!['all', 'old', 'new'].includes(filter)) return;
    if (this.bibleSearchFilter === filter) return;

    this.bibleSearchFilter = filter;
    this.bibleSearchBook = '';
    const bookSelect = document.getElementById('bible-search-book');
    if (bookSelect) bookSelect.value = '';
    this.bibleSearchPage = 1;
    this.updateFilterButtonsUI();

    if (this.bibleSearchQuery.trim().length < 2) {
        this.updateBibleSearchResults();
        return;
    }

    this.bibleSearchRequestId += 1;
    this.performBibleSearch(this.bibleSearchQuery, true);
},

clearBibleSearch: function() {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = null;
    this.bibleSearchComposing = false;
    this.bibleSearchFilter = 'all';
    this.resetBibleSearchState();
    const searchInput = document.getElementById('bible-search-input');
    if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
    }
    this.updateFilterButtonsUI();
    this.updateBibleSearchResults();
},

updateFilterButtonsUI: function() {
    const filterButtons = document.querySelectorAll('.bible-filter-btn');

    filterButtons.forEach(btn => {
        const filter = btn.getAttribute('data-filter');
        btn.classList.toggle('active', filter === this.bibleSearchFilter);
    });
},

updateBibleSearchClearButton: function() {
    const clearButton = this.$content?.querySelector('.bible-search-clear');

    if (clearButton) {
        clearButton.hidden = !this.bibleSearchQuery;
    }
},

scheduleBibleSearch: function(query) {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => {
        this.searchTimeout = null;

        if (this.currentView !== 'bible-search') return;
        if (this.bibleSearchComposing) return;
        this.performBibleSearch(query);
    }, 300);
},

updateBibleSearchResults: function() {
    if (this.currentView !== 'bible-search' || !this.$content) return;
    if (this.bibleSearchComposing) return;

    const resultsShell = document.getElementById('bible-search-results-shell');

    if (resultsShell) {
        resultsShell.innerHTML = this.renderBibleSearchResults();
    }

    this.updateBibleSearchClearButton();
},

navigateToVerse: function(apiBookId, chapter, verse, endVerse = null, versionId = null) {
    // Convertir ID de API a nuestro ID
    const rawBookId = String(apiBookId || '');
    const ourBookId = this.bibleApiIdMap[rawBookId.toUpperCase()] || rawBookId.toLowerCase();
    
    // Verificar que el libro existe
    const book = this.bibleBooks.find(b => b.id === ourBookId);
    if (!book) {
        console.error('Libro no encontrado:', apiBookId);
        this.showToast('No se pudo encontrar el libro');
        return;
    }
    
    if (versionId) {
        if (!this.getBibleReaderVersions().some(version => version.id === versionId)) return;
        this.currentBibleVersion = versionId;
        localStorage.setItem('current-bible-version', versionId);
    }
    if (this.currentView === 'bible-search') {
        this.bibleStudyReturn = { view: 'bible-search', label: 'Volver a la búsqueda', scrollY: window.scrollY || 0 };
    }
    this.selectedBibleBook = ourBookId;
    this.selectedBibleChapter = Number.parseInt(chapter, 10);
    const targetVerse = Number.parseInt(verse, 10);
    const targetEnd = Number.parseInt(endVerse, 10);

    this.targetVerse = Number.isInteger(targetVerse) && targetVerse > 0
        ? targetVerse
        : null;
    this.targetVerseStart = this.targetVerse;
    this.targetVerseEnd = Number.isInteger(targetEnd) && targetEnd >= (this.targetVerse || 0)
        ? targetEnd
        : this.targetVerse;

    this.saveBibleLastLocation(this.selectedBibleBook, this.selectedBibleChapter);
    
    // Navegar directamente a bible-reading
    this.navigate('bible-reading');
},

scrollToTargetVerse: function() {
    let start = this.targetVerseStart || this.targetVerse;
    let end = this.targetVerseEnd || this.targetVerse;
    const supplementalId = this.targetSupplementalId || null;

    if (!start && !supplementalId) return;
    
    const bookId = this.selectedBibleBook;
    const chapter = this.selectedBibleChapter;
    const version = this.currentBibleVersion;
    const epoch = this._bibleReaderEpoch;
    const requestId = this._bibleTargetScrollRequestId = (this._bibleTargetScrollRequestId || 0) + 1;
    clearTimeout(this._bibleTargetScrollTimer);
    this._bibleTargetScrollTimer = setTimeout(() => {
        if (this.currentView !== 'bible-reading' || this._bibleReaderEpoch !== epoch
            || this.currentBibleVersion !== version || this._bibleTargetScrollRequestId !== requestId) return;
        const shell = this.$content?.querySelector(`[data-reading-date="${createBibleReadingKey(version, bookId, chapter)}"]`);
        if (!shell) return;
        if (supplementalId && !start) {
            const suppElement = shell.querySelector?.(`[data-supplemental-id="${supplementalId}"]`);
            if (suppElement) {
                const headerBottom = this.$content.querySelector('.bible-reader-fixed-header')?.getBoundingClientRect().bottom || 72;
                this.scrollWindowInstantly(Math.max(0,
                    (window.scrollY || 0) + suppElement.getBoundingClientRect().top - headerBottom - 16));
                this.continuousReader?.update();
                suppElement.classList.add('highlight-temporary');
                setTimeout(() => suppElement.classList.remove('highlight-temporary'), 2000);
            }
            this.targetSupplementalId = null;
            this._bibleTargetScrollTimer = null;
            return;
        }
        const findVerseElements = targetNumber => {
            const targetStr = String(targetNumber);
            if (typeof shell.querySelectorAll === 'function') {
                return Array.from(shell.querySelectorAll('.verse-item')).filter(element => {
                    const rawNumbers = String(element.getAttribute('data-verse-numbers') || '').trim();
                    if (rawNumbers) {
                        return rawNumbers.split(',').includes(targetStr);
                    }
                    return element.getAttribute('data-verse-number') === targetStr;
                });
            }
            const direct = shell.querySelector?.(`.verse-item[data-verse-number="${targetStr}"]`);
            return direct ? [direct] : [];
        };
        const targetElements = findVerseElements(start);
        const verseElement = targetElements[0] || null;
        if (verseElement) {
            // A smooth centered jump can race with a chapter prepended by the
            // continuous reader. Anchor the actual target below the fixed header.
            const headerBottom = this.$content.querySelector('.bible-reader-fixed-header')?.getBoundingClientRect().bottom || 72;
            this.scrollWindowInstantly(Math.max(0,
                (window.scrollY || 0) + verseElement.getBoundingClientRect().top - headerBottom - 16));
            this.continuousReader?.update();
            
            // Highlight the range (including grouped and fragmented verses without duplication)
            const highlightedElements = new Set();
            for (let i = start; i <= end; i++) {
                for (const v of findVerseElements(i)) {
                    highlightedElements.add(v);
                }
            }
            highlightedElements.forEach(v => {
                v.classList.add('highlight-temporary');
                setTimeout(() => {
                    v.classList.remove('highlight-temporary');
                }, 2000);
            });
        }
        this.targetVerse = null;
        this.targetVerseStart = null;
        this.targetVerseEnd = null;
        this._bibleTargetScrollTimer = null;
    }, 300);
},

getBibleReadingStateKey: function() {
    return 'su-voz-bible-reading-state-v1';
},

getLegacyBibleLastLocationKey: function() {
    return 'su-voz-bible-last-location';
},

normalizeBibleReadingState: function(value = null) {
    const bookId = String(value?.bookId || '').trim().toLowerCase();
    const chapter = Number(value?.chapter);
    const book = this.bibleBooks.find(item => item.id === bookId);
    const versionId = String(value?.versionId || value?.version || this.currentBibleVersion || RVR1960_VERSION_ID)
        .trim()
        .toLowerCase();
    const allowedVersion = this.getBibleReaderVersions()
        .some(version => version.id === versionId)
        ? versionId
        : RVR1960_VERSION_ID;
    const finite = value => Number.isFinite(Number(value)) ? Number(value) : 0;
    const scrollY = Math.max(0, finite(value?.scrollY));

    if (!book || !Number.isInteger(chapter) || chapter < 1 || chapter > book.chapters) {
        return null;
    }

    return {
        mode: 'chapter',
        versionId: allowedVersion,
        bookId,
        chapter,
        scrollY,
        verseNumber: Math.max(0, Math.trunc(finite(value?.verseNumber))),
        verseOffset: finite(value?.verseOffset),
        updatedAt: String(value?.updatedAt || new Date().toISOString())
    };
},

getBibleLastLocation: function() {
    try {
        const state = this.normalizeBibleReadingState(
            this.storage.get(this.getBibleReadingStateKey(), null)
        );

        if (state) return state;

        const legacyRaw = sessionStorage.getItem(this.getLegacyBibleLastLocationKey());
        if (!legacyRaw) return null;

        const legacyState = this.normalizeBibleReadingState(JSON.parse(legacyRaw));

        if (legacyState) {
            if (this.storage.set(this.getBibleReadingStateKey(), legacyState)) {
                sessionStorage.removeItem(this.getLegacyBibleLastLocationKey());
            }
        }

        return legacyState;
    } catch (error) {
        this.storage.remove(this.getBibleReadingStateKey());
        sessionStorage.removeItem(this.getLegacyBibleLastLocationKey());
        return null;
    }
},

saveBibleLastLocation: function(bookId, chapter, options = {}) {
    const book = this.bibleBooks.find(item => item.id === bookId);
    const chapterNumber = Number(chapter);
    const versionId = String(options.versionId || this.currentBibleVersion || RVR1960_VERSION_ID)
        .trim()
        .toLowerCase();
    const existing = this.getBibleLastLocation();
    const shouldPreserveScroll =
        options.scrollY === undefined &&
        existing?.bookId === bookId &&
        existing?.chapter === chapterNumber &&
        existing?.versionId === versionId;
    const scrollY = shouldPreserveScroll
        ? existing.scrollY
        : Math.max(0, Number(options.scrollY) || 0);

    if (!book || !Number.isInteger(chapterNumber) || chapterNumber < 1 || chapterNumber > book.chapters) {
        return false;
    }

    const state = this.normalizeBibleReadingState({
        mode: 'chapter',
        versionId,
        bookId,
        chapter: chapterNumber,
        scrollY,
        verseNumber: Number(options.verseNumber ?? (shouldPreserveScroll ? existing?.verseNumber : 0)) || 0,
        verseOffset: Number(options.verseOffset ?? (shouldPreserveScroll ? existing?.verseOffset : 0)) || 0,
        updatedAt: new Date().toISOString()
    });

    return Boolean(state && this.storage.set(this.getBibleReadingStateKey(), state));
},

saveBibleBooksMode: function() {
    // La vista de libros no debe borrar la última lectura continua.
    return true;
},

restoreBibleLastLocation: function() {
    if (this.selectedBibleBook && this.selectedBibleChapter) {
        return this.saveBibleLastLocation(this.selectedBibleBook, this.selectedBibleChapter);
    }

    const location = this.getBibleLastLocation();

    if (!location) {
        this.selectedBibleBook = null;
        this.selectedBibleChapter = null;
        return false;
    }

    this.currentBibleVersion = location.versionId || RVR1960_VERSION_ID;
    localStorage.setItem('current-bible-version', this.currentBibleVersion);
    this.selectedBibleBook = location.bookId;
    this.selectedBibleChapter = location.chapter;
    return true;
},

saveBibleReadingScrollPosition: function() {
    if (
        this.currentView !== 'bible-reading' ||
        this.bibleSuppressScrollSave ||
        !this.selectedBibleBook ||
        !this.selectedBibleChapter
    ) {
        return false;
    }

    const anchor = this.continuousReader?.anchor();
    // The visible anchor can advance before the header's next animation frame.
    const entry = anchor?.entry || this.continuousReader?.activeEntry();
    return this.saveBibleLastLocation(entry?.book.id || this.selectedBibleBook, entry?.chapter || this.selectedBibleChapter, {
        verseNumber: Number(anchor?.verse?.dataset.verseNumber) || 0,
        verseOffset: anchor?.top || 0,
        scrollY: entry ? Math.max(0, -entry.element.getBoundingClientRect().top + (this.$content.querySelector('.bible-reader-content')?.offsetTop || 0)) : (window.scrollY || window.pageYOffset || 0)
    });
},

scheduleBibleReadingScrollSave: function() {
    if (this.currentView !== 'bible-reading') return;

    if (this._bibleScrollSaveTimer) {
        clearTimeout(this._bibleScrollSaveTimer);
    }

    this._bibleScrollSaveTimer = setTimeout(() => {
        this._bibleScrollSaveTimer = null;
        this.saveBibleReadingScrollPosition();
    }, 250);
},

bindBibleReadingContinuityLifecycle: function() {
    if (this._bibleReadingContinuityBound) return;
    this._bibleReadingContinuityBound = true;

    window.addEventListener('scroll', () => {
        this.scheduleBibleReadingScrollSave();
    }, { passive: true });

    const flush = () => this.saveBibleReadingScrollPosition();

    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flush();
    });

    const AppPlugin = this.getCapacitorPlugin('App');
    const listenerPromise = AppPlugin?.addListener?.('appStateChange', ({ isActive }) => {
        if (!isActive) flush();
    });
    listenerPromise?.catch?.(error => {
        console.warn('[Bible] No se pudo registrar continuidad nativa:', error);
    });
},

shouldAutoRestoreBibleReading: function(oldView) {
    if (this.skipBibleAutoRestoreOnce) {
        this.skipBibleAutoRestoreOnce = false;
        return false;
    }

    return oldView !== 'bible-reading' && Boolean(this.getBibleLastLocation());
},

	restoreBibleReadingScrollPosition: function() {
	    this._bibleScrollRestoreCancel?.();
	    const location = this.getBibleLastLocation();
	    const releaseCalendarNoSmooth = () => {
	        if (!this.bibleNoSmoothRestoreFromCalendar) return;
	        this.bibleNoSmoothRestoreFromCalendar = false;
	        document.documentElement.classList.remove('no-smooth-scroll');
	        document.body.classList.remove('no-smooth-scroll');
	    };

	    if (
	        !location ||
	        location.bookId !== this.selectedBibleBook ||
	        Number(location.chapter) !== Number(this.selectedBibleChapter) ||
	        String(location.versionId || RVR1960_VERSION_ID) !== String(this.currentBibleVersion || RVR1960_VERSION_ID)
	    ) {
	        this.bibleSuppressScrollSave = false;
	        releaseCalendarNoSmooth();
	        return;
	    }

	    const verse = location.verseNumber ? this.$content?.querySelector(`.verse-item[data-verse-number="${location.verseNumber}"]`) : null;
        const scrollY = verse ? Math.max(0, window.scrollY + verse.getBoundingClientRect().top - location.verseOffset) : Math.max(0, Number(location.scrollY) || 0);

	    const epoch = this._bibleReaderEpoch;
	    const cancel = () => {
	        if (this._bibleScrollRestoreCancel !== cancel) return;
	        this._bibleScrollRestoreCancel = null;
	        this.bibleSuppressScrollSave = false;
	        releaseCalendarNoSmooth();
	    };
	    const isCurrent = () => this._bibleScrollRestoreCancel === cancel &&
	        this._bibleReaderEpoch === epoch && this.currentView === 'bible-reading' &&
	        this.selectedBibleBook === location.bookId && Number(this.selectedBibleChapter) === Number(location.chapter) &&
	        this.currentBibleVersion === location.versionId;
	    this._bibleScrollRestoreCancel = cancel;
	    this.bibleSuppressScrollSave = true;
	    requestAnimationFrame(() => {
	        if (!isCurrent()) { cancel(); return; }
	        window.scrollTo({ top: scrollY, behavior: 'instant' });
	        requestAnimationFrame(() => {
	            if (!isCurrent()) { cancel(); return; }
		            window.scrollTo({ top: scrollY, behavior: 'instant' });
	            setTimeout(() => {
	                if (!isCurrent()) { cancel(); return; }
	                cancel();
	                this.saveBibleReadingScrollPosition();
	            }, 120);
	        });
	    });
	},

renderBible: function() {
    const book = this.selectedBibleBook
        ? this.bibleBooks.find(item => item.id === this.selectedBibleBook)
        : null;

    const activeTestament = this.bibleLibraryTestament === 'new' ? 'new' : 'old';
    const visibleBooks = this.getBibleBooksByTestament(activeTestament);
    const lastLocation = this.getBibleLastLocation();
    const continueBook = lastLocation?.mode === 'chapter'
        ? this.bibleBooks.find(item => item.id === lastLocation.bookId)
        : null;
    const continueLabel = continueBook
        ? `${continueBook.name} ${lastLocation.chapter}`
        : 'Génesis 1';
    const todayStr = this.getTodayDateStr();
    const todayReading = this.getReadingMetadataByDate(todayStr);
    const todayLabel = todayReading?.reference || 'Lectura del día';

    const renderBookCard = (item) => `
        <button
            class="bible-library-book ${book?.id === item.id ? 'is-selected' : ''}"
            type="button"
            data-action="open-bible-book"
            data-book-id="${item.id}"
        >
            <div class="bible-book-icon-box">
                <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                    ${bibleIcons[item.id] || '<circle cx="12" cy="12" r="10"/>'}
                </svg>
            </div>
            <div class="bible-book-info">
                <span class="bible-library-book-name">${this.escapeHtml(item.name)}</span>
                <span class="bible-library-book-meta">${item.chapters} cap.</span>
            </div>
            <div class="bible-book-chevron">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
            </div>
        </button>
    `;

    const renderBookSection = (title, books) => `
        <section class="bible-library-section">
            <div class="bible-library-section-header">
                <div class="bible-testament-tabs" role="tablist" aria-label="Testamento">
                    <button
                        class="bible-testament-tab ${activeTestament === 'old' ? 'active' : ''}"
                        type="button"
                        data-action="set-bible-testament"
                        data-testament="old"
                        role="tab"
                        aria-selected="${activeTestament === 'old' ? 'true' : 'false'}"
                    >
                        Antiguo Testamento
                    </button>
                    <button
                        class="bible-testament-tab ${activeTestament === 'new' ? 'active' : ''}"
                        type="button"
                        data-action="set-bible-testament"
                        data-testament="new"
                        role="tab"
                        aria-selected="${activeTestament === 'new' ? 'true' : 'false'}"
                    >
                        Nuevo Testamento
                    </button>
                </div>
                <div class="bible-library-book-count">
                    <span>${books.length} libros</span>
                </div>
            </div>

            <div class="bible-library-grid">
                ${books.map(renderBookCard).join('')}
            </div>
        </section>
    `;

    const chapters = book
        ? Array.from({ length: book.chapters }, (_, i) => i + 1)
        : [];

    this.$content.innerHTML = `
        <div class="bible-library-view">
            <div class="bible-library-hero">
                <div class="bible-library-kicker">${this.escapeHtml(this.getBibleVersionLabel(this.currentBibleVersion))}</div>
                <h2>Biblia</h2>

                <div class="bible-library-actions">
                    <button
                        class="bible-library-action-btn primary"
                        type="button"
                        data-action="open-bible-continue"
                    >
                        <div class="bible-action-icon">
                            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>
                        </div>
                        <div class="bible-action-content">
                            <div class="bible-action-title">
                                <span>Continuar leyendo</span>
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="chevron"><polyline points="9 18 15 12 9 6"></polyline></svg>
                            </div>
                            <small>${this.escapeHtml(continueLabel)}</small>
                        </div>
                    </button>

                    <button
                        class="bible-library-action-btn"
                        type="button"
                        data-action="open-today-reading"
                    >
                        <div class="bible-action-icon">
                            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2" /><line x1="16" x2="16" y1="2" y2="6" /><line x1="8" x2="8" y1="2" y2="6" /><line x1="3" x2="21" y1="10" y2="10" /><path d="M8 14h.01" /><path d="M12 14h.01" /><path d="M16 14h.01" /><path d="M8 18h.01" /><path d="M12 18h.01" /><path d="M16 18h.01" /></svg>
                        </div>
                        <div class="bible-action-content">
                            <div class="bible-action-title">
                                <span>Lectura de hoy</span>
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="chevron"><polyline points="9 18 15 12 9 6"></polyline></svg>
                            </div>
                            <small>${this.escapeHtml(todayLabel)}</small>
                        </div>
                    </button>
                </div>
            </div>

            <section class="bible-quick-actions" aria-label="Acciones rápidas de Biblia">
                <button class="bible-quick-action" type="button" data-action="open-bible-search">
                    <div class="bible-quick-icon-box">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                    </div>
                    <div class="bible-quick-text">
                        <span class="bq-title">Buscar en la Biblia</span>
                    </div>
                    <div class="bible-quick-chevron">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </div>
                </button>
                <button class="bible-quick-action" type="button" data-action="focus-bible-explore">
                    <div class="bible-quick-icon-box">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>
                    </div>
                    <div class="bible-quick-text">
                        <span class="bq-title">Explorar libros</span>
                    </div>
                    <div class="bible-quick-chevron">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </div>
                </button>
                <button class="bible-quick-action" type="button" data-action="open-bible-memory" data-memory="notes">
                    <div class="bible-quick-icon-box">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>
                    </div>
                    <div class="bible-quick-text">
                        <span class="bq-title">Notas</span>
                    </div>
                    <div class="bible-quick-chevron">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </div>
                </button>
                <button class="bible-quick-action" type="button" data-action="open-bible-memory" data-memory="highlights">
                    <div class="bible-quick-icon-box">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
                    </div>
                    <div class="bible-quick-text">
                        <span class="bq-title">Resaltados</span>
                    </div>
                    <div class="bible-quick-chevron">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </div>
                </button>
            </section>

            ${book ? `
                <section class="bible-chapter-panel" id="bible-explore">
                    <div class="bible-chapter-panel-header">
                        <div>
                            <span>Explorar la Biblia</span>
                            <h3>${this.escapeHtml(book.name)}</h3>
                        </div>

                        <button
                            class="bible-chapter-panel-close"
                            type="button"
                            data-action="clear-bible-book"
                            aria-label="Volver a todos los libros"
                        >
                            ×
                        </button>
                    </div>

                    <div class="bible-chapter-panel-meta">
                        Selecciona un capítulo
                    </div>

                    <div class="bible-chapter-picker">
                        ${chapters.map(chapter => `
                            <button
                                class="bible-chapter-pill"
                                type="button"
                                data-action="open-bible-chapter"
                                data-book-id="${book.id}"
                                data-chapter="${chapter}"
                            >
                                ${chapter}
                            </button>
                        `).join('')}
                    </div>
                </section>
            ` : `
                <section class="bible-explore-shell" id="bible-explore">
                    <div class="bible-explore-head">
                        <div>
                            <span>Explorar</span>
                            <h3>Explorar la Biblia</h3>
                        </div>
                    </div>
                    ${renderBookSection(activeTestament === 'old' ? 'Antiguo Testamento' : 'Nuevo Testamento', visibleBooks)}
                </section>
            `}
        </div>
    `;
},

parseBibleMemoryDate: function(dateStr) {
    const readingKey = parseBibleReadingKey(dateStr);

    if (!readingKey) return null;

    const { versionId, bookId, chapter } = readingKey;
    const book = this.bibleBooks.find(item => item.id === bookId);

    if (!book || !Number.isInteger(chapter) || chapter < 1 || chapter > book.chapters) {
        return null;
    }

    return {
        date: dateStr,
        versionId,
        bookId,
        chapter,
        bookName: book.name,
        reference: `${book.name} ${chapter}`
    };
},

getBibleMemoryItems: function() {
    const memoryMap = new Map();
    let order = 0;

    const addItem = (dateStr, text, data = {}) => {
        const meta = this.parseBibleMemoryDate(dateStr);
        const cleanText = String(text || '').replace(/\s+/g, ' ').trim();

        if (!meta || cleanText.length < 3) return;

        const key = `${dateStr}::${cleanText.toLowerCase()}`;
        const existing = memoryMap.get(key) || {
            id: key,
            order: order++,
            date: dateStr,
            bookId: meta.bookId,
            versionId: meta.versionId,
            chapter: meta.chapter,
            reference: meta.reference,
            text: cleanText,
            note: '',
            colors: [],
            hasNote: false,
            hasHighlight: false
        };

        if (data.note) {
            existing.note = String(data.note).trim();
            existing.hasNote = true;
        }

        if (data.color) {
            existing.hasHighlight = true;
            if (!existing.colors.includes(data.color)) {
                existing.colors.push(data.color);
            }
        }

        memoryMap.set(key, existing);
    };

    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);

        if (!key) continue;

        if (key.startsWith('su-voz-selection-notes-bible-')) {
            const date = key.replace('su-voz-selection-notes-', '');
            this.getSelectionNotes(date).forEach(item => {
                addItem(date, item.text, { note: item.note });
            });
        }

        if (key.startsWith('su-voz-highlights-bible-')) {
            const date = key.replace('su-voz-highlights-', '');
            this.getHighlights(date).forEach(item => {
                addItem(date, item.text, { color: item.color || 'yellow' });
            });
        }
    }

    return Array.from(memoryMap.values())
        .filter(item => item.hasNote || item.hasHighlight)
        .sort((a, b) => {
            if (a.date !== b.date) return b.date.localeCompare(a.date);
            return b.order - a.order;
        });
},

renderBibleMemoryCard: function(item) {
    const colorLabels = item.colors
        .map(color => this.getHighlightColorLabel(color))
        .join(', ');
    const colorDots = item.colors.map(color => `
        <span class="bible-memory-color-dot bible-memory-color-${this.escapeHtml(color)}" title="${this.escapeHtml(this.getHighlightColorLabel(color))}"></span>
    `).join('');

    return `
        <article class="bible-memory-card">
            <div class="bible-memory-card-head">
                <div>
                    <span class="bible-memory-reference">${this.escapeHtml(item.reference)} · ${this.escapeHtml(this.getBibleVersionLabel(item.versionId))}</span>
                    <div class="bible-memory-badges">
                        ${item.hasNote ? '<span>Nota</span>' : ''}
                        ${item.hasHighlight ? `<span>Resaltado${item.colors.length > 1 ? 's' : ''}</span>` : ''}
                    </div>
                </div>
                ${item.hasHighlight ? `<div class="bible-memory-colors" aria-label="Colores de resaltado">${colorDots}</div>` : ''}
            </div>

            <p class="bible-memory-fragment">${this.escapeHtml(item.text)}</p>

            ${item.note ? `
                <div class="bible-memory-note">
                    <span>Nota</span>
                    <p>${this.escapeHtml(item.note)}</p>
                </div>
            ` : ''}

            ${colorLabels ? `<div class="bible-memory-color-label">Color: ${this.escapeHtml(colorLabels)}</div>` : ''}

            <button
                class="bible-memory-open"
                type="button"
                data-action="open-bible-memory-passage"
                data-memory-id="${escapeBibleHtml(item.id)}"
                data-book-id="${this.escapeHtml(item.bookId)}"
                data-chapter="${item.chapter}"
            >
                Volver al texto y editar nota
            </button>
        </article>
    `;
},

renderBibleMemoryView: function() {
    const filter = ['all', 'notes', 'highlights'].includes(this.bibleMemoryFilter)
        ? this.bibleMemoryFilter
        : 'all';
    const allItems = this.getBibleMemoryItems();
    const items = allItems.filter(item => {
        if (filter === 'notes') return item.hasNote;
        if (filter === 'highlights') return item.hasHighlight;
        return true;
    });

    return `
        <div class="bible-memory-view">
            <section class="bible-memory-hero">
                <div class="bible-search-topline">
                    <button class="bible-search-back" type="button" data-action="back-to-bible-books">
                        ← Biblia
                    </button>
                    <span>Memoria bíblica</span>
                </div>
                <h2>Notas y resaltados</h2>
                <p>Vuelve a tus pasajes y abre el texto para editar la nota tocando el versículo. Estas anotaciones se conservan en este dispositivo.</p>
            </section>

            <nav class="bible-memory-filters" aria-label="Filtrar memoria bíblica">
                <button
                    class="bible-memory-filter ${filter === 'all' ? 'active' : ''}"
                    type="button"
                    data-action="set-bible-memory-filter"
                    data-filter="all"
                >
                    Todos
                </button>
                <button
                    class="bible-memory-filter ${filter === 'notes' ? 'active' : ''}"
                    type="button"
                    data-action="set-bible-memory-filter"
                    data-filter="notes"
                >
                    Notas
                </button>
                <button
                    class="bible-memory-filter ${filter === 'highlights' ? 'active' : ''}"
                    type="button"
                    data-action="set-bible-memory-filter"
                    data-filter="highlights"
                >
                    Resaltados
                </button>
            </nav>

            ${items.length ? `
                <div class="bible-memory-summary">
                    ${items.length} elemento${items.length === 1 ? '' : 's'} bíblico${items.length === 1 ? '' : 's'}
                </div>
                <div class="bible-memory-list">
                    ${items.map(item => this.renderBibleMemoryCard(item)).join('')}
                </div>
            ` : `
                <div class="bible-memory-empty">
                    <div class="bible-search-icon">✎</div>
                    <h3>Aún no tienes notas o resaltados bíblicos</h3>
                    <p>Aún no tienes notas o resaltados bíblicos. Marca un versículo mientras lees para encontrarlo aquí.</p>
                </div>
            `}
        </div>
    `;
},

renderBibleReaderPicker: function() {
    if (!this.bibleReaderPickerOpen) return '';

    const bookAbbreviations = {
        gen: 'Gn', exo: 'Ex', lev: 'Lv', num: 'Nm', deu: 'Dt',
        jos: 'Jos', jdg: 'Jue', rut: 'Rut', '1sa': '1 S', '2sa': '2 S',
        '1ki': '1 R', '2ki': '2 R', '1ch': '1 Cr', '2ch': '2 Cr',
        ezr: 'Esd', neh: 'Neh', est: 'Est', job: 'Job', psa: 'Sal',
        pro: 'Pr', ecc: 'Ec', sng: 'Cnt', isa: 'Is', jer: 'Jer',
        lam: 'Lm', ezk: 'Ez', dan: 'Dn', hos: 'Os', jol: 'Jl',
        amo: 'Am', oba: 'Abd', jon: 'Jon', mic: 'Mi', nam: 'Nah',
        hab: 'Hab', zep: 'Sof', hag: 'Hag', zec: 'Zac', mal: 'Mal',
        mat: 'Mt', mrk: 'Mc', luk: 'Lc', jhn: 'Jn', act: 'Hch',
        rom: 'Ro', '1co': '1 Co', '2co': '2 Co', gal: 'Gá', eph: 'Ef',
        php: 'Fil', col: 'Col', '1th': '1 Ts', '2th': '2 Ts',
        '1ti': '1 Ti', '2ti': '2 Ti', tit: 'Tit', phm: 'Flm',
        heb: 'Heb', jas: 'Stg', '1pe': '1 P', '2pe': '2 P',
        '1jn': '1 Jn', '2jn': '2 Jn', '3jn': '3 Jn', jud: 'Jud',
        rev: 'Ap'
    };
    const selectedBook = this.bibleBooks.find(item => item.id === this.bibleReaderPickerBook);
    const currentBook = this.bibleBooks.find(item => item.id === this.selectedBibleBook);
    const selectedChapter = Number(this.selectedBibleChapter) || 1;
    const activeTestament = this.bibleReaderPickerTestament === 'new'
        ? 'new'
        : 'old';
    const books = this.getBibleBooksByTestament(activeTestament);
    const chapters = selectedBook
        ? Array.from({ length: selectedBook.chapters }, (_, i) => i + 1)
        : [];

    return `
        <div class="bible-picker-sheet" role="dialog" aria-modal="true" aria-label="Seleccionar libro y capítulo">
            <button class="bible-picker-backdrop" type="button" data-action="close-bible-reader-picker" aria-label="Cerrar selector"></button>
            <section class="bible-picker-panel">
                <div class="bible-picker-handle" aria-hidden="true"></div>
                <div class="bible-picker-head">
                    <div>
                        <h2>Elegir pasaje</h2>
                        <p>${selectedBook
                            ? `${this.escapeHtml(selectedBook.name)} · Selecciona un capítulo`
                            : this.escapeHtml(currentBook
                                ? `Actual: ${currentBook.name} ${selectedChapter}`
                                : 'Selecciona un libro')}</p>
                    </div>
                    <button
                        class="bible-picker-close"
                        type="button"
                        data-action="close-bible-reader-picker"
                        aria-label="Cerrar selector"
                    >
                        ×
                    </button>
                </div>

                <div class="bible-picker-tabs" role="tablist" aria-label="Testamento">
                    <button
                        class="bible-picker-tab ${activeTestament === 'old' ? 'active' : ''}"
                        type="button"
                        data-action="set-reader-picker-testament"
                        data-testament="old"
                        role="tab"
                        aria-selected="${activeTestament === 'old' ? 'true' : 'false'}"
                    >
                        Antiguo
                    </button>
                    <button
                        class="bible-picker-tab ${activeTestament === 'new' ? 'active' : ''}"
                        type="button"
                        data-action="set-reader-picker-testament"
                        data-testament="new"
                        role="tab"
                        aria-selected="${activeTestament === 'new' ? 'true' : 'false'}"
                    >
                        Nuevo
                    </button>
                </div>

                <div class="bible-picker-layout ${selectedBook ? 'is-chapter-view' : 'is-book-view'}">
                    ${selectedBook ? `
                        <div class="bible-picker-section-head">
                            <button
                                class="bible-picker-back"
                                type="button"
                                data-action="back-reader-picker-books"
                                aria-label="Volver a libros"
                            >
                                <span aria-hidden="true">←</span>
                                Volver a libros
                            </button>
                            <strong>${this.escapeHtml(selectedBook.name)}</strong>
                            <span>${selectedBook.chapters} capítulos</span>
                        </div>

                        <div class="bible-picker-chapters" aria-label="Capítulos de ${this.escapeHtml(selectedBook.name)}">
                            ${chapters.map(chapter => {
                                const isActive = selectedBook.id === this.selectedBibleBook && chapter === selectedChapter;

                                return `
                                    <button
                                        class="bible-picker-chapter ${isActive ? 'is-active' : ''}"
                                        type="button"
                                        data-action="open-reader-picker-chapter"
                                        data-book-id="${selectedBook.id}"
                                        data-chapter="${chapter}"
                                        aria-label="${this.escapeHtml(selectedBook.name)} ${chapter}"
                                    >
                                        ${chapter}
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    ` : `
                    <div class="bible-picker-books" aria-label="Libros del ${activeTestament === 'old' ? 'Antiguo' : 'Nuevo'} Testamento">
                        ${books.map(book => `
                            <button
                                class="bible-picker-book ${book.id === currentBook?.id ? 'is-active' : ''}"
                                type="button"
                                data-action="select-reader-picker-book"
                                data-book-id="${book.id}"
                                aria-label="${this.escapeHtml(book.name)}, ${book.chapters} capítulos"
                            >
                                <span class="bible-picker-book-abbr">${this.escapeHtml(bookAbbreviations[book.id] || book.name.slice(0, 3))}</span>
                                <span class="bible-picker-book-name">${this.escapeHtml(book.name)}</span>
                            </button>
                        `).join('')}
                    </div>
                    `}
                </div>
            </section>
        </div>
    `;
},

mountBibleReaderPicker: function() {
    if (!this.$content) return;

    const existing = this.$content.querySelector('.bible-picker-sheet:not(.version-picker-sheet)');

    if (existing) {
        existing.remove();
    }

    if (!this.bibleReaderPickerOpen) {
        document.body.classList.remove('bible-picker-open');
        this.scheduleBottomNavStateCheck();
        return;
    }

    const readerView = this.$content.querySelector('.bible-reader-view');

    if (readerView) {
        readerView.insertAdjacentHTML('beforeend', this.renderBibleReaderPicker());
        document.body.classList.add('bible-picker-open');
        requestAnimationFrame(() => {
            const activeBook = this.$content?.querySelector('.bible-picker-book.is-active');
            activeBook?.scrollIntoView({ block: 'center', inline: 'nearest' });
            this.scheduleBottomNavStateCheck();
        });
    } else {
        this.bibleReaderPickerOpen = false;
        document.body.classList.remove('bible-picker-open');
    }
},

openBibleReaderPicker: function({ startAtCurrentBook = false } = {}) {
    const currentBook = this.bibleBooks.find(item => item.id === this.selectedBibleBook);

    this.closeBibleVersionPicker();
    this.bibleReaderPickerOpen = true;
    this.bibleReaderPickerBook = startAtCurrentBook && currentBook ? currentBook.id : null;
    this.bibleReaderPickerTestament = this.getTestamentFromBookId(currentBook?.id) === 'new' ? 'new' : 'old';
    this.mountBibleReaderPicker();
},

closeBibleReaderPicker: function() {
    this.bibleReaderPickerOpen = false;
    this.mountBibleReaderPicker();
},

renderBibleVersionPicker: function() {
    if (!this.bibleVersionPickerOpen) return '';

    const versions = [
        { id: 'rvr60', label: 'Reina-Valera 1960' },
        { id: 'rvr60-strong', label: 'Reina-Valera 1960 + Strong' },
        { id: 'ntv', label: 'Nueva Traducción Viviente' },
        { id: 'tla', label: 'Traducción en Lenguaje Actual' },
        { id: 'rv1909', label: 'Reina-Valera 1909' },
        { id: 'nbla', label: 'NBLA' },
        { id: 'nvi', label: 'NVI' },
        { id: 'biblia-libre', label: 'Biblia Libre' }
    ];

    return `
        <div id="bible-version-picker-sheet" class="bible-picker-sheet version-picker-sheet" role="dialog" aria-modal="true" aria-labelledby="version-picker-title">
            <div class="bible-picker-backdrop" data-action="close-version-picker"></div>
            <section class="bible-picker-panel">
                <div class="bible-picker-handle" data-action="close-version-picker"></div>
                <div class="bible-picker-head">
                    <div>
                        <h2 id="version-picker-title">Versión Bíblica</h2>
                        <p>Seleccionar versión bíblica</p>
                    </div>
                    <button class="bible-picker-close" type="button" data-action="close-version-picker" aria-label="Cerrar selector">×</button>
                </div>
                <div class="bible-picker-body">
                    <div class="version-picker-list">
                        ${versions.map(v => `
                            <button
                                class="version-picker-option-btn ${this.currentBibleVersion === v.id ? 'is-active' : ''}"
                                type="button"
                                data-action="select-version-option"
                                data-version-id="${v.id}"
                            >
                                <span>${this.escapeHtml(v.label)}</span>
                                ${this.currentBibleVersion === v.id ? '<span class="version-option-check">✓</span>' : ''}
                            </button>
                        `).join('')}
                    </div>
                </div>
            </section>
        </div>
    `;
},

mountBibleVersionPicker: function() {
    if (!this.$content) return;

    const existing = this.$content.querySelector('#bible-version-picker-sheet');
    if (existing) {
        existing.remove();
    }

    if (!this.bibleVersionPickerOpen) {
        document.body.classList.remove('bible-version-picker-open');
        this.scheduleBottomNavStateCheck();
        return;
    }

    const readerView = this.$content.querySelector('.bible-reader-view');
    if (readerView) {
        readerView.insertAdjacentHTML('beforeend', this.renderBibleVersionPicker());
        document.body.classList.add('bible-version-picker-open');
        requestAnimationFrame(() => this.scheduleBottomNavStateCheck());
    } else {
        this.bibleVersionPickerOpen = false;
        document.body.classList.remove('bible-version-picker-open');
    }
},

openBibleVersionPicker: function() {
    this.closeBibleReaderPicker();
    this.bibleVersionPickerOpen = true;
    this.mountBibleVersionPicker();
},

closeBibleVersionPicker: function() {
    this.bibleVersionPickerOpen = false;
    this.mountBibleVersionPicker();
},

getBibleReaderVersions: function() {
    return [
        { id: 'rvr60', label: 'RVR1960', name: 'Reina-Valera 1960' },
        { id: 'rvr60-strong', label: 'RVR1960 + Strong', name: 'Reina-Valera 1960 con números Strong' },
        { id: 'ntv', label: 'NTV', name: 'Nueva Traducción Viviente' },
        { id: 'tla', label: 'TLA', name: 'Traducción en Lenguaje Actual' },
        { id: 'rv1909', label: 'RV1909', name: 'Reina-Valera 1909' },
        { id: 'nbla', label: 'NBLA', name: 'Nueva Biblia de las Américas' },
        { id: 'nvi', label: 'NVI', name: 'Nueva Versión Internacional' },
        { id: 'biblia-libre', label: 'BL', name: 'Biblia Libre' }
    ].filter(version => ['rv1909', 'rvr60', 'rvr60-strong', 'ntv', 'tla'].includes(version.id) || canAccessRemoteBibleVersions());
},

renderBibleReaderVersionSwitcher: function() {
    const currentVersion = String(this.currentBibleVersion || RVR1960_VERSION_ID)
        .trim()
        .toLowerCase();

    return `
        <div class="bible-reader-version-switcher" role="group" aria-label="Versiones bíblicas">
            ${this.getBibleReaderVersions().map(version => {
                const isActive = currentVersion === version.id;

                return `
                    <button
                        class="bible-reader-version-chip ${isActive ? 'is-active' : ''}"
                        type="button"
                        data-action="switch-bible-version"
                        data-version-id="${this.escapeHtml(version.id)}"
                        aria-label="Cambiar a ${this.escapeHtml(version.name)}"
                        aria-pressed="${isActive ? 'true' : 'false'}"
                    >
                        ${this.escapeHtml(version.label)}
                    </button>
                `;
            }).join('')}
        </div>
    `;
},

renderBibleStudyGuide: function() {
    return `            <aside class="bible-study-guide" aria-label="Herramientas de estudio">
                ${this.bibleStudyReturn ? `<button type="button" class="btn-secondary" data-action="return-bible-study">← ${this.escapeHtml(this.bibleStudyReturn.label)}</button>` : ''}
                <details><summary>Leer, comprender y llevarlo a tu vida</summary>
                    <p>Toca un versículo para resaltarlo, escribir una nota o añadirlo a Enseñanza en tu meditación del día. Vuelve a tus anotaciones en Notas y resaltados.</p>
                    <p>Lee los párrafos que lo rodean. Las referencias te permiten consultar otros pasajes sin perder el lugar. Los títulos y las notas son ayudas de estudio: consulta su procedencia en «Acerca de las ayudas de estudio».</p>
                    <p>Al meditar: ¿qué enseña este pasaje? ¿Cómo puedo vivirlo hoy? Guarda tu reflexión en Mis meditaciones; desde allí puedes compartirla en comunidad.</p>
                </details>
                <button type="button" class="btn-secondary" data-action="open-bible-memory" data-memory="notes">Mis notas bíblicas</button>
            </aside>`;
},

renderBibleReaderContextBar: function(bookName, chapterNumber) {
    const key = `${bookName}-${chapterNumber}`;
    const status = this.getBibleChapterVoiceStatus(key);
    const selectedPoint = this.bibleSpeechPoint?.readingKey === createBibleReadingKey(
        this.currentBibleVersion, this.selectedBibleBook, chapterNumber);
    const isPlaying = !selectedPoint && status === 'playing';
    const isPaused = !selectedPoint && status === 'paused';
    const hasAudio = ['playing', 'paused'].includes(this.bibleChapterVoice.status);
    const audioLabel = selectedPoint ? 'Desde aquí' : isPlaying ? 'Pausa' : (isPaused ? 'Reanudar' : 'Audio');
    const audioIcon = readingIcon(isPlaying ? 'pause' : 'play');
    const audioAriaLabel = selectedPoint ? 'Escuchar desde aquí' : isPlaying
        ? 'Pausar audio del capítulo'
        : (isPaused ? 'Reanudar audio del capítulo' : 'Escuchar capítulo');

    return `
        <div class="bible-reader-context-bar ${this.currentBibleVersion === 'rvr60-strong' ? 'has-strong-tools' : ''} ${this.selectedBibleBook === 'rev' && ['rvr60', 'rvr60-strong'].includes(this.currentBibleVersion) ? 'has-commentary' : ''} ${hasAudio ? 'has-audio-stop' : ''}" role="toolbar" aria-label="Accesos rápidos del lector bíblico">
            <button
                class="bible-reader-tool ${isPlaying || isPaused ? 'is-active' : ''}"
                type="button"
                data-action="reader-context-audio"
                aria-label="${audioAriaLabel}"
                title="${audioAriaLabel}"
            >
                <span class="bible-reader-tool-icon" aria-hidden="true">${audioIcon}</span>
                <span>${audioLabel}</span>
            </button>
            ${this.currentBibleVersion === 'rvr60-strong' ? `<button class="bible-reader-tool strong-dictionary-tool" type="button" data-action="open-strong-dictionary" aria-label="Abrir diccionario Strong"><span class="bible-reader-tool-icon" aria-hidden="true">אα</span><span>Diccionario</span></button>` : ''}
            ${this.selectedBibleBook === 'rev' && ['rvr60', 'rvr60-strong'].includes(this.currentBibleVersion) ? `<button class="bible-reader-tool" type="button" data-action="open-bible-commentary" aria-label="Leer comentarios de este pasaje"><span class="bible-reader-tool-icon" aria-hidden="true">${readingIcon('read')}</span><span>Comentario</span></button>` : ''}
            ${hasAudio ? `
                <button class="bible-reader-tool continuous-return" type="button" data-action="return-to-bible-audio" aria-label="Volver al pasaje que se está leyendo" title="Volver al audio">${readingIcon('back')}<span>${this.escapeHtml(this.bibleChapterVoice.reference || 'Volver al audio')}</span></button>
                <button
                    class="bible-reader-tool"
                    type="button"
                    data-action="reader-context-audio-stop"
                    aria-label="Detener audio del capítulo"
                >
                    <span class="bible-reader-tool-icon" aria-hidden="true">${readingIcon('stop')}</span>
                    <span>Detener</span>
                </button>
            ` : ''}
            <button
                class="bible-reader-tool"
                type="button"
                data-action="${this.bibleStudyReturn ? 'return-bible-study' : 'open-bible-memory'}"
                data-memory="notes"
                aria-label="${this.bibleStudyReturn ? this.escapeHtml(this.bibleStudyReturn.label) : 'Mis notas bíblicas'}"
                title="${this.bibleStudyReturn ? this.escapeHtml(this.bibleStudyReturn.label) : 'Mis notas bíblicas'}"
            >
                <span class="bible-reader-tool-icon" aria-hidden="true">${readingIcon(this.bibleStudyReturn ? 'back' : 'meditation')}</span>
                <span>${this.bibleStudyReturn ? 'Volver' : 'Mis notas'}</span>
            </button>
            <button
                class="bible-reader-tool ${this.bibleReadingSettingsOpen ? 'is-active' : ''}"
                type="button"
                data-action="toggle-bible-reading-settings"
                aria-label="Abrir ajustes de lectura"
                title="Ajustes de lectura"
                aria-expanded="${this.bibleReadingSettingsOpen ? 'true' : 'false'}"
            >
                <span class="bible-reader-tool-icon" aria-hidden="true">Aa</span>
                <span>Ajustes</span>
            </button>
        </div>
    `;
},

renderBibleReadingSettingsPanel: function() {
    if (!this.bibleReadingSettingsOpen) return '';

    const settings = this.bibleReadingSettings || {};
    const textSize = settings.textSize || 'normal';
    const spacing = settings.spacing || 'comfortable';
    const layout = settings.layout === 'verses' ? 'verses' : 'flow';
    const focusMode = !!settings.focusMode;

    const renderOption = (group, value, label, activeValue) => `
        <button
            class="bible-reading-setting-option ${activeValue === value ? 'is-active' : ''}"
            type="button"
            data-action="set-bible-reading-setting"
            data-setting="${group}"
            data-value="${value}"
            aria-pressed="${activeValue === value ? 'true' : 'false'}"
        >
            ${label}
        </button>
    `;

    return `
        <div class="bible-reading-settings-panel" role="dialog" aria-label="Ajustes de lectura bíblica">
            <div class="bible-reading-settings-head">
                <div>
                    <span>Lectura</span>
                    <h3>Ajustes</h3>
                </div>
                <button
                    class="bible-reading-settings-close"
                    type="button"
                    data-action="close-bible-reading-settings"
                    aria-label="Cerrar ajustes de lectura"
                >
                    ${readingIcon('close')}
                </button>
            </div>

            <div class="bible-reading-setting-group">
                <span>Presentación</span>
                <div class="bible-reading-setting-options two" role="group" aria-label="Presentación del texto">
                    ${renderOption('layout', 'flow', 'Texto corrido', layout)}
                    ${renderOption('layout', 'verses', 'Por versículos', layout)}
                </div>
            </div>

            <div class="bible-reading-setting-group">
                <span>Tamaño de texto</span>
                <div class="bible-reading-setting-options">
                    ${renderOption('textSize', 'small', 'Pequeño', textSize)}
                    ${renderOption('textSize', 'normal', 'Normal', textSize)}
                    ${renderOption('textSize', 'large', 'Grande', textSize)}
                </div>
            </div>

            ${this.renderReadingFontPicker('bible')}

            <div class="bible-reading-setting-group">
                <span>Espaciado</span>
                <div class="bible-reading-setting-options two">
                    ${renderOption('spacing', 'compact', 'Compacto', spacing)}
                    ${renderOption('spacing', 'comfortable', 'Cómodo', spacing)}
                </div>
            </div>

            <button
                class="bible-reading-focus-toggle ${focusMode ? 'is-active' : ''}"
                type="button"
                data-action="toggle-bible-focus-mode"
                aria-pressed="${focusMode ? 'true' : 'false'}"
            >
                <span>Modo enfoque</span>
                <strong>${focusMode ? 'Activo' : 'Inactivo'}</strong>
            </button>
            ${this.renderBibleStudyGuide()}
        </div>
    `;
},

mountBibleReadingSettingsPanel: function({ focus = false } = {}) {
    if (!this.$content) return;

    const focusedSetting = document.activeElement?.getAttribute('data-setting');
    const focusedValue = document.activeElement?.getAttribute('data-value');
    const focusedAction = document.activeElement?.getAttribute('data-action');
    const existing = this.$content.querySelector('.bible-reading-settings-panel');
    existing?.remove();

    if (!this.bibleReadingSettingsOpen) return;

    const readerView = this.$content.querySelector('.bible-reader-view');
    readerView?.insertAdjacentHTML('beforeend', this.renderBibleReadingSettingsPanel());
    const panel = readerView?.querySelector('.bible-reading-settings-panel');
    panel?.setAttribute('aria-modal', 'false');
    panel?.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        this.bibleReadingSettingsOpen = false;
        this.mountBibleReadingSettingsPanel();
        this.updateBibleReaderContextBarUI();
        readerView.querySelector('[data-action="toggle-bible-reading-settings"]')?.focus({ preventScroll: true });
    });
    if (focus) panel?.querySelector('button')?.focus({ preventScroll: true });
    else if (focusedSetting && focusedValue) {
        Array.from(panel?.querySelectorAll('[data-setting]') || [])
            .find(button => button.dataset.setting === focusedSetting && button.dataset.value === focusedValue)
            ?.focus({ preventScroll: true });
    } else if (focusedAction === 'toggle-bible-focus-mode') {
        panel?.querySelector('[data-action="toggle-bible-focus-mode"]')?.focus({ preventScroll: true });
    }
},

updateBibleReaderContextBarUI: function() {
    const book = this.bibleBooks.find(item => item.id === this.selectedBibleBook);
    const chapter = Number(this.selectedBibleChapter);
    const bar = this.$content?.querySelector('.bible-reader-context-bar');

    if (!bar || !book || !chapter) return;

    const focusedAction = bar.contains(document.activeElement)
        ? document.activeElement.getAttribute('data-action')
        : null;
    const nextBar = document.createRange().createContextualFragment(
        this.renderBibleReaderContextBar(book.name, chapter)
    ).firstElementChild;

    if (nextBar) {
        bar.replaceWith(nextBar);
        if (focusedAction) {
            (nextBar.querySelector(`[data-action="${focusedAction}"]`)
                || nextBar.querySelector('[data-action="reader-context-audio"]'))
                ?.focus({ preventScroll: true });
        }
    }
},

setBibleReadingSetting: function(setting, value) {
    const anchor = this.captureBibleReaderScrollAnchor();
    const previous = { ...this.bibleReadingSettings };
    if (setting === 'textSize' && ['small', 'normal', 'large'].includes(value)) {
        this.bibleReadingSettings.textSize = value;
    } else if (setting === 'spacing' && ['compact', 'comfortable'].includes(value)) {
        this.bibleReadingSettings.spacing = value;
    } else if (setting === 'layout' && ['flow', 'verses'].includes(value)) {
        this.bibleReadingSettings.layout = value;
    } else {
        return;
    }

    if (!this.saveBibleReadingSettings()) {
        this.bibleReadingSettings = previous;
        this.showToast('No se pudo guardar el ajuste. Tu preferencia anterior se conserva.');
        return false;
    }
    this.applyBibleReadingSettingsToDOM();
    this.restoreBibleReaderScrollAnchor(anchor);
    this.mountBibleReadingSettingsPanel();
    this.updateBibleReaderContextBarUI();
    return true;
},

toggleBibleReadingFocusMode: function() {
    const previous = this.bibleReadingSettings.focusMode;
    this.bibleReadingSettings.focusMode = !this.bibleReadingSettings.focusMode;
    if (!this.saveBibleReadingSettings()) {
        this.bibleReadingSettings.focusMode = previous;
        this.showToast('No se pudo guardar el ajuste. Tu preferencia anterior se conserva.');
        return;
    }
    this.applyBibleReadingSettingsToDOM();
    this.mountBibleReadingSettingsPanel();
    this.updateBibleReaderContextBarUI();
},

getBibleReaderAudioContext: function(readingKey = null) {
    const entry = readingKey
        ? this.continuousReader?.entries?.find(item => createBibleReadingKey(
            this.currentBibleVersion, item.book.id, item.chapter) === readingKey)
        : this.continuousReader?.activeEntry?.();
    const book = entry?.book || this.bibleBooks.find(item => item.id === this.selectedBibleBook);
    const chapter = Number(entry?.chapter || this.selectedBibleChapter);
    const data = entry?.data || this.currentBibleChapterData;
    if (!book || !chapter || !data || (data.versionId && data.versionId !== this.currentBibleVersion)) return null;
    return { book, chapter, data, key: `${book.name}-${chapter}`,
        readingKey: createBibleReadingKey(this.currentBibleVersion, book.id, chapter) };
},

startBibleReaderContextVoice: function(context, point = null) {
    const { book, chapter, data, key } = context;
    const verses = this.getBibleChapterVoiceVerses(data, book.name, chapter);
    this.bibleSpeechPoint = null;
    this.startBibleChapterVoice(key, verses, `${book.name} ${chapter}`, point || {});
},

toggleBibleChapterVoiceFromContext: function() {
    const context = this.getBibleReaderAudioContext();
    if (!context) {
        this.showToast('El capítulo aún se está cargando');
        return;
    }
    const point = this.bibleSpeechPoint?.readingKey === context.readingKey ? this.bibleSpeechPoint : null;
    if (!point && this.bibleChapterVoice.key === context.key) {
        if (this.bibleChapterVoice.status === 'playing') { this.pauseBibleChapterVoice(); return; }
        if (this.bibleChapterVoice.status === 'paused') { this.resumeBibleChapterVoice(); return; }
    }
    const anchor = this.captureBibleReaderScrollAnchor();
    if (point) window.getSelection()?.removeAllRanges();
    this.startBibleReaderContextVoice(context, point || { verseNumber: anchor?.verseNumber });
},

captureBibleReaderScrollAnchor: function() {
    const entry = this.continuousReader?.activeEntry();
    const shell = entry?.element || this.$content?.querySelector('.bible-reader-content .reading-text-shell');
    const verses = Array.from(shell?.querySelectorAll('.verse-item') || []);
    const topGuard = Math.max(
        72,
        (this.$content?.querySelector('.bible-reader-fixed-header')?.getBoundingClientRect().bottom || 0) + 12
    );

    const anchor = verses.find(item => item.getBoundingClientRect().bottom >= topGuard) ||
        verses[0] ||
        null;

    if (!anchor) {
        return {
            verseNumber: null,
            top: 0
        };
    }

    return {
        bookId: entry?.book.id || this.selectedBibleBook,
        chapter: entry?.chapter || this.selectedBibleChapter,
        verseNumber: Number(anchor.getAttribute('data-verse-number')) || null,
        top: anchor.getBoundingClientRect().top
    };
},

restoreBibleReaderScrollAnchor: function(anchor) {
    if (!anchor?.verseNumber) return;

    this._bibleAnchorRestoreCancel?.();
    const epoch = this._bibleReaderEpoch;
    const versionId = this.currentBibleVersion;
    const key = createBibleReadingKey(versionId, anchor.bookId || this.selectedBibleBook, anchor.chapter || this.selectedBibleChapter);
    const restoreId = this._bibleAnchorRestoreId = (this._bibleAnchorRestoreId || 0) + 1;
    let cancelled = false, frame;
    const cleanup = () => {
        cancelled = true;
        cancelAnimationFrame(frame);
        for (const type of ['wheel', 'touchmove', 'keydown']) window.removeEventListener?.(type, onIntent);
        if (this._bibleAnchorRestoreCancel === cleanup) this._bibleAnchorRestoreCancel = null;
    };
    const onIntent = event => {
        if (event.type === 'keydown' && (!['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)
            || event.target?.closest?.('input, textarea, [contenteditable="true"]'))) return;
        cleanup();
    };
    this._bibleAnchorRestoreCancel = cleanup;
    const restore = () => {
        if (cancelled || this.currentView !== 'bible-reading' || this._bibleReaderEpoch !== epoch ||
            this.currentBibleVersion !== versionId || this._bibleAnchorRestoreId !== restoreId) return;
        const nextAnchor = this.$content?.querySelector(
            `.bible-reader-content [data-reading-date="${key}"] .verse-item[data-verse-number="${anchor.verseNumber}"]`
        );

        if (!nextAnchor) return;

        const nextTop = nextAnchor.getBoundingClientRect().top;
        window.scrollBy({
            top: nextTop - anchor.top,
            left: 0,
            behavior: 'instant'
        });
    };
    // Align before a scroll observer can activate a different chapter after reflow.
    restore();
    for (const type of ['wheel', 'touchmove', 'keydown']) window.addEventListener?.(type, onIntent, { passive: true });
    const fontsReady = document.fonts?.ready;
    frame = requestAnimationFrame(() => { restore(); if (!fontsReady) cleanup(); });
    // A locally bundled font can still swap in after the first layout/paint.
    fontsReady?.then(() => {
        if (cancelled) return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => { restore(); cleanup(); });
    }).catch(cleanup);
},

updateBibleReaderVersionButtons: function({ loadingVersionId = '' } = {}) {
    const currentVersion = String(this.currentBibleVersion || RVR1960_VERSION_ID)
        .trim()
        .toLowerCase();

    this.$content?.querySelectorAll('.bible-reader-version-chip').forEach(button => {
        const versionId = String(button.getAttribute('data-version-id') || '')
            .trim()
            .toLowerCase();
        const isActive = versionId === currentVersion;
        const isLoading = versionId === loadingVersionId;

        button.classList.toggle('is-active', isActive);
        button.classList.toggle('is-loading', isLoading);
        button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        button.disabled = Boolean(loadingVersionId);
    });

    const versionLabel = this.$content?.querySelector('.bible-reader-version');
    if (versionLabel) {
        versionLabel.textContent = this.getBibleVersionLabel(currentVersion);
    }
},

async switchBibleReaderVersion(versionId) {
    this.commentaryPanel?.close({ restoreFocus: false });
    this.strongStudyPanel?.close();
    this._bibleScrollRestoreCancel?.();
    this._bibleAnchorRestoreCancel?.();
    this.bibleSpeechPoint = null;
    const requestEpoch = this._bibleReaderEpoch = (this._bibleReaderEpoch || 0) + 1;
    this.closeBibleFootnotePopover();
    this.closeBibleCrossReferencePopover({ restoreHistory: false });
    const nextVersionId = String(versionId || '').trim().toLowerCase();
    const allowed = this.getBibleReaderVersions().some(version => version.id === nextVersionId);
    const previousVersionId = this.currentBibleVersion || RVR1960_VERSION_ID;
    const requestedBookId = this.selectedBibleBook;
    const requestedChapter = Number(this.selectedBibleChapter);
    const requestedBook = this.bibleBooks.find(book => book.id === requestedBookId);
    const content = this.$content?.querySelector('.bible-reader-content');

    if (!allowed || !requestedBook || !requestedChapter || !content) return;
    if (nextVersionId === previousVersionId) return;
    this.resetBibleSearchState();

    const anchor = this.captureBibleReaderScrollAnchor();
    this.continuousReader?.dispose();
    this.continuousReader = null;
    content.querySelectorAll('.reading-text-shell').forEach(shell => {
        if (shell.dataset.continuousBook && (shell.dataset.continuousBook !== requestedBookId || Number(shell.dataset.continuousChapter) !== requestedChapter)) shell.remove();
    });
    content.querySelectorAll('.continuous-boundary').forEach(edge => edge.remove());
    this.stopBibleChapterVoice(true);
    this.currentBibleVersion = nextVersionId;
    localStorage.setItem('current-bible-version', this.currentBibleVersion);
    this.updateBibleReaderVersionButtons({ loadingVersionId: nextVersionId });

    // Fase 6: Actualizar referencias ancladas al cambiar versión
    if (typeof this.refreshPinnedReferences === 'function') {
        this.refreshPinnedReferences();
    }

    try {
        const footnotesPromise = this.getBibleChapterFootnotes(
            requestedBookId,
            requestedChapter,
            nextVersionId
        );
        const [crossReferencesByVerse, sectionHeadingsByVerse] = await Promise.all([
            this.getBibleChapterCrossReferences(
                requestedBookId,
                requestedChapter,
                nextVersionId
            ),
            this.getBibleChapterSectionHeadings(requestedBookId, requestedChapter, nextVersionId)
        ]);
        const footnotesByVerse = await footnotesPromise;
        const chapterData = await getBibleChapter(
            requestedBookId,
            requestedChapter,
            nextVersionId,
            { crossReferencesByVerse, sectionHeadingsByVerse, footnotesByVerse }
        );

        if (
            requestEpoch !== this._bibleReaderEpoch ||
            this.currentView !== 'bible-reading' ||
            this.selectedBibleBook !== requestedBookId ||
            Number(this.selectedBibleChapter) !== requestedChapter ||
            this.currentBibleVersion !== nextVersionId
        ) {
            return;
        }

        const readingDateKey = createBibleReadingKey(
            chapterData.versionId,
            requestedBookId,
            requestedChapter
        );
        const currentShell = content.querySelector('.reading-text-shell');

        this.currentBibleChapterData = chapterData;

        if (currentShell) {
            currentShell.outerHTML = `
                <div class="reading-text-shell" data-reading-date="${this.escapeHtml(readingDateKey)}">
                    <div class="reading-text bible-api-content selection-surface">
                        ${chapterData.content || '<p style="text-align: center; color: var(--text-muted);">No se pudo cargar el contenido.</p>'}
                    </div>
                    ${chapterData.copyrightHtml || ''}
                </div>
            `;
        }

        this.restoreHighlightsInDOMForVerses(readingDateKey);
        this.updateBibleReaderContextBarUI();
        this.updateBibleReaderVersionButtons();
        this.restoreBibleReaderScrollAnchor(anchor);

        this.mountContinuousBibleReader(requestedBook, requestedChapter, nextVersionId);
        requestAnimationFrame(() => {
            this.saveBibleLastLocation(requestedBookId, requestedChapter, {
                versionId: nextVersionId,
                scrollY: window.scrollY || window.pageYOffset || 0
            });
        });
    } catch (error) {
        if (requestEpoch !== this._bibleReaderEpoch || this.currentView !== 'bible-reading') return;
        console.error('[Bible] Error cambiando versión sin recargar vista:', error);
        this.currentBibleVersion = previousVersionId;
        localStorage.setItem('current-bible-version', previousVersionId);
        this.updateBibleReaderContextBarUI();
        this.updateBibleReaderVersionButtons();
        this.mountContinuousBibleReader(requestedBook, requestedChapter, previousVersionId);
        this.showToast(error?.message || 'No se pudo cambiar la versión bíblica');
    }
},

loadContinuousBibleChapter: async function(bookId, chapter, versionId) {
    const [crossReferencesByVerse, sectionHeadingsByVerse, footnotesByVerse] = await Promise.all([
        this.getBibleChapterCrossReferences(bookId, chapter, versionId),
        this.getBibleChapterSectionHeadings(bookId, chapter, versionId),
        this.getBibleChapterFootnotes(bookId, chapter, versionId)
    ]);
    return getBibleChapter(bookId, chapter, versionId, { crossReferencesByVerse, sectionHeadingsByVerse, footnotesByVerse });
},

mountContinuousBibleReader: function(book, chapter, versionId, alignInitial = false, position = null) {
    this.continuousReader?.dispose();
    const root = this.$content?.querySelector('.bible-reader-content');
    if (!root || this.currentView !== 'bible-reading' || this.currentBibleVersion !== versionId) return;
    this.continuousReader = new ContinuousReader({
        root, books: this.bibleBooks, alignInitial, position,
        initial: { book, chapter, data: this.currentBibleChapterData },
        load: (bookId, number) => this.loadContinuousBibleChapter(bookId, number, versionId),
        render: entry => `<section class="reading-text-shell" data-reading-date="${this.escapeHtml(createBibleReadingKey(versionId, entry.book.id, entry.chapter))}"><div class="reading-text bible-api-content selection-surface">${entry.data.content}</div>${entry.data.copyrightHtml || ''}</section>`,
        restore: entry => this.restoreHighlightsInDOMForVerses(createBibleReadingKey(versionId, entry.book.id, entry.chapter)),
        activate: entry => {
            this.selectedBibleBook = entry.book.id;
            this.selectedBibleChapter = entry.chapter;
            this.currentBibleChapterData = entry.data;
            const name = this.$content.querySelector('.bible-reader-book');
            const number = this.$content.querySelector('.bible-reader-chapter');
            if (name) name.textContent = entry.book.name;
            if (number) number.textContent = `Cap. ${entry.chapter} ▼`;
            this.$content.querySelector('.bible-reader-chapter-btn')?.setAttribute('aria-label', `Abrir selector de ${entry.book.name} ${entry.chapter}`);
            const prev = this.$content.querySelector('[data-action="bible-prev-chapter"]');
            const next = this.$content.querySelector('[data-action="bible-next-chapter"]');
            if (prev) prev.disabled = entry.chapter <= 1;
            if (next) next.disabled = entry.chapter >= entry.book.chapters;
            this.updateBibleReaderContextBarUI();
        }
    });
},

renderBibleReading: async function() {
    this.commentaryPanel?.close({ restoreFocus: false });
    this.strongStudyPanel?.close();
    this._bibleScrollRestoreCancel?.();
    this._bibleAnchorRestoreCancel?.();
    this.bibleSpeechPoint = null;
    clearTimeout(this._bibleVerseClickTimer);
    const studyRestoreAnchor = this.bibleStudyRestoreAnchor;
    this.bibleStudyRestoreAnchor = null;
    const initialPosition = this.bibleRestoreScrollPending ? this.getBibleLastLocation() : null;
    const preserveInitialPosition = this.bibleRestoreScrollPending || Boolean(this.targetVerse);
    const requestEpoch = this._bibleReaderEpoch = (this._bibleReaderEpoch || 0) + 1;
    this.closeBibleFootnotePopover();
    this.closeBibleCrossReferencePopover({ restoreHistory: false });
    this.stopBibleChapterVoice(true);

    const requestedBookId = this.selectedBibleBook;
    const requestedChapter = Number(this.selectedBibleChapter);
    const requestedBook = this.bibleBooks.find(b => b.id === requestedBookId);

    if (!requestedBook || !requestedChapter) {
        this.navigate('bible');
        return;
    }

    this.saveBibleLastLocation(requestedBookId, requestedChapter);

    const previousDisabled = requestedChapter <= 1;
    const nextDisabled = requestedChapter >= requestedBook.chapters;

    const renderReaderShell = (bodyHtml) => `
        <div class="${this.getBibleReaderClassNames()}">
            <div class="bible-reader-fixed-header">
                <div class="bible-reader-topbar">
                    <button
                        class="bible-reader-icon-btn"
                        type="button"
                        data-action="back-to-bible-books"
                        aria-label="Abrir libros"
                        title="Libros"
                    >
                        ${readingIcon('read')}
                    </button>

                    <div class="bible-reader-title-split" aria-label="Navegación del capítulo">
                        <button
                            class="bible-reader-title-btn bible-reader-book-btn"
                            type="button"
                            data-action="open-bible-reader-picker"
                            aria-label="Cambiar libro o capítulo"
                        >
                            <span class="bible-reader-book">${this.escapeHtml(requestedBook.name)}</span>
                        </button>

                        <button
                            class="bible-reader-title-btn bible-reader-chapter-btn"
                            type="button"
                            data-action="open-bible-reader-picker"
                            aria-label="Abrir selector de ${this.escapeHtml(requestedBook.name)} ${requestedChapter}"
                        >
                            <span class="bible-reader-chapter">Cap. ${requestedChapter} ▼</span>
                        </button>
                    </div>

                    <button
                        class="bible-reader-icon-btn"
                        type="button"
                        data-action="open-bible-search"
                        aria-label="Buscar en la Biblia"
                        title="Buscar"
                    >
                        ${readingIcon('search')}
                    </button>
                </div>

                <div class="bible-reader-subbar">
                    <button
                        class="bible-reader-nav-btn"
                        type="button"
                        data-action="bible-prev-chapter"
                        aria-label="Capítulo anterior"
                        title="Capítulo anterior"
                        ${previousDisabled ? 'disabled' : ''}
                    >
                        ${readingIcon('previous')}
                    </button>

                    ${this.renderBibleReaderVersionSwitcher()}

                    <button
                        class="bible-reader-nav-btn"
                        type="button"
                        data-action="bible-next-chapter"
                        aria-label="Capítulo siguiente"
                        title="Capítulo siguiente"
                        ${nextDisabled ? 'disabled' : ''}
                    >
                        ${readingIcon('next')}
                    </button>
                </div>
            </div>

            ${bodyHtml}
            ${this.renderBibleReaderContextBar(requestedBook.name, requestedChapter)}
            ${this.renderBibleReadingSettingsPanel()}
            ${this.renderBibleReaderPicker()}
        </div>
    `;

    this.$content.innerHTML = renderReaderShell(`
        <div class="loading">
            <div class="spinner"></div>
            Cargando capítulo...
        </div>
    `);

    try {
        const requestedVersionId = this.currentBibleVersion || RVR1960_VERSION_ID;
        const footnotesPromise = this.getBibleChapterFootnotes(
            requestedBookId,
            requestedChapter,
            requestedVersionId
        );
        const [crossReferencesByVerse, sectionHeadingsByVerse] = await Promise.all([
            this.getBibleChapterCrossReferences(
                requestedBookId,
                requestedChapter,
                requestedVersionId
            ),
            this.getBibleChapterSectionHeadings(requestedBookId, requestedChapter, requestedVersionId)
        ]);
        const footnotesByVerse = await footnotesPromise;
        const chapterData = await getBibleChapter(
            requestedBookId,
            requestedChapter,
            requestedVersionId,
            { crossReferencesByVerse, sectionHeadingsByVerse, footnotesByVerse }
        );

        if (
            requestEpoch !== this._bibleReaderEpoch ||
            this.currentView !== 'bible-reading' ||
            this.selectedBibleBook !== requestedBookId ||
            Number(this.selectedBibleChapter) !== requestedChapter
        ) {
            return;
        }

        this.currentBibleChapterData = chapterData;
        const readingDateKey = createBibleReadingKey(
            chapterData.versionId,
            requestedBookId,
            requestedChapter
        );

        this.$content.innerHTML = renderReaderShell(`
            <div class="bible-reader-content">
                <div class="reading-text-shell" data-reading-date="${this.escapeHtml(readingDateKey)}">
                    <div class="reading-text bible-api-content selection-surface">
                        ${chapterData.content || '<p style="text-align: center; color: var(--text-muted);">No se pudo cargar el contenido.</p>'}
                    </div>
                    ${chapterData.copyrightHtml || ''}
                </div>
            </div>
        `);

        this.restoreHighlightsInDOMForVerses(readingDateKey);

        if (this.targetVerse || this.targetSupplementalId) {
            this.scrollToTargetVerse();
            this.bibleRestoreScrollPending = false;
            this.bibleSuppressScrollSave = false;
        } else if (this.bibleRestoreScrollPending) {
            this.bibleRestoreScrollPending = false;
            this.restoreBibleReadingScrollPosition();
        } else {
            this.bibleRestoreScrollPending = false;
            this.bibleSuppressScrollSave = false;
        }


        // Let the route's initial scroll reset finish before prepending neighbours.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (requestEpoch === this._bibleReaderEpoch && this.currentView === 'bible-reading' && this.selectedBibleBook === requestedBookId && Number(this.selectedBibleChapter) === requestedChapter) {
            this.mountContinuousBibleReader(requestedBook, requestedChapter, requestedVersionId, !preserveInitialPosition, initialPosition);
            if (studyRestoreAnchor) this.restoreBibleReaderScrollAnchor(studyRestoreAnchor);
            if (this.bibleMemoryTargetText) {
                const text = this.bibleMemoryTargetText.replace(/\s+/g, ' ').trim();
                this.bibleMemoryTargetText = null;
                const verse = Array.from(this.$content.querySelectorAll('.verse-item')).find(element => (element.dataset.verseText || element.textContent).replace(/\s+/g, ' ').includes(text));
                if (verse) verse.scrollIntoView({ block: 'center', behavior: 'instant' });
            }
        }
    } catch (error) {
        if (requestEpoch !== this._bibleReaderEpoch) return;
        const isOffline = error?.code === 'BIBLE_OFFLINE';

        console.error('[renderBibleReading] Excepción capturada al cargar capítulo:', {
            error,
            message: error?.message,
            code: error?.code,
            stack: error?.stack,
            details: error?.details,
            firebaseCode: error?.details?.firebaseCode || error?.code,
            proxyCode: error?.details?.proxyCode,
            currentBibleVersion: this.currentBibleVersion,
            requestedBookId,
            requestedChapter,
            isOffline
        });

        if (
            this.currentView !== 'bible-reading' ||
            this.selectedBibleBook !== requestedBookId ||
            Number(this.selectedBibleChapter) !== requestedChapter
        ) {
            return;
        }

        const isRemote = !['rv1909', 'rvr60', 'rvr60-strong', 'ntv', 'tla'].includes(this.currentBibleVersion);

        let errorMessage = error?.message || 'Intenta nuevamente más tarde.';
        let actionButtonHtml = `
            <button class="btn-primary" type="button" data-action="back-to-bible-books" style="margin-top: 20px;">
                Elegir otro libro
            </button>
        `;

        if (isRemote) {
            if (isOffline) {
                errorMessage = 'Esta versión requiere conexión a internet.';
            } else {
                errorMessage = 'Esta versión no está disponible temporalmente.';
            }
            actionButtonHtml = `
                <button class="btn-primary" type="button" data-action="revert-to-rvr1960" style="margin-top: 20px;">
                    Volver a Reina-Valera 1960
                </button>
            `;
        }

        this.$content.innerHTML = renderReaderShell(`
            <div class="empty-state">
                <h3>⚠️ No se pudo cargar el capítulo</h3>
                <p>${this.escapeHtml(errorMessage)}</p>
                ${actionButtonHtml}
            </div>
        `);
    }
},
    
normalizeCalendarBookText: function(value) {
    return String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();
},

getBookNameFromReference: function(reference) {
    const normalizedReference = this.normalizeCalendarBookText(reference);
    const booksBySpecificName = [...this.bibleBooks].sort((a, b) =>
        this.normalizeCalendarBookText(b.name).length - this.normalizeCalendarBookText(a.name).length
    );

    return booksBySpecificName.find(book => {
        const normalizedName = this.normalizeCalendarBookText(book.name);
        return normalizedReference === normalizedName
            || normalizedReference.startsWith(`${normalizedName} `)
            || normalizedReference.startsWith(`${normalizedName}:`);
    }) || null;
},

getCalendarReadings: function() {
    const source = this.readingIndexLoaded && this.readingIndex.length > 0
        ? this.readingIndex
        : this.data;

    return source
        .filter(item => item?.date && item?.reference)
        .map(item => ({
            date: item.date,
            reference: item.reference,
            bookId: item.bookId || null
        }))
        .sort((a, b) => a.date.localeCompare(b.date));
},

getCalendarBookInfo: function(item) {
    if (item.bookId) {
        const book = this.bibleBooks.find(bookItem => bookItem.id === item.bookId);

        if (book) {
            return {
                id: book.id,
                name: book.name
            };
        }
    }

    const bookInfo = this.getBookNameFromReference(item.reference)
        || findBookByReference(item.reference, this.bibleBooks);

    return {
        id: bookInfo?.id || 'otros',
        name: bookInfo?.name || bookInfo?.nombre || 'Otras lecturas'
    };
},

getCalendarBookGroups: function(items = this.getCalendarReadings()) {
    const groups = [];
    const groupMap = new Map();

    items.forEach(item => {
        const bookInfo = this.getCalendarBookInfo(item);
        const bookId = bookInfo.id;
        const bookName = bookInfo.name;

        if (!groupMap.has(bookId)) {
            const group = {
                id: bookId,
                name: bookName,
                items: []
            };

            groupMap.set(bookId, group);
            groups.push(group);
        }

        groupMap.get(bookId).items.push(item);
    });

    return groups.sort((a, b) => {
        const firstDateA = a.items[0]?.date || '';
        const firstDateB = b.items[0]?.date || '';
        return firstDateA.localeCompare(firstDateB);
    });
},

getCalendarBookMeta: function(group, readDateSet, todayStr) {
    const total = group.items.length;
    const completed = group.items.filter(item => readDateSet.has(item.date)).length;
    const firstDate = group.items[0]?.date || '';
    const lastDate = group.items[group.items.length - 1]?.date || '';
    const isCompleted = total > 0 && completed === total;
    const isUpcoming = group.items.every(item => item.date > todayStr);
    const isCurrent = firstDate && lastDate && todayStr >= firstDate && todayStr <= lastDate;
    const hasPastUnread = group.items.some(item => item.date <= todayStr && !readDateSet.has(item.date));
    const stateKey = isCompleted
        ? 'completed'
        : isUpcoming
            ? 'upcoming'
            : isCurrent
                ? 'current'
                : hasPastUnread
                    ? 'pending'
                    : 'pending';
    const stateLabelMap = {
        upcoming: 'Próximo',
        current: 'En curso',
        completed: 'Completado',
        pending: 'Pendiente'
    };

    return {
        total,
        completed,
        firstDate,
        lastDate,
        stateKey,
        stateLabel: stateLabelMap[stateKey],
        hasPastUnread,
        isCompleted,
        isUpcoming,
        isCurrent
    };
},

getActiveCalendarBookId: function(groups, todayStr) {
    const groupForToday = groups.find(group => {
        const firstDate = group.items[0]?.date;
        const lastDate = group.items[group.items.length - 1]?.date;
        return firstDate && lastDate && todayStr >= firstDate && todayStr <= lastDate;
    });

    if (groupForToday) return groupForToday.id;

    const todayDate = new Date(`${todayStr}T12:00:00`);
    const closestGroup = groups.reduce((closest, group) => {
        const closestDate = new Date(`${closest.items[0]?.date || todayStr}T12:00:00`);
        const groupDate = new Date(`${group.items[0]?.date || todayStr}T12:00:00`);

        return Math.abs(groupDate - todayDate) < Math.abs(closestDate - todayDate)
            ? group
            : closest;
    }, groups[0]);

    return closestGroup?.id || '';
},

renderCalendarBookSelector: function(groups, readDateSet, todayStr) {
    const activeBookId = this.getActiveCalendarBookId(groups, todayStr);

    return `
        <nav class="calendar-book-selector" aria-label="Libros del plan">
            ${groups.map(group => {
                const meta = this.getCalendarBookMeta(group, readDateSet, todayStr);
                const isActive = group.id === activeBookId;

                return `
                    <button
                        class="calendar-book-selector-btn ${isActive ? 'is-active' : ''}"
                        type="button"
                        data-action="jump-calendar-book"
                        data-book-id="${this.escapeHtml(group.id)}"
                        aria-current="${isActive ? 'true' : 'false'}">
                        <span>${this.escapeHtml(group.name)}</span>
                        <small>${meta.stateLabel}</small>
                    </button>
                `;
            }).join('')}
        </nav>
    `;
},

getCalendarFilterOptions: function() {
    return [
        { id: 'all', label: 'Todo' },
        { id: 'today', label: 'Hoy' },
        { id: 'pending', label: 'Pend.' },
        { id: 'upcoming', label: 'Próx.' },
        { id: 'read', label: 'Leídas' },
        { id: 'notes', label: 'Reflexión' },
        { id: 'highlights', label: 'Resaltados' }
    ];
},

renderCalendarFilters: function() {
    const activeFilter = this.calendarActiveFilter || 'all';

    return `
        <nav class="calendar-filter-bar" aria-label="Filtrar lecturas del calendario">
            ${this.getCalendarFilterOptions().map(filter => {
                const isActive = filter.id === activeFilter;

                return `
                    <button
                        class="calendar-filter-chip ${isActive ? 'is-active' : ''}"
                        type="button"
                        data-action="set-calendar-filter"
                        data-filter="${this.escapeHtml(filter.id)}"
                        aria-pressed="${isActive ? 'true' : 'false'}">
                        ${this.escapeHtml(filter.label)}
                    </button>
                `;
            }).join('')}
        </nav>
    `;
},

filterCalendarItems: function(items, readDateSet, todayStr) {
    const activeFilter = this.calendarActiveFilter || 'all';

    return items.filter(item => {
        if (activeFilter === 'today') return item.date === todayStr;
        if (activeFilter === 'pending') return item.date <= todayStr && !readDateSet.has(item.date);
        if (activeFilter === 'upcoming') return item.date > todayStr;
        if (activeFilter === 'read') return readDateSet.has(item.date);
        if (activeFilter === 'notes') return this.hasNote(item.date);
        if (activeFilter === 'highlights') return this.hasHighlights(item.date);
        return true;
    });
},

renderCalendarBookSection: function(group, readDateSet, todayStr) {
    const meta = this.getCalendarBookMeta(group, readDateSet, todayStr);
    const total = meta.total;
    const completed = meta.completed;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    const firstDate = meta.firstDate;
    const lastDate = meta.lastDate;
    const isCompleted = meta.isCompleted;
    const isUpcoming = meta.isUpcoming;
    const stateKey = meta.stateKey;
    const firstReading = group.items[0] || null;
    const todayReading = group.items.find(item => item.date === todayStr) || null;
    const nextPendingReading = group.items.find(item => !readDateSet.has(item.date)) || null;
    const latestCompletedReading = [...group.items].reverse().find(item => readDateSet.has(item.date)) || null;
    let actionReading = nextPendingReading || firstReading;
    let actionLabel = 'Continuar pendiente';

    if (isCompleted) {
        actionReading = firstReading;
        actionLabel = 'Repasar libro';
    } else if (todayReading) {
        actionReading = todayReading;
        actionLabel = 'Ir a la lectura de hoy';
    } else if (isUpcoming) {
        actionReading = firstReading;
        actionLabel = 'Ver primera lectura';
    }
    const pendingLabel = nextPendingReading
        ? `${this.formatDateEs(nextPendingReading.date)} · ${nextPendingReading.reference}`
        : 'Todas las lecturas completadas';
    const latestCompletedLabel = latestCompletedReading
        ? `${this.formatDateEs(latestCompletedReading.date)} · ${latestCompletedReading.reference}`
        : 'Aún no hay lecturas completadas';
    const noteCount = group.items.filter(item => this.hasNote(item.date)).length;
    const highlightDayCount = group.items.filter(item => this.hasHighlights(item.date)).length;
    const defaultOpen = stateKey === 'current' || (stateKey === 'pending' && meta.hasPastUnread);
    const isOpen = Object.prototype.hasOwnProperty.call(this.calendarBookOpenState, group.id)
        ? this.calendarBookOpenState[group.id]
        : defaultOpen;
    const rangeLabel = firstDate && lastDate
        ? `${this.formatDateEs(firstDate)} - ${this.formatDateEs(lastDate)}`
        : '';
    const visibleItems = this.filterCalendarItems(group.items, readDateSet, todayStr);

    return `
        <section class="calendar-book-road ${isOpen ? 'is-open' : 'is-collapsed'}" data-calendar-book="${this.escapeHtml(group.id)}" id="calendar-book-${this.escapeHtml(group.id)}">
            <button class="calendar-book-header" type="button" data-action="toggle-calendar-book" data-book-id="${this.escapeHtml(group.id)}" aria-expanded="${isOpen ? 'true' : 'false'}">
                <div>
                    <span class="calendar-book-kicker">Libro</span>
                    <h3>${this.escapeHtml(group.name)}</h3>
                    <p>${this.escapeHtml(rangeLabel)}</p>
                </div>
                <div class="calendar-book-side">
                    <span class="calendar-book-state calendar-book-state-${stateKey}">
                        ${meta.stateLabel}
                    </span>
                    <div class="calendar-book-progress-summary">
                        <strong>${completed}/${total}</strong>
                        <span>${percentage}%</span>
                    </div>
                    <span class="calendar-book-toggle">
                        ${isOpen ? 'Ocultar lecturas' : 'Ver lecturas'}
                    </span>
                </div>
            </button>

            <div class="calendar-book-progress" aria-hidden="true">
                <span style="width: ${percentage}%"></span>
            </div>

            <div class="calendar-book-micro-summary">
                <div class="calendar-book-micro-grid">
                    <div>
                        <span>Próxima pendiente</span>
                        <strong>${this.escapeHtml(pendingLabel)}</strong>
                    </div>
                    <div>
                        <span>Reflexiones</span>
                        <strong>${noteCount}</strong>
                    </div>
                    <div>
                        <span>Días con resaltados</span>
                        <strong>${highlightDayCount}</strong>
                    </div>
                    <div>
                        <span>Última completada</span>
                        <strong>${this.escapeHtml(latestCompletedLabel)}</strong>
                    </div>
                </div>
                ${actionReading ? `
                    <button class="calendar-book-action" type="button" data-nav="reading" data-param="${this.escapeHtml(actionReading.date)}">
                        ${actionLabel}
                    </button>
                ` : ''}
            </div>

            ${isCompleted ? `
                <div class="calendar-book-completion">
                    <div class="calendar-book-completion-header">
                        <span>Libro completado</span>
                        <strong>${this.escapeHtml(group.name)}</strong>
                        <small>${this.escapeHtml(rangeLabel)}</small>
                    </div>
                    <div class="calendar-book-completion-stats">
                        <div>
                            <span>Lecturas completadas</span>
                            <strong>${completed}/${total}</strong>
                        </div>
                        <div>
                            <span>Reflexiones escritas</span>
                            <strong>${noteCount}</strong>
                        </div>
                        <div>
                            <span>Días con resaltados</span>
                            <strong>${highlightDayCount}</strong>
                        </div>
                    </div>
                    <p>Has terminado este recorrido. Vuelve a tus notas y resaltados para repasar lo que meditaste.</p>
                    ${firstReading ? `
                        <button class="calendar-book-completion-action" type="button" data-nav="reading" data-param="${this.escapeHtml(firstReading.date)}">
                            Repasar desde el inicio
                        </button>
                    ` : ''}
                </div>
            ` : ''}

            <div class="calendar-path ${isOpen ? 'is-expanded' : 'is-collapsed'}" ${isOpen ? 'aria-hidden="false"' : 'hidden aria-hidden="true"'}>
                ${visibleItems.length === 0 ? `
                    <div class="calendar-filter-empty">No hay lecturas en este filtro.</div>
                ` : visibleItems.map((item) => {
                    const isRead = readDateSet.has(item.date);
                    const isToday = item.date === todayStr;
                    const readClass = isRead ? 'read' : '';
                    const todayClass = isToday ? 'today' : '';
                    const stepNumber = group.items.indexOf(item) + 1;

                    return `
                        <button class="calendar-day ${readClass} ${todayClass}" type="button" data-nav="reading" data-param="${this.escapeHtml(item.date)}" data-calendar-date="${this.escapeHtml(item.date)}" ${isToday ? 'data-calendar-today="true"' : ''}>
                            ${isToday ? '<span class="today-badge">HOY</span>' : ''}
                            <span class="calendar-step">${stepNumber}</span>
                            <span class="cal-date">${this.escapeHtml(this.formatDateEs(item.date))}</span>
                            <span class="cal-ref">
                                ${this.escapeHtml(item.reference)}
                                <span class="calendar-status-badges">
                                    ${isRead ? '<span class="read-badge" title="Leído">✓</span>' : ''}
                                    ${this.hasNote(item.date) ? '<span class="note-badge" title="Tiene reflexión">📝</span>' : ''}
                                    ${this.hasHighlights(item.date) ? '<span class="highlight-badge" title="Tiene resaltados">✨</span>' : ''}
                                </span>
                            </span>
                            <span class="cal-arrow">Abrir lectura</span>
                        </button>
                    `;
                }).join('')}
            </div>
        </section>
    `;
},

    ...calendarMethods,
    ...communityExperienceMethods,

renderCommunityLoadError: function(error) {
    if (this.currentView !== 'community') return;

    const errorDetails = {
        code: error?.code || this._lastAuthError?.code || 'community/load-failed',
        message: error?.message || this._lastAuthError?.message || 'Error desconocido',
        name: error?.name || this._lastAuthError?.name || 'Error'
    };

    console.error(`[Community] No se pudo completar la carga: ${JSON.stringify(errorDetails)}`);
    const isPrayer = this.communitySection === 'prayer';

    this.$content.innerHTML = `
        <div class="community-container community-premium">
            <section class="community-hero community-hero-compact" aria-labelledby="communityTitle">
                <div class="community-hero-copy">
                    <h2 id="communityTitle">${isPrayer ? 'Comunidad de Oración' : 'Comunidad'}</h2>
                    <p>${isPrayer ? 'Unidos en fe intercediendo unos por otros.' : 'Compartimos lo que recibimos de la Palabra.'}</p>
                </div>
            </section>

            ${this.renderCommunitySectionControls()}
            <button type="button" class="community-live-update" data-action="refresh-community" hidden>Hay nueva actividad. Ver novedades</button>

            <div class="community-empty-state" style="margin-top: 24px;">
                <div class="community-empty-title">${isPrayer ? 'No se pudieron cargar las peticiones de oración' : 'No se pudo cargar Comunidad'}</div>
                <div class="community-empty-text">
                    Revisa tu conexión e inténtalo nuevamente.
                </div>
                <button class="btn-primary" type="button" data-action="${isPrayer ? 'retry-community-prayer' : 'retry-community'}">
                    Reintentar
                </button>
            </div>
        </div>
    `;
},

renderCommunityComposerCardHtml: function(reference = this.getCommunityTodayContext().reference) {
    const identityState = this.getCommunityIdentityInitialState();
    const userDisplayName = identityState?.displayName;
    const avatarUri = (typeof AvatarGenerator !== 'undefined' && userDisplayName)
        ? AvatarGenerator.generate(this.currentUser?.uid || 'user', userDisplayName, {
            avatarId: identityState?.avatarId,
            colorId: identityState?.colorId
        })
        : '';
    const todayContext = this.getCommunityTodayContext();
    const dailyQuestion = todayContext.dailyQuestion || null;

    return `
            <div class="community-composer-card" role="region" aria-label="Compartir en Comunidad">
                <div class="community-composer-layout">
                    ${userDisplayName ? `
                        <div class="community-composer-identity">
                            <span class="community-composer-identity-avatar" style="background-image: url('${avatarUri}');" aria-hidden="true"></span>
                            <span class="community-composer-identity-name">${this.escapeHtml(userDisplayName)}</span>
                        </div>
                    ` : ''}

                    <div class="community-composer-main-invite">
                        <div class="community-composer-question">¿Qué escuchaste de Su Voz hoy?</div>
                        <div class="community-composer-bottom-row">
                            <div class="community-composer-subtitle">Comparte con la comunidad lo que Dios te habló por medio de su Palabra.</div>
                            <button class="community-composer-btn" type="button" data-action="share-community-reflection" aria-label="Compartir">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="composer-btn-pencil-icon" aria-hidden="true">
                                    <path d="M12 20h9"/>
                                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                                </svg>
                                <span>Compartir</span>
                            </button>
                        </div>
                    </div>

                    ${dailyQuestion ? `
                        <div class="community-composer-secondary-question-card">
                            <div class="daily-question-badge">
                                <span class="daily-question-badge-label">Pregunta del día</span>
                            </div>
                            <div class="daily-question-context-text">${this.escapeHtml(dailyQuestion)}</div>
                            <div class="community-composer-secondary-actions">
                                <button class="community-composer-secondary-btn" type="button" data-action="respond-daily-question" data-date="${this.escapeHtml(todayContext.readingDate)}" data-reference="${this.escapeHtml(todayContext.reference)}" aria-label="Responder la pregunta">
                                    ${this.renderCommunityIcon('meditation')}
                                    <span>Responder la pregunta</span>
                                </button>
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
    `;
},

renderCommunityFormCardHtml: function(options = {}) {
    const todayContext = this.getCommunityTodayContext();
    const todayReference = todayContext.reference;
    const communityDraftState = this.ensureCommunityDraftContext(this.loadCommunityDraftState());
    const communityDraft = communityDraftState.text || '';
    const hasCommunityDraft = this.hasCommunityDraftContent(communityDraftState);
    const showCommunityDraftRestored = options.showRestoredNotice === true
        || (this.communityDraftRestoredNoticePending && hasCommunityDraft);
    const draftContextOutdated = this.isCommunityDraftContextOutdated(communityDraftState, todayContext);
    const draftReadingDate = communityDraftState.readingDate || todayContext.readingDate;
    const draftMetadata = this.getReadingMetadataByDate(draftReadingDate);
    const dailyQuestion = draftMetadata?.dailyQuestion || null;
    const isDailyQuestionIntent = (dailyQuestion && communityDraftState.intent === 'dailyQuestionResponse');

    const formTitle = isDailyQuestionIntent
        ? 'Tu respuesta a la Pregunta del día'
        : 'Comparte lo que Dios te habló';

    const placeholderText = isDailyQuestionIntent
        ? 'Escribe tu respuesta…'
        : 'Escribe aquí…';

    return `
                <div class="community-form-card" role="region" aria-label="${this.escapeHtml(formTitle)}">
                    <div class="community-passage-context">
                        <span class="community-passage-label">${draftContextOutdated ? 'Borrador iniciado con la lectura:' : 'Lectura de hoy:'}</span>
                        <strong class="community-passage-ref">${this.escapeHtml(communityDraftState.reference || todayReference)}</strong>
                        ${draftContextOutdated ? `
                            <button
                                class="community-update-context"
                                type="button"
                                data-action="update-community-draft-context"
                            >
                                Usar lectura de hoy: ${this.escapeHtml(todayReference)}
                            </button>
                        ` : ''}
                    </div>

                    ${isDailyQuestionIntent ? `
                        <div class="community-composer-daily-question-context">
                            <div class="daily-question-badge">
                                <span class="daily-question-badge-label">Pregunta del día</span>
                            </div>
                            <div class="daily-question-context-text">${this.escapeHtml(dailyQuestion)}</div>
                        </div>
                    ` : ''}

                    <div class="community-form-title">${formTitle}</div>

                    <div class="community-editor-wrapper">
                        <div class="rich-editor-toolbar" role="toolbar" aria-label="Herramientas de formato">
                            <button type="button" class="rich-toolbar-btn" data-format="bold" aria-label="Negrita" title="Negrita (<b>)"><b>B</b></button>
                            <button type="button" class="rich-toolbar-btn" data-format="italic" aria-label="Cursiva" title="Cursiva (<i>)"><i>I</i></button>
                            <button type="button" class="rich-toolbar-btn" data-format="underline" aria-label="Subrayado" title="Subrayado (<u>)"><u>U</u></button>
                            <button type="button" class="rich-toolbar-btn" data-format="blockquote" aria-label="Cita bíblica" title="Cita bíblica">❝</button>
                            <button type="button" class="rich-toolbar-btn" data-format="verse" aria-label="Versículo del día" title="Insertar versículo del día">📖</button>
                        </div>

                        <div
                            class="community-textarea community-editor-content"
                            id="community-reflection"
                            contenteditable="true"
                            role="textbox"
                            aria-multiline="true"
                            aria-label="${this.escapeHtml(formTitle)}"
                            data-placeholder="${placeholderText}"
                        >${communityDraft ? Sanitizer.sanitizeText(communityDraft) : ''}</div>

                        <div class="community-editor-meta">
                            <div class="community-char-counter" id="community-char-counter">${(communityDraft || '').replace(/<[^>]*>/g, '').length} / 1200</div>
                            ${showCommunityDraftRestored ? '<div class="community-draft-restored" role="status">Se restauró tu borrador anterior.</div>' : ''}
                        </div>
                    </div>

                    <div class="community-form-identity-section">
                        <div class="community-form-group community-check-group">
                            <label class="community-check-label" for="community-anonymous">
                                <input
                                    type="checkbox"
                                    id="community-anonymous"
                                    ${communityDraftState.isAnonymous ? 'checked' : ''}
                                >
                                <span class="community-toggle-switch" aria-hidden="true">
                                    <span class="community-toggle-knob"></span>
                                </span>
                                <span class="community-check-text">Publicar de forma anónima</span>
                            </label>
                        </div>

                        <div class="community-form-group community-name-group ${communityDraftState.isAnonymous ? 'is-hidden' : ''}">
                            <label class="community-label" for="community-name">Publicar como</label>
                            <input
                                type="text"
                                class="community-input"
                                id="community-name"
                                placeholder="${communityDraftState.isAnonymous ? 'Se publicará como Anónimo' : 'Escribe tu nombre'}"
                                value="${this.escapeHtml(communityDraftState.name)}"
                                ${communityDraftState.isAnonymous ? 'disabled' : ''}
                            >
                        </div>
                    </div>

                    <div class="community-form-actions">
                        ${hasCommunityDraft ? `
                            <button class="community-discard-draft" type="button" data-action="discard-community-draft">
                                Descartar borrador
                            </button>
                        ` : ''}
                        <button class="btn-secondary community-cancel-btn" type="button" data-action="cancel-community-form">
                            Cerrar
                        </button>
                        <button class="btn-primary community-submit-btn" type="button" data-action="publish-community-reflection">
                            Publicar en Comunidad
                        </button>
                    </div>
                </div>
    `;
},

setCommunityShareButtonState: function(isOpen = this.communityFormOpen) {
    return Boolean(isOpen);
},

renderCommunityComposerLocally: function() {
    if (this.currentView !== 'community' || !this.$content) return false;

    const container = this.$content.querySelector('.community-container');
    if (!container) return false;

    const todayReference = this.getCommunityTodayContext().reference;
    const existingComposer = container.querySelector('.community-composer-card');
    const existingForm = container.querySelector('.community-form-card');

    this.setCommunityShareButtonState(this.communityFormOpen);

    if (this.communityFormOpen) {
        const formHtml = this.renderCommunityFormCardHtml();

        if (existingForm) {
            existingForm.outerHTML = formHtml;
        } else if (existingComposer) {
            existingComposer.outerHTML = formHtml;
        } else {
            const anchor = container.querySelector('.community-guidelines-popover')
                || container.querySelector('.community-hero');
            anchor?.insertAdjacentHTML('afterend', formHtml);
        }

        if (this.communityDraftRestoredNoticePending && this.hasCommunityDraftContent()) {
            this.armCommunityDraftRestoredNoticeDismissal();
        }
    } else {
        const composerHtml = this.renderCommunityComposerCardHtml(todayReference);

        if (existingComposer) {
            existingComposer.outerHTML = composerHtml;
        } else if (existingForm) {
            existingForm.outerHTML = composerHtml;
        } else {
            const anchor = container.querySelector('.community-guidelines-popover')
                || container.querySelector('.community-hero');
            anchor?.insertAdjacentHTML('afterend', composerHtml);
        }
    }

    return true;
},

   renderCommunity: async function(options = {}) {
    const renderId = this._communityRenderId = (this._communityRenderId || 0) + 1;
    this.communitySection = options.section || this.communitySection || 'reflections';
    const prayerTargetId = /^[A-Za-z0-9_-]{1,128}$/.test(options.prayerTargetId || '') ? options.prayerTargetId : null;
    let prayerTarget = null;
    let prayerTargetNotice = '';
    const focusedControl = document.activeElement?.closest?.('.community-section-btn, .community-tab-btn, .community-discovery-chip');
    const focusData = focusedControl ? { ...focusedControl.dataset } : null;
    const todayContext = this.getCommunityTodayContext();
    const todayStr = todayContext.readingDate;
    const todayReference = todayContext.reference;
    const activeFilter = this.getCommunityDiscoveryFilter();
    const showSkeleton = options.showSkeleton !== false;
    const viewportAnchor = options.preserveAnchor
        ? this.captureCommunityViewportAnchor()
        : null;
    const targetPostId = options.targetPostId || this.communityTargetPostId || null;
    const targetReplyId = options.targetReplyId || this.communityTargetReplyId || null;
    let targetPost = null;
    
    // Mostrar skeleton loading mientras carga
    if (showSkeleton) {
        this.$content.innerHTML = `
            <div class="community-container community-premium">
                <div class="skeleton-loading">
                    <div class="skeleton-header"></div>
                    <div class="skeleton-card"></div>
                    <div class="skeleton-card"></div>
                    <div class="skeleton-card"></div>
                </div>
            </div>
        `;
    }

    let posts = [];
    let reactionSummary = {};
    let repliesSummary = {};
    let prayers = [];
    let testimonies = [];
    let discoveryResult = null;
    let loadingCompleted = false;

    try {
        const user = await this.initAuth();

        if (!user?.uid) {
            const authMessage = this._lastAuthError
                ? `${this._lastAuthError.code}: ${this._lastAuthError.message}`
                : 'No se pudo identificar al usuario de Comunidad';
            throw new Error(authMessage);
        }

        const communityTimeout = 25000;

        if (this.communitySection !== 'prayer') await this.withTimeout(
            this.ensureCommunityCutoff(),
            communityTimeout,
            'No se pudo obtener la hora de referencia de Comunidad'
        );

        if (this.communitySection !== 'prayer' && targetPostId && options.skipTargetLookup !== true) {
            targetPost = await this.withTimeout(
                this.prepareCommunityTargetPost(targetPostId),
                communityTimeout,
                'No se pudo localizar la publicación de Comunidad'
            );
        }

        if (this.communitySection !== 'prayer') {
        discoveryResult = await this.withTimeout(
            this.getCommunityDiscoveryPosts({
                filter: activeFilter,
                forceRefresh: options.forceRefresh === true,
                mode: this.communityMode
            }),
            communityTimeout,
            'La consulta de Comunidad tardó demasiado'
        );
        posts = discoveryResult?.posts || [];
        const discoveryState = this.getCommunityDiscoveryState(activeFilter);
        this.communityHasMorePosts = discoveryState?.hasMore === true;
        this.communityLoadingMore = discoveryState?.loading === true;

        if (this.communityPassageFilter) {
            const ecosPosts = await this.getCommunityEcosPosts(this.communityPassageFilter);
            if (ecosPosts && ecosPosts.length > 0) {
                const postsMap = new Map();
                posts.forEach(p => postsMap.set(p.id, p));
                ecosPosts.forEach(p => postsMap.set(p.id, p));
                posts = Array.from(postsMap.values());
            }
        }

        if (targetPost && !posts.some(post => post.id === targetPost.id)) {
            posts = this.sortCommunityPostsByActivity([targetPost, ...posts]);
            const state = this.getCommunityFeedState();
            state.posts = posts;
            this.syncCommunityLegacyState();
        }

        [reactionSummary, repliesSummary] = await this.withTimeout(
            Promise.all([
                this.getCommunityReactionSummary(posts),
                this.getRepliesSummary(posts)
            ]),
            communityTimeout,
            'La información de Comunidad tardó demasiado'
        );

        const authorUids = posts
            .filter(post => this.isCommunityLegacyIdentityItem(post))
            .map(post => post.ownerUid)
            .concat(
                Object.values(repliesSummary)
                    .flat()
                    .filter(reply => this.isCommunityLegacyIdentityItem(reply))
                    .map(reply => reply.ownerUid)
            );
        await this.getUserProfilesBatch(authorUids);
        await this.loadCommunityOwnershipForItems(posts, repliesSummary);
        }
        await this.loadCurrentCommunityIdentityProfile();
        if (this.currentView !== 'community' || renderId !== this._communityRenderId) return false;

        if (this.communitySection === 'prayer') {
            try {
                if (prayerTargetId) {
                    prayerTarget = await this.loadCommunityPrayerTarget(prayerTargetId);
                    if (prayerTarget) this.prayerTabFilter = prayerTarget.status === 'answered' ? 'testimonies' : 'all';
                    else prayerTargetNotice = 'Esta petición ya no está disponible.';
                }
                if (this.prayerTabFilter === 'testimonies') {
                    testimonies = await this.getCommunityPrayerTestimoniesCached({ forceRefresh: options.forceRefresh === true });
                    if (prayerTarget && !testimonies.some(item => item.id === prayerTarget.id)) testimonies = [prayerTarget, ...testimonies];
                    await this.loadCommunityPrayerOwnership(testimonies);
                } else {
                    prayers = ['my-prayers', 'following'].includes(this.prayerTabFilter)
                        ? await this.loadPersonalPrayerRequests(this.prayerTabFilter, { forceRefresh: options.forceRefresh === true })
                        : await this.getCommunityPrayerPostsCached({ forceRefresh: options.forceRefresh === true });
                    if (prayerTarget && !prayers.some(item => item.id === prayerTarget.id)) prayers = [prayerTarget, ...prayers];
                    await this.loadCommunityPrayerOwnership(prayers);
                    await this.loadCommunityPrayerCommitments(prayers);
                }
            } catch(pErr) {
                if (prayerTargetId) prayerTargetNotice = 'No se pudo cargar esta petición. Revisa tu conexión e inténtalo nuevamente.';
                console.error('[CommunityPrayer] Error cargando peticiones/testimonios:', pErr);
            }
        }

        try { await this.moderation?.refresh({ post: posts, reply: Object.values(repliesSummary).flat(), prayer: [...prayers, ...testimonies] }); }
        catch (error) { console.warn('[Community] Seguridad no disponible:', error.code || error.message); }
        const visible = (item, type) => item.moderationStatus !== 'hidden' && (!this.moderation || this.moderation.isVisible(item, type));
        posts = posts.filter(item => visible(item, 'post'));
        prayers = prayers.filter(item => visible(item, 'prayer'));
        testimonies = testimonies.filter(item => visible(item, 'prayer'));
        if (prayerTarget && ![...prayers, ...testimonies].some(item => item.id === prayerTarget.id)) prayerTargetNotice = 'Esta petición no está disponible.';
        repliesSummary = Object.fromEntries(Object.entries(repliesSummary).map(([id, replies]) => [id, replies.filter(item => visible(item, 'reply'))]));

        loadingCompleted = true;
    } catch (error) {
        if (renderId !== this._communityRenderId || this.currentView !== 'community') return false;
        if (options.preserveOnError) {
            console.warn('[Community] La actualización posterior se retrasó; se conserva la vista actual.', error);
            if (this.currentView === 'community') {
                this.showToast('No se pudo actualizar Comunidad. Revisa tu conexión e inténtalo nuevamente.');
            }
            return;
        }

        this.renderCommunityLoadError(error);
        return;
    } finally {
        if (renderId === this._communityRenderId && !loadingCompleted && !options.preserveOnError) {
            this.getCommunityFeedState().loaded = false;
            this.syncCommunityLegacyState();
        }
    }

if (this.currentView !== 'community' || renderId !== this._communityRenderId) return false;

try {
    const communityDraftState = this.ensureCommunityDraftContext(this.loadCommunityDraftState());
    const hasCommunityDraft = this.hasCommunityDraftContent(communityDraftState);
    const showCommunityDraftRestored =
        this.communityDraftRestoredNoticePending && hasCommunityDraft;
    const communityGuidelinesOpen = this.communityGuidelinesOpen === true;
    const currentUserProfile = this.communityIdentityProfile || (this.currentUser?.uid ? this.userProfilesCache?.[this.currentUser.uid] : null);
    const userDisplayName = currentUserProfile?.displayName?.trim()
        || this.currentUser?.displayName?.trim()
        || 'Hermano(a)';
    const todayReadingDateLabel = todayContext.dateLabel || this.formatCommunityReadingDateLabel(todayStr);
    const todayReadingContextLabel = todayContext.contextLabel || 'Lectura de hoy';
    const todayReadingAriaLabel = `${todayContext.isToday ? 'Abrir lectura de hoy' : 'Abrir lectura'}: ${todayReference}`;
    const heroAvatarUri = typeof AvatarGenerator !== 'undefined'
        ? AvatarGenerator.generate(this.currentUser?.uid || 'user', userDisplayName || 'Usuario', {
            avatarId: currentUserProfile?.avatarId,
            avatarType: currentUserProfile?.avatarType,
            avatarValue: currentUserProfile?.avatarValue || currentUserProfile?.avatarIcon,
            avatarIcon: currentUserProfile?.avatarIcon,
            colorId: currentUserProfile?.colorId,
            avatarColor: currentUserProfile?.avatarColor
        })
        : '';

    // Renderizar el contenido
    this.$content.innerHTML = `
        <div class="community-container community-premium">
            <section class="community-hero community-hero-compact" aria-labelledby="communityTitle">
                <div class="community-hero-copy">
                    <h2 id="communityTitle">Comunidad</h2>
                    <p>${this.communitySection === 'prayer' ? 'Peticiones que acompañamos en fe.' : 'Lo que la Palabra despierta en nosotros.'}</p>
                </div>
                <div class="community-hero-actions" aria-label="Acciones de Comunidad">
                    <button
                        class="community-identity-chip"
                        type="button"
                        data-action="open-community-identity"
                        aria-label="Editar mi Distintivo"
                        title="Editar mi Distintivo"
                    >
                        <span
                            class="community-identity-chip-avatar"
                            aria-hidden="true"
                            style="background-image: url('${heroAvatarUri}');"
                        ></span>
                        <span class="community-identity-chip-label">${this.escapeHtml(userDisplayName)}</span>
                    </button>
                    <div id="community-notification-slot">${this.notificationCenter?.renderBellHtml() || ''}</div>
                    <button
                        class="community-rules-btn"
                        type="button"
                        data-action="toggle-community-guidelines"
                        aria-label="${communityGuidelinesOpen ? 'Cerrar normas de Comunidad' : 'Abrir normas de Comunidad'}"
                        aria-expanded="${communityGuidelinesOpen ? 'true' : 'false'}"
                    >
                        ${readingIcon('shield')}<span>Normas</span>
                    </button>
                    <button class="community-rules-btn" type="button" data-action="show-blocked-authors">Autores bloqueados</button>
                    ${this.moderation?.isModerator ? '<button class="community-rules-btn" type="button" data-action="show-moderation-queue">Moderación</button>' : ''}
                </div>
            </section>

            ${this.renderCommunitySectionControls()}
            <button type="button" class="community-live-update" data-action="refresh-community" hidden>Hay nueva actividad. Ver novedades</button>

            ${communityGuidelinesOpen ? `
                <section class="community-guidelines-popover" role="note" aria-label="Normas de la comunidad">
                    <button class="community-guidelines-close" type="button" data-action="toggle-community-guidelines" aria-label="Cerrar normas">×</button>
                    <strong>Antes de compartir</strong>
                    <p>
                        Comparte con respeto, claridad y sencillez. Evita discusiones, ataques personales,
                        lenguaje ofensivo o contenido ajeno al propósito de esta comunidad.
                    </p>
                    <p>Lo que publiques aquí podrá ser visible para otros usuarios y moderado por la aplicación.</p>
                </section>
            ` : ''}

            ${this.communitySection === 'prayer' ? `
                ${prayerTargetNotice ? `<p class="community-target-notice" role="status">${this.escapeHtml(prayerTargetNotice)}</p>` : ''}
                ${this.prayerFormOpen
                    ? this.renderCommunityPrayerFormCardHtml()
                    : this.renderCommunityPrayerComposerCardHtml()}

                <div class="community-prayer-notification-status">${readingIcon('bell')}<span>${this.settings.notificationsEnabled ? 'Preferencia de avisos activada' : 'Avisos de Comunidad desactivados'}</span><button type="button" data-nav="settings">Configurar</button></div>
                <div class="community-tab-bar" role="group" aria-label="Filtrar oraciones">
                    ${[{ id: 'all', label: 'Peticiones' }, { id: 'my-prayers', label: 'Mis peticiones' }, { id: 'following', label: 'Orando' }, { id: 'testimonies', label: 'Testimonios' }].map(tab => `<button type="button" class="community-tab-btn ${(this.prayerTabFilter || 'all') === tab.id ? 'is-active' : ''}" data-action="set-prayer-tab" data-tab="${tab.id}" aria-pressed="${(this.prayerTabFilter || 'all') === tab.id}">${tab.label}</button>`).join('')}
                </div>

                <div class="community-feed community-prayer-feed">
                    ${(() => {
                        const prayerState = ['my-prayers', 'following'].includes(this.prayerTabFilter) ? this.getPersonalPrayerState() : this.getCommunityPrayerState();
                        const testimonyState = this.getCommunityPrayerTestimonyState();

                        if (this.prayerTabFilter === 'testimonies') {
                            if (testimonyState.error && !testimonies.length) {
                                return `
                                    <div class="community-empty-state" style="text-align: center; padding: 36px 16px;">
                                        <div style="font-size: 2.2rem; margin-bottom: 8px;">✨</div>
                                        <p style="margin: 0; font-weight: 600; color: var(--text-main);">No se pudieron cargar los testimonios</p>
                                        <p style="font-size: 0.85rem; margin-top: 4px; color: var(--text-muted);">Revisa tu conexión a internet e inténtalo nuevamente.</p>
                                        <button class="btn-primary" type="button" data-action="retry-community-prayer" style="margin-top: 16px;">
                                            Reintentar
                                        </button>
                                    </div>
                                `;
                            }

                            if (!testimonies.length) {
                                return `
                                    <div class="community-empty-state" style="text-align: center; padding: 36px 16px; color: var(--text-muted);">
                                        <div style="font-size: 2.2rem; margin-bottom: 8px;">✨</div>
                                        <p style="margin: 0; font-weight: 600; color: var(--text-main);">Aún no hay testimonios</p>
                                        <p style="font-size: 0.85rem; margin-top: 4px;">Cuando una petición sea marcada como respondida, podrá aparecer aquí.</p>
                                    </div>
                                `;
                            }

                            const testimonyCardsHtml = testimonies.map(p => this.renderCommunityPrayerTestimonyCardHtml(p)).join('');
                            const showLoadMore = testimonyState.hasMore === true;

                            return testimonyCardsHtml + (showLoadMore ? `
                                <div class="community-load-more-container" style="text-align: center; margin: 20px 0 10px 0;">
                                    <button class="btn-secondary community-load-more-btn" type="button" data-action="load-more-community-testimonies" style="min-height: 44px; padding: 10px 20px; font-weight: 600;">
                                        ${testimonyState.loading ? 'Cargando más testimonios…' : 'Cargar más testimonios'}
                                    </button>
                                </div>
                            ` : '');
                        }

                        let visiblePrayers = prayers;
                        if (this.prayerTabFilter === 'my-prayers') {
                            visiblePrayers = prayers.filter(p => this.prayerOwnershipMap && this.prayerOwnershipMap[p.id] === true);
                        }

                        if (prayerState.error && !visiblePrayers.length) {
                            return `
                                <div class="community-empty-state" style="text-align: center; padding: 36px 16px;">
                                    <div style="font-size: 2.2rem; margin-bottom: 8px;">🙏</div>
                                    <p style="margin: 0; font-weight: 600; color: var(--text-main);">No se pudieron cargar las peticiones de oración</p>
                                    <p style="font-size: 0.85rem; margin-top: 4px; color: var(--text-muted);">Revisa tu conexión a internet e inténtalo nuevamente.</p>
                                    <button class="btn-primary" type="button" data-action="retry-community-prayer" style="margin-top: 16px;">
                                        Reintentar
                                    </button>
                                </div>
                            `;
                        }

                        if (!visiblePrayers.length) {
                            if (['my-prayers', 'following'].includes(this.prayerTabFilter)) {
                                return `
                                    <div class="community-empty-state" style="text-align: center; padding: 36px 16px; color: var(--text-muted);">
                                        <div style="font-size: 2.2rem; margin-bottom: 8px;">🙏</div>
                                        <p style="margin: 0; font-weight: 600; color: var(--text-main);">${this.prayerTabFilter === 'following' ? 'Todavía no acompañas ninguna petición' : 'No tienes peticiones de oración registradas'}</p>
                                        ${prayerState.hasMore ? '<button type="button" class="community-load-more-btn" data-action="load-more-community-prayers">Buscar más peticiones</button>' : ''}
                                    </div>
                                `;
                            } else {
                                return `
                                    <div class="community-empty-state">
                                        <div class="community-empty-icon" aria-hidden="true">🙏</div>
                                        <div class="community-empty-title">Aún no hay peticiones de oración</div>
                                        <div class="community-empty-text">
                                            Puedes compartir una petición para que la comunidad te acompañe en oración.
                                        </div>
                                        <button class="btn-primary" type="button" data-action="open-community-prayer-form" style="margin-top: 16px;">
                                            Pedir oración
                                        </button>
                                    </div>
                                `;
                            }
                        }

                        const prayerCardsHtml = visiblePrayers.map(p => this.renderCommunityPrayerCardHtml(p)).join('');
                        const state = prayerState;
                        const showLoadMore = state.hasMore === true;

                        return prayerCardsHtml + (showLoadMore ? `
                            <div class="community-load-more-container" style="text-align: center; margin: 20px 0 10px 0;">
                                <button class="btn-secondary community-load-more-btn" type="button" data-action="load-more-community-prayers" style="min-height: 44px; padding: 10px 20px; font-weight: 600;">
                                    ${state.loading ? 'Cargando más peticiones…' : 'Cargar más peticiones'}
                                </button>
                            </div>
                        ` : '');
                    })()}
                </div>
            ` : `
                <button
                    class="community-reading-context"
                    type="button"
                    data-nav="reading"
                    data-param="${this.escapeHtml(todayStr)}"
                    aria-label="${this.escapeHtml(todayReadingAriaLabel)}"
                    title="Ver lectura"
                >
                    <span class="community-reading-context-label">${this.escapeHtml(todayReadingContextLabel)}</span>
                    <strong class="community-reading-context-reference">${this.escapeHtml(todayReference)}</strong>
                    <span class="community-reading-context-date">${this.escapeHtml(todayReadingDateLabel)}</span>
                </button>

                ${this.communityFormOpen
                    ? this.renderCommunityFormCardHtml({ showRestoredNotice: showCommunityDraftRestored })
                    : this.renderCommunityComposerCardHtml(todayReference)}

                <div class="community-discovery-bar" role="group" aria-label="Filtro temporal de reflexiones">
                    <button
                        type="button"
                        class="community-discovery-chip ${activeFilter === 'today' ? 'is-active' : ''}"
                        data-action="set-discovery-filter"
                        data-filter="today"
                        aria-pressed="${activeFilter === 'today'}"
                    >
                        Hoy
                    </button>
                    <button
                        type="button"
                        class="community-discovery-chip ${activeFilter === 'yesterday' ? 'is-active' : ''}"
                        data-action="set-discovery-filter"
                        data-filter="yesterday"
                        aria-pressed="${activeFilter === 'yesterday'}"
                    >
                        Ayer
                    </button>
                    <button
                        type="button"
                        class="community-discovery-chip ${activeFilter === 'week' ? 'is-active' : ''}"
                        data-action="set-discovery-filter"
                        data-filter="week"
                        aria-pressed="${activeFilter === 'week'}"
                    >
                        Esta semana
                    </button>
                    <button
                        type="button"
                        class="community-discovery-chip ${activeFilter === 'all' ? 'is-active' : ''}"
                        data-action="set-discovery-filter"
                        data-filter="all"
                        aria-pressed="${activeFilter === 'all'}"
                    >
                        Todos
                    </button>
                </div>

                <div class="community-feed-heading">
                    <div>
                        <h3>${this.communityMode === 'history' ? 'Publicaciones anteriores' : 'Ecos de su voz'}</h3>
                    </div>
                    <button
                        class="community-history-toggle"
                        type="button"
                        data-action="toggle-community-history"
                    >
                        ${this.communityMode === 'history' ? 'Volver a recientes' : 'Ver publicaciones anteriores'}
                    </button>
                </div>

                ${this.communityPassageFilter ? `
                    <div class="community-passage-filter-banner" role="status" aria-live="polite">
                        <div class="community-passage-filter-info">
                            <span class="community-passage-filter-label">Filtrado por lectura:</span>
                            <strong class="community-passage-filter-title">${this.escapeHtml(this.communityPassageFilter.reference || this.communityPassageFilter.label)}</strong>
                        </div>
                        <button class="community-passage-filter-clear" type="button" data-action="clear-community-passage-filter" aria-label="Ver todas las reflexiones">
                            ✕ Ver todas
                        </button>
                    </div>
                ` : ''}

                <div class="community-tab-bar" role="group" aria-label="Reflexiones que quieres consultar">
                    <button type="button" class="community-tab-btn ${(!this.communityPassageFilter && (!this.communityTabFilter || this.communityTabFilter === 'all')) ? 'is-active' : ''}" data-action="set-community-tab" data-tab="all" aria-pressed="${!this.communityPassageFilter && (!this.communityTabFilter || this.communityTabFilter === 'all')}">Todas</button>
                    <button type="button" class="community-tab-btn ${(!this.communityPassageFilter && this.communityTabFilter === 'my-posts') ? 'is-active' : ''}" data-action="set-community-tab" data-tab="my-posts" aria-pressed="${!this.communityPassageFilter && this.communityTabFilter === 'my-posts'}">Mis reflexiones</button>
                    <button type="button" class="community-tab-btn ${(!this.communityPassageFilter && this.communityTabFilter === 'favorites') ? 'is-active' : ''}" data-action="set-community-tab" data-tab="favorites" aria-pressed="${!this.communityPassageFilter && this.communityTabFilter === 'favorites'}">Favoritos</button>
                </div>

                <div class="community-feed">
                    ${(() => {
                        let visiblePosts = posts;
                        if (this.communityPassageFilter) {
                            const filterDate = this.communityPassageFilter.date;
                            const filterRef = this.communityPassageFilter.reference;

                            visiblePosts = posts.filter(p => {
                                if (filterDate && p.date === filterDate) return true;
                                if (filterRef && p.reference === filterRef) return true;
                                if (filterRef && p.reference && this.passagesOverlap(filterRef, p.reference)) return true;
                                return false;
                            });
                        } else if (this.communityTabFilter === 'my-posts' && this.currentUser?.uid) {
                            visiblePosts = posts.filter(p => this.isCommunityOwnPost(p));
                        } else if (this.communityTabFilter === 'favorites') {
                            visiblePosts = posts.filter(p => this.isPostFavorite(p.id));
                        }

                        if (!visiblePosts.length) {
                            if (discoveryResult?.offline) {
                                return `
                                    <div class="community-empty-state" style="text-align: center; padding: 36px 16px;">
                                        <div style="font-size: 2.2rem; margin-bottom: 8px;">📡</div>
                                        <p style="margin: 0; font-weight: 600; color: var(--text-main);">Sin conexión a internet</p>
                                        <p style="font-size: 0.85rem; margin-top: 4px; color: var(--text-muted);">No hay contenido disponible sin conexión para este período.</p>
                                        <button class="btn-primary" type="button" data-action="retry-community-discovery" style="margin-top: 16px;">
                                            Reintentar
                                        </button>
                                    </div>
                                `;
                            } else if (discoveryResult?.success === false) {
                                return `
                                    <div class="community-empty-state" style="text-align: center; padding: 36px 16px;">
                                        <div style="font-size: 2.2rem; margin-bottom: 8px;">⚠️</div>
                                        <p style="margin: 0; font-weight: 600; color: var(--text-main);">No pudimos cargar esta parte de Comunidad</p>
                                        <p style="font-size: 0.85rem; margin-top: 4px; color: var(--text-muted);">${this.escapeHtml(discoveryResult?.message || 'Ocurrió un error al consultar la información.')}</p>
                                        <button class="btn-primary" type="button" data-action="retry-community-discovery" style="margin-top: 16px;">
                                            Reintentar
                                        </button>
                                    </div>
                                `;
                            } else if (this.communityPassageFilter) {
                                return `
                                    <div class="community-empty-state" style="text-align: center; padding: 36px 16px; color: var(--text-muted);">
                                        <div class="community-ecos-empty-icon" aria-hidden="true" style="margin-bottom: 12px; opacity: 0.7;">
                                            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--community-gold-dark, #98631F)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                                                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                                                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                                                <line x1="8" y1="7" x2="16" y2="7"/>
                                                <line x1="8" y1="11" x2="14" y2="11"/>
                                            </svg>
                                        </div>
                                        <p style="margin: 0; font-weight: 600; color: var(--text-main);">Aún no se han compartido reflexiones sobre esta lectura</p>
                                        <p style="font-size: 0.85rem; margin-top: 4px;">Sé la primera persona en compartir lo que Dios te mostró.</p>
                                    </div>
                                `;
                            } else if (this.communityTabFilter === 'favorites') {
                                return `
                                    <div class="community-empty-state" style="text-align: center; padding: 36px 16px; color: var(--text-muted);">
                                        <div style="font-size: 2.2rem; margin-bottom: 8px;">⭐</div>
                                        <p style="margin: 0; font-weight: 600; color: var(--text-main);">No tienes reflexiones marcadas como favoritas</p>
                                        <p style="font-size: 0.85rem; margin-top: 4px;">Presiona <strong style="color: var(--text-main);">⋮</strong> en cualquier publicación y elige <em>"⭐ Marcar favorito"</em>.</p>
                                    </div>
                                `;
                            } else if (this.communityTabFilter === 'my-posts') {
                                return `
                                    <div class="community-empty-state" style="text-align: center; padding: 36px 16px; color: var(--text-muted);">
                                        <div style="font-size: 2.2rem; margin-bottom: 8px;">✍️</div>
                                        <p style="margin: 0; font-weight: 600; color: var(--text-main);">Aún no has compartido publicaciones</p>
                                        <p style="font-size: 0.85rem; margin-top: 4px;">¡Comparte con sencillez lo que Dios te mostró hoy!</p>
                                    </div>
                                `;
                            } else {
                                if (activeFilter === 'today') {
                                    return `
                                        <div class="community-empty-state" style="text-align: center; padding: 36px 16px; color: var(--text-muted);">
                                            <div style="font-size: 2.2rem; margin-bottom: 8px;">🌱</div>
                                            <p style="margin: 0; font-weight: 600; color: var(--text-main);">Aún no hay publicaciones hoy</p>
                                            <p style="font-size: 0.85rem; margin-top: 4px;">Sé la primera persona en compartir lo que Dios te mostró hoy.</p>
                                        </div>
                                    `;
                                } else if (activeFilter === 'yesterday') {
                                    return `
                                        <div class="community-empty-state" style="text-align: center; padding: 36px 16px; color: var(--text-muted);">
                                            <div style="font-size: 2.2rem; margin-bottom: 8px;">🌅</div>
                                            <p style="margin: 0; font-weight: 600; color: var(--text-main);">No hay publicaciones de ayer</p>
                                            <p style="font-size: 0.85rem; margin-top: 4px;">Explora las reflexiones de hoy o de esta semana.</p>
                                        </div>
                                    `;
                                } else if (activeFilter === 'week') {
                                    return `
                                        <div class="community-empty-state" style="text-align: center; padding: 36px 16px; color: var(--text-muted);">
                                            <div style="font-size: 2.2rem; margin-bottom: 8px;">📅</div>
                                            <p style="margin: 0; font-weight: 600; color: var(--text-main);">No hay publicaciones esta semana</p>
                                            <p style="font-size: 0.85rem; margin-top: 4px;">La comunidad aún no ha compartido reflexiones en este periodo.</p>
                                        </div>
                                    `;
                                } else {
                                    return `
                                        <div class="community-empty-state">
                                            <div class="community-empty-icon" aria-hidden="true">+</div>
                                            <div class="community-empty-title">${
                                                this.communityMode === 'history'
                                                    ? 'Todavía no hay publicaciones anteriores.'
                                                    : 'Sé la primera persona en compartir lo que Dios te habló en esta lectura.'
                                            }</div>
                                            <div class="community-empty-text">
                                                ${
                                                    this.communityMode === 'history'
                                                        ? 'Aquí aparecerán las conversaciones cuya última respuesta tenga más de 15 días.'
                                                        : 'Comparte cómo escuchaste su voz en esta lectura.'
                                                }
                                            </div>
                                        </div>
                                    `;
                                }
                            }
                        }

                        const postsHtml = visiblePosts.map(post => {
                            const reactionData = reactionSummary[post.id] || this.getEmptyCommunityReactionState();
                            const replies = repliesSummary[post.id] || [];
                            const userProfile = this.isCommunityLegacyIdentityItem(post) && post.ownerUid ? this.userProfilesCache?.[post.ownerUid] : null;
                            const isAnonymous = this.isCommunityAnonymousIdentity(post);
                            const authorName = isAnonymous
                                ? 'Anónimo'
                                : this.getCommunityAuthorDisplayName(post, userProfile);
                            const displayAuthorName = authorName;
                            const authorInitial = (displayAuthorName.trim().charAt(0) || 'S').toUpperCase();

                            const avatarSvg = typeof AvatarGenerator !== 'undefined'
                                ? AvatarGenerator.renderHtml(post.avatarSeed || post.ownerUid || post.id, post.name || displayAuthorName, {
                                    ...this.getCommunityAuthorAvatarOptions(post, userProfile, isAnonymous)
                                })
                                : `<div class="community-avatar ${isAnonymous ? 'is-anonymous' : 'has-name'}" aria-hidden="true">${this.escapeHtml(authorInitial)}</div>`;

                            return `
                                <div class="community-card community-voice-card" data-post-id="${this.escapeHtml(post.id)}">
                                    <button class="post-menu-btn" type="button" data-action="toggle-post-menu" data-post-id="${post.id}" aria-label="Más opciones" title="Más opciones" aria-expanded="false" aria-controls="post-menu-${post.id}">${readingIcon('more')}</button>
                                    <div class="post-menu-dropdown" id="post-menu-${post.id}" style="display: none;">
                                        <button type="button" data-action="copy-post-text" data-post-id="${post.id}">${readingIcon('copy')}Copiar texto</button>
                                        <button type="button" data-action="share-post" data-post-id="${post.id}">${readingIcon('share')}Compartir</button>
                                        <button type="button" data-action="speech-post" data-post-id="${post.id}">${readingIcon(this.currentlySpeakingPostId === post.id ? 'stop' : 'play')}${this.currentlySpeakingPostId === post.id ? 'Detener lectura' : 'Escuchar en voz alta'}</button>
                                        <button type="button" data-action="favorite-post" data-post-id="${post.id}" aria-pressed="${this.isPostFavorite(post.id)}">${readingIcon('heart')}${this.isPostFavorite(post.id) ? 'En favoritos' : 'Marcar favorito'}</button>
                                        ${!this.isCommunityOwnPost(post) ? this.renderCommunitySafetyControls('post', post.id) : ''}
                                        ${this.isCommunityOwnPost(post) ? `
                                            <button type="button" class="community-delete-post" data-action="delete-community-post" data-post-id="${post.id}" style="color: #e53e3e;">${readingIcon('trash')}Eliminar</button>
                                        ` : ''}
                                    </div>

                                    <div class="community-post-header">
                                        ${avatarSvg}

                                        <div class="community-post-heading">
                                            <div class="community-author-row">
                                                <span class="community-author ${isAnonymous ? 'is-anonymous' : 'has-name'}">${this.escapeHtml(displayAuthorName)}</span>
                                                <span class="community-meta-dot" aria-hidden="true">•</span>
                                                <span class="community-date">${this.escapeHtml(this.formatCommunityDateLabel(post.date))}</span>
                                                ${this.isPostFavorite(post.id) ? '<span class="post-favorite-star" title="En tus favoritos">⭐</span>' : ''}
                                            </div>

                                            <div class="community-ref">Escuchó en ${this.renderCommunityInteractiveReferenceHtml(post.reference)}</div>

                                            ${post.intent === 'dailyQuestionResponse' ? `
                                                <div class="community-post-intent-badge">
                                                    <div class="community-intent-badge-header">
                                                        <span class="daily-question-badge-icon" aria-hidden="true">💡</span>
                                                        <span>Respuesta a la Pregunta del día</span>
                                                    </div>
                                                    ${this.getReadingMetadataByDate(post.date)?.dailyQuestion ? `
                                                        <div class="community-post-question-quote">
                                                            “${this.escapeHtml(this.getReadingMetadataByDate(post.date).dailyQuestion)}”
                                                        </div>
                                                    ` : ''}
                                                </div>
                                            ` : ''}
                                        </div>
                                    </div>

                                    <div class="community-text">${communityPlainText(post.text) ? this.formatCommunityRichText(post.text) : '<p class="community-text-unavailable">Esta publicación no contiene texto legible.</p>'}</div>

                                    ${post.audioURL ? `
                                        <div class="audio-player-card" data-audio="${this.escapeHtml(post.audioURL)}">
                                            <button type="button" class="audio-play-btn" aria-label="Reproducir audio">▶</button>
                                            <div class="audio-progress-bar"><div class="audio-progress-fill" style="width: 0%;"></div></div>
                                            <span class="audio-time">0:00 / 0:30</span>
                                            <button type="button" class="audio-speed-btn">1x</button>
                                        </div>
                                    ` : ''}

                                    <div class="community-reaction-row">
                                        ${this.renderCommunityReactionBar(post.id, reactionData)}
                                    </div>

                                    ${this.renderReplyBlock(post, replies)}
                                </div>
                            `;
                        }).join('');

                        const offlineBanner = discoveryResult?.offline ? `
                            <div class="community-offline-banner" role="status" aria-live="polite" style="text-align: center; padding: 8px 12px; margin-bottom: 12px; background: rgba(234, 179, 8, 0.12); border-radius: 8px; font-size: 0.82rem; color: var(--text-muted); font-weight: 500;">
                                ⚡ Mostrando contenido disponible sin conexión
                            </div>
                        ` : '';
                        return offlineBanner + postsHtml;
                    })()}
                </div>
            `}

            ${posts.length ? `
                <div class="community-load-more">
                    ${this.communityHasMorePosts ? `
                        <button
                            class="community-load-more-btn"
                            type="button"
                            data-action="load-more-community-posts"
                            ${this.communityLoadingMore ? 'disabled' : ''}
                        >
                            ${this.communityLoadingMore ? 'Cargando...' : 'Cargar más ecos'}
                        </button>
                    ` : `
                        <div class="community-load-more-end">Has llegado al inicio de los ecos compartidos.</div>
                    `}
                </div>
            ` : ''}

            ${this.renderCommunityPrayerAnsweredModalHtml()}
            ${this.renderCommunityPrayerDeleteModalHtml()}
        </div>
    `;
    this.notificationCenter?.bindEvents(document.getElementById('community-notification-slot'));
    if (focusData) Array.from(this.$content.querySelectorAll('[data-action]')).find(button =>
        Object.entries(focusData).every(([key, value]) => button.dataset[key] === value))?.focus({ preventScroll: true });
    if (prayerTargetId && !prayerTargetNotice) {
        const target = this.$content.querySelector(`[data-request-id="${prayerTargetId}"]`);
        target?.setAttribute('tabindex', '-1');
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: 'center', behavior: 'instant' });
        target?.classList.add('is-notification-highlight');
    }

    if (showCommunityDraftRestored) {
        this.armCommunityDraftRestoredNoticeDismissal();
    }
    
    if (prayerTargetId) {
        // Prayer targets have already been positioned independently of reflection routes.
    } else if (targetPostId) {
        this.focusCommunityTarget(
            targetPostId,
            targetReplyId,
            options.highlightTarget === true
        );
        this.communityTargetPostId = null;
        this.communityTargetReplyId = null;
    } else if (viewportAnchor) {
        this.restoreCommunityViewportAnchor(viewportAnchor);
    } else if (options.resetScrollTop === true) {
        this.communityScrollTop = 0;
        this.scrollWindowInstantly(0);
    } else if (options.restoreSavedScroll === true) {
        this.restoreCommunityScrollPosition();
    }
    return true;
} catch (renderError) {
    console.error('[Community] Error inesperado durante el renderizado visual de Comunidad:', renderError);
    this.renderCommunityLoadError(renderError);
}
},

getStatsMonthDays: function(stats) {
    const todayStr = this.getTodayDateStr();
    const currentMonth = this.journeyMonth || todayStr.slice(0, 7);
    const [year, month] = currentMonth.split('-').map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    const firstDay = new Date(year, month - 1, 1).getDay();
    const planReadings = this.getCalendarReadings()
        .filter(reading => reading.date.startsWith(`${currentMonth}-`));
    const planByDate = new Map(planReadings.map(reading => [reading.date, reading]));
    const readDates = new Set(stats.activityDays.read);
    const reflectionDates = new Set(stats.activityDays.reflection);
    const prayerDates = new Set(stats.activityDays.prayer);
    const highlightDates = new Set(stats.activityDays.highlight);
    const cells = [];

    for (let i = 0; i < firstDay; i++) {
        cells.push({ empty: true });
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const date = `${currentMonth}-${String(day).padStart(2, '0')}`;
        const reading = planByDate.get(date) || null;
        const hasReading = Boolean(reading);
        const isRead = readDates.has(date);
        const hasReflection = reflectionDates.has(date);
        const hasPrayer = prayerDates.has(date);
        const hasHighlight = highlightDates.has(date);
        const isToday = date === todayStr;
        const isPending = hasReading && !isRead && date <= todayStr;

        cells.push({
            date,
            day,
            hasReading,
            reference: reading?.reference || '',
            isRead,
            hasReflection,
            hasPrayer,
            hasHighlight,
            isToday,
            isPending
        });
    }

    return {
        monthLabel: new Date(year, month - 1, 1).toLocaleDateString('es-MX', {
            month: 'long',
            year: 'numeric'
        }),
        cells
    };
},

getStatsSelectedDate: function() {
    const todayStr = this.getTodayDateStr();
    const currentMonth = this.journeyMonth || todayStr.slice(0, 7);

    if (this.selectedStatsDate && this.selectedStatsDate.startsWith(`${currentMonth}-`)) {
        return this.selectedStatsDate;
    }

    this.selectedStatsDate = currentMonth === todayStr.slice(0, 7) ? todayStr : `${currentMonth}-01`;
    return this.selectedStatsDate;
},

getStatsDayDetails: function(dateStr, stats) {
    const reading = this.getReadingMetadataByDate(dateStr);
    const readDates = new Set(stats.activityDays.read);
    const matching = getJourney(localStorage).sessions.find(session => session.readingId === dateStr);
    const note = matching?.notes || {};
    const hasReflection = Boolean(
        note.dios?.trim() ||
        note.aprendizaje?.trim() ||
        note.respuesta?.trim() ||
        note.oracion?.trim()
    );
    const hasPrayer = Boolean(note.oracion?.trim());
    const highlights = this.getHighlights(dateStr);
    const selectionNotes = this.getSelectionNotes(dateStr);
    const hasReading = Boolean(reading);
    const isRead = readDates.has(dateStr);
    const status = hasReading
        ? (isRead ? 'Lectura completada' : 'Pendiente')
        : 'Sin lectura asignada';

    return {
        date: dateStr,
        label: this.formatDateEs(dateStr),
        reading,
        hasReading,
        isRead,
        status,
        hasReflection,
        hasPrayer,
        highlightCount: highlights.length,
        selectionNoteCount: selectionNotes.length
    };
},

renderStatsDayPanel: function(stats) {
    const selectedDate = this.getStatsSelectedDate();
    const detail = this.getStatsDayDetails(selectedDate, stats);
    const hasMemory = detail.highlightCount > 0 || detail.selectionNoteCount > 0;
    const hasResponse = detail.hasReflection || detail.hasPrayer;

    return `
        <aside class="stats-day-panel" aria-live="polite">
            <div class="stats-day-panel-head">
                <div>
                    <span>Día seleccionado</span>
                    <h4>${this.escapeHtml(detail.label)}</h4>
                </div>
                <strong class="${detail.isRead ? 'is-complete' : detail.hasReading ? 'is-pending' : 'is-empty'}">
                    ${this.escapeHtml(detail.status)}
                </strong>
            </div>

            ${detail.hasReading ? `
                <div class="stats-day-reference">
                    <span>Lectura asignada</span>
                    <strong>${this.escapeHtml(detail.reading.reference)}</strong>
                </div>
            ` : `
                <div class="stats-day-reference is-muted">
                    <span>Lectura asignada</span>
                    <strong>No hay lectura para este día</strong>
                </div>
            `}

            <div class="stats-day-signals">
                <span class="${detail.hasReflection ? 'is-active' : ''}">${detail.hasReflection ? 'Reflexión escrita' : 'Sin reflexión'}</span>
                <span class="${detail.hasPrayer ? 'is-active' : ''}">${detail.hasPrayer ? 'Oración escrita' : 'Sin oración'}</span>
                <span class="${detail.highlightCount > 0 ? 'is-active' : ''}">${detail.highlightCount} resaltados</span>
                <span class="${detail.selectionNoteCount > 0 ? 'is-active' : ''}">${detail.selectionNoteCount} notas</span>
            </div>

            <div class="stats-day-actions">
                ${detail.hasReading ? `
                    <button class="stats-day-action primary" type="button" data-action="stats-open-reading" data-date="${this.escapeHtml(detail.date)}">
                        ${detail.isRead ? 'Abrir lectura' : 'Leer ahora'}
                    </button>
                ` : ''}
                ${hasResponse ? `
                    <button class="stats-day-action" type="button" data-action="stats-open-response" data-date="${this.escapeHtml(detail.date)}">
                        Ver respuesta
                    </button>
                ` : ''}
                ${hasMemory ? `
                    <button class="stats-day-action" type="button" data-action="stats-open-memory" data-date="${this.escapeHtml(detail.date)}">
                        Repasar memoria
                    </button>
                ` : ''}
            </div>
        </aside>
    `;
},

renderStatsCalendar: function(stats) {
    const month = this.getStatsMonthDays(stats);
    const weekdayLabels = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
    const selectedDate = this.getStatsSelectedDate();

    return `
        <section class="stats-section stats-calendar-section">
            <div class="stats-section-head">
                <div>
                    <span>Constancia</span>
                    <h3>Calendario del mes seleccionado</h3>
                </div>
                <strong>${this.escapeHtml(month.monthLabel)}</strong>
            </div>

            <div class="stats-calendar-layout">
                <div class="stats-calendar-board">
                    <div class="stats-calendar" aria-label="Calendario de constancia">
                        ${weekdayLabels.map(label => `<div class="stats-calendar-weekday">${label}</div>`).join('')}
                        ${month.cells.map(cell => {
                            if (cell.empty) return '<div class="stats-calendar-day is-empty" aria-hidden="true"></div>';

                            const isSelected = cell.date === selectedDate;
                            const classes = [
                                'stats-calendar-day',
                                cell.hasReading ? 'has-reading' : 'no-reading',
                                cell.isRead ? 'is-read' : '',
                                cell.hasReflection ? 'has-reflection' : '',
                                cell.hasPrayer ? 'has-prayer' : '',
                                cell.hasHighlight ? 'has-highlight' : '',
                                cell.isPending ? 'is-pending' : '',
                                cell.isToday ? 'is-today' : '',
                                isSelected ? 'is-selected' : ''
                            ].filter(Boolean).join(' ');
                            const label = [
                                cell.date,
                                cell.reference,
                                cell.isRead ? 'leído' : '',
                                cell.hasReflection ? 'reflexión' : '',
                                cell.hasPrayer ? 'oración' : '',
                                cell.isPending ? 'pendiente' : ''
                            ].filter(Boolean).join(', ');

                            return `
                                <button class="${classes}" type="button" data-action="select-stats-day" data-date="${this.escapeHtml(cell.date)}" aria-label="${this.escapeHtml(label)}" aria-pressed="${isSelected ? 'true' : 'false'}">
                                    <span class="stats-calendar-number">${cell.day}</span>
                                    <span class="stats-calendar-markers" aria-hidden="true">
                                        ${cell.isRead ? '<i class="marker-read"></i>' : ''}
                                        ${cell.hasReflection ? '<i class="marker-reflection"></i>' : ''}
                                        ${cell.hasPrayer ? '<i class="marker-prayer"></i>' : ''}
                                        ${cell.isPending ? '<i class="marker-pending"></i>' : ''}
                                    </span>
                                </button>
                            `;
                        }).join('')}
                    </div>

                    <div class="stats-calendar-legend" aria-label="Leyenda del calendario">
                        <span><i class="legend-read"></i> Leído</span>
                        <span><i class="legend-reflection"></i> Reflexión</span>
                        <span><i class="legend-prayer"></i> Oración</span>
                        <span><i class="legend-pending"></i> Pendiente</span>
                    </div>
                </div>

                ${this.renderStatsDayPanel(stats)}
            </div>
        </section>
    `;
},

renderStatsBookProgress: function(stats) {
    const currentIndex = stats.books.findIndex(book => book.state === 'current' || book.state === 'pending');
    const completedBooks = stats.books
        .map((book, index) => ({ ...book, index }))
        .filter(book => book.state === 'completed');
    const currentBook = currentIndex >= 0 ? { ...stats.books[currentIndex], index: currentIndex } : null;
    const previousCompleted = completedBooks
        .filter(book => !currentBook || book.index < currentBook.index)
        .pop() || completedBooks[completedBooks.length - 1] || null;
    const nextBook = stats.books
        .map((book, index) => ({ ...book, index }))
        .find(book => book.state === 'upcoming' || (currentBook && book.index > currentBook.index && book.state !== 'completed'));
    const visibleBooks = [previousCompleted, currentBook, nextBook]
        .filter(Boolean)
        .filter((book, index, list) => list.findIndex(item => item.id === book.id) === index)
        .slice(0, 3);

    if (!visibleBooks.length) {
        return '';
    }

    return `
        <div class="stats-book-journey">
            ${visibleBooks.map(book => {
                const isCompleted = book.state === 'completed';
                const isUpcoming = book.state === 'upcoming';
                const actionDate = isCompleted ? book.reviewDate : book.continueDate;
                const actionLabel = isCompleted ? 'Repasar' : 'Continuar';
                const displayLabel = isCompleted
                    ? 'Completado'
                    : isUpcoming
                        ? 'Próximo'
                        : book.completed === 0
                            ? 'Sin iniciar'
                            : 'En curso';
                const progressClass = book.percent === 0
                    ? 'is-empty-progress'
                    : book.percent === 100
                        ? 'is-full-progress'
                        : 'is-partial-progress';

                return `
                    <article class="stats-book-card is-${this.escapeHtml(book.state)} ${progressClass}">
                        <div class="stats-book-card-head">
                            <span>${this.escapeHtml(displayLabel)}</span>
                            <b>${book.percent}%</b>
                        </div>
                        <h4>${this.escapeHtml(book.name)}</h4>
                        <p>${book.completed} de ${book.total} lecturas</p>
                        <div class="stats-book-meter" aria-hidden="true">
                            <span style="width: ${book.percent}%"></span>
                        </div>
                        <div class="stats-book-card-foot">
                            <small>${this.escapeHtml(this.formatDateEs(book.firstDate))} - ${this.escapeHtml(this.formatDateEs(book.lastDate))}</small>
                            ${!isUpcoming && actionDate ? `
                                <button type="button" data-action="stats-open-book" data-date="${this.escapeHtml(actionDate)}">
                                    ${actionLabel}
                                </button>
                            ` : `
                                <span>Próximo</span>
                            `}
                        </div>
                    </article>
                `;
            }).join('')}
        </div>
    `;
},

renderStatsPlan: function(stats) {
    const currentBook = stats.books.find(book => book.state === 'current' || book.state === 'pending')
        || stats.books.find(book => book.state === 'upcoming')
        || stats.books[stats.books.length - 1];

    return `
        <section class="stats-section stats-plan-section">
            <div class="stats-section-head stats-plan-head">
                <div>
                    <span>Recorrido bíblico</span>
                    <h3>Lo que has recorrido</h3>
                    ${currentBook ? `<p>Ahora en ${this.escapeHtml(currentBook.name)}: ${currentBook.completed} de ${currentBook.total} lecturas.</p>` : ''}
                </div>
                <strong>${stats.plan.percent}%</strong>
            </div>
            <div class="stats-plan-summary">
                ${this.renderStatsMetric('Lecturas del plan', `${stats.plan.completed}/${stats.plan.total}`, 'completadas')}
                ${this.renderStatsMetric('Mejor racha', stats.streak.longest, stats.streak.longest === 1 ? 'día' : 'días')}
            </div>
            <div class="stats-plan-meter" aria-hidden="true">
                <span style="width: ${stats.plan.percent}%"></span>
            </div>
            ${this.renderStatsBookProgress(stats)}
        </section>
    `;
},

renderStatsMetric: function(label, value, detail = '') {
    return `
        <div class="stats-metric">
            <span>${this.escapeHtml(label)}</span>
            <strong>${this.escapeHtml(String(value))}</strong>
            ${detail ? `<small>${this.escapeHtml(detail)}</small>` : ''}
        </div>
    `;
},

getStatsMomentFragment: function(text, maxLength = 132) {
    const cleanText = String(text || '').replace(/\s+/g, ' ').trim();

    if (cleanText.length <= maxLength) return cleanText;

    return `${cleanText.slice(0, maxLength - 1).trim()}...`;
},

renderStatsMomentCard: function(moment) {
    const isReflection = moment.type === 'Reflexión';
    const title = moment.reference || this.formatDateEs(moment.date);

    return `
        <article class="stats-memory-card">
            <div class="stats-memory-type">${this.escapeHtml(moment.type)}</div>
            <h4>${this.escapeHtml(title)}</h4>
            <p>"${this.escapeHtml(this.getStatsMomentFragment(moment.fragment))}"</p>
            <div class="stats-memory-footer">
                <span>${this.escapeHtml(this.formatDateEs(moment.date))}</span>
                <button
                    type="button"
                    data-action="stats-open-moment"
                    data-date="${this.escapeHtml(moment.date)}"
                    data-kind="${this.escapeHtml(moment.type)}">
                    ${isReflection ? 'Ver lectura' : 'Abrir pasaje'}
                </button>
            </div>
        </article>
    `;
},

renderStatsMomentGroup: function(title, moments) {
    if (!moments.length) return '';

    return `
        <div class="stats-memory-group">
            <div class="stats-memory-group-head">
                <span>${this.escapeHtml(title)}</span>
                <small>${moments.length}</small>
            </div>
            <div class="stats-memory-stack">
                ${moments.map(moment => this.renderStatsMomentCard(moment)).join('')}
            </div>
        </div>
    `;
},

renderStatsMoments: function(stats) {
    const groups = [
        {
            title: 'Notas recientes',
            moments: stats.moments?.selectionNotes || []
        },
        {
            title: 'Resaltados recientes',
            moments: stats.moments?.highlights || []
        },
        {
            title: 'Reflexiones recientes',
            moments: stats.moments?.reflections || []
        }
    ];
    const hasMoments = groups.some(group => group.moments.length > 0);

    return `
        <section class="stats-section stats-memory-section">
            <div class="stats-section-head stats-memory-head">
                <div>
                    <span>Memoria</span>
                    <h3>Momentos para recordar</h3>
                    <p>Pasajes y pensamientos que has guardado durante tu recorrido.</p>
                </div>
            </div>

            ${hasMoments ? `
                <div class="stats-memory-grid">
                    ${groups.map(group => this.renderStatsMomentGroup(group.title, group.moments)).join('')}
                </div>
            ` : `
                <div class="stats-memory-empty">
                    Cuando guardes una nota, un resaltado o una reflexión, aparecerán aquí para ayudarte a volver a ellos.
                </div>
            `}
        </section>
    `;
},

renderStats: function() {
    renderJourney(this);
    const back = document.createElement('a');
    back.className = 'wt-return'; back.href = '#workshop'; back.textContent = 'Volver a Aprender';
    this.$content.prepend(back);
},
    
    renderSettings: function() {
        this.$content.innerHTML = `
            <div class="settings-container">
                <section class="setting-card account-settings" id="account-settings" aria-label="Mi cuenta Su Voz"></section>
                <div class="setting-card">
                    <h3>🔔 Notificaciones</h3>
                    <div class="setting-item">
                        <label>⏰ Recordatorio diario<br><small id="reminder-time-hint">Las notificaciones se programan en intervalos de 5 minutos.</small></label>
                        <div class="setting-control">
                            <input type="time" id="reminder-time" value="${this.settings.reminderTime}" step="300" aria-describedby="reminder-time-hint" class="time-input">
                            <button id="test-notification" class="btn-secondary">Probar push remoto</button>
                        </div>
                    </div>
                    <div class="setting-item">
                        <label>📢 Activar notificaciones</label>
                        <label class="switch">
                            <input type="checkbox" id="notifications-toggle" ${this.settings.notificationsEnabled ? 'checked' : ''}>
                            <span class="slider"></span>
                        </label>
                    </div>
                </div>
                
                <div class="setting-card">
                    <h3>🎨 Apariencia</h3>
                    <div class="setting-item">
                        <label>🌓 Tema oscuro</label>
                        <button id="theme-toggle-settings" class="btn-secondary">Cambiar tema</button>
                    </div>
                    ${this.renderReadingFontPicker('settings')}
                </div>
                
                <div class="setting-card">
                    <h3>💾 Datos y Respaldo</h3>
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 12px;">
                        Protege tus lecturas, reflexiones y preferencias con una clave exclusiva para el archivo. También puedes importar respaldos anteriores.
                    </p>
                    <div class="setting-item" style="display: flex; flex-direction: column; gap: 8px;">
                        <button id="export-data" class="btn-primary" style="width: 100%; justify-content: center; font-weight: 700; padding: 12px; background: var(--accent); color: white; border: none; border-radius: 10px; cursor: pointer;">
                            💾 Exportar mis datos
                        </button>
                        <button id="import-data" class="btn-secondary" style="width: 100%; justify-content: center;">
                            📥 Importar respaldo
                        </button>
                    </div>
                    <div class="setting-item" style="margin-top: 8px;">
                        <button id="reset-data" class="btn-secondary danger" style="width: 100%; justify-content: center;">
                            ⚠️ Reiniciar todo
                        </button>
                    </div>
                    <input type="file" id="import-file" accept=".json" style="display: none;">
                </div>
                
               <div class="setting-card about-card">
    <div class="about-header">
        <h3>Su Voz a Diario</h3>
        <span class="about-version">v2.1</span>
    </div>

    <p class="about-description">
        Su Voz a Diario es una herramienta para fomentar una vida constante en la Palabra de Dios.
        A través de lecturas diarias y espacios de reflexión, busca ayudarte a escuchar, entender y responder a la voz de Dios en tu vida.
    </p>

    <div class="about-features">
        <div class="about-feature">📖 Plan de lectura diaria</div>
        <div class="about-feature">📝 Reflexiones personales</div>
        <div class="about-feature">🔥 Sistema de rachas</div>
        <div class="about-feature">✨ Resaltado de textos</div>
        <div class="about-feature">📄 Exportación de notas</div>
    </div>

    <div class="about-divider"></div>

    <p class="about-support-text">
        Si esta aplicación ha sido de bendición para ti, puedes apoyar su desarrollo.
    </p>

    <div class="about-actions">
        <button class="btn-secondary" data-action="donate">Apoyar proyecto</button>
        <a href="mailto:appsuvoz@gmail.com" class="btn-secondary">
            ✉️ Contactar
        </a>
    </div>
</div>
        `;
        
        // Bindear eventos de configuración
        const reminderTime = document.getElementById('reminder-time');
        const notificationsToggle = document.getElementById('notifications-toggle');
        const testNotification = document.getElementById('test-notification');
        const exportBtn = document.getElementById('export-data');
        const importBtn = document.getElementById('import-data');
        const resetBtn = document.getElementById('reset-data');
        const importFile = document.getElementById('import-file');
        const themeToggleSettings = document.getElementById('theme-toggle-settings');
        renderAccountPanel(this, document.getElementById('account-settings'));
        
if (reminderTime) {
    reminderTime.addEventListener('change', async (e) => {
        const nextReminderTime = String(e.target.value || '');

        if (!/^([01][0-9]|2[0-3]):[0-5][05]$/.test(nextReminderTime)) {
            e.target.value = this.settings.reminderTime;
            this.showToast('Selecciona una hora en intervalos de 5 minutos.');
            return;
        }

        this.settings.reminderTime = nextReminderTime;
        this.saveSettings();

        const savedToken = localStorage.getItem('su-voz-fcm-token');

        if (!savedToken) {
            this.showToast('Hora guardada. Activa las notificaciones para sincronizarla.');
            return;
        }

        const user = await this.initAuth();

        if (!user?.uid) {
            this.showToast('Hora guardada localmente. No se pudo sincronizar con Firebase.');
            return;
        }

        const updated = await this.savePushToken(savedToken);

        if (!updated) {
            console.warn('[App] No se pudo actualizar el token al cambiar la hora');
            this.showToast('Hora guardada localmente. No se pudo sincronizar con Firebase.');
            return;
        }

        this.showToast('Hora de recordatorio actualizada');
    });
}

if (notificationsToggle) {
    notificationsToggle.addEventListener('change', async (e) => {
        if (e.target.checked) {
            const ok = await this.enableNotificationsFlow();

            if (!ok) {
                e.target.checked = false;
                this.settings.notificationsEnabled = false;
                this.saveSettings();
                return;
            }
        } else {
            this.settings.notificationsEnabled = false;
            this.saveSettings();
            localStorage.removeItem('su-voz-last-reminder-date');

            const savedToken = localStorage.getItem('su-voz-fcm-token');
            if (savedToken && this.currentUser) {
                await this.savePushToken(savedToken);
            }

            this.showToast('Notificaciones desactivadas');
        }
    });
}

       if (testNotification) {
    testNotification.addEventListener('click', async () => {
        if (testNotification.disabled) return;

        testNotification.disabled = true;

        try {
            await this.sendTestPushNotification();
        } finally {
            testNotification.disabled = false;
        }
    });
}
        
        if (themeToggleSettings) {
            themeToggleSettings.addEventListener('click', () => {
                const toggleBtn = document.getElementById('theme-toggle');
                if (toggleBtn) toggleBtn.click();
            });
        }
        
        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportAllData());
        }
        
        if (importBtn) {
            importBtn.addEventListener('click', () => importFile.click());
        }
        
        if (importFile) {
            importFile.addEventListener('change', (e) => {
                const file = e.target.files[0];
                e.target.value = '';
                this.importData(file);
            });
        }
        
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                this.resetAllData();
            });
        }
    },
    
   exportAllData: async function() {
    try {
    const choice = await backupDialog(this);
    if (!choice) return;
    const uid = this.currentUser?.uid || null;
    let userProfile = uid ? this.userProfilesCache?.[uid] : null;

    if (!userProfile && uid) {
        try {
            const local = localStorage.getItem(`suvoz_avatar_profile_${uid}`);
            if (local) userProfile = JSON.parse(local);
        } catch (e) {}
    }

    if (!userProfile) {
        userProfile = {
            avatarIcon: this.selectedAvatarIcon || '🕊️',
            avatarColor: this.selectedAvatarColor || '#4A90D9',
            avatarCategory: window.AvatarPicker?.findCategoryForIcon(this.selectedAvatarIcon) || 'Símbolos Bíblicos'
        };
    }

    const communityPrefs = this.getUserCommunityPreferences();

    const allData = {
        version: '2.1',
        exportDate: new Date().toISOString(),
        journeyBackup: exportJourney(localStorage),
        userProfile: userProfile,
        communityPreferences: communityPrefs,
        readDates: this.getReadDates(),
        streak: this.streak,
        settings: this.settings,
        notes: {},
        highlights: {},
        selectionNotes: {}
    };
    
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);

        if (key && key.startsWith('su-voz-note-')) {
            const date = key.replace('su-voz-note-', '');
            allData.notes[date] = this.storage.get(key, {
                dios: '',
                aprendizaje: '',
                respuesta: '',
                oracion: ''
            });
        }

        if (key && key.startsWith('su-voz-highlights-')) {
            const date = key.replace('su-voz-highlights-', '');
            allData.highlights[date] = this.getHighlights(date);
        }

        if (key && key.startsWith('su-voz-selection-notes-')) {
            const date = key.replace('su-voz-selection-notes-', '');
            allData.selectionNotes[date] = this.getSelectionNotes(date);
        }
    }

    for (const [date, note] of Object.entries(this.pendingMeditationNotes || {})) {
        allData.notes[date] = note;
        allData.journeyBackup.entries[this.getNoteKey(date)] = JSON.stringify(note);
    }
    if (this.workshopMemoryState && !this.workshopStorageBlocked) {
        allData.journeyBackup.entries[WORKSHOP_KEY] = JSON.stringify(validateWorkshopState({
            ...this.workshopMemoryState, updatedAt: Date.now()
        }));
    }
    for (const [id, raw] of MeditationSessionStorage.pendingSessions || []) {
        allData.journeyBackup.entries[MeditationSessionStorage.getSessionKey(id)] = raw;
    }
    allData.journeyBackup.entries[MeditationSessionStorage.getIndexKey()] = JSON.stringify(MeditationSessionStorage.getAllMetadata());
    const payload = choice.plain ? allData : await protectBackup(allData, choice.code);
    if (uid !== (this.currentUser?.uid || null)) return;
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    if (blob.size > MAX_BACKUP_BYTES) {
        this.showToast('El archivo supera los 20 MB permitidos para importar. Conserva los originales.', 7000);
        return;
    }
    const result = await window.ShareService.exportBackup(blob, `su-voz-backup-${choice.plain ? '' : 'cifrado-'}${this.getTodayDateStr()}-${Date.now()}.json`);
    if (result?.canceled) return;

    if (choice.plain) alert('Este respaldo contiene tus meditaciones, lecturas, avatar y preferencias locales. No recupera tu identidad de Comunidad ni el control de publicaciones en otro dispositivo. Guárdalo en un lugar seguro.');
    this.showToast('Respaldo de datos locales exportado correctamente');
    } catch (error) {
        console.error('[Backup] No se pudo exportar.');
        this.showToast('No se pudo generar el respaldo. Tus datos no se han borrado.', 7000);
    }
},
    
    importData: function(file) {
        if (!file) return;
        if (file.size > MAX_BACKUP_BYTES) {
            this.showToast('El respaldo supera el limite de 20 MB. No se ha importado.', 7000);
            return;
        }
        const importUid = this.currentUser?.uid;
        const reader = new FileReader();
        reader.onload = async (e) => {
            let restored = false;
            try {
                let data = JSON.parse(e.target.result);
                if (importUid !== this.currentUser?.uid) return;
                if (data?.format) {
                    const unlocked = await backupDialog(this, data);
                    if (!unlocked) return;
                    data = unlocked.value;
                }
                const canRestore = () => importUid === this.currentUser?.uid && !this.workshopMemoryState &&
                    !Object.keys(this.pendingMeditationNotes || {}).length && !Object.keys(this.journeyDrafts || {}).length &&
                    !MeditationSessionStorage.pendingSessions.size;
                if (!canRestore()) {
                    this.showToast('Guarda los borradores pendientes y revisa tu sesión antes de importar.', 7000);
                    return;
                }
                const plan = prepareLocalBackup(data, { uid: this.currentUser?.uid || null, settings: this.settings });

                const summaryItems = [
                    data.journeyBackup ? '• Historial personal, meditaciones completas, referencias, revisiones y avance en Aprender' : null,
                    data.userProfile ? '• Avatar y perfil personalizado' : null,
                    data.communityPreferences ? '• Preferencias de comunidad' : null,
                    data.readDates ? `• ${data.readDates.length || 0} lecturas marcadas` : null,
                    data.streak ? '• Historial de racha' : null,
                    data.notes ? `• ${Object.keys(data.notes || {}).length} reflexiones escritas` : null,
                    data.highlights ? `• ${Object.keys(data.highlights || {}).length} versículos resaltados` : null
                ].filter(Boolean).join('\n');

                const confirmMsg = `📥 Se restaurará lo siguiente desde el respaldo:\n\n${summaryItems}\n\n${this.librarySync?.enabled() ? 'Se desactivará la sincronización automática. Revisa la biblioteca antes de volver a activarla.\n\n' : ''}¿Deseas restaurar tus datos ahora?`;
                if (!confirm(confirmMsg)) {
                    return;
                }

                if (this.librarySync?.enabled()) await this.librarySync.disable();
                if (!canRestore()) return;
                restoreLocalBackup(localStorage, plan);
                restored = true;

                if (plan.profile) {
                    const uid = this.currentUser?.uid;
                    const profileData = plan.profile;

                    if (!this.userProfilesCache) this.userProfilesCache = {};
                    if (uid) this.userProfilesCache[uid] = profileData;

                    this.selectedAvatarIcon = profileData.avatarIcon;
                    this.selectedAvatarColor = profileData.avatarColor;

                    if (uid) {
                        try {
                            if (window.AvatarPicker) {
                                await window.AvatarPicker.saveToFirestore(
                                    uid,
                                    profileData.avatarIcon,
                                    profileData.avatarColor,
                                    profileData.avatarCategory
                                );
                            }
                        } catch (err) {
                            console.warn('[Import] Sincronización en la nube diferida:', err);
                        }
                    }
                }

                if (plan.settings) {
                    this.settings = plan.settings;
                    this.initTheme();
                    this.loadFontSize();
                    this.loadReadingFont();
                }
                this.invalidateMeditationLibraryCache();
                this.showToast('✅ Datos y avatar restaurados correctamente', 'success');
                setTimeout(() => location.reload(), 1500);
            } catch (error) {
                console.error('[Backup] No se pudo completar la importación.');
                alert(restored ? 'El respaldo local se restauró, pero no se pudo actualizar la vista. Cierra y vuelve a abrir Su Voz.'
                    : error instanceof AggregateError ? error.message
                    : 'No se pudo importar el respaldo. Revisa el archivo y el espacio disponible. No se han aplicado los cambios de la importación.');
            }
        };
        reader.onerror = () => this.showToast('No se pudo leer el respaldo. No se ha importado.', 7000);
        reader.readAsText(file);
    },
    
    resetAllData: function() {
        const confirmWarning = '⚠️ Vas a borrar todos tus datos incluyendo tu avatar. ¿Has exportado tus datos primero?';
        if (!confirm(confirmWarning)) {
            return;
        }

        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.startsWith('su-voz-') || key.startsWith('suvoz_') || key === 'communityPrefs' || key === 'theme' || key === 'reading-size' || key === 'current-version')) {
                keys.push(key);
            }
        }

        void this.librarySync?.disable();
        keys.forEach(key => this.storage.remove(key));

        this.userProfilesCache = {};
        this.streak = { ...DEFAULT_STREAK };
        this.settings = { ...DEFAULT_SETTINGS };

        this.showToast('🗑️ Todos los datos han sido reiniciados');
        setTimeout(() => location.reload(), 1000);
    },

    withTimeout: function(promise, timeoutMs, message) {
        return new Promise((resolve, reject) => {
            const timeoutId = setTimeout(() => {
                reject(new Error(message || 'La operación tardó demasiado'));
            }, timeoutMs);

            Promise.resolve(promise).then(
                value => {
                    clearTimeout(timeoutId);
                    resolve(value);
                },
                error => {
                    clearTimeout(timeoutId);
                    reject(error);
                }
            );
        });
    },

	 initAuth: async function() {
        if (this.currentUser?.uid) {
            return this.currentUser;
        }

        if (this._authInitPromise) {
            return this._authInitPromise;
        }

        const authTimeout = 20000;

        const authPromise = (async () => {
            const firebaseReady = window.suVozFirebaseReady
                ? await this.withTimeout(
                    window.suVozFirebaseReady,
                    authTimeout,
                    'Firebase tardó demasiado en inicializar'
                )
                : true;

            if (!firebaseReady ||
                !window.firebaseAuth ||
                !window.firebaseFns?.onAuthStateChanged ||
                !window.firebaseFns?.signInAnonymously) {
                console.warn('[Auth] Firebase Auth no disponible. La app continuará sin comunidad autenticada.');
                this.currentUser = null;
                return null;
            }

            // Restore persisted Auth before deciding whether an anonymous identity is needed.
            await this.withTimeout(
                window.firebaseAuth.authStateReady(),
                authTimeout,
                'La restauracion de la sesion tardo demasiado'
            );

            if (!this._authListenerReady) {
                onAuthStateChanged(
                    auth,
                    user => {
                        this.setCurrentAuthUser(user || null);
                    },
                    error => {
                        console.warn(`[Auth] El observador de sesión reportó un error: ${JSON.stringify({
                            code: error?.code || 'auth/unknown',
                            message: error?.message || String(error || 'Error desconocido'),
                            name: error?.name || 'Error'
                        })}`);
                    }
                );
                this._authListenerReady = true;
            }

            if (window.firebaseAuth.currentUser?.uid) {
                this.currentUser = window.firebaseAuth.currentUser;
                this._lastAuthError = null;
                console.log('[Auth] Usuario activo restaurado:', this.currentUser.uid);
                return this.currentUser;
            }

            const cred = await this.withTimeout(
                signInAnonymously(auth),
                authTimeout,
                'La autenticación anónima tardó demasiado'
            );

            this.currentUser = cred?.user || window.firebaseAuth.currentUser || null;

            if (!this.currentUser?.uid) {
                throw new Error('Firebase Auth no devolvió un usuario válido');
            }

            this._lastAuthError = null;
            console.log('[Auth] Sesión anónima iniciada:', this.currentUser.uid);
            return this.currentUser;
        })().catch(error => {
            const errorDetails = {
                code: error?.code || 'auth/unknown',
                message: error?.message || String(error || 'Error desconocido'),
                name: error?.name || 'Error'
            };

            this._lastAuthError = errorDetails;
            console.error(`[Auth] No se pudo completar la autenticación: ${JSON.stringify(errorDetails)}`);
            this.currentUser = null;
            return null;
        });

        this._authInitPromise = authPromise;

        try {
            return await authPromise;
        } finally {
            if (this._authInitPromise === authPromise) {
                this._authInitPromise = null;
            }
        }
    },

sendTestPushNotification: async function() {
    this.showToast('Enviando notificación de prueba...');

    try {
        const firebaseReady = window.suVozFirebaseReady
            ? await window.suVozFirebaseReady
            : false;

        if (!firebaseReady) {
            throw new Error('Firebase no pudo inicializarse.');
        }

        const user = await this.initAuth();
        const currentUser = window.firebaseAuth?.currentUser;

        if (!user?.uid || !currentUser?.uid || user.uid !== currentUser.uid) {
            throw new Error('No se pudo autenticar al usuario.');
        }

        if (
            typeof window.firebaseFns?.getApp !== 'function' ||
            typeof window.firebaseFns?.getFunctions !== 'function' ||
            typeof window.firebaseFns?.getIdToken !== 'function' ||
            typeof window.firebaseFns?.httpsCallable !== 'function'
        ) {
            throw new Error('Firebase Functions no está disponible.');
        }

        await window.firebaseFns.getIdToken(currentUser, true);

        if (!window.firebaseAuth.currentUser?.uid) {
            throw new Error('La sesión de Firebase Auth no está disponible.');
        }

        const firebaseApp = window.firebaseFns.getApp();
        const functions = window.firebaseFns.getFunctions(
            firebaseApp,
            'us-central1'
        );
        const sendTestNotification = window.firebaseFns.httpsCallable(
            functions,
            'sendTestNotification'
        );
        const response = await sendTestNotification({});
        const result = response?.data || {};

        if (Number(result.successCount) < 1) {
            throw new Error(
                `No se pudo entregar la notificación. Envíos fallidos: ${Number(result.failureCount) || 0}.`
            );
        }

        this.showToast('Notificación enviada correctamente.');
        return result;
    } catch (error) {
        const message = error?.message || 'No se pudo enviar la notificación de prueba.';
        console.error('[App] Error enviando notificación de prueba:', {
            code: error?.code || 'unknown',
            message,
            details: error?.details || null,
            customData: error?.customData || null,
            stack: error?.stack || null,
            error
        });
        this.showToast(message, 5000);
        return null;
    }
},

enableNotificationsFlow: async function() {
    const nativePlatform = (
        window.Capacitor &&
        typeof window.Capacitor.getPlatform === 'function' &&
        window.Capacitor.isNativePlatform?.()
    ) ? window.Capacitor.getPlatform() : null;
    const isNativeMobile = (
        nativePlatform === 'android' ||
        nativePlatform === 'ios'
    );

    if (!isNativeMobile && !('Notification' in window)) {
        this.showToast('Este dispositivo no soporta notificaciones');
        return false;
    }

    if (!isNativeMobile && !('serviceWorker' in navigator)) {
        this.showToast('Este dispositivo no soporta Service Worker');
        return false;
    }

    if (!isNativeMobile && isIOSDevice() && !isRunningAsInstalledPWA()) {
        this.showToast('En iPhone, instala la app en pantalla de inicio');
        return false;
    }

    if (!isNativeMobile) {
        let permission = Notification.permission;

        if (permission !== 'granted') {
            permission = await Notification.requestPermission();
        }

        if (permission !== 'granted') {
            this.showToast('No se concedió permiso para notificaciones');
            return false;
        }
    }

    const ok = await this.initPushNotifications();

    if (!ok) {
        this.settings.notificationsEnabled = false;
        this.saveSettings();
        this.showToast('No se pudo activar el canal de notificaciones');
        return false;
    }

    this.settings.notificationsEnabled = true;
    this.saveSettings();

    const savedToken = localStorage.getItem('su-voz-fcm-token');
    if (savedToken && this.currentUser) {
        await this.savePushToken(savedToken);
    }

    if (!isNativeMobile) {
        this.setupPushListeners();
    }

    this.showToast('Notificaciones activadas');
    return true;
},

    // ========================================
    // PUSH NOTIFICATIONS (NUEVO)
    // ========================================
setupNativePushActionListeners: function() {
    const nativePlatform = (
        window.Capacitor &&
        typeof window.Capacitor.getPlatform === 'function' &&
        window.Capacitor.isNativePlatform?.()
    ) ? window.Capacitor.getPlatform() : null;
    const isNativeMobile = (
        nativePlatform === 'android' ||
        nativePlatform === 'ios'
    );

    if (!isNativeMobile || this._nativePushActionListenersReady) return;

    const PushNotifications = window.Capacitor?.Plugins?.PushNotifications;

    if (!PushNotifications?.addListener) {
        console.warn('[Push][listeners] Plugin PushNotifications no disponible');
        return;
    }

    this._nativePushActionListenersReady = true;
    console.log('[Push][listeners] Registrando listeners nativos de apertura');

    Promise.all([
        PushNotifications.addListener('pushNotificationReceived', (notification) => {
            console.log('[Push][received]', notification);
        }),
        PushNotifications.addListener('pushNotificationActionPerformed', (event) => {
            this.handlePushNavigation(event);
        })
    ]).catch(error => {
        this._nativePushActionListenersReady = false;
        console.error('[Push][listeners] No se pudieron registrar:', error);
    });
},

getPushHashFromEvent: function(event) {
    const notification = event?.notification || {};
    const notificationData = notification?.data;
    const prayerId = typeof notificationData === 'object' ? notificationData?.prayerId : null;
    const notificationPostId = typeof notificationData === 'object'
        ? notificationData?.postId
        : null;
    const rawUrl = typeof notificationData === 'string'
        ? notificationData
        : notificationData?.url
            || (typeof notification === 'string' ? notification : '')
            || notification?.url
            || notification?.link
            || '';

    if (!rawUrl && /^[A-Za-z0-9_-]{1,128}$/.test(prayerId || '')) return `#community?section=prayer&prayer=${encodeURIComponent(prayerId)}`;
    if (!rawUrl && notificationPostId) {
        return `#community/${encodeURIComponent(notificationPostId)}`;
    }

    if (!rawUrl) return '#home';

    try {
        const normalizedUrl = String(rawUrl).trim();
        const hash = normalizedUrl.startsWith('#')
            ? normalizedUrl
            : normalizedUrl.startsWith('/#')
                ? normalizedUrl.slice(1)
                : new URL(normalizedUrl, window.location.origin).hash;

        if (!hash || hash === '#today') return '#home';
        return hash.startsWith('#') ? hash : '#home';
    } catch (error) {
        console.warn('[Push][route] URL inválida; se abrirá Inicio:', rawUrl);
        return '#home';
    }
},

handlePushNavigation: function(event) {
    console.log('[Push][tap]', event);

    const hash = this.getPushHashFromEvent(event);
    this.trackAnalyticsEvent('suvoz_notification_open', this.getNotificationAnalyticsParams(hash));
    if (hash?.startsWith('#community')) {
        this.setCommunityEntryPoint('notification');
    }
    console.log('[Push][route]', {
        url: event?.notification?.data?.url || null,
        hash,
        ready: this._pushRouteReady
    });

    if (!this._pushRouteReady) {
        this._pendingPushHash = hash;
        return;
    }

    this.navigateToPushHash(hash).catch(error => {
        console.error('[Push][navigate] No se pudo completar la navegación:', error);
    });
},

navigateToPushHash: async function(hash) {
    const targetHash = hash || '#home';

    console.log('[Push][navigate]', {
        from: window.location.hash || '#home',
        to: targetHash
    });

    history.pushState(null, '', targetHash);
    await this.handleRoute();
},

initPushNotifications: async function() {
    console.log('[App] Iniciando Push Notifications...');

    const nativePlatform = (
        window.Capacitor &&
        typeof window.Capacitor.getPlatform === 'function' &&
        window.Capacitor.isNativePlatform?.()
    ) ? window.Capacitor.getPlatform() : null;
    const isNativeMobile = (
        nativePlatform === 'android' ||
        nativePlatform === 'ios'
    );

    if (isNativeMobile) {
        try {
            const PushNotifications = window.Capacitor?.Plugins?.PushNotifications;

            if (!PushNotifications) {
                console.warn('[App] Plugin PushNotifications no disponible');
                return false;
            }

            let permStatus = await PushNotifications.checkPermissions();

            if (permStatus.receive !== 'granted') {
                permStatus = await PushNotifications.requestPermissions();
            }

            if (permStatus.receive !== 'granted') {
                console.warn(`[App] Permiso ${nativePlatform} de notificaciones no concedido`);
                return false;
            }

            this.setupNativePushActionListeners();

            if (!this._nativePushRegistrationListenersReady) {
                this._nativePushRegistrationListenersReady = true;

                try {
                    await PushNotifications.addListener('registration', async (token) => {
                        const tokenValue = String(token?.value || '').trim();

                        if (!tokenValue) {
                            console.warn(`[App] Token FCM ${nativePlatform} vacío`);
                            return;
                        }

                        console.log(`[App] Token FCM ${nativePlatform} obtenido correctamente`);
                        localStorage.setItem('su-voz-fcm-token', tokenValue);

                        if (this.currentUser) {
                            await this.savePushToken(tokenValue);
                        }
                    });

                    await PushNotifications.addListener('registrationError', (error) => {
                        console.error(`[App] Error registrando Push ${nativePlatform}:`, error);
                    });
                } catch (error) {
                    this._nativePushRegistrationListenersReady = false;
                    throw error;
                }
            }

            await PushNotifications.register();
            return true;
        } catch (error) {
            console.error(`[App] Error inicializando Push ${nativePlatform}:`, error);
            return false;
        }
    }

    if (!window.firebaseMessaging || typeof window.fcmGetToken !== 'function') {
        console.warn('[App] Notificaciones no soportadas');
        return false;
    }

    try {
        const messaging = window.firebaseMessaging;
        const registration = await navigator.serviceWorker.ready;

        if (!registration) {
            console.warn('[App] No hay Service Worker listo para Push');
            return false;
        }

        console.log('[App] Service Worker listo para Push');

        const currentToken = await window.fcmGetToken(messaging, {
            vapidKey: 'BMU6FRL_k8YmCub9rDQhDZosJTYzwIB-6J-yXSXlGluWGgzNH0DxT-Zbgph9ofFJR2ge9lE7pNlywLFmjF_zjmA',
            serviceWorkerRegistration: registration
        });

        if (!currentToken) {
            console.warn('[App] No se pudo obtener token FCM');
            return false;
        }

        console.log('[App] Token FCM obtenido correctamente');
        localStorage.setItem('su-voz-fcm-token', currentToken);

        return true;
    } catch (error) {
        console.error('[App] Error inicializando Push:', error);
        return false;
    }
},

setCurrentAuthUser: function(user, previousUid = this.currentUser?.uid) {
    this.currentUser = user;
    this.librarySync?.session();
    this.closePrivateLibraryOnSwitch?.();
    this.closeBackupOnSwitch?.();
    this.checkPrivateLibraryLock?.();
    this.notificationCenter?.initialize(user);
    const panel = this.$content?.querySelector('#account-settings');
    if (panel) renderAccountPanel(this, panel);
    if (!previousUid || previousUid === user?.uid) return;
    this._communityRenderId = (this._communityRenderId || 0) + 1;
    this.communityPersonalPrayerStates = {};
    this.communityIdentityProfile = null;
    this.communityIdentityProfileLoaded = false;
    this.communityOwnedPosts = {};
    this.communityOwnedReplies = {};
    this.prayerOwnershipMap = {};
    this.prayerCommitmentMap = {};
    this.prayerCommitmentPendingIds = new Set();
    this.invalidateCommunityCache();
    this.resetCommunityPrayerState();
    this.resetCommunityPrayerTestimonyState();
    if (this.moderation) {
        this.moderation.hidden = { post: {}, reply: {}, prayer: {} };
        this.moderation.blocked = [];
        this.moderation.isModerator = false;
    }
},

prepareAccountRecovery: async function() {
    this._accountRecoveryPending = true;
    this.librarySync?.pause();
    try {
        const deviceId = localStorage.getItem('su-voz-device-id');
        if (!deviceId) return;
        if (this._pushTokenWrite) await this._pushTokenWrite;
        const detach = await this.getCommunityIdentityCallable('detachAccountPushDevice');
        await detach({ deviceId });
    } catch (error) {
        // This session cannot detach another identity's registration; leave it untouched.
        if (error?.code === 'functions/permission-denied' && error?.message === 'NOT_OWNER') return;
        this._accountRecoveryPending = false;
        this.librarySync?.resume();
        throw error;
    }
},

finishAccountRecovery: async function() {
    this._accountRecoveryPending = false;
    this.librarySync?.resume();
    try {
        const token = localStorage.getItem('su-voz-fcm-token');
        if (token && this.settings.notificationsEnabled && !(await this.savePushToken(token))) {
            this.showToast('Revisa las notificaciones en Ajustes: no se pudo actualizar su registro.');
        }
    } catch {
        this.showToast('Revisa las notificaciones en Ajustes: no se pudo actualizar su registro.');
    }
},

savePushToken: async function(token) {
    if (this._accountRecoveryPending) return false;
    const normalizedToken = typeof token === 'string' ? token.trim() : '';
    const uid = typeof this.currentUser?.uid === 'string'
        ? this.currentUser.uid.trim()
        : '';

    if (!normalizedToken || normalizedToken.length > 4096 || !uid) {
        console.warn('[App] No se pudo guardar token: falta token o usuario');
        return false;
    }

    try {
        const deviceId = String(this.getDeviceId() || '').trim();

        if (!deviceId) {
            console.warn('[App] No se pudo guardar token: falta identificador del dispositivo');
            return false;
        }

        const allowedPlatforms = new Set(['web', 'android', 'ios']);
        const detectedPlatform = this.getPlatformLabel();
        const platform = allowedPlatforms.has(detectedPlatform)
            ? detectedPlatform
            : 'web';
        const userAgent = String(navigator.userAgent || '').slice(0, 1024);
        const savedReminderTime = String(this.settings.reminderTime || '');
        const reminderTime = /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(savedReminderTime)
            ? savedReminderTime
            : DEFAULT_SETTINGS.reminderTime;
        const tokenRef = doc(db, 'pushTokens', deviceId);

        const write = setDoc(tokenRef, {
            token: normalizedToken,
            uid,
            deviceId,
            platform,
            userAgent,
            reminderTime,
            notificationsEnabled: !!this.settings.notificationsEnabled,
            lastActive: serverTimestamp(),
            updatedAt: serverTimestamp()
        }, { merge: true });
        this._pushTokenWrite = write;
        try { await write; } finally {
            if (this._pushTokenWrite === write) this._pushTokenWrite = null;
        }

        console.log('[App] Token Push guardado en Firestore');
        return true;
    } catch (error) {
        console.error('[App] Error guardando token:', error);
        return false;
    }
},

    setupPushListeners: function() {
    if (this.pushListenersReady) return;

    if (!window.firebaseMessaging || typeof window.fcmOnMessage !== 'function') {
        console.warn('[App] Notificaciones no soportadas');
        return;
    }
    
    const messaging = window.firebaseMessaging;
    
    window.fcmOnMessage(messaging, (payload) => {
        console.log('[App] 📨 Push recibido:', payload);

        if (payload?.data?.type === 'community-badge') {
            const badgeCount = Number(payload.data.badgeCount);

            if (Number.isFinite(badgeCount) && badgeCount >= 0) {
                this.communityUnreadCount = badgeCount;
                this.updateCommunityBadge();
            }

            if (this.currentView !== 'community') {
                this.showToast(payload.data.body || 'Hay nueva actividad en Comunidad.');
            }
            return;
        }

        if (payload.notification) {
            this.showToast(payload.notification.body || 'Nueva notificación');
        }
    });
    
    this.pushListenersReady = true;
    console.log('[App] ✅ Listeners Push configurados');
},

bindEvents: function() {

// Fase 10: Eventos de la Biblioteca
let librarySearchTimeout;
document.addEventListener('input', (e) => {
    if (e.target.id === 'library-search-input') {
        clearTimeout(librarySearchTimeout);
        librarySearchTimeout = setTimeout(() => {
            if (this.libraryState) {
                this.libraryState.query = e.target.value;
                this.updateLibraryResults().then(() => {
                    this.trackAnalyticsEvent('meditation_library_search', { has_results: this.librarySearchHasResults === true });
                });
            }
        }, 300);
    }
});

document.addEventListener('change', (e) => {
    if (e.target.matches('[data-reading-font]')) {
        this.setReadingFont(e.target.value);
        return;
    }
    if (e.target.closest('.library-more-filters') && this.libraryState) this.libraryState.advancedOpen = true;
    if (e.target.id === 'library-filter-collection') {
        if (this.libraryState) {
            this.libraryState.filters.collection = e.target.value;
        }
        this.updateLibraryResults();
    }
    if (e.target.id === 'library-explore-by') {
        if (this.libraryState) {
            this.libraryState.exploreBy = e.target.value;
            this.libraryState.filters.selectedBookId = '';
            this.libraryState.limit = 30;
            if (e.target.value === 'books') {
                this.libraryState.filters.bookId = 'all';
            }
        }
        this.updateLibraryResults();
    }
    if (e.target.id === 'library-filter-status') {
        if (this.libraryState) this.libraryState.filters.status = e.target.value;
        this.updateLibraryResults();
    }
    if (e.target.id === 'library-filter-version') {
        if (this.libraryState) this.libraryState.filters.version = e.target.value;
        this.updateLibraryResults();
    }
    if (e.target.id === 'library-filter-book') {
        if (this.libraryState) this.libraryState.filters.bookId = e.target.value;
        this.updateLibraryResults();
    }
    if (e.target.id === 'library-sort') {
        if (this.libraryState) this.libraryState.sortBy = e.target.value;
        this.updateLibraryResults();
    }
});





        // Navegación
        if (this.$navHome) {
    this.$navHome.addEventListener('click', () => {
        this.homeViewingDate = null;
        this.navigate('home');
    });
}

if (this.$navBible) {
    this.$navBible.addEventListener('click', () => {
        this.navigate('bible');
    });
}

if (this.$navCalendar) {
    this.$navCalendar.addEventListener('click', () => this.navigate('calendar'));
}

if (this.$navStats) {
    this.$navStats.addEventListener('click', () => this.navigate('workshop'));
}

if (this.$navCommunity) {
    this.$navCommunity.addEventListener('click', () => {
        this.setCommunityEntryPoint('bottom_nav');
        this.navigate('community');
    });
}

if (this.$headerSettingsBtn) {
    const openHeaderSettings = (e) => {
        e?.preventDefault?.();
        e?.stopPropagation?.();

        if (this.currentView === 'settings') {
            const fallback = this.previousView || 'home';
            this.navigate(fallback);
            return;
        }

        this.previousView = this.currentView;
        this.navigate('settings');
    };

    this.$headerSettingsBtn.addEventListener('click', openHeaderSettings);
}
        window.addEventListener('popstate', (event) => {
            if (this.handleBibleCrossReferencePopState(event)) return;
            this.handleRoute().catch(error => {
            console.error('[Route] Error en popstate:', error);
        });
    });
        
// Controles de fuente y versión
document.addEventListener('click', (e) => {
    if (!e.target.closest('.post-menu-dropdown, [data-action="toggle-post-menu"]')) this.closePostMenus();
    const activeFootnotePopover = this.bibleFootnotePopover?.popover;
    const clickedFootnoteTrigger = e.target.closest('[data-action="open-bible-footnote"]');

    if (
        activeFootnotePopover
        && !activeFootnotePopover.contains(e.target)
        && !clickedFootnoteTrigger
    ) {
        this.closeBibleFootnotePopover();
    }

    const activeCrossReferencePopover = this.bibleCrossReferencePopover?.popover;
    const clickedCrossReferenceTrigger = e.target.closest('[data-action="open-cross-reference"]');

    if (
        activeCrossReferencePopover &&
        !activeCrossReferencePopover.contains(e.target) &&
        !clickedCrossReferenceTrigger
    ) {
        this.closeBibleCrossReferencePopover();
    }

    const closeCrossReferenceBtn = e.target.closest('[data-action="close-cross-reference"]');
    if (closeCrossReferenceBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.closeBibleCrossReferencePopover();
        return;
    }

    const navigateCrossReferenceBtn = e.target.closest('[data-action="navigate-to-cross-reference"]');
    if (navigateCrossReferenceBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.navigateToBibleCrossReference(navigateCrossReferenceBtn);
        return;
    }

    const selectCrossReferenceBtn = e.target.closest('[data-action="select-cross-reference"]');
    if (selectCrossReferenceBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.selectBibleCrossReferenceFromPopover(
            selectCrossReferenceBtn.getAttribute('data-reference-index')
        );
        return;
    }

    const backToCrossReferenceListBtn = e.target.closest('[data-action="back-to-cross-reference-list"]');
    if (backToCrossReferenceListBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.backToBibleCrossReferenceList();
        return;
    }

    const toggleMoreCrossReferencesBtn = e.target.closest('[data-action="toggle-more-cross-references"]');
    if (toggleMoreCrossReferencesBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.toggleBibleCrossReferenceMore();
        return;
    }

    if (e.target.closest('[data-action="font-increase"]')) {
        this.changeFontSize(0.05);
    }

    if (e.target.closest('[data-action="font-decrease"]')) {
        this.changeFontSize(-0.05);
    }

    const versionBtn = e.target.closest('[data-version]');
    if (versionBtn) {
        const selectedVersion = versionBtn.getAttribute('data-version');

        this.handleDailyVersionChange(selectedVersion).catch(error => {
            console.error('[Readings] Error cambiando versión:', error);
        });

        return;
    }
}, true);
        
        // Preserve native selection before a commentary toolbar button receives focus.
     this.$content.addEventListener('pointerdown', (e) => {
        if (e.target.closest('[data-action="open-bible-commentary"]')) e.preventDefault();
     });
        // Eventos del contenido
     this.$content.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-action="open-strong-word"]')) {
            e.preventDefault(); this.handleStrongStudyAction(e.target);
        }
     });
     this.$content.addEventListener('click', async (e) => {
    const commentaryTrigger = e.target.closest('[data-action="open-bible-commentary"]');
    if (commentaryTrigger) { e.preventDefault(); e.stopPropagation(); this.openBibleCommentary(commentaryTrigger); return; }
    if (e.target.closest('.post-menu-dropdown button')) this.closePostMenus(true);
    if (this.handleStrongStudyAction(e.target)) { e.preventDefault(); e.stopPropagation(); return; }
    // Source parallel passages live under headings, outside a verse selection.
    const studyTrigger = e.target.closest('[data-action="open-cross-reference"], [data-action="open-bible-footnote"]');
    if (studyTrigger) {
        e.preventDefault();
        e.stopPropagation();
        if (studyTrigger.getAttribute('data-action') === 'open-cross-reference') {
            this.openBibleCrossReference(studyTrigger);
        } else {
            this.openBibleFootnote(studyTrigger);
        }
        return;
    }
    const verseItem = e.target.closest('.verse-selectable');
    if (verseItem) {
        e.stopPropagation();
        this.handleVerseClick(e);
        return;
    }

    const noteIcon = e.target.closest('.verse-note-icon');
    if (noteIcon) {
        e.stopPropagation();
        const verseItem = noteIcon.closest('.verse-selectable');
        if (verseItem) {
            // Simular clic en el versículo
            this.handleVerseClick({ target: verseItem });
        }
        return;
    }

const selectionNoteAnchor = e.target.closest('.selection-note-anchor');
if (selectionNoteAnchor) {
    const noteText = selectionNoteAnchor.getAttribute('title') || 'Este texto tiene una nota guardada';
    this.showToast(noteText, 4000);
    return;
}
           
  const openBibleBookBtn = e.target.closest('[data-action="open-bible-book"]');
if (openBibleBookBtn) {
    const bookId = openBibleBookBtn.getAttribute('data-book-id');
    this.selectedBibleBook = bookId;
    this.renderBible();
    this.$content.querySelector('.bible-chapter-panel')?.scrollIntoView({ behavior: 'instant', block: 'start' });
    return;
}

const bibleTestamentTab = e.target.closest('[data-action="set-bible-testament"]');
if (bibleTestamentTab) {
    const testament = bibleTestamentTab.getAttribute('data-testament');
    if (testament === 'old' || testament === 'new') {
        this.bibleLibraryTestament = testament;
        this.renderBible();
    }
    return;
}

const openBibleContinueBtn = e.target.closest('[data-action="open-bible-continue"]');
if (openBibleContinueBtn) {
    const location = this.getBibleLastLocation();

	if (location?.mode === 'chapter') {
	    this.selectedBibleBook = location.bookId;
	    this.selectedBibleChapter = location.chapter;
        this.currentBibleVersion = location.versionId || RVR1960_VERSION_ID;
        localStorage.setItem('current-bible-version', this.currentBibleVersion);
	} else {
	    this.selectedBibleBook = 'gen';
	    this.selectedBibleChapter = 1;
	    this.saveBibleLastLocation(this.selectedBibleBook, this.selectedBibleChapter, { scrollY: 0 });
	}

	this.bibleChapterPickerMode = false;
    this.bibleRestoreScrollPending = true;
	this.navigate('bible-reading');
	return;
}

const openTodayReadingBtn = e.target.closest('[data-action="open-today-reading"]');
if (openTodayReadingBtn) {
    const todayStr = this.getTodayDateStr();
    this.homeViewingDate = todayStr;
    this.navigate('reading', todayStr);
    return;
}

const focusBibleExploreBtn = e.target.closest('[data-action="focus-bible-explore"]');
if (focusBibleExploreBtn) {
    const exploreSection = this.$content.querySelector('#bible-explore');
    if (exploreSection) {
        exploreSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return;
}

const openBibleMemoryBtn = e.target.closest('[data-action="open-bible-memory"]');
if (openBibleMemoryBtn) {
    const memory = openBibleMemoryBtn.getAttribute('data-memory');
    this.bibleMemoryFilter = memory === 'highlights' ? 'highlights' : 'notes';
    this.navigate('bible-memory');
    return;
}

// Abrir búsqueda

const returnStudyBtn = e.target.closest('[data-action="return-bible-study"]');
if (returnStudyBtn && this.bibleStudyReturn) {
    this.returnToBibleStudy();
    return;
}

const openSearchBtn = e.target.closest('[data-action="open-bible-search"]');
if (openSearchBtn) {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = null;
    this.bibleSearchComposing = false;
    this.bibleSearchLoading = false;
    this.navigate('bible-search');
    return;
}

// Sugerencia de búsqueda
const suggestionTag = e.target.closest('[data-action="search-suggestion"]');
if (suggestionTag) {
    const query = suggestionTag.getAttribute('data-query') || suggestionTag.textContent.trim();
    const searchInput = document.getElementById('bible-search-input');

    clearTimeout(this.searchTimeout);
    this.searchTimeout = null;
    this.bibleSearchRequestId += 1;
    this.bibleSearchQuery = query;

    if (searchInput) {
        searchInput.value = query;
    }

    this.updateBibleSearchClearButton();
    this.performBibleSearch(query, true);
    return;
}

// Limpiar búsqueda
const clearSearchBtn = e.target.closest('[data-action="clear-search"]');
if (clearSearchBtn) {
    this.clearBibleSearch();
    return;
}

// Cambiar filtro de testamento
const filterBtn = e.target.closest('[data-action="set-bible-filter"]');
if (filterBtn) {
    const filter = filterBtn.getAttribute('data-filter');
    this.setBibleSearchFilter(filter);
    return;
}

// Ir a página del buscador
const paginationBtn = e.target.closest('[data-action="go-bible-search-page"]');
if (paginationBtn) {
    const page = Number(paginationBtn.getAttribute('data-page'));
    this.goToBibleSearchPage(page);
    return;
}

// Navegar a versículo desde búsqueda
const navigateToVerseBtn = e.target.closest('[data-action="navigate-to-verse"]');
if (navigateToVerseBtn) {
    const bookId = navigateToVerseBtn.getAttribute('data-book-id');
    const chapter = parseInt(navigateToVerseBtn.getAttribute('data-chapter'));
    const rawVerse = navigateToVerseBtn.getAttribute('data-verse');
    const parsedVerse = rawVerse ? parseInt(rawVerse, 10) : null;
    const verse = Number.isInteger(parsedVerse) && parsedVerse >= 1 ? parsedVerse : null;
    const supplementalId = navigateToVerseBtn.getAttribute('data-supplemental-id') || '';
    const versionId = navigateToVerseBtn.getAttribute('data-version-id');
    if (versionId && this.getBibleReaderVersions().some(version => version.id === versionId)) {
        this.currentBibleVersion = versionId;
        localStorage.setItem('current-bible-version', versionId);
    }
    this.targetSupplementalId = supplementalId || null;
    this.navigateToVerse(bookId, chapter, verse);
    return;
}

const bibleMemoryFilterBtn = e.target.closest('[data-action="set-bible-memory-filter"]');
if (bibleMemoryFilterBtn) {
    const filter = bibleMemoryFilterBtn.getAttribute('data-filter');

    if (['all', 'notes', 'highlights'].includes(filter)) {
        this.bibleMemoryFilter = filter;
        this.$content.innerHTML = this.renderBibleMemoryView();
    }
    return;
}

const bibleMemoryPassageBtn = e.target.closest('[data-action="open-bible-memory-passage"]');
if (bibleMemoryPassageBtn) {
    const item = this.getBibleMemoryItems().find(entry => entry.id === bibleMemoryPassageBtn.dataset.memoryId);
    if (!item) return;
    if (!this.getBibleReaderVersions().some(version => version.id === item.versionId)) {
        this.showToast('La versión de esta nota no está disponible. Tu anotación sigue guardada aquí.');
        return;
    }
    this.currentBibleVersion = item.versionId;
    localStorage.setItem('current-bible-version', item.versionId);
    this.bibleStudyReturn = { view: 'bible-memory', label: 'Volver a mis notas', scrollY: window.scrollY || 0 };
    this.bibleMemoryTargetText = item.text;
    const bookId = bibleMemoryPassageBtn.getAttribute('data-book-id');
    const chapter = Number(bibleMemoryPassageBtn.getAttribute('data-chapter'));
    const book = this.bibleBooks.find(item => item.id === bookId);

    if (book && Number.isInteger(chapter) && chapter >= 1 && chapter <= book.chapters) {
        this.selectedBibleBook = book.id;
        this.selectedBibleChapter = chapter;
	    this.bibleChapterPickerMode = false;
	    this.saveBibleLastLocation(book.id, chapter, { scrollY: 0 });
	    this.navigate('bible-reading');
	    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    }
    return;
}

const readerContextAudioBtn = e.target.closest('[data-action="reader-context-audio"]');
if (readerContextAudioBtn) {
    this.toggleBibleChapterVoiceFromContext();
    return;
}

const readerContextAudioStopBtn = e.target.closest('[data-action="reader-context-audio-stop"]');
if (readerContextAudioStopBtn) {
    this.bibleSpeechPoint = null;
    this.stopBibleChapterVoice();
    return;
}

const toggleBibleReadingSettingsBtn = e.target.closest('[data-action="toggle-bible-reading-settings"]');
if (toggleBibleReadingSettingsBtn) {
    this.bibleReadingSettingsOpen = !this.bibleReadingSettingsOpen;
    if (this.bibleReadingSettingsOpen) {
        this.closeBibleFootnotePopover();
        this.closeBibleCrossReferencePopover();
    }
    this.mountBibleReadingSettingsPanel({ focus: this.bibleReadingSettingsOpen });
    this.updateBibleReaderContextBarUI();
    return;
}

const closeBibleReadingSettingsBtn = e.target.closest('[data-action="close-bible-reading-settings"]');
if (closeBibleReadingSettingsBtn) {
    this.bibleReadingSettingsOpen = false;
    this.mountBibleReadingSettingsPanel();
    this.updateBibleReaderContextBarUI();
    this.$content?.querySelector('[data-action="toggle-bible-reading-settings"]')?.focus({ preventScroll: true });
    return;
}

const bibleReadingSettingBtn = e.target.closest('[data-action="set-bible-reading-setting"]');
if (bibleReadingSettingBtn) {
    this.setBibleReadingSetting(
        bibleReadingSettingBtn.getAttribute('data-setting'),
        bibleReadingSettingBtn.getAttribute('data-value')
    );
    return;
}

const bibleFocusModeBtn = e.target.closest('[data-action="toggle-bible-focus-mode"]');
if (bibleFocusModeBtn) {
    this.toggleBibleReadingFocusMode();
    return;
}

const revertToRvr1960Btn = e.target.closest('[data-action="revert-to-rvr1960"]');
if (revertToRvr1960Btn) {
    this.currentBibleVersion = RVR1960_VERSION_ID;
    localStorage.setItem('current-bible-version', RVR1960_VERSION_ID);
    this.showToast('Versión restablecida a RVR1960');
    this.handleRoute().catch(err => console.error('[Route] Error al restablecer versión:', err));
    return;
}

const backToBibleBooksBtn = e.target.closest('[data-action="back-to-bible-books"]');
if (backToBibleBooksBtn) {
    this.saveBibleReadingScrollPosition();
    this.stopBibleChapterVoice(true);
    this.bibleReaderPickerOpen = false;
    document.body.classList.remove('bible-picker-open');
    this.selectedBibleBook = null;
    this.selectedBibleChapter = null;
    this.bibleChapterPickerMode = false;
    this.skipBibleAutoRestoreOnce = true;
    this.saveBibleBooksMode();
    this.navigate('bible');
    return;
}

const openBibleReaderPickerBtn = e.target.closest('[data-action="open-bible-reader-picker"]');
if (openBibleReaderPickerBtn) {
    this.openBibleReaderPicker({ startAtCurrentBook: this.currentView === 'bible-reading' });
    return;
}

const switchBibleVersionBtn = e.target.closest('[data-action="switch-bible-version"]');
if (switchBibleVersionBtn) {
    this.switchBibleReaderVersion(
        switchBibleVersionBtn.getAttribute('data-version-id')
    );
    return;
}

const closeBibleReaderPickerBtn = e.target.closest('[data-action="close-bible-reader-picker"]');
if (closeBibleReaderPickerBtn || e.target.classList?.contains('bible-picker-sheet')) {
    this.closeBibleReaderPicker();
    return;
}

const openBibleVersionPickerBtn = e.target.closest('[data-action="open-bible-version-picker"]');
if (openBibleVersionPickerBtn) {
    this.showToast('Elige la versión desde el panel superior');
    return;
}

const closeBibleVersionPickerBtn = e.target.closest('[data-action="close-version-picker"]');
if (closeBibleVersionPickerBtn || e.target.classList?.contains('version-picker-sheet')) {
    this.closeBibleVersionPicker();
    return;
}

const selectVersionOptionBtn = e.target.closest('[data-action="select-version-option"]');
if (selectVersionOptionBtn) {
    const versionId = selectVersionOptionBtn.getAttribute('data-version-id');

    this.closeBibleVersionPicker();
    this.switchBibleReaderVersion(versionId);
    return;
}

const readerPickerTestamentBtn = e.target.closest('[data-action="set-reader-picker-testament"]');
if (readerPickerTestamentBtn) {
    const testament = readerPickerTestamentBtn.getAttribute('data-testament');

    if (testament === 'old' || testament === 'new') {
        this.bibleReaderPickerTestament = testament;
        this.bibleReaderPickerBook = null;
        this.mountBibleReaderPicker();
    }
    return;
}

const readerPickerBackBtn = e.target.closest('[data-action="back-reader-picker-books"]');
if (readerPickerBackBtn) {
    this.bibleReaderPickerBook = null;
    this.mountBibleReaderPicker();
    return;
}

const readerPickerBookBtn = e.target.closest('[data-action="select-reader-picker-book"]');
if (readerPickerBookBtn) {
    const bookId = readerPickerBookBtn.getAttribute('data-book-id');
    const book = this.bibleBooks.find(item => item.id === bookId);

    if (book) {
        this.bibleReaderPickerBook = book.id;
        this.bibleReaderPickerTestament = this.getTestamentFromBookId(book.id) === 'new' ? 'new' : 'old';
        this.mountBibleReaderPicker();
    }
    return;
}

const readerPickerChapterBtn = e.target.closest('[data-action="open-reader-picker-chapter"]');
if (readerPickerChapterBtn) {
    const bookId = readerPickerChapterBtn.getAttribute('data-book-id');
    const chapter = Number(readerPickerChapterBtn.getAttribute('data-chapter'));
    const book = this.bibleBooks.find(item => item.id === bookId);

    if (book && Number.isInteger(chapter) && chapter >= 1 && chapter <= book.chapters) {
        this.stopBibleChapterVoice(true);
        this.selectedBibleBook = book.id;
        this.selectedBibleChapter = chapter;
        this.bibleChapterPickerMode = false;
	    this.bibleReaderPickerOpen = false;
	    document.body.classList.remove('bible-picker-open');
	    this.saveBibleLastLocation(book.id, chapter, { scrollY: 0 });
	    this.navigate('bible-reading');
	    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    }
    return;
}

const openBibleChaptersBtn = e.target.closest('[data-action="open-bible-chapters"]');
if (openBibleChaptersBtn) {
    if (this.currentView === 'bible-reading') {
        this.openBibleReaderPicker({ startAtCurrentBook: true });
        return;
    }

	this.stopBibleChapterVoice(true);
	this.selectedBibleChapter = null;
	this.bibleChapterPickerMode = true;
    this.skipBibleAutoRestoreOnce = true;
	this.navigate('bible');
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    return;
}

const clearBibleBookBtn = e.target.closest('[data-action="clear-bible-book"]');
if (clearBibleBookBtn) {
	this.selectedBibleBook = null;
	this.selectedBibleChapter = null;
	this.bibleChapterPickerMode = false;
    this.skipBibleAutoRestoreOnce = true;
	this.saveBibleBooksMode();
	this.navigate('bible');
    return;
}
         
const openBibleChapterBtn = e.target.closest('[data-action="open-bible-chapter"]');
if (openBibleChapterBtn) {
    const bookId = openBibleChapterBtn.getAttribute('data-book-id');
    const chapter = Number(openBibleChapterBtn.getAttribute('data-chapter'));

	this.selectedBibleBook = bookId;
	this.selectedBibleChapter = chapter;
	this.bibleChapterPickerMode = false;
	this.saveBibleLastLocation(bookId, chapter, { scrollY: 0 });

	this.navigate('bible-reading');
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    return;
}

const prevChapterBtn = e.target.closest('[data-action="bible-prev-chapter"]');
if (prevChapterBtn) {
    if (this.selectedBibleChapter > 1) {
	    this.stopBibleChapterVoice(true);
	    this.selectedBibleChapter -= 1;
	    this.saveBibleLastLocation(this.selectedBibleBook, this.selectedBibleChapter, { scrollY: 0 });
	    this.navigate('bible-reading');
    }
    return;
}

const nextChapterBtn = e.target.closest('[data-action="bible-next-chapter"]');
if (nextChapterBtn) {
    const currentBook = this.bibleBooks.find(b => b.id === this.selectedBibleBook);

    if (currentBook && this.selectedBibleChapter < currentBook.chapters) {
	    this.stopBibleChapterVoice(true);
	    this.selectedBibleChapter += 1;
	    this.saveBibleLastLocation(this.selectedBibleBook, this.selectedBibleChapter, { scrollY: 0 });
	    this.navigate('bible-reading');
    }
    return;
}

const devotionalStepBtn = e.target.closest('[data-action="devotional-step"]');
if (devotionalStepBtn) {
    const date = devotionalStepBtn.getAttribute('data-date');
    const stepId = devotionalStepBtn.getAttribute('data-step');

    this.setActiveDevotionalStep(stepId);
    if (devotionalStepBtn.closest('.sliding-notebook-panel')) {
        const reading = await this.getReadingByDate(date);
        this.openSlidingNotebook(reading);
        return;
    }
    this.rerenderCurrentReadingView(date, true);
    return;
}

const devotionalPrevBtn = e.target.closest('[data-action="devotional-prev"]');
if (devotionalPrevBtn) {
    const date = devotionalPrevBtn.getAttribute('data-date');
    const steps = this.getDevotionalSteps();
    const currentIndex = steps.findIndex(step => step.id === this.getActiveDevotionalStep());

    if (currentIndex > 0) {
        this.setActiveDevotionalStep(steps[currentIndex - 1].id);
        if (devotionalPrevBtn.closest('.sliding-notebook-panel')) {
            const reading = await this.getReadingByDate(date);
            this.openSlidingNotebook(reading);
            return;
        }
        this.rerenderCurrentReadingView(date, true);
    }
    return;
}

const devotionalNextBtn = e.target.closest('[data-action="devotional-next"]');
if (devotionalNextBtn) {
    const date = devotionalNextBtn.getAttribute('data-date');
    const steps = this.getDevotionalSteps();
    const currentIndex = steps.findIndex(step => step.id === this.getActiveDevotionalStep());

    if (currentIndex >= 0 && currentIndex < steps.length - 1) {
        this.setActiveDevotionalStep(steps[currentIndex + 1].id);
        if (devotionalNextBtn.closest('.sliding-notebook-panel')) {
            const reading = await this.getReadingByDate(date);
            this.openSlidingNotebook(reading);
            return;
        }
        this.rerenderCurrentReadingView(date, true);
    }
    return;
}

const noteGuideBtn = e.target.closest('[data-action="toggle-note-guide"]');
if (noteGuideBtn) {
    e.stopPropagation();

    const section = noteGuideBtn.closest('.note-section');
    const panel = section?.querySelector('.note-guide-panel');

    if (!panel) return;

    const isHidden = panel.hasAttribute('hidden');

    this.$content.querySelectorAll('.note-guide-panel').forEach(item => {
        if (item !== panel) item.setAttribute('hidden', '');
    });

    this.$content.querySelectorAll('[data-action="toggle-note-guide"]').forEach(btn => {
        if (btn !== noteGuideBtn) btn.setAttribute('aria-expanded', 'false');
    });

    if (isHidden) {
        panel.removeAttribute('hidden');
        noteGuideBtn.setAttribute('aria-expanded', 'true');
    } else {
        panel.setAttribute('hidden', '');
        noteGuideBtn.setAttribute('aria-expanded', 'false');
    }

    return;
}
           
const noteSection = e.target.closest('.note-section');
    if (noteSection) {
        const textarea = noteSection.querySelector('.note-textarea');
        if (!textarea) return;

        this.activeNoteField = textarea.getAttribute('data-field') || null;

        this.$content.querySelectorAll('.note-section').forEach(section => {
            section.classList.remove('active');
        });

        this.$content.querySelectorAll('.note-textarea').forEach(item => {
            item.classList.remove('active');
        });

        noteSection.classList.add('active');
        textarea.classList.add('active');
        textarea.focus();

        return;
    }
            
            const dailyBibleBtn = e.target.closest('[data-action="open-daily-bible"]');
            if (dailyBibleBtn) {
                this.openDailyBibleChapter(dailyBibleBtn.getAttribute('data-date'));
                return;
            }

            const introVideoBtn = e.target.closest('[data-action="load-intro-video"]');
            if (introVideoBtn) {
                e.preventDefault();
                this.loadIntroVideo(introVideoBtn);
                return;
            }

            // Marcar como leído
            const markBtn = e.target.closest('[data-action="mark-read"]');
            if (markBtn) {
                const date = markBtn.getAttribute('data-date');
                const reading = await this.getReadingByDate(date);
                this.trackAnalyticsOnce(`reading_start:${date}`, 'reading_start', this.getReadingAnalyticsParams(reading, this.currentView === 'home' ? 'home' : 'reading'));
                this.markAsRead(date);
                this.trackAnalyticsEvent('reading_complete', this.getReadingAnalyticsParams(reading, this.currentView === 'home' ? 'home' : 'reading'));
                this.rerenderCurrentReadingView(date);
                return;
            }
            
            // Compartir
          const shareBtn = e.target.closest('[data-action="share-reading"]');
          if (shareBtn) {
            const date = shareBtn.getAttribute('data-date');
            const reading = await this.getReadingByDate(date);

        if (reading) {
        const rawHtml = this.getDailyReadingText(reading);

        const cleanText = rawHtml
            .replace(/<\/p>\s*<p>/g, '\n\n')
            .replace(/<br\s*\/?>/g, '\n')
            .replace(/<[^>]+>/g, '')
            .trim();

       const appLink = buildAcquisitionUrl('reading_share');

        const shareText = `📖 SU VOZ A DIARIO
        ━━━━━━━━━━
        Pasaje: ${reading.reference}
        Versión: ${this.currentVersion.toUpperCase()}
        ━━━━━━━━━━

        ${cleanText}

        ━━━━━━━━━━
        Continúa meditando en la Palabra con Su Voz:
        ${appLink}`;

       if (navigator.share) {
           navigator.share({ title: 'Su voz a diario', text: shareText })
                .then(() => this.trackAnalyticsEvent('share', {
                    content_type: 'daily_reading',
                    method: 'native_share',
                    source: this.currentView === 'home' ? 'home' : 'reading'
                }))
                .catch(error => {
                    if (error?.name !== 'AbortError') {
                        console.warn('[Share] No se pudo compartir la lectura:', error);
                    }
                });
       } else if (navigator.clipboard) {
            navigator.clipboard.writeText(shareText)
                .then(() => {
                    this.trackAnalyticsEvent('share', {
                        content_type: 'daily_reading',
                        method: 'clipboard',
                        source: this.currentView === 'home' ? 'home' : 'reading'
                    });
                    this.showToast('Lectura copiada al portapapeles');
                })
                .catch(error => {
                    console.warn('[Share] No se pudo copiar la lectura:', error);
                });
        }
    }
    return;
}

const dailyReadingVoiceToggleBtn = e.target.closest('[data-action="daily-reading-voice-toggle"]');
if (dailyReadingVoiceToggleBtn) {
    const date = dailyReadingVoiceToggleBtn.getAttribute('data-date');
    const version = this.currentVersion;
    const reading = await this.getReadingByDate(date);
    if (dailyReadingVoiceToggleBtn.isConnected === false || this.currentVersion !== version) return;
    const text = this.getCleanDailyReadingText(reading, this.getDailyReadingText(reading, version));

    const isStarting = this.dailyReadingVoice.date !== date || this.dailyReadingVoice.status === 'idle';
    if (isStarting && dailyReadingVoiceToggleBtn.closest('.daily-reading-entry')) this.startReadingPassage(date);
    this.pauseOrResumeDailyReadingVoice(date, text, version);
    return;
}

const dailyReadingVoiceStopBtn = e.target.closest('[data-action="daily-reading-voice-stop"]');
if (dailyReadingVoiceStopBtn) {
    this.stopDailyReadingVoice();
    return;
}

if (e.target.closest('[data-action="return-to-bible-audio"]')) {
    this.continuousReader?.returnToVoice(this.bibleChapterVoice);
    return;
}

const bibleChapterVoiceToggleBtn = e.target.closest('[data-action="bible-chapter-voice-toggle"]');
if (bibleChapterVoiceToggleBtn) {
    const key = bibleChapterVoiceToggleBtn.getAttribute('data-key');
    const reference = bibleChapterVoiceToggleBtn.getAttribute('data-reference') || '';
    const entry = this.continuousReader?.findVoice(key);
    const book = entry?.book || this.bibleBooks.find(item => item.id === this.selectedBibleBook);
    const verses = this.getBibleChapterVoiceVerses(
        entry?.data || this.currentBibleChapterData,
        book?.name || 'Biblia',
        entry?.chapter || Number(this.selectedBibleChapter)
    );
    this.toggleBibleChapterVoice(key, verses, reference);
    return;
}

const bibleChapterVoiceStopBtn = e.target.closest('[data-action="bible-chapter-voice-stop"]');
if (bibleChapterVoiceStopBtn) {
    this.stopBibleChapterVoice();
    return;
}

const prevDayBtn = e.target.closest('[data-action="home-prev-day"]');
if (prevDayBtn) {
    this.changeHomeDay(-1).catch(error => {
        console.warn('[Readings] No se pudo cambiar al día anterior:', error);
    });
    return;
}

const nextDayBtn = e.target.closest('[data-action="home-next-day"]');
if (nextDayBtn) {
    this.changeHomeDay(1).catch(error => {
        console.warn('[Readings] No se pudo cambiar al día siguiente:', error);
    });
    return;
}
           
const donateBtn = e.target.closest('[data-action="donate"]');
if (donateBtn) {
    window.open('https://paypal.me/suvozadiario', '_blank');
    this.showToast('Serás redirigido a PayPal');
    return;
}

const journeyButton = e.target.closest('[data-journey]');
if (journeyButton) {
    try { await handleJourney(this, journeyButton); this.updateStreakUI(); }
    catch (error) { this.showToast(error.message || 'No se pudo guardar. Tus datos anteriores se conservan.'); }
    return;
}

const selectStatsDayBtn = e.target.closest('[data-action="select-stats-day"]');
if (selectStatsDayBtn) {
    const date = selectStatsDayBtn.getAttribute('data-date');

    if (date) {
        this.selectedStatsDate = date;
        this.journeySelected = true;
        this.renderStats();
        const history = this.$content.querySelector(".journey-history");
        if (history) history.open = true;
    }
    return;
}

const statsOpenReadingBtn = e.target.closest('[data-action="stats-open-reading"]');
if (statsOpenReadingBtn) {
    const date = statsOpenReadingBtn.getAttribute('data-date');

    if (date) {
        this.navigate('reading', date);
    }
    return;
}

const statsOpenResponseBtn = e.target.closest('[data-action="stats-open-response"]');
if (statsOpenResponseBtn) {
    const date = statsOpenResponseBtn.getAttribute('data-date');

    if (date) {
        const session = getJourney(localStorage).sessions.find(item => item.readingId === date && !item.legacy);
        if (session) { this.navigate('meditations-history', session.id); return; }
        this.currentMeditationSessionId = null;
        const note = this.storage.get(this.getNoteKey(date), {});
        this.openNoteDate = date;
        this.activeNoteField = note.oracion?.trim() ? 'oracion' : null;
        this.navigate('reading', date);
    }
    return;
}

const statsOpenMemoryBtn = e.target.closest('[data-action="stats-open-memory"]');
if (statsOpenMemoryBtn) {
    const date = statsOpenMemoryBtn.getAttribute('data-date');

    if (date) {
        this.navigate('reading', date);
    }
    return;
}

const statsOpenBookBtn = e.target.closest('[data-action="stats-open-book"]');
if (statsOpenBookBtn) {
    const date = statsOpenBookBtn.getAttribute('data-date');

    if (date) {
        this.navigate('reading', date);
    }
    return;
}

const statsOpenMomentBtn = e.target.closest('[data-action="stats-open-moment"]');
if (statsOpenMomentBtn) {
    const date = statsOpenMomentBtn.getAttribute('data-date');
    const kind = statsOpenMomentBtn.getAttribute('data-kind');

    if (date) {
        if (kind === 'Reflexión') {
            this.openNoteDate = date;
        }
        this.navigate('reading', date);
    }
    return;
}

const shareCommunityBtn = e.target.closest('[data-action="share-community-reflection"]');
if (shareCommunityBtn) {
    this.communityFormOpen = !this.communityFormOpen;
    const draft = this.ensureCommunityDraftContext(this.loadCommunityDraftState());
    this.updateCommunityDraftState({
        formOpen: this.communityFormOpen,
        intent: 'reflection',
        readingDate: draft.readingDate,
        reference: draft.reference
    }, { immediate: true });

    if ('vibrate' in navigator) {
        navigator.vibrate(25);
    }

    if (!this.renderCommunityComposerLocally()) {
        this.renderCommunity({
            showSkeleton: false,
            preserveAnchor: true,
            skipTargetLookup: true
        }).catch(error => {
            console.error('[Community] Error actualizando formulario:', error);
        });
    }
    return;
}

const toggleCommunityGuidelinesBtn = e.target.closest('[data-action="toggle-community-guidelines"]');
if (toggleCommunityGuidelinesBtn) {
    this.communityGuidelinesOpen = !this.communityGuidelinesOpen;
    this.renderCommunity({
        showSkeleton: false,
        preserveAnchor: true,
        skipTargetLookup: true
    }).catch(error => {
        console.error('[Community] Error mostrando normas:', error);
    });
    return;
}

const updateCommunityDraftContextBtn = e.target.closest('[data-action="update-community-draft-context"]');
if (updateCommunityDraftContextBtn) {
    const todayContext = this.getCommunityTodayContext();
    this.updateCommunityDraftState({
        readingDate: todayContext.readingDate,
        reference: todayContext.reference,
        formOpen: true
    }, { immediate: true });
    this.showToast('Borrador actualizado a la lectura de hoy');
    this.communityFormOpen = true;
    if (!this.renderCommunityComposerLocally()) {
        this.renderCommunity({
            showSkeleton: false,
            preserveAnchor: true,
            skipTargetLookup: true
        }).catch(error => {
            console.error('[Community] Error actualizando lectura del borrador:', error);
        });
    }
    return;
}

const retryCommunityBtn = e.target.closest('[data-action="retry-community"]');
if (retryCommunityBtn) {
    this.invalidateCommunityCache();
    this.renderCommunity().catch(error => {
        this.renderCommunityLoadError(error);
    });
    return;
}

const loadMoreCommunityBtn = e.target.closest('[data-action="load-more-community-posts"]');
if (loadMoreCommunityBtn) {
    loadMoreCommunityBtn.disabled = true;
    loadMoreCommunityBtn.textContent = 'Cargando...';

    await this.loadMoreCommunityPosts();

    this.renderCommunity({
        showSkeleton: false,
        preserveAnchor: true
    }).catch(error => {
        console.error('[Community] Error cargando más ecos:', error);
    });
    return;
}

const toggleCommunityHistoryBtn = e.target.closest('[data-action="toggle-community-history"]');
if (toggleCommunityHistoryBtn) {
    this.communityMode = this.communityMode === 'history' ? 'recent' : 'history';
    this.syncCommunityLegacyState();
    this.scrollWindowInstantly(0);
    this.renderCommunity({ showSkeleton: false }).catch(error => {
        console.error('[Community] Error cambiando de sección:', error);
    });
    return;
}

const cancelCommunityBtn = e.target.closest('[data-action="cancel-community-form"]');
if (cancelCommunityBtn) {
    this.flushCommunityDraftFromDOM();
    this.communityFormOpen = false;
    this.updateCommunityDraftState({ formOpen: false }, { immediate: true });

    if ('vibrate' in navigator) {
        navigator.vibrate(20);
    }

    if (!this.renderCommunityComposerLocally()) {
        this.renderCommunity({
            showSkeleton: false,
            preserveAnchor: true,
            skipTargetLookup: true
        }).catch(error => {
            console.error('[Community] Error cerrando formulario:', error);
        });
    }
    return;
}

const discardCommunityDraftBtn = e.target.closest('[data-action="discard-community-draft"]');
if (discardCommunityDraftBtn) {
    this.discardCommunityDraft();
    this.showToast('Borrador descartado');
    this.renderCommunityComposerLocally();
    return;
}
           
const publishCommunityBtn = e.target.closest('[data-action="publish-community-reflection"]');
if (publishCommunityBtn) {
    if (this.communityPostSubmitting) {
        return;
    }

    if (!navigator.onLine) {
        this.showToast('Necesitas conexión a internet para publicar en Comunidad.');
        return;
    }

    const nameInput = document.getElementById('community-name');
    const anonymousInput = document.getElementById('community-anonymous');
    const reflectionInput = document.getElementById('community-reflection');

    let reflectionText = sanitizeCommunityHtml(reflectionInput?.innerHTML || '');
    let plainTextLength = reflectionInput ? (reflectionInput.textContent || '').trim().length : 0;

    if (plainTextLength > 1200) {
        this.showToast('Lo compartido no puede exceder 1200 caracteres');
        if (reflectionInput) reflectionInput.focus();
        return;
    }

    const validation = Sanitizer.validateText(reflectionText);
    if (!validation.valid) {
        this.showToast(validation.message);

        if (reflectionInput) {
            reflectionInput.focus();
            reflectionInput.classList.add('error');

            setTimeout(() => {
                reflectionInput.classList.remove('error');
            }, 2000);
        }

        return;
    }

    reflectionText = Sanitizer.sanitizeText(reflectionText);

    const typedName = nameInput ? nameInput.value.trim() : '';
    const isAnonymous = anonymousInput ? anonymousInput.checked : true;
    const displayName = isAnonymous
        ? 'Anónimo'
        : (Sanitizer.sanitizeUsername(typedName) || 'Anónimo');

    if (!isAnonymous && !(await this.ensureCommunityIdentityForParticipation())) {
        return;
    }

    this.saveCommunityPreferences({
        isAnonymous,
        name: typedName
    });

    if (!this.currentUser) {
        this.showToast('No se pudo identificar al usuario');
        return;
    }

    const draftState = this.ensureCommunityDraftContext(this.loadCommunityDraftState());
    const todayStr = draftState.readingDate;
    const todayReading = this.getReadingMetadataByDate(todayStr);

    const newPost = {
        reference: draftState.reference || (todayReading ? todayReading.reference : 'Lectura del día'),
        name: displayName,
        text: reflectionText,
        date: todayStr,
        isAnonymous,
        intent: draftState.intent === 'dailyQuestionResponse' ? 'dailyQuestionResponse' : 'reflection'
    };

    this.communityPostSubmitting = true;
    publishCommunityBtn.disabled = true;
    const originalPublishText = publishCommunityBtn.textContent;
    publishCommunityBtn.textContent = 'Publicando...';

    const result = await this.addCommunityPost(newPost);

    if (!result.success) {
        this.communityPostSubmitting = false;
        publishCommunityBtn.disabled = false;
        publishCommunityBtn.textContent = originalPublishText;
        this.showToast(result.message || 'No se pudo compartir lo que Dios te habló');
        return;
    }

    this.trackAnalyticsEvent('community_post', {
        post_type: newPost.intent === 'dailyQuestionResponse' ? 'daily_question_response' : 'reflection',
        entry_point: newPost.intent === 'dailyQuestionResponse' ? 'daily_question' : 'direct'
    });

    if (newPost.intent === 'dailyQuestionResponse') {
        this.trackAnalyticsEvent('daily_question_response_publish', {
            reading_date: todayStr,
            question_id: `daily_${todayStr}`
        });
    }

    if ('vibrate' in navigator) {
        navigator.vibrate(30);
    }

    this.communityFormOpen = false;
    this.clearCommunityDraft();

    if (reflectionInput) reflectionInput.value = '';

    this.showToast('Gracias por compartir lo que Dios te habló');

    this.$content.querySelector('.community-form-card')?.remove();

    this.setCommunityShareButtonState(false);

    this.communityMode = 'recent';
    this.invalidateCommunityCache('recent');
    this.renderCommunity({
        showSkeleton: false,
        preserveOnError: true,
        forceRefresh: true,
        targetPostId: result.id
    }).catch(error => {
        console.warn('[Community] No se pudo sincronizar la publicación en segundo plano:', error);
    });
    this.communityPostSubmitting = false;
    return;
}
           
const deleteCommunityBtn = e.target.closest('[data-action="delete-community-post"]');
if (deleteCommunityBtn) {
    const postId = deleteCommunityBtn.getAttribute('data-id') || deleteCommunityBtn.getAttribute('data-post-id');

    if (confirm('¿Deseas eliminar este eco de la lectura?')) {
        const success = await this.deleteCommunityPost(postId);

        if (!success) {
            this.showToast('No se pudo eliminar este eco');
            return;
        }

         this.invalidateCommunityCache(); 

        if ('vibrate' in navigator) {
            navigator.vibrate(20);
        }

        this.showToast('Eco eliminado');
        this.handleRoute().catch(error => {
            console.error('[Route] Error actualizando comunidad:', error);
        });
    }

    return;
}

const richToolbarBtn = e.target.closest('.rich-toolbar-btn');
if (richToolbarBtn) {
    e.preventDefault();
    const format = richToolbarBtn.getAttribute('data-format');
    if (format) {
        this.applyRichFormatToComposer(format);
    }
    return;
}

const openAvatarPickerBtn = e.target.closest('[data-action="open-avatar-picker"]');
if (openAvatarPickerBtn) {
    this.openAvatarPickerModal();
    return;
}

const openCommunityIdentityBtn = e.target.closest('[data-action="open-community-identity"]');
if (openCommunityIdentityBtn) {
    await this.openCommunityIdentityModal();
    return;
}

const closeAvatarPickerBtn = e.target.closest('[data-action="close-avatar-picker"]');
if (closeAvatarPickerBtn) {
    const modal = document.getElementById('avatarPickerModal');
    if (modal) modal.remove();
    return;
}

const closeCommunityIdentityBtn = e.target.closest('[data-action="close-community-identity"]');
if (closeCommunityIdentityBtn || e.target.id === 'communityIdentityModal') {
    document.getElementById('communityIdentityModal')?.remove();
    return;
}

const communityIdentityAvatarBtn = e.target.closest('[data-action="select-community-avatar"]');
if (communityIdentityAvatarBtn) {
    const avatarId = communityIdentityAvatarBtn.getAttribute('data-avatar-id');
    if (avatarId && window.AvatarPicker?.isValidAvatarId?.(avatarId)) {
        this.selectedCommunityAvatarId = avatarId;
        document.querySelectorAll('[data-action="select-community-avatar"]').forEach(btn => btn.classList.remove('is-selected'));
        communityIdentityAvatarBtn.classList.add('is-selected');
        this.updateCommunityIdentityPreview();
    }
    return;
}

const communityIdentityColorBtn = e.target.closest('[data-action="select-community-color"]');
if (communityIdentityColorBtn) {
    const colorId = communityIdentityColorBtn.getAttribute('data-color-id');
    if (colorId && window.AvatarPicker?.isValidColorId?.(colorId)) {
        this.selectedCommunityColorId = colorId;
        document.querySelectorAll('[data-action="select-community-color"]').forEach(btn => btn.classList.remove('is-selected'));
        communityIdentityColorBtn.classList.add('is-selected');
        this.updateCommunityIdentityPreview();
    }
    return;
}

const saveCommunityIdentityBtn = e.target.closest('[data-action="save-community-identity"]');
if (saveCommunityIdentityBtn) {
    await this.saveCommunityIdentity();
    return;
}

const avatarIconBtn = e.target.closest('.avatar-icon-btn');
if (avatarIconBtn) {
    const icon = avatarIconBtn.getAttribute('data-icon');
    if (icon) {
        this.selectedAvatarIcon = icon;
        document.querySelectorAll('.avatar-icon-btn').forEach(b => b.classList.remove('is-selected'));
        avatarIconBtn.classList.add('is-selected');
        this.updateAvatarPickerPreview();
    }
    return;
}

const avatarColorBtn = e.target.closest('.avatar-color-btn');
if (avatarColorBtn) {
    const color = avatarColorBtn.getAttribute('data-color');
    if (color) {
        this.selectedAvatarColor = color;
        document.querySelectorAll('.avatar-color-btn').forEach(b => b.classList.remove('is-selected'));
        avatarColorBtn.classList.add('is-selected');
        this.updateAvatarPickerPreview();
    }
    return;
}

const saveAvatarBtn = e.target.closest('[data-action="save-avatar-selection"]');
if (saveAvatarBtn) {
    this.saveAvatarSelection();
    return;
}

const openThreadBtn = e.target.closest('[data-action="open-community-thread"]');
if (openThreadBtn) {
    const postId = openThreadBtn.getAttribute('data-post-id');
    this.openCommunityThread(postId);
    return;
}

const backToCommunityBtn = e.target.closest('[data-action="back-to-community"]');
if (backToCommunityBtn) {
    window.location.hash = '#community';
    return;
}

const publishThreadReplyBtn = e.target.closest('[data-action="publish-thread-reply"]');
if (publishThreadReplyBtn) {
    if (this.communityReplySubmitting) return;

    if (!navigator.onLine) {
        this.showToast('Necesitas conexión a internet para publicar en Comunidad.');
        return;
    }

    const postId = publishThreadReplyBtn.getAttribute('data-post-id');
    const textarea = document.getElementById('communityThreadTextarea');
    const text = (textarea?.value || '').trim();

    if (!text) {
        this.showToast('Escribe una respuesta');
        return;
    }

    if (!this.currentUser) {
        this.showToast('No se pudo identificar al usuario');
        return;
    }

    const anonCheckbox = document.getElementById('communityThreadAnonCheckbox');
    const isAnonymous = anonCheckbox ? anonCheckbox.checked : (this.getUserCommunityPreferences().isAnonymous !== false);

    this.setUserCommunityPreferences({ isAnonymous });

    const userPrefs = this.getUserCommunityPreferences();
    const displayName = isAnonymous ? 'Anónimo' : 
        (Sanitizer.sanitizeUsername(this.communityIdentityProfile?.displayName || userPrefs.name || this.currentUser?.displayName) || 'Hermano(a)');

    if (!isAnonymous && !(await this.ensureCommunityIdentityForParticipation())) {
        return;
    }

    this.communityReplySubmitting = true;
    publishThreadReplyBtn.disabled = true;
    const originalText = publishThreadReplyBtn.textContent;
    publishThreadReplyBtn.textContent = 'Enviando...';

    const result = await this.addCommunityReply({
        postId,
        name: displayName,
        text,
        date: this.getTodayDateStr(),
        isAnonymous
    });

    if (!result.success) {
        this.communityReplySubmitting = false;
        publishThreadReplyBtn.disabled = false;
        publishThreadReplyBtn.textContent = originalText;
        this.showToast(result.message || 'No se pudo guardar la respuesta');
        return;
    }

    if (this.communityThreadState && this.communityThreadState.post) {
        this.communityThreadState.post.replyCount = (this.communityThreadState.post.replyCount || 0) + 1;
    }
    const feedState = this.getCommunityFeedState();
    if (feedState) {
        [feedState.recent?.posts, feedState.history?.posts].forEach(postsArr => {
            if (postsArr) {
                const targetP = postsArr.find(p => p.id === postId);
                if (targetP) {
                    targetP.replyCount = (targetP.replyCount || 0) + 1;
                }
            }
        });
    }

    this.showToast('Respuesta publicada');
    this.trackAnalyticsEvent('community_reply', {
        entry_point: 'direct'
    });
    this.communityReplySubmitting = false;
    await this.renderCommunityThread(postId);
    return;
}

const deleteThreadReplyBtn = e.target.closest('[data-action="delete-thread-reply"]');
if (deleteThreadReplyBtn) {
    const replyId = deleteThreadReplyBtn.getAttribute('data-reply-id');
    const postId = deleteThreadReplyBtn.getAttribute('data-post-id');

    if (confirm('¿Deseas eliminar esta respuesta?')) {
        const success = await this.deleteCommunityReply(replyId);
        if (!success) {
            this.showToast('No se pudo eliminar la respuesta');
            return;
        }

        if (this.communityThreadState && this.communityThreadState.post) {
            this.communityThreadState.post.replyCount = Math.max(0, (this.communityThreadState.post.replyCount || 1) - 1);
        }
        const feedState = this.getCommunityFeedState();
        if (feedState) {
            [feedState.recent?.posts, feedState.history?.posts].forEach(postsArr => {
                if (postsArr) {
                    const targetP = postsArr.find(p => p.id === postId);
                    if (targetP) {
                        targetP.replyCount = Math.max(0, (targetP.replyCount || 1) - 1);
                    }
                }
            });
        }

        this.showToast('Respuesta eliminada');
        await this.renderCommunityThread(postId);
    }
    return;
}

const respondDailyQuestionBtn = e.target.closest('[data-action="respond-daily-question"]');
if (respondDailyQuestionBtn) {
    const readingDate = respondDailyQuestionBtn.getAttribute('data-date');
    const reference = respondDailyQuestionBtn.getAttribute('data-reference');
    const readingMetadata = this.getReadingMetadataByDate(readingDate);
    const reading = await this.getReadingByDate(readingDate);

    this.trackAnalyticsOnce(`reading_start:${readingDate}`, 'reading_start', this.getReadingAnalyticsParams(reading, 'home'));
    this.trackAnalyticsEvent('daily_question_response_start', {
        reading_date: readingDate,
        question_id: `daily_${readingDate}`
    });

    this.updateCommunityDraftState({
        readingDate: readingDate,
        reference: reference || readingMetadata?.reference || 'Lectura del día',
        intent: 'dailyQuestionResponse',
        formOpen: true
    }, { immediate: true });

    this.communityFormOpen = true;
    this.setCommunityEntryPoint('daily_question');
    this.navigate('community');
    return;
}

const openEcosBtn = e.target.closest('[data-action="open-reading-community-ecos"]');
if (openEcosBtn) {
    const readingDate = openEcosBtn.getAttribute('data-date');
    const reference = openEcosBtn.getAttribute('data-reference');
    this.communityPassageFilter = {
        date: readingDate,
        reference: reference,
        label: reference || 'Lectura de hoy'
    };
    this.setCommunityEntryPoint('reading_ecos');
    this.navigate('community');
    return;
}

const clearPassageFilterBtn = e.target.closest('[data-action="clear-community-passage-filter"]');
if (clearPassageFilterBtn) {
    this.communityPassageFilter = null;
    this.renderCommunity({ preserveOnError: true });
    return;
}

const openCommunityRefBtn = e.target.closest('[data-action="open-community-bible-reference"]');
if (openCommunityRefBtn) {
    e.preventDefault();
    e.stopPropagation();
    const reference = openCommunityRefBtn.getAttribute('data-reference');
    this.openCommunityBibleReference(reference);
    return;
}

const safetyAction = e.target.closest('[data-action="report-community-content"], [data-action="block-community-author"], [data-action="show-blocked-authors"], [data-action="show-moderation-queue"]');
if (safetyAction) {
    this.closePostMenus();
    const target = { type: safetyAction.dataset.contentType, id: safetyAction.dataset.contentId };
    try {
        if (!this.moderation) throw new Error('No se pudo abrir el control de seguridad.');
        if (safetyAction.dataset.action === 'report-community-content') this.moderation.showReportDialog(target);
        else if (safetyAction.dataset.action === 'block-community-author') await this.moderation.blockAuthor(target);
        else if (safetyAction.dataset.action === 'show-blocked-authors') await this.moderation.showBlockedAuthors();
        else await this.moderation.showModerationQueue();
    } catch (error) { this.showToast(error.message || 'No se pudo completar la acción.'); }
    return;
}

const toggleMenuBtn = e.target.closest('[data-action="toggle-post-menu"]');
if (toggleMenuBtn) {
    const postId = toggleMenuBtn.getAttribute('data-post-id');
    const dropdown = document.getElementById(`post-menu-${postId}`);
    if (dropdown) {
        const isOpen = dropdown.classList.contains('open');
        this.closePostMenus();
        if (!isOpen) {
            toggleMenuBtn.setAttribute('aria-expanded', 'true');
            dropdown.classList.add('open');
            dropdown.style.display = 'flex';
        }
    }
    return;
}

const setSectionBtn = e.target.closest('[data-action="set-community-section"]');
if (setSectionBtn) {
    const section = setSectionBtn.getAttribute('data-section');
    if (['reflections', 'prayer'].includes(section)) {
        this.flushCommunityDraftFromDOM();
        this.communitySection = section;
        await this.navigateToPushHash(section === 'prayer' ? '#community?section=prayer' : '#community');
    }
    return;
}

const refreshCommunityBtn = e.target.closest('[data-action="refresh-community"]');
if (refreshCommunityBtn) {
    this.flushCommunityDraftFromDOM();
    refreshCommunityBtn.disabled = true;
    const rendered = await this.renderCommunity({ forceRefresh: true, showSkeleton: false, resetScrollTop: true });
    if (rendered) await this.markCommunityAsSeen();
    if (refreshCommunityBtn.isConnected) refreshCommunityBtn.disabled = false;
    return;
}

const setDiscoveryFilterBtn = e.target.closest('[data-action="set-discovery-filter"]');
if (setDiscoveryFilterBtn) {
    const targetFilter = setDiscoveryFilterBtn.getAttribute('data-filter');
    if (targetFilter) {
        const currentFilter = this.getCommunityDiscoveryFilter();
        if (currentFilter !== targetFilter) {
            this.saveCommunityDiscoveryScrollPosition(currentFilter);
            this.setCommunityDiscoveryFilter(targetFilter);
            const targetHash = targetFilter === 'all' ? '#community' : `#community?filter=${targetFilter}`;
            if (window.location.hash !== targetHash) {
                window.location.hash = targetHash;
            } else {
                this.renderCommunity({ showSkeleton: false }).then(() => {
                    this.restoreCommunityDiscoveryScrollPosition(targetFilter);
                });
            }
        }
    }
    return;
}

const retryDiscoveryBtn = e.target.closest('[data-action="retry-community-discovery"]');
if (retryDiscoveryBtn) {
    const filter = this.getCommunityDiscoveryFilter();
    const state = this.getCommunityDiscoveryState(filter);
    if (state) {
        state.loaded = false;
        state.error = null;
    }
    this.renderCommunity({ forceRefresh: true }).catch(error => {
        console.error('[CommunityDiscovery] Error al reintentar:', error);
    });
    return;
}

const retryPrayerBtn = e.target.closest('[data-action="retry-community-prayer"]');
if (retryPrayerBtn) {
    this.resetCommunityPrayerState();
    this.resetCommunityPrayerTestimonyState();
    this.communityPersonalPrayerStates = {};
    this.renderCommunity({ forceRefresh: true }).catch(error => {
        console.error('[CommunityPrayer] Error en reintento de oración:', error);
    });
    return;
}

const setPrayerTabBtn = e.target.closest('[data-action="set-prayer-tab"]');
if (setPrayerTabBtn) {
    const tab = setPrayerTabBtn.getAttribute('data-tab');
    if (['all', 'my-prayers', 'following', 'testimonies'].includes(tab)) {
        this.prayerTabFilter = tab;
        this.renderCommunity({ preserveOnError: true });
    }
    return;
}

const loadMorePrayersBtn = e.target.closest('[data-action="load-more-community-prayers"]');
if (loadMorePrayersBtn) {
    loadMorePrayersBtn.disabled = true;
    loadMorePrayersBtn.textContent = 'Cargando más…';
    const loading = ['my-prayers', 'following'].includes(this.prayerTabFilter)
        ? this.loadPersonalPrayerRequests(this.prayerTabFilter, { append: true }) : this.loadMoreCommunityPrayerPosts();
    loading.then(() => {
        this.renderCommunity({ preserveOnError: true, showSkeleton: false });
    }).catch(() => {
        this.showToast('No se pudieron cargar más peticiones');
        this.renderCommunity({ preserveOnError: true, showSkeleton: false });
    });
    return;
}

const loadMoreTestimoniesBtn = e.target.closest('[data-action="load-more-community-testimonies"]');
if (loadMoreTestimoniesBtn) {
    loadMoreTestimoniesBtn.disabled = true;
    loadMoreTestimoniesBtn.textContent = 'Cargando más testimonios…';
    this.loadMoreCommunityPrayerTestimonies().then(() => {
        this.renderCommunity({ preserveOnError: true, showSkeleton: false });
    }).catch(() => {
        this.showToast('No se pudieron cargar más testimonios');
        this.renderCommunity({ preserveOnError: true, showSkeleton: false });
    });
    return;
}

const openPrayerFormBtn = e.target.closest('[data-action="open-community-prayer-form"]');
if (openPrayerFormBtn) {
    this.prayerFormOpen = true;
    this.renderCommunity({ preserveOnError: true });
    return;
}

const cancelPrayerFormBtn = e.target.closest('[data-action="cancel-community-prayer-form"]');
if (cancelPrayerFormBtn) {
    this.prayerFormOpen = false;
    this.renderCommunity({ preserveOnError: true });
    return;
}

const discardPrayerDraftBtn = e.target.closest('[data-action="discard-community-prayer-draft"]');
if (discardPrayerDraftBtn) {
    this.clearCommunityPrayerDraft();
    this.prayerFormOpen = false;
    this.renderCommunity({ preserveOnError: true });
    return;
}

const publishPrayerBtn = e.target.closest('[data-action="publish-community-prayer"]');
if (publishPrayerBtn) {
    const textEl = document.getElementById('community-prayer-text');
    const anonEl = document.getElementById('community-prayer-anonymous');
    const text = textEl ? textEl.value : '';
    const isAnonymous = anonEl ? anonEl.checked : false;

    publishPrayerBtn.disabled = true;
    publishPrayerBtn.textContent = 'Publicando…';

    this.addCommunityPrayerPost({ text, isAnonymous }).then(res => {
        if (res.success) {
            this.prayerFormOpen = false;
            this.showToast('¡Petición de oración compartida!');
            this.renderCommunity({ forceRefresh: true });
        } else {
            publishPrayerBtn.disabled = false;
            publishPrayerBtn.textContent = 'Publicar petición';
            this.showToast(res.message || 'No se pudo publicar la petición');
        }
    }).catch(err => {
        publishPrayerBtn.disabled = false;
        publishPrayerBtn.textContent = 'Publicar petición';
        this.showToast('Error al publicar petición');
    });
    return;
}

const toggleCommitmentBtn = e.target.closest('[data-action="toggle-prayer-commitment"]');
if (toggleCommitmentBtn) {
    const requestId = toggleCommitmentBtn.getAttribute('data-request-id');
    if (requestId) {
        this.togglePrayerCommitment(requestId);
    }
    return;
}

const deletePrayerBtn = e.target.closest('[data-action="delete-community-prayer"]');
if (deletePrayerBtn) {
    const requestId = deletePrayerBtn.getAttribute('data-request-id');
    if (requestId) {
        this.prayerDeleteModalRequestId = requestId;
        this.renderCommunity({ preserveOnError: true });
    }
    return;
}

const closeDeleteModalBtn = e.target.closest('[data-action="close-prayer-delete-modal"]');
if (closeDeleteModalBtn) {
    this.prayerDeleteModalRequestId = null;
    this.renderCommunity({ preserveOnError: true });
    return;
}

const submitDeleteModalBtn = e.target.closest('[data-action="submit-prayer-delete-modal"]');
if (submitDeleteModalBtn) {
    const requestId = submitDeleteModalBtn.getAttribute('data-request-id') || this.prayerDeleteModalRequestId;
    if (requestId) {
        submitDeleteModalBtn.disabled = true;
        submitDeleteModalBtn.textContent = 'Eliminando…';
        this.deleteCommunityPrayerPost(requestId).then(ok => {
            if (ok) {
                this.prayerDeleteModalRequestId = null;
                this.renderCommunity({ preserveOnError: true });
            } else {
                submitDeleteModalBtn.disabled = false;
                submitDeleteModalBtn.textContent = 'Eliminar';
            }
        }).catch(() => {
            submitDeleteModalBtn.disabled = false;
            submitDeleteModalBtn.textContent = 'Eliminar';
        });
    }
    return;
}

const markAnsweredBtn = e.target.closest('[data-action="mark-community-prayer-answered"]');
if (markAnsweredBtn) {
    const requestId = markAnsweredBtn.getAttribute('data-request-id');
    if (requestId) {
        this.prayerAnsweredModalRequestId = requestId;
        this.renderCommunity({ preserveOnError: true });
    }
    return;
}

const closeAnsweredModalBtn = e.target.closest('[data-action="close-prayer-answered-modal"]');
if (closeAnsweredModalBtn) {
    this.prayerAnsweredModalRequestId = null;
    this.renderCommunity({ preserveOnError: true });
    return;
}

const submitAnsweredModalBtn = e.target.closest('[data-action="submit-prayer-answered-modal"]');
if (submitAnsweredModalBtn) {
    const requestId = submitAnsweredModalBtn.getAttribute('data-request-id') || this.prayerAnsweredModalRequestId;
    const answeredInput = document.getElementById('community-prayer-answered-input');
    const answeredText = answeredInput ? answeredInput.value : '';

    if (requestId) {
        submitAnsweredModalBtn.disabled = true;
        submitAnsweredModalBtn.textContent = 'Guardando…';
        this.markCommunityPrayerAnswered(requestId, answeredText).then(ok => {
            if (ok) {
                this.prayerAnsweredModalRequestId = null;
                this.renderCommunity({ preserveOnError: true });
            } else {
                submitAnsweredModalBtn.disabled = false;
                submitAnsweredModalBtn.textContent = 'Marcar como respondida';
            }
        }).catch(() => {
            submitAnsweredModalBtn.disabled = false;
            submitAnsweredModalBtn.textContent = 'Marcar como respondida';
        });
    }
    return;
}

const setTabBtn = e.target.closest('[data-action="set-community-tab"]');
if (setTabBtn) {
    const tab = setTabBtn.getAttribute('data-tab');
    if (tab) {
        this.communityPassageFilter = null;
        this.communityTabFilter = tab;
        this.renderCommunity({ preserveOnError: true });
    }
    return;
}

const copyPostBtn = e.target.closest('[data-action="copy-post-text"]');
if (copyPostBtn) {
    const postId = copyPostBtn.getAttribute('data-post-id');
    this.closePostMenus(true);
    this.copyPostText(postId);
    return;
}

const sharePostBtn = e.target.closest('[data-action="share-post"]');
if (sharePostBtn) {
    const postId = sharePostBtn.getAttribute('data-post-id');
    this.closePostMenus(true);
    this.sharePost(postId);
    return;
}

const speechPostBtn = e.target.closest('[data-action="speech-post"]');
if (speechPostBtn) {
    const postId = speechPostBtn.getAttribute('data-post-id');
    this.closePostMenus(true);
    this.toggleSpeechPost(postId);
    return;
}

const favPostBtn = e.target.closest('[data-action="favorite-post"]');
if (favPostBtn) {
    const postId = favPostBtn.getAttribute('data-post-id');
    this.closePostMenus(true);
    this.toggleFavoritePost(postId);
    return;
}

const replyAnonCheckbox = e.target.closest('.reply-anonymous-checkbox');
if (replyAnonCheckbox) {
    this.setUserCommunityPreferences({ isAnonymous: replyAnonCheckbox.checked });
    const label = replyAnonCheckbox.closest('.reply-anonymous-toggle')?.querySelector('span');
    if (label) {
        label.textContent = 'Responder como anónimo';
    }
}

const communityReactionBtn = e.target.closest('[data-action="community-reaction-toggle"]');
if (communityReactionBtn) {
    e.preventDefault();
    e.stopPropagation();

    const postId = communityReactionBtn.getAttribute('data-post-id');
    const reaction = communityReactionBtn.getAttribute('data-reaction');

    if (!postId || !reaction) {
        return;
    }

    const wasActive = communityReactionBtn.classList.contains('is-active');
    const reactionScrollX = window.scrollX || window.pageXOffset || 0;
    const reactionScrollY = window.scrollY || window.pageYOffset || 0;

    this.setReactionButtonLoading(communityReactionBtn, true);

    try {
        const result = await this.toggleCommunityReaction(postId, reaction);

        if (!result.success) {
            this.showToast(result.message || 'No se pudo guardar la reacción');
            return;
        }

        this.updateSingleReactionButtonUI(communityReactionBtn, !wasActive);
        this.trackAnalyticsEvent('community_reaction', {
            reaction_type: reaction
        });

        if ('vibrate' in navigator) {
            navigator.vibrate(15);
        }
    } catch (error) {
        console.error('[Community] Error actualizando reacción:', error);
        this.showToast('No se pudo guardar la reacción');
    } finally {
        this.setReactionButtonLoading(communityReactionBtn, false);
        window.scrollTo(reactionScrollX, reactionScrollY);
        requestAnimationFrame(() => {
            window.scrollTo(reactionScrollX, reactionScrollY);
        });
    }

    return;
}
            
// Exportar PDF
const pdfBtn = e.target.closest('[data-action="export-pdf"]');
if (pdfBtn) {
    const date = pdfBtn.getAttribute('data-date');
    await this.exportReflectionPDF(date);
    return;
}

const meditationLearningReturnBtn = e.target.closest('[data-action="return-to-meditation"]');
if (meditationLearningReturnBtn) {
    await this.returnToMeditationFromLearning();
    return;
}

// Notas
    const noteBtn = e.target.closest('[data-action="toggle-note"]');
    if (noteBtn) {
        const date = noteBtn.getAttribute('data-date');
        const requestId = this._meditationOpenRequestId = (this._meditationOpenRequestId || 0) + 1;
        if (this.openNoteDate === date) {
            await window.DeepeningShell?.unmount();
            return;
        }
        const originHash = window.location.hash;
        const originView = this.currentView;
        const isCurrent = () => this._meditationOpenRequestId === requestId
            && window.location.hash === originHash && this.currentView === originView
            && noteBtn.isConnected !== false
            && (!['home', 'reading'].includes(originView) || this.getHomeViewingDate() === date);
        if (noteBtn.closest('.daily-reading-entry')) this.stopIntroVideo();
        const reading = await this.getReadingByDate(date);
        if (!isCurrent()) return;
        if (!reading || reading.date !== date) {
            this.showToast('No se pudo cargar esta lectura. Tu meditación se conserva.');
            return;
        }
        this.toggleNote(date, reading);
        const sessionId = this.currentMeditationSessionId;
        this.trackAnalyticsOnce(`reading_start:${date}`, 'reading_start', this.getReadingAnalyticsParams(reading, this.currentView === 'home' ? 'home' : 'reading'));
        this.trackAnalyticsEvent('deepen_open', {
            reading_date: date,
            entry_point: this.currentView === 'home' ? 'home' : 'direct'
        });
        if (sessionId) {
            const session = MeditationSessionStorage.get(sessionId);
            if (session) await this.resolveMeditationMetadata(session, { persist: true, reading });
        }
        if (isCurrent() && this.currentMeditationSessionId === sessionId) this.openDeepeningShell(reading);
        return;
    }
const completeSessionBtn = e.target.closest('[data-action="complete-session"]');
if (completeSessionBtn) {
    if (this.currentMeditationSessionId) {
        const session = MeditationSessionStorage.get(this.currentMeditationSessionId);
        if (session && session.readingId === completeSessionBtn.getAttribute('data-date')) {
            const wasCompleted = session.status === 'completed' && session.completedAt;
            if (!wasCompleted) {
                session.status = 'completed';
                session.completedAt = Date.now();
                session.updatedAt = session.completedAt;
                this.attachMeditationMetadataSync(session);
                MeditationSessionStorage.save(session);
                this.invalidateMeditationLibraryCache();
                this.trackMeditationCompleted(session);
                try {
                    recordPractice(localStorage, 'meditation', session.readingId, session.id);
                    this.updateStreakUI();
                } catch (error) { this.showToast('Meditación guardada; no se pudo registrar la constancia.'); }
            }
            this.showToast('Meditación marcada como completada');
            if (completeSessionBtn.closest('.sliding-notebook-panel')) {
                const reading = await this.getReadingByDate(session.readingId);
                this.openSlidingNotebook(reading);
                return;
            }
            this.rerenderCurrentReadingView(session.readingId);
        }
    }
    return;
}

const deleteNoteBtn = e.target.closest('[data-action="delete-note"]');
if (deleteNoteBtn) {
    const date = deleteNoteBtn.getAttribute('data-date');
    this.deleteNote(date);
    if (deleteNoteBtn.closest('.sliding-notebook-panel')) {
        this.closeSlidingNotebook();
        return;
    }
    this.rerenderCurrentReadingView(date);
    return;
}

const closeSlidingNotebookBtn = e.target.closest('[data-action="close-sliding-notebook"]');
if (closeSlidingNotebookBtn) {
    this.closeMeditationLibraryEditor();
    return;
}

const libraryAction = e.target.closest('[data-action^="library-"]');
if (libraryAction) {
    const action = libraryAction.dataset.action;
    const id = libraryAction.dataset.sessionId;
    const session = id ? MeditationSessionStorage.get(id) : null;
    if (action === 'library-settings') { this.navigate('settings'); return; }
    if (action === 'library-backup') { this.exportAllData(); return; }
    if (action === 'library-today') { this.navigate('reading', this.getTodayDateStr()); return; }
    if (action === 'library-quick-filter') {
        const filter = libraryAction.dataset.filter;
        this.libraryState.filters = { collection: filter === 'favorites' ? 'favorites' : 'all', status: filter === 'draft' ? 'draft' : 'all', version: 'all', bookId: 'all', selectedBookId: '' };
        this.libraryState.exploreBy = 'list';
        this.libraryState.limit = 30;
        await this.updateLibraryResults(); return;
    }
    if (action === 'library-reading' && session) {
        const reading = await this.getReadingByDate(session.readingId);
        if (!reading) { this.showToast('Este pasaje no está disponible en el catálogo. Tu meditación se conserva.'); return; }
        this.navigate('reading', session.readingId); return;
    }
    if (action === 'library-application' && session) {
        if (session.status === 'archived') { this.showToast('Restaura esta meditación para volver a trabajar en su aplicación.'); return; }
        if (!String(session.notes?.respuesta || '').trim()) {
            await this.openMeditationLibraryEditor(id, 'respuesta'); return;
        }
        this.journeyApplicationId = id;
        this.journeyFocusApplication = true;
        this.navigate('stats'); return;
    }
    if (action === 'library-excerpt' && session) {
        const host = document.getElementById('library-excerpt-editor');
        host.innerHTML = `<section class="journey-card"><h3>Una enseñanza para compartir</h3><label for="library-excerpt">Revisa tu extracto</label><textarea id="library-excerpt" maxlength="1200" rows="6">${this.escapeHtml(String(session.notes?.aprendizaje || session.notes?.dios || '').slice(0,1200))}</textarea><p>Tu oración y tu revisión privada no se incluyen. Abriremos un borrador para que lo revises en Comunidad.</p><button type="button" class="journey-button" data-action="library-send-excerpt" data-session-id="${this.escapeHtml(id)}">Revisar en Comunidad</button><button type="button" class="journey-button" data-action="library-cancel-excerpt">Cancelar</button></section>`;
        document.getElementById('library-excerpt').focus(); return;
    }
    if (action === 'library-cancel-excerpt') { document.getElementById('library-excerpt-editor').innerHTML=''; return; }
    if (action === 'library-send-excerpt' && session) {
        const text = document.getElementById('library-excerpt').value.trim();
        if (!text) { this.showToast('Escribe la enseñanza que deseas compartir.'); return; }
        if (this.hasCommunityDraftContent(this.loadCommunityDraftState())) { this.showToast('Ya tienes un borrador en Comunidad. Consérvalo o descártalo allí antes de preparar otro.'); return; }
        const model = await this.getMeditationDisplayModel(session);
        this.updateCommunityDraftState({text, formOpen:true, intent:'reflection', readingDate:session.readingId, reference:model.reference}, {immediate:true});
        this.communityFormOpen=true; this.navigate('community'); return;
    }
}

const openMyMeditations = e.target.closest('[data-action="open-my-meditations"]');
if (openMyMeditations) { this.closeMeditationLibraryEditor({refreshDetail:false}); this.navigate('meditations-history'); return; }

const libraryBackBtn = e.target.closest('[data-action="library-back"]');
if (libraryBackBtn) {
    history.pushState(null, '', '#meditations-history');
    await this.handleRoute();
    return;
}

const libraryCardBtn = e.target.closest('[data-action="open-meditation-detail"]');
if (libraryCardBtn) {
    const sessionId = libraryCardBtn.getAttribute('data-session-id');
    if (sessionId) {
        this.libraryScrollTop = window.scrollY || window.pageYOffset || 0;
        history.pushState(null, '', `#meditations-history/${encodeURIComponent(sessionId)}`);
        await this.handleRoute();
    }
    return;
}

const libraryBookBtn = e.target.closest('[data-action="open-library-book"]');
if (libraryBookBtn) {
    const bookId = libraryBookBtn.getAttribute('data-book-id');
    if (bookId && this.libraryState) {
        this.libraryBookScrollTop = window.scrollY || window.pageYOffset || 0;
        this.libraryState.exploreBy = 'books';
        this.libraryState.filters.selectedBookId = bookId;
        this.libraryState.limit = 30;
        await this.updateLibraryResults();
        requestAnimationFrame(() => {
            document.getElementById('library-results-container')?.scrollIntoView({ block: 'start' });
        });
    }
    return;
}

const libraryBookBackBtn = e.target.closest('[data-action="library-books-back"]');
if (libraryBookBackBtn) {
    if (this.libraryState) {
        this.libraryState.filters.selectedBookId = '';
        await this.updateLibraryResults();
        if (this.libraryBookScrollTop > 0) {
            const scrollTop = this.libraryBookScrollTop;
            this.libraryBookScrollTop = 0;
            requestAnimationFrame(() => window.scrollTo(0, scrollTop));
        }
    }
    return;
}

const libraryEditBtn = e.target.closest('[data-action="edit-library-meditation"]');
if (libraryEditBtn) {
    const sessionId = libraryEditBtn.getAttribute('data-session-id');
    if (sessionId) {
        this.trackAnalyticsEvent('meditation_library_continue', { library_action: 'edit' });
        await this.openMeditationLibraryEditor(sessionId);
    }
    return;
}

const libraryShareBtn = e.target.closest('[data-action="share-library-meditation"]');
if (libraryShareBtn) {
    const sessionId = libraryShareBtn.getAttribute('data-session-id');
    if (sessionId) {
        await this.shareMeditationFromLibrary(sessionId);
    }
    return;
}

const libraryFavoriteBtn = e.target.closest('[data-action="toggle-library-favorite"]');
if (libraryFavoriteBtn) {
    const sessionId = libraryFavoriteBtn.getAttribute('data-session-id');
    if (sessionId) {
        await this.toggleMeditationFavorite(sessionId);
    }
    return;
}

const libraryArchiveBtn = e.target.closest('[data-action="archive-library-meditation"]');
if (libraryArchiveBtn) {
    const sessionId = libraryArchiveBtn.getAttribute('data-session-id');
    if (sessionId) {
        await this.archiveMeditationFromLibrary(sessionId);
    }
    return;
}

const libraryRestoreBtn = e.target.closest('[data-action="restore-library-meditation"]');
if (libraryRestoreBtn) {
    const sessionId = libraryRestoreBtn.getAttribute('data-session-id');
    if (sessionId) {
        await this.restoreMeditationFromLibrary(sessionId);
    }
    return;
}

const loadMoreBtn = e.target.closest('[data-action="library-load-more"]');
if (loadMoreBtn) {
    if (this.libraryState) {
        this.libraryState.limit += 50;
        this.updateLibraryResults();
    }
    return;
}

const calendarCommand = e.target.closest('[data-calendar-action]');
if (calendarCommand && this.currentView === 'calendar') {
    await this.handleCalendarCommand(calendarCommand);
    return;
}

const calendarFilterBtn = e.target.closest('[data-action="set-calendar-filter"]');
if (calendarFilterBtn) {
    const filterId = calendarFilterBtn.getAttribute('data-filter') || 'all';
    const validFilters = this.getCalendarFilterOptions().map(filter => filter.id);

    if (validFilters.includes(filterId)) {
        this.calendarActiveFilter = filterId;
        this.saveCalendarScroll();
        this.renderCalendar();
    }
    return;
}

const toggleCalendarBookBtn = e.target.closest('[data-action="toggle-calendar-book"]');
if (toggleCalendarBookBtn) {
    const bookId = toggleCalendarBookBtn.getAttribute('data-book-id');
    if (bookId) {
        const isOpen = toggleCalendarBookBtn.getAttribute('aria-expanded') === 'true';
        this.calendarBookOpenState[bookId] = !isOpen;
        this.saveCalendarScroll();
        this.renderCalendar();
    }
    return;
}

const jumpCalendarBookBtn = e.target.closest('[data-action="jump-calendar-book"]');
if (jumpCalendarBookBtn) {
    const bookId = jumpCalendarBookBtn.getAttribute('data-book-id');
    const target = bookId
        ? Array.from(this.$content.querySelectorAll('[data-calendar-book]'))
            .find(section => section.dataset.calendarBook === bookId)
        : null;

    if (target) {
        const top = target.getBoundingClientRect().top + window.scrollY - 92;
        this.scrollWindowInstantly(top);
        this.calendarScrollTop = Math.max(0, top);
    }
    return;
}

// Navegación desde calendario
const navItem = e.target.closest('[data-nav]');
if (navItem) {
    const targetView = navItem.getAttribute('data-nav');
    const param = navItem.getAttribute('data-param');
    if (targetView === 'reading' && param) {
        this.navigate('reading', param);
        }
}
});
        
        // Paste only balanced formatting; external attributes must never reach the editor.
        this.$content.addEventListener('paste', (e) => {
            if (!e.target.closest?.('#community-reflection') || !e.clipboardData) return;
            e.preventDefault();
            const html = e.clipboardData.getData('text/html');
            const plain = e.clipboardData.getData('text/plain');
            if (html) document.execCommand('insertHTML', false, sanitizeCommunityHtml(html));
            else document.execCommand('insertText', false, plain);
        });

        // Auto-guardado de notas
       this.$content.addEventListener('input', (e) => {

        if (e.target.matches('.community-reply-textarea')) {
    const postId = e.target.getAttribute('data-post-id');
    if (postId) {
        this.updateReplyDraft(postId, e.target.value);

        const counter = e.target
            .closest('.community-reply-form')
            ?.querySelector('.community-reply-counter');

        if (counter) {
            counter.textContent = `${this.getReplyDraft(postId).length}/${this.replyCharLimit}`;
        }
    }
    return;
}
    if (e.target.matches('.note-textarea')) {
        const date = e.target.getAttribute('data-note-date');
        const field = e.target.getAttribute('data-field');

        if (date && field) {
            // Estado visual inmediato: Escribiendo...
            this.updateNotebookSaveStatus('Escribiendo...');
            
            const note = this.getNote(date);
            note[field] = e.target.value;
            
            // Guardado síncrono (la persistencia real) pero UI en "Guardando..."
            this.updateNotebookSaveStatus('Guardando...');
            this.saveNote(date, note);

            // Debounce para estado visual "Guardado", estadísticas y render
            if (this.notebookDebounceTimer) clearTimeout(this.notebookDebounceTimer);
            this.notebookDebounceTimer = setTimeout(() => {
                this.updateNotebookSaveStatus('Guardado');
                this.updateNotebookAnalytics(date, field);
            }, 800);
        }
    }

    if (e.target.id === 'community-reflection') {
        const htmlContent = e.target.innerHTML || '';
        const textContent = (e.target.textContent || '').trim();

        this.updateCommunityDraftState({
            text: sanitizeCommunityHtml(htmlContent),
            formOpen: true
        });

        const counter = document.getElementById('community-char-counter');
        if (!counter) return;
        const draftRestoredNotice = document.querySelector('.community-draft-restored');

        if (draftRestoredNotice && !textContent) {
            draftRestoredNotice.remove();
        }

        const currentLength = textContent.length;
        const maxLength = 1200;

        counter.textContent = `${currentLength} / ${maxLength}`;

        counter.classList.remove('warning', 'danger');

        if (currentLength >= 1000 && currentLength < 1200) {
            counter.classList.add('warning');
        }

        if (currentLength >= 1200) {
            counter.classList.add('danger');
        }
    }

    if (e.target.id === 'community-name') {
        const name = e.target.value.slice(0, 30);
        this.updateCommunityDraftState({
            name,
            formOpen: true
        });
    }

    if (e.target.id === 'communityIdentityNameInput') {
        this.scheduleCommunityNameAvailabilityCheck(e.target.value);
        this.updateCommunityIdentityPreview();
    }

	// ✅ NUEVO: Búsqueda en la Biblia
if (e.target.id === 'bible-search-input') {
    const query = e.target.value;
    this.bibleSearchRequestId += 1;
    this.bibleSearchQuery = query;
    this.bibleSearchError = '';
    clearTimeout(this.searchTimeout);

    if (e.isComposing || this.bibleSearchComposing) {
        this.searchTimeout = null;
        return;
    }

    this.updateBibleSearchClearButton();
    this.scheduleBibleSearch(query);
}          
});

        this.$content.addEventListener('compositionstart', (e) => {
    if (e.target.id !== 'bible-search-input') return;

    this.bibleSearchComposing = true;
    this.bibleSearchRequestId += 1;
    this.bibleSearchQuery = e.target.value;
    clearTimeout(this.searchTimeout);
    this.searchTimeout = null;
});

        this.$content.addEventListener('compositionend', (e) => {
    if (e.target.id !== 'bible-search-input') return;

    this.bibleSearchComposing = false;
    this.bibleSearchRequestId += 1;
    this.bibleSearchQuery = e.target.value;
    this.bibleSearchError = '';
    this.updateBibleSearchClearButton();
    this.scheduleBibleSearch(e.target.value);
});

        this.$content.addEventListener('keydown', (e) => this.handleCalendarKeydown(e));

        this.$content.addEventListener('change', (e) => {
    if (this.currentView === 'calendar' && e.target.id === 'calendar-month-select') {
        this.changeCalendarMonth(e.target.value);
        return;
    }
    if (this.currentView === 'calendar' && e.target.id === 'calendar-filter') {
        this.changeCalendarFilter(e.target.value);
        return;
    }
    if (e.target.id === 'bible-search-book') {
        this.bibleSearchBook = this.bibleBooks.some(book => book.id === e.target.value) ? e.target.value : '';
        this.bibleSearchFilter = 'all';
        this.updateFilterButtonsUI();
        this.bibleSearchRequestId += 1;
        this.performBibleSearch(this.bibleSearchQuery, true);
        return;
    }
    if (e.target.id === 'community-anonymous') {
        const nameInput = document.getElementById('community-name');
        const nameGroup = nameInput?.closest('.community-name-group');
        if (!nameInput) return;
        const isAnonymous = e.target.checked;
        const savedPreferences = this.saveCommunityPreferences({
            isAnonymous,
            name: nameInput.value
        });
        this.updateCommunityDraftState({
            isAnonymous,
            name: savedPreferences.name,
            formOpen: true
        }, { immediate: true });

        if (isAnonymous) {
            nameInput.disabled = true;
            nameInput.placeholder = 'Se publicará como Anónimo';
            nameGroup?.classList.add('is-hidden');
        } else {
            nameInput.disabled = false;
            nameInput.placeholder = 'Escribe tu nombre';
            nameGroup?.classList.remove('is-hidden');
            nameInput.focus();
        }
    }
});

        // Detectar campo activo de reflexión
this.$content.addEventListener('focusin', (e) => {
    const textarea = e.target.closest('.note-textarea');
    if (!textarea) return;

    const field = textarea.getAttribute('data-field');
    if (!field) return;

    this.activeNoteField = field;
    this.activeReflectionStep = field; // Sincronizar estado lógico

    // Quitar active de todas las secciones y textareas
    this.$content.querySelectorAll('.note-section').forEach(section => {
        section.classList.remove('active');
    });

    this.$content.querySelectorAll('.note-textarea').forEach(item => {
        item.classList.remove('active');
    });

    // Activar solo la sección actual
    const currentSection = textarea.closest('.note-section');
    if (currentSection) {
        currentSection.classList.add('active');
    }

    textarea.classList.add('active');

    if ('vibrate' in navigator) {
        navigator.vibrate(20);
    }
});

// Variables para captura de Long Press
let pressTimer;
let longPressTriggered = false;


// Capturar Long Press en referencias
document.addEventListener('pointerdown', (e) => {
    const chip = e.target.closest('.devotional-ref-chip');
    if (chip && !e.target.closest('.devotional-ref-delete') && !e.target.closest('.preview-sr-btn')) {
        longPressTriggered = false;
        pressTimer = setTimeout(() => {
            if (!chip.isConnected) return; // Fase 8: Cancelar si el chip fue borrado
            longPressTriggered = true;
            const refId = chip.getAttribute('data-ref-id');
            const stepId = chip.getAttribute('data-step-id');
            if (refId && stepId) {
                App.showReferencePreview(refId, stepId, chip);
            }
        }, 500);
        if (typeof NotebookDiagnostics !== 'undefined') NotebookDiagnostics.trackTimer(1);
    }
});

const clearPressTimer = () => {
    if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = null;
        if (typeof NotebookDiagnostics !== 'undefined') NotebookDiagnostics.trackTimer(-1);
    }
};

document.addEventListener('pointerup', clearPressTimer);
document.addEventListener('pointerleave', clearPressTimer);
document.addEventListener('pointercancel', clearPressTimer);
document.addEventListener('pointermove', clearPressTimer);

// Capturar click derecho (contextmenu) para Desktop
document.addEventListener('contextmenu', (e) => {
    const chip = e.target.closest('.devotional-ref-chip');
    if (chip && !e.target.closest('.devotional-ref-delete') && !e.target.closest('.preview-sr-btn')) {
        e.preventDefault();
        longPressTriggered = true;
        clearPressTimer();
        const refId = chip.getAttribute('data-ref-id');
        const stepId = chip.getAttribute('data-step-id');
        if (refId && stepId) {
            App.showReferencePreview(refId, stepId, chip);
        }
    }
});

// Capturar eventos de las referencias (delegado)
document.addEventListener('click', (e) => {
    // 1. Eliminar referencia
    const deleteBtn = e.target.closest('[data-action="delete-meditation-ref"]');
    if (deleteBtn) {
        const chip = deleteBtn.closest('.devotional-ref-chip');
        const container = deleteBtn.closest('.devotional-refs-container');
        if (chip && container) {
            const stepId = container.getAttribute('data-step');
            const refId = chip.getAttribute('data-ref-id');
            App.deleteMeditationReference(stepId, refId);
        }
        return;
    }
    
    // 2. Previsualizar referencia (Botón Accesibilidad sr-only)
    const previewBtn = e.target.closest('[data-action="preview-meditation-ref"]');
    if (previewBtn) {
        const chip = previewBtn.closest('.devotional-ref-chip');
        if (chip) {
            const stepId = chip.getAttribute('data-step-id');
            const refId = chip.getAttribute('data-ref-id');
            App.showReferencePreview(refId, stepId, chip);
        }
        return;
    }
    
    // 3. Ocultar bloque anclado (Fase 6 -> Fase 8 incremental)
    const hideBtn = e.target.closest('[data-action="hide-pinned-ref"]');
    if (hideBtn) {
        const wrapper = hideBtn.closest('.devotional-ref-wrapper');
        const container = hideBtn.closest('.devotional-refs-container');
        if (wrapper && container) {
            const stepId = container.getAttribute('data-step');
            const refId = wrapper.getAttribute('data-ref-id');
            if (App.pinnedReferences && App.pinnedReferences[stepId] && App.pinnedReferences[stepId][refId]) {
                App.pinnedReferences[stepId][refId] = false;
                const readingDate = App.openNoteDate || App.getTodayDateStr();
                App.saveNotebookUIState(readingDate);
                App.unpinReferenceIncrementally(stepId, refId);
            }
        }
        return;
    }

    // 4. Click en el chip para ir a la lectura
    const chip = e.target.closest('.devotional-ref-chip');
    if (chip) {
        if (longPressTriggered) {
            e.preventDefault();
            e.stopPropagation();
            longPressTriggered = false; // Reset
            return;
        }

        const refId = chip.getAttribute('data-ref-id');
        const stepId = chip.getAttribute('data-step-id');
        if (refId && stepId) {
            App.handleReferenceClick(refId, stepId);
        }
    }
});

// Capturar teclado para accesibilidad de chips
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') this.closePostMenus(true);
    if (e.key === 'Enter' || e.key === ' ') {
        const chip = e.target.closest('.devotional-ref-chip');
        if (chip && !e.target.closest('button')) {
            e.preventDefault();
            const refId = chip.getAttribute('data-ref-id');
            const stepId = chip.getAttribute('data-step-id');
            if (refId && stepId) {
                App.handleReferenceClick(refId, stepId);
            }
        }
    }
});
},

    renderMeditationsHistory: function() {
        if (!this.libraryState) {
            this.libraryState = {
                query: '',
                filters: { collection: 'all', status: 'all', version: 'all', bookId: 'all', selectedBookId: '' },
                exploreBy: 'list',
                sortBy: 'recent',
                limit: 30
            };
        }
        this.libraryState.exploreBy = this.libraryState.exploreBy || 'list';
        this.libraryState.filters = {
            collection: 'all',
            status: 'all',
            version: 'all',
            bookId: 'all',
            selectedBookId: '',
            ...(this.libraryState.filters || {})
        };

        this.libraryLastFiltersHtml = '';
        this.libraryLastResultsHtml = '';
        setTimeout(() => this.updateLibraryResults(), 0);

        return `
            <section class="meditation-library-view" aria-labelledby="meditation-library-title">
                <header class="meditation-library-hero">
                    <p class="meditation-library-kicker">Tus meditaciones</p>
                    <h2 id="meditation-library-title">Mis meditaciones</h2>
                    <p>Vuelve a lo que has escrito, recuerda la Palabra y continúa poniéndola en práctica.</p>
                    <a class="wt-return" href="#workshop">${readingIcon('back')}Volver a Aprender</a>
                </header>

                <div class="meditation-library-toolbar" id="meditation-library-toolbar" hidden>
                    <label class="meditation-library-search">
                        <span class="sr-only">Buscar meditaciones</span>
                        <span aria-hidden="true">⌕</span>
                        <input type="search" id="library-search-input" placeholder="Buscar en tus meditaciones" value="${this.escapeHtml(this.libraryState.query)}">
                    </label>
                    <div class="meditation-library-filters" id="meditation-library-filters"></div>
                </div>

                <p class="library-local-note">Tus meditaciones se guardan aquí. <button type="button" data-action="library-settings">Sincronizar desde Ajustes</button> <button type="button" data-action="library-backup">Guardar respaldo</button></p>
                <div aria-live="polite" class="sr-only" id="library-a11y-announcer"></div>

                <div class="meditation-library-results" id="library-results-container">
                    <div class="meditation-library-loading">Preparando tus meditaciones…</div>
                </div>
            </section>
        `;
    },

    getMeditationStatusMeta: function(status) {
        const normalized = String(status || 'draft').trim().toLowerCase();
        if (normalized === 'completed') return { id: 'completed', label: 'Completada' };
        if (normalized === 'archived') return { id: 'archived', label: 'Archivada' };
        return { id: 'draft', label: 'En curso' };
    },

    cleanMeditationText: function(value) {
        return String(value || '')
            .replace(/<[^>]*>/g, ' ')
            .replace(/&nbsp;/gi, ' ')
            .replace(/[ \t]*[\r\n]+[ \t]*/g, ' ')
            .replace(/\s+([,.;:!?])/g, '$1')
            .replace(/\s+/g, ' ')
            .trim();
    },

    getMeditationNoteFields: function(notes = {}) {
        return ['dios', 'aprendizaje', 'respuesta', 'oracion']
            .map(field => this.cleanMeditationText(notes[field]))
            .filter(Boolean);
    },

    polishMeditationExcerpt: function(text, maxLength = 230) {
        const clean = this.cleanMeditationText(text)
            .replace(/^[“"'\s]+|[”"'\s]+$/g, '')
            .replace(/\s*[-–—]\s*$/g, '')
            .trim();

        if (clean.length <= maxLength) return clean;

        const sentenceEnd = Math.max(
            clean.lastIndexOf('.', maxLength),
            clean.lastIndexOf('?', maxLength),
            clean.lastIndexOf('!', maxLength)
        );

        if (sentenceEnd >= Math.floor(maxLength * 0.58)) {
            return clean.slice(0, sentenceEnd + 1).trim();
        }

        const softBreak = Math.max(
            clean.lastIndexOf(';', maxLength),
            clean.lastIndexOf(',', maxLength)
        );
        const wordBreak = clean.lastIndexOf(' ', maxLength);
        const cutAt = softBreak >= Math.floor(maxLength * 0.7) ? softBreak : wordBreak;
        const excerpt = clean.slice(0, cutAt > 0 ? cutAt : maxLength)
            .replace(/[,\s;:]+$/g, '')
            .trim();

        return excerpt ? `${excerpt}...` : '';
    },

    getMeditationExcerpt: function(notes = {}) {
        return this.polishMeditationExcerpt(this.getMeditationNoteFields(notes)[0] || '');
    },

    getMeditationWordCount: function(notes = {}) {
        return this.getMeditationNoteFields(notes)
            .join(' ')
            .split(/\s+/)
            .filter(word => /[\p{L}\p{N}]/u.test(word))
            .length;
    },

    getMeditationReadingTimeLabel: function(wordCount) {
        if (!wordCount) return '';
        const minutes = Math.max(1, Math.ceil(wordCount / 180));
        return `${minutes} min de lectura`;
    },

    formatMeditationTimestamp: function(timestamp) {
        const value = Number(timestamp || 0);
        if (!Number.isFinite(value) || value <= 0) return '';
        const normalized = value < 10000000000 ? value * 1000 : value;
        const date = new Date(normalized);
        if (Number.isNaN(date.getTime())) return '';
        return date.toLocaleDateString('es-MX', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    },

    formatLibraryDate: function(dateStr, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))) return '';
        const date = new Date(`${dateStr}T12:00:00`);
        if (Number.isNaN(date.getTime())) return '';
        return date.toLocaleDateString('es-MX', options);
    },

    getReliableMeditationVersion: function(versionId) {
        const requested = String(versionId || '').trim().toLowerCase();
        const normalized = requested === 'rvr60-strong' ? 'rvr60' : requested;
        const enabledVersions = new Set(['rvr60', 'ntv', 'tla', 'rv1909']);
        if (!enabledVersions.has(normalized)) return { id: '', label: '' };
        return { id: normalized, label: this.getBibleVersionLabel(normalized) };
    },

    formatLibraryReference: function(reference) {
        const clean = String(reference || '')
            .replace(/\s+/g, ' ')
            .replace(/\s*:\s*/g, ':')
            .replace(/\s*[-–]\s*/g, '–')
            .trim();
        return clean
            .replace(/^Salmos\b/i, 'Salmo')
            .replace(/\b(\d+):(\d+)–\1:(\d+)\b/g, '$1:$2–$3')
            .replace(/(\d)-(\d)/g, '$1–$2');
    },

    normalizeMeditationMetadata: function(metadata = {}) {
        const normalized = {};
        const stringFields = ['bookId', 'bookName', 'translation', 'readingId'];
        stringFields.forEach(field => {
            const value = String(metadata?.[field] || '').trim();
            if (value) normalized[field] = value;
        });

        const numberFields = ['chapter', 'startVerse', 'endVerse', 'createdAt', 'updatedAt'];
        numberFields.forEach(field => {
            const value = Number(metadata?.[field]);
            if (Number.isFinite(value) && value > 0) normalized[field] = value;
        });

        return normalized;
    },

    parseReferenceRange: function(reference) {
        const text = String(reference || '').trim();
        if (!text) return {};

        const chapterMatch = text.match(/(\d+)\s*:\s*(\d+)(?:\s*[-–]\s*(\d+))?/);
        if (chapterMatch) {
            const chapter = Number(chapterMatch[1]);
            const startVerse = Number(chapterMatch[2]);
            const endVerse = Number(chapterMatch[3] || chapterMatch[2]);

            return {
                ...(Number.isFinite(chapter) ? { chapter } : {}),
                ...(Number.isFinite(startVerse) ? { startVerse } : {}),
                ...(Number.isFinite(endVerse) ? { endVerse } : {})
            };
        }

        const simpleChapterMatch = text.match(/\b(\d+)\b/);
        const chapter = Number(simpleChapterMatch?.[1]);
        return Number.isFinite(chapter) ? { chapter } : {};
    },

    buildMeditationMetadataCandidate: function(session = {}, reading = null) {
        const existing = this.normalizeMeditationMetadata(session.metadata);
        const metadata = { ...existing };

        const readingId = String(session.readingId || reading?.date || existing.readingId || '').trim();
        if (readingId) metadata.readingId = readingId;

        const translation = String(session.bibleVersion || existing.translation || '').trim().toLowerCase();
        if (translation) metadata.translation = translation;

        const createdAt = Number(session.createdAt || existing.createdAt);
        if (Number.isFinite(createdAt) && createdAt > 0) metadata.createdAt = createdAt;

        const updatedAt = Number(session.updatedAt || existing.updatedAt || session.createdAt || existing.createdAt);
        if (Number.isFinite(updatedAt) && updatedAt > 0) metadata.updatedAt = updatedAt;

        const sessionBookId = this.normalizeMeditationBookId(session.bookId || existing.bookId);
        const readingBookId = this.normalizeMeditationBookId(reading?.bookId);
        const book = this.bibleBooks.find(item => item.id === sessionBookId)
            || this.bibleBooks.find(item => item.id === readingBookId)
            || (reading?.reference ? (() => {
                const derived = findBookByReference(reading.reference, this.bibleBooks);
                return derived ? { id: derived.id, name: derived.nombre } : null;
            })() : null);

        if (book?.id) metadata.bookId = book.id;
        if (book?.name) metadata.bookName = book.name;

        const parsedRange = this.parseReferenceRange(reading?.reference);
        const chapter = Number(session.chapter || existing.chapter || reading?.chapter || parsedRange.chapter);
        if (Number.isFinite(chapter) && chapter > 0) metadata.chapter = chapter;

        const startVerse = Number(session.verseStart || existing.startVerse || reading?.verse || reading?.verseStart || parsedRange.startVerse);
        if (Number.isFinite(startVerse) && startVerse > 0) metadata.startVerse = startVerse;

        const endVerse = Number(session.verseEnd || existing.endVerse || reading?.verseEnd || parsedRange.endVerse);
        if (Number.isFinite(endVerse) && endVerse > 0) metadata.endVerse = endVerse;

        return metadata;
    },

    hasCompleteMeditationMetadata: function(session = {}) {
        const metadata = this.normalizeMeditationMetadata(session.metadata);
        return Boolean(
            metadata.readingId &&
            metadata.translation &&
            metadata.createdAt &&
            metadata.updatedAt &&
            metadata.bookId &&
            metadata.bookName &&
            metadata.chapter
        );
    },

    metadataEqual: function(a = {}, b = {}) {
        return JSON.stringify(this.normalizeMeditationMetadata(a)) === JSON.stringify(this.normalizeMeditationMetadata(b));
    },

    resolveMeditationMetadata: async function(session, options = {}) {
        const { persist = false, reading = null } = options;
        if (!session) return {};

        let sourceReading = reading;
        if (!sourceReading && !this.hasCompleteMeditationMetadata(session)) {
            const readingId = session.metadata?.readingId || session.readingId;
            sourceReading = await this.getMeditationReading(readingId);
        }

        const metadata = this.buildMeditationMetadataCandidate(session, sourceReading);
        if (persist && !this.metadataEqual(session.metadata, metadata)) {
            session.metadata = metadata;
            MeditationSessionStorage.save(session);
        }

        return metadata;
    },

    resolveMeditationMetadataSync: function(session, reading = null) {
        return this.buildMeditationMetadataCandidate(session, reading);
    },

    attachMeditationMetadataSync: function(session, reading = null) {
        if (!session) return session;
        session.metadata = this.resolveMeditationMetadataSync(session, reading);
        return session;
    },

    normalizeMeditationBookId: function(bookId) {
        const normalized = String(bookId || '').trim().toLowerCase();
        const aliases = {
            deut: 'deu',
            josh: 'jos',
            judg: 'jdg',
            ruth: 'rut',
            '1sam': '1sa',
            '2sam': '2sa',
            '1kgs': '1ki',
            '2kgs': '2ki',
            '1chron': '1ch',
            '2chron': '2ch',
            eccles: 'ecc',
            song: 'sng',
            ezek: 'ezk',
            joel: 'jol',
            obad: 'oba',
            jonah: 'jon',
            zeph: 'zep',
            zech: 'zec',
            matt: 'mat',
            mark: 'mrk',
            luke: 'luk',
            john: 'jhn',
            acts: 'act',
            '1cor': '1co',
            '2cor': '2co',
            phil: 'php',
            '1thess': '1th',
            '2thess': '2th',
            '1tim': '1ti',
            '2tim': '2ti',
            philem: 'phm',
            '1pet': '1pe',
            '2pet': '2pe',
            '1john': '1jn',
            '2john': '2jn',
            '3john': '3jn',
            jude: 'jud',
            ps: 'psa',
            prov: 'pro',
            rev: 'rev'
        };
        return aliases[normalized] || normalized;
    },

    getMeditationReading: async function(readingId) {
        const key = String(readingId || '');
        if (!key) return null;
        if (Object.prototype.hasOwnProperty.call(this.libraryReadingCache, key)) {
            return this.libraryReadingCache[key];
        }
        const reading = await this.getReadingByDate(key);
        this.libraryReadingCache[key] = reading || null;
        return reading || null;
    },

    getMeditationDisplayModel: async function(sessionOrEntry) {
        const session = sessionOrEntry?.notes
            ? sessionOrEntry
            : MeditationSessionStorage.get(sessionOrEntry?.id);
        if (!session) return null;

        const metadata = await this.resolveMeditationMetadata(session, { persist: !session.legacy });
        const excerpt = this.getMeditationExcerpt(session.notes);
        const hasContent = Boolean(excerpt);
        const book = metadata.bookName
            ? { id: metadata.bookId || '', name: metadata.bookName, chapters: 0 }
            : null;
        const chapter = Number(metadata.chapter) || null;
        const verseStart = Number(metadata.startVerse) || null;
        const verseEnd = Number(metadata.endVerse) || null;
        const hasDirectReference = Boolean(book && chapter);
        const version = this.getReliableMeditationVersion(metadata.translation || session.bibleVersion);
        const status = this.getMeditationStatusMeta(session.status);
        const wordCount = this.getMeditationWordCount(session.notes);
        const readingDate = /^\d{4}-\d{2}-\d{2}$/.test(String(metadata.readingId || session.readingId || ''))
            ? (metadata.readingId || session.readingId)
            : '';
        const reference = hasDirectReference
            ? this.formatLibraryReference(`${book.name} ${chapter}${verseStart ? `:${verseStart}${verseEnd && verseEnd !== verseStart ? `–${verseEnd}` : ''}` : ''}`)
            : 'Meditación del día';

        return {
            id: session.id,
            readingId: session.readingId,
            reference,
            readingDate,
            readingDateLabel: this.formatLibraryDate(readingDate) || 'Fecha no disponible',
            updatedAt: Number(metadata.updatedAt || session.updatedAt || session.createdAt || 0),
            createdAt: Number(metadata.createdAt || session.createdAt || 0),
            completedAt: Number(session.completedAt || 0),
            versionId: version.id,
            versionLabel: version.label,
            statusId: status.id,
            statusLabel: status.label,
            favorite: session.favorite === true,
            excerpt,
            wordCount,
            wordCountLabel: wordCount ? `${wordCount} palabra${wordCount === 1 ? '' : 's'}` : '',
            readingTimeLabel: this.getMeditationReadingTimeLabel(wordCount),
            createdAtLabel: this.formatMeditationTimestamp(metadata.createdAt || session.createdAt),
            updatedAtLabel: this.formatMeditationTimestamp(metadata.updatedAt || session.updatedAt || session.createdAt),
            hasContent,
            bookId: book?.id || '',
            bookName: book?.name || '',
            chapter,
            verseStart,
            verseEnd,
            notes: {
                dios: this.cleanMeditationText(session.notes?.dios),
                aprendizaje: this.cleanMeditationText(session.notes?.aprendizaje),
                respuesta: this.cleanMeditationText(session.notes?.respuesta),
                oracion: this.cleanMeditationText(session.notes?.oracion)
            },
            searchText: this.normalizeLibrarySearchText([
                reference,
                this.formatLibraryDate(readingDate),
                version.label,
                status.label,
                ...this.getMeditationNoteFields(session.notes),
                book?.name
            ].filter(Boolean).join(' '))
        };
    },

    getMeditationDetailFacts: function(model) {
        const facts = [];
        if (model.createdAtLabel) facts.push(`Creada el ${model.createdAtLabel}`);
        if (model.updatedAtLabel && model.updatedAtLabel !== model.createdAtLabel) {
            facts.push(`Editada el ${model.updatedAtLabel}`);
        }
        if (model.versionLabel) facts.push(model.versionLabel);
        if (model.wordCountLabel) facts.push(model.wordCountLabel);
        if (model.readingTimeLabel) facts.push(model.readingTimeLabel);
        return facts;
    },

    normalizeLibrarySearchText: function(value) {
        return String(value || '').toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[^\w\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    },

    invalidateMeditationLibraryCache: function() {
        this.libraryModelsCache = null;
        this.libraryBookIndexCache = null;
        this.libraryBookIndexCacheKey = '';
        this.libraryLastFiltersHtml = '';
        this.libraryLastResultsHtml = '';
    },

    getMeditationLibraryModels: async function() {
        if (this.libraryModelsCache) {
            return this.libraryModelsCache;
        }

        // Use the same complete collection as Mi camino, including recoverable old notes.
        const entries = getJourney(localStorage).allSessions;
        const models = [];
        for (const entry of entries) {
            const model = await this.getMeditationDisplayModel(entry);
            if (model?.hasContent) models.push(model);
        }
        this.libraryModelsCache = models;
        return models;
    },

    getCanonicalBookOrder: function(bookId) {
        const normalized = this.normalizeMeditationBookId(bookId);
        const index = this.bibleBooks.findIndex(book => book.id === normalized);
        return index >= 0 ? index : 999;
    },

    getMeditationBookIndex: function(models) {
        const cacheKey = models
            .map(model => `${model.id}:${model.updatedAt}:${model.statusId}:${model.bookId}`)
            .join('|');

        if (this.libraryBookIndexCache && this.libraryBookIndexCacheKey === cacheKey) {
            return this.libraryBookIndexCache;
        }

        const byBook = new Map();
        models.forEach(model => {
            if (!model.bookId || !model.bookName) return;
            const bookId = this.normalizeMeditationBookId(model.bookId);
            const current = byBook.get(bookId) || {
                id: bookId,
                name: model.bookName,
                count: 0,
                order: this.getCanonicalBookOrder(bookId)
            };
            current.count += 1;
            byBook.set(bookId, current);
        });

        this.libraryBookIndexCache = Array.from(byBook.values())
            .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'es'));
        this.libraryBookIndexCacheKey = cacheKey;
        return this.libraryBookIndexCache;
    },

    getLibraryFilterOptions: function(models) {
        const statuses = new Map();
        const versions = new Map();
        const books = new Map();

        models.forEach(model => {
            if (model.statusId !== 'archived') statuses.set(model.statusId, model.statusLabel);
            if (model.versionId && model.versionLabel) versions.set(model.versionId, model.versionLabel);
            if (model.bookId && model.bookName) books.set(model.bookId, model.bookName);
        });

        return {
            statuses: Array.from(statuses, ([id, label]) => ({ id, label })),
            versions: Array.from(versions, ([id, label]) => ({ id, label })),
            books: Array.from(books, ([id, label]) => ({ id, label }))
                .sort((a, b) => this.getCanonicalBookOrder(a.id) - this.getCanonicalBookOrder(b.id) || a.label.localeCompare(b.label, 'es')),
            hasFavorites: models.some(model => model.favorite && model.statusId !== 'archived'),
            hasArchived: models.some(model => model.statusId === 'archived')
        };
    },

    normalizeLibraryStateForOptions: function(options, totalModels) {
        if (!this.libraryState) return;
        const statusIds = new Set(options.statuses.map(option => option.id));
        const versionIds = new Set(options.versions.map(option => option.id));
        const bookIds = new Set(options.books.map(option => option.id));
        const collectionIds = new Set(['all', 'favorites', 'archived']);
        const explorationIds = new Set(['list', 'books', 'timeline']);

        if (!this.libraryState.filters) {
            this.libraryState.filters = { collection: 'all', status: 'all', version: 'all', bookId: 'all' };
        }
        if (!collectionIds.has(this.libraryState.filters.collection)) {
            this.libraryState.filters.collection = 'all';
        }
        if (!explorationIds.has(this.libraryState.exploreBy)) {
            this.libraryState.exploreBy = 'list';
        }
        if (this.libraryState.filters.collection === 'archived') {
            this.libraryState.filters.status = 'all';
        }
        if (this.libraryState.exploreBy !== 'books') {
            this.libraryState.filters.selectedBookId = '';
        }

        if (!['all', 'draft', 'completed'].includes(this.libraryState.filters.status)) {
            this.libraryState.filters.status = 'all';
        }
        if (options.versions.length <= 1 || (this.libraryState.filters.version !== 'all' && !versionIds.has(this.libraryState.filters.version))) {
            this.libraryState.filters.version = 'all';
        }
        if (options.books.length <= 1 || (this.libraryState.filters.bookId !== 'all' && !bookIds.has(this.libraryState.filters.bookId))) {
            this.libraryState.filters.bookId = 'all';
        }
        if (this.libraryState.filters.selectedBookId && !bookIds.has(this.libraryState.filters.selectedBookId)) {
            this.libraryState.filters.selectedBookId = '';
        }
        if (totalModels <= 1) {
            this.libraryState.sortBy = 'recent';
        }
    },

    applyMeditationLibraryFilters: function(models) {
        const state = this.libraryState || {};
        let results = [...models];
        const normalizedQuery = this.normalizeLibrarySearchText(state.query);

        if (normalizedQuery) {
            const terms = normalizedQuery.split(' ');
            results = results.filter(model => terms.every(term => model.searchText.includes(term)));
        }

        if (state.filters?.status && state.filters.status !== 'all') {
            results = results.filter(model => model.statusId === state.filters.status);
        }

        if (state.filters?.collection === 'favorites') {
            results = results.filter(model => model.favorite && model.statusId !== 'archived');
        } else if (state.filters?.collection === 'archived') {
            results = results.filter(model => model.statusId === 'archived');
        } else {
            results = results.filter(model => model.statusId !== 'archived');
        }

        if (state.filters?.version && state.filters.version !== 'all') {
            results = results.filter(model => model.versionId === state.filters.version);
        }

        if (state.filters?.bookId && state.filters.bookId !== 'all') {
            results = results.filter(model => model.bookId === state.filters.bookId);
        }

        if (state.exploreBy === 'books' && state.filters?.selectedBookId) {
            results = results.filter(model => model.bookId === state.filters.selectedBookId);
        }

        const bookOrder = new Map(this.bibleBooks.map((book, index) => [book.id, index]));
        const sortBy = state.sortBy || 'recent';
        results.sort((a, b) => {
            if (sortBy === 'oldest') return (a.createdAt || 0) - (b.createdAt || 0);
            if (sortBy === 'edited') return (b.updatedAt || 0) - (a.updatedAt || 0);
            if (sortBy === 'biblical') {
                const bookDelta = (bookOrder.get(a.bookId) ?? 999) - (bookOrder.get(b.bookId) ?? 999);
                if (bookDelta !== 0) return bookDelta;
                if ((a.chapter || 0) !== (b.chapter || 0)) return (a.chapter || 0) - (b.chapter || 0);
                return (a.verseStart || 0) - (b.verseStart || 0);
            }
            return String(b.readingDate || '').localeCompare(String(a.readingDate || '')) || (b.updatedAt || 0) - (a.updatedAt || 0);
        });

        return results;
    },

    getMeditationBookIndexModels: function(models) {
        const state = this.libraryState || {};
        let results = [...models];
        const normalizedQuery = this.normalizeLibrarySearchText(state.query);

        if (normalizedQuery) {
            const terms = normalizedQuery.split(' ');
            results = results.filter(model => terms.every(term =>
                model.searchText.includes(term) ||
                this.normalizeLibrarySearchText(model.bookName).includes(term)
            ));
        }

        if (state.filters?.status && state.filters.status !== 'all') {
            results = results.filter(model => model.statusId === state.filters.status);
        }

        if (state.filters?.collection === 'favorites') {
            results = results.filter(model => model.favorite && model.statusId !== 'archived');
        } else if (state.filters?.collection === 'archived') {
            results = results.filter(model => model.statusId === 'archived');
        } else {
            results = results.filter(model => model.statusId !== 'archived');
        }

        if (state.filters?.version && state.filters.version !== 'all') {
            results = results.filter(model => model.versionId === state.filters.version);
        }

        return results;
    },

    getLibrarySelectedBook: function(bookIndex) {
        const selectedBookId = this.libraryState?.filters?.selectedBookId;
        if (!selectedBookId) return null;
        return bookIndex.find(book => book.id === selectedBookId) || null;
    },

    renderMeditationLibraryFilters: function(models, options) {
        const state = this.libraryState;
        const controls = [];

        controls.push(`
            <label class="meditation-library-select-wrap">
                <span>Mostrar</span>
                <select id="library-filter-collection" aria-label="Mostrar meditaciones">
                    <option value="all"${state.filters.collection === 'all' ? ' selected' : ''}>Todas</option>
                    <option value="favorites"${state.filters.collection === 'favorites' ? ' selected' : ''}>Favoritas</option>
                    <option value="archived"${state.filters.collection === 'archived' ? ' selected' : ''}>Archivadas</option>
                </select>
            </label>
        `);

        controls.push(`
            <label class="meditation-library-select-wrap">
                <span>Explorar por</span>
                <select id="library-explore-by" aria-label="Explorar meditaciones por">
                    <option value="list"${state.exploreBy === 'list' ? ' selected' : ''}>Lista</option>
                    <option value="books"${state.exploreBy === 'books' ? ' selected' : ''}>Libros Bíblicos</option>
                    <option value="timeline"${state.exploreBy === 'timeline' ? ' selected' : ''}>Cronología</option>
                </select>
            </label>
        `);

        if (state.filters.collection !== 'archived' && options.statuses.length > 1) {
            controls.push(`
                <label class="meditation-library-select-wrap">
                    <span>Estado</span>
                    <select id="library-filter-status" aria-label="Filtrar meditaciones por estado">
                        <option value="all"${state.filters.status === 'all' ? ' selected' : ''}>Todas</option>
                        ${options.statuses.map(option => `<option value="${this.escapeHtml(option.id)}"${state.filters.status === option.id ? ' selected' : ''}>${this.escapeHtml(option.label)}</option>`).join('')}
                    </select>
                </label>
            `);
        }

        if (options.versions.length > 1) {
            controls.push(`
                <label class="meditation-library-select-wrap">
                    <span>Versión</span>
                    <select id="library-filter-version" aria-label="Filtrar meditaciones por versión bíblica">
                        <option value="all"${state.filters.version === 'all' ? ' selected' : ''}>Todas</option>
                        ${options.versions.map(option => `<option value="${this.escapeHtml(option.id)}"${state.filters.version === option.id ? ' selected' : ''}>${this.escapeHtml(option.label)}</option>`).join('')}
                    </select>
                </label>
            `);
        }

        if (state.exploreBy !== 'books' && options.books.length > 1) {
            controls.push(`
                <label class="meditation-library-select-wrap">
                    <span>Libro</span>
                    <select id="library-filter-book" aria-label="Filtrar meditaciones por libro bíblico">
                        <option value="all"${state.filters.bookId === 'all' ? ' selected' : ''}>Todos</option>
                        ${options.books.map(option => `<option value="${this.escapeHtml(option.id)}"${state.filters.bookId === option.id ? ' selected' : ''}>${this.escapeHtml(option.label)}</option>`).join('')}
                    </select>
                </label>
            `);
        }

        if (state.exploreBy !== 'timeline' && models.length > 1) {
            controls.push(`
                <label class="meditation-library-select-wrap">
                    <span>Orden</span>
                    <select id="library-sort" aria-label="Ordenar meditaciones">
                        <option value="recent"${state.sortBy === 'recent' ? ' selected' : ''}>Más recientes</option>
                        <option value="oldest"${state.sortBy === 'oldest' ? ' selected' : ''}>Más antiguas</option>
                        <option value="edited"${state.sortBy === 'edited' ? ' selected' : ''}>Última edición</option>
                        <option value="biblical"${state.sortBy === 'biblical' ? ' selected' : ''}>Orden bíblico</option>
                    </select>
                </label>
            `);
        }

        const collection = state.filters.collection;
        const active = state.filters.status === 'draft' && collection === 'all' ? 'draft' : collection;
        return `<div class="library-quick-filters" aria-label="Seleccionar meditaciones">${[['all','Todas'],['draft','En curso'],['favorites','Favoritas']].map(([id,label]) => `<button type="button" data-action="library-quick-filter" data-filter="${id}" aria-pressed="${active===id}">${label}</button>`).join('')}</div>
            <details class="library-more-filters" ${state.advancedOpen ? 'open' : ''}><summary>Más opciones${collection==='archived' ? ' · Archivadas' : ''}</summary><div class="library-advanced-grid">${controls.join('')}</div></details>`;
    },

    renderMeditationBookList: function(books) {
        return `
            <div class="meditation-library-count">${books.length} libro${books.length === 1 ? '' : 's'} con meditaciones</div>
            <div class="meditation-library-books" role="list" aria-label="Libros bíblicos con meditaciones">
                ${books.map(book => `
                    <button
                        class="meditation-library-book-card"
                        type="button"
                        role="listitem"
                        data-action="open-library-book"
                        data-book-id="${this.escapeHtml(book.id)}"
                        aria-label="Abrir meditaciones de ${this.escapeHtml(book.name)}, ${book.count} ${book.count === 1 ? 'meditación' : 'meditaciones'}"
                    >
                        <span class="meditation-library-book-name">${this.escapeHtml(book.name)}</span>
                        <span class="meditation-library-book-count">${book.count}</span>
                    </button>
                `).join('')}
            </div>
        `;
    },

    renderMeditationBookResultsHeader: function(book, count) {
        return `
            <div class="meditation-library-book-results">
                <button class="meditation-detail-back meditation-library-book-back" type="button" data-action="library-books-back" aria-label="Volver a Libros Bíblicos">← Libros Bíblicos</button>
                <div>
                    <p class="meditation-library-kicker">Libro bíblico</p>
                    <h3>${this.escapeHtml(book.name)}</h3>
                    <p>${count} ${count === 1 ? 'meditación' : 'meditaciones'}</p>
                </div>
            </div>
        `;
    },

    getMeditationTimelineCategory: function(timestamp) {
        const value = Number(timestamp || 0);
        if (!Number.isFinite(value) || value <= 0) return 'undated';

        const now = new Date();
        const date = new Date(value < 10000000000 ? value * 1000 : value);
        if (Number.isNaN(date.getTime())) return 'undated';

        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const thisWeekStart = new Date(today);
        thisWeekStart.setDate(today.getDate() - today.getDay());
        const lastWeekStart = new Date(thisWeekStart);
        lastWeekStart.setDate(thisWeekStart.getDate() - 7);

        const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const thisYearStart = new Date(now.getFullYear(), 0, 1);

        if (date >= today) return 'today';
        if (date >= yesterday) return 'yesterday';
        if (date >= thisWeekStart) return 'this-week';
        if (date >= lastWeekStart) return 'last-week';
        if (date >= thisMonthStart) return 'this-month';
        if (date >= thisYearStart) return `month-${date.getFullYear()}-${date.getMonth()}`;
        return `year-${date.getFullYear()}`;
    },

    getMeditationTimelineLabel: function(categoryId, firstModel) {
        if (categoryId === 'today') return 'Hoy';
        if (categoryId === 'yesterday') return 'Ayer';
        if (categoryId === 'this-week') return 'Esta semana';
        if (categoryId === 'last-week') return 'La semana pasada';
        if (categoryId === 'this-month') return 'Este mes';
        if (categoryId === 'undated') return 'Sin fecha';

        const timestamp = Number(firstModel?.updatedAt || firstModel?.createdAt || 0);
        const date = new Date(timestamp < 10000000000 ? timestamp * 1000 : timestamp);
        if (categoryId.startsWith('month-') && !Number.isNaN(date.getTime())) {
            return date.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
        }
        if (categoryId.startsWith('year-')) {
            return categoryId.replace('year-', '');
        }
        return 'Anteriormente';
    },

    getMeditationTimelineGroups: function(models) {
        const byCategory = new Map();
        const sorted = [...models].sort((a, b) => {
            const aTime = Number(a.updatedAt || a.createdAt || 0);
            const bTime = Number(b.updatedAt || b.createdAt || 0);
            return bTime - aTime;
        });

        sorted.forEach(model => {
            const category = this.getMeditationTimelineCategory(model.updatedAt || model.createdAt);
            if (!byCategory.has(category)) {
                byCategory.set(category, []);
            }
            byCategory.get(category).push(model);
        });

        return Array.from(byCategory.entries()).map(([id, items]) => ({
            id,
            label: this.getMeditationTimelineLabel(id, items[0]),
            items
        }));
    },

    renderMeditationTimeline: function(models) {
        const groups = this.getMeditationTimelineGroups(models);
        return `
            <div class="meditation-library-count">${models.length} ${models.length === 1 ? 'meditación' : 'meditaciones'} en cronología</div>
            <div class="meditation-library-timeline" aria-label="Cronología de meditaciones">
                ${groups.map(group => `
                    <section class="meditation-library-timeline-group" aria-labelledby="library-timeline-${this.escapeHtml(group.id)}">
                        <div class="meditation-library-timeline-head">
                            <h3 id="library-timeline-${this.escapeHtml(group.id)}">${this.escapeHtml(group.label)}</h3>
                            <span>${group.items.length} ${group.items.length === 1 ? 'meditación' : 'meditaciones'}</span>
                        </div>
                        <div class="meditation-library-timeline-items">
                            ${group.items.map(model => `
                                <div class="meditation-library-timeline-item">
                                    <span class="meditation-library-timeline-dot" aria-hidden="true"></span>
                                    ${this.renderMeditationCard(model)}
                                </div>
                            `).join('')}
                        </div>
                    </section>
                `).join('')}
            </div>
        `;
    },

    updateMeditationLibraryFilters: function(filtersContainer, html) {
        if (!filtersContainer || this.libraryLastFiltersHtml === html) return;

        const activeElementId = document.activeElement?.id || '';
        filtersContainer.innerHTML = html;
        this.libraryLastFiltersHtml = html;

        if (activeElementId && activeElementId.startsWith('library-')) {
            requestAnimationFrame(() => {
                document.getElementById(activeElementId)?.focus({ preventScroll: true });
            });
        }
    },

    updateMeditationLibraryContainer: function(container, html) {
        if (!container || this.libraryLastResultsHtml === html) return;
        container.innerHTML = html;
        this.libraryLastResultsHtml = html;
    },

    renderMeditationLibraryState: function({ id, kicker, title, body }) {
        return `
            <section class="meditation-library-state" aria-labelledby="${this.escapeHtml(id)}">
                <p class="meditation-library-state-kicker">${this.escapeHtml(kicker)}</p>
                <h3 id="${this.escapeHtml(id)}">${this.escapeHtml(title)}</h3>
                <p>${this.escapeHtml(body)}</p>
                ${id === 'library-empty-title' ? '<button class="journey-button" type="button" data-action="library-today">Comenzar con la lectura de hoy</button>' : ''}
            </section>
        `;
    },

    getMeditationLibraryNoResultsCopy: function() {
        const state = this.libraryState || {};
        const hasQuery = Boolean(String(state.query || '').trim());
        const filters = state.filters || {};

        if (filters.status === 'archived' && !hasQuery && filters.version === 'all' && filters.bookId === 'all') {
            return {
                id: 'library-no-archived-title',
                kicker: 'Archivadas',
                title: 'No hay meditaciones archivadas.',
                body: 'Cuando archives una meditación, aparecerá aquí con calma y sin mezclarse con tus meditaciones principales.'
            };
        }

        if (filters.collection === 'archived' && !hasQuery && filters.version === 'all' && filters.bookId === 'all') {
            return {
                id: 'library-no-archived-title',
                kicker: 'Archivadas',
                title: 'No hay meditaciones archivadas.',
                body: 'Cuando archives una meditación, aparecerá aquí con calma y sin mezclarse con tus meditaciones principales.'
            };
        }

        if (filters.collection === 'favorites' && !hasQuery && filters.status === 'all' && filters.version === 'all' && filters.bookId === 'all') {
            return {
                id: 'library-no-favorites-title',
                kicker: 'Favoritas',
                title: 'Todavía no hay meditaciones favoritas.',
                body: 'Marca como favorita una meditación importante para encontrarla aquí más rápido.'
            };
        }

        if (state.exploreBy === 'books' && filters.selectedBookId) {
            return {
                id: 'library-book-empty-title',
                kicker: 'Libro bíblico',
                title: hasQuery ? 'No encontré coincidencias en este libro.' : 'No hay meditaciones visibles en este libro.',
                body: hasQuery ? 'Prueba con otra palabra o limpia los filtros activos.' : 'Ajusta los filtros para volver a ver sus meditaciones.'
            };
        }

        if (state.exploreBy === 'timeline' && !hasQuery) {
            return {
                id: 'library-timeline-empty-title',
                kicker: 'Cronología',
                title: 'No hay meditaciones visibles en esta cronología.',
                body: 'Ajusta lo que quieres mostrar para volver a recorrer tus meditaciones en el tiempo.'
            };
        }

        if (hasQuery) {
            return {
                id: 'library-search-empty-title',
                kicker: 'Sin coincidencias',
                title: 'No encontré una meditación con esa búsqueda.',
                body: 'Prueba con otra palabra, una referencia bíblica o limpia los filtros activos.'
            };
        }

        return {
            id: 'library-no-results-title',
            kicker: 'Sin resultados',
            title: 'No hay meditaciones con esos filtros.',
            body: 'Ajusta el estado, la versión o el libro para volver a explorar tus meditaciones.'
        };
    },

    renderMeditationCard: function(model) {
        const metaParts = [
            model.readingDateLabel,
            model.versionLabel
        ].filter(Boolean);

        return `
            <button
                class="meditation-library-card${model.favorite ? ' is-favorite' : ''}"
                type="button"
                data-action="open-meditation-detail"
                data-session-id="${this.escapeHtml(model.id)}"
                aria-label="Abrir meditación de ${this.escapeHtml(model.reference)}${model.favorite ? ', favorita' : ''}"
            >
                <span class="meditation-library-card-head">
                    <span class="meditation-library-card-reference">${this.escapeHtml(model.reference)}</span>
                    ${model.favorite ? '<span class="meditation-library-favorite-mark" aria-label="Favorita">Favorita</span>' : ''}
                </span>
                <span class="meditation-library-card-meta">${this.escapeHtml(metaParts.join(' · '))}</span>
                <span class="meditation-library-card-status" data-status="${this.escapeHtml(model.statusId)}">${this.escapeHtml(model.statusLabel)}</span>
                <span class="meditation-library-card-excerpt">“${this.escapeHtml(model.excerpt)}”</span>
            </button>
        `;
    },

    updateLibraryResults: async function() {
        if (this.currentView !== 'meditations-history' || window.location.hash.split('/')[1]) return;

        const container = document.getElementById('library-results-container');
        const toolbar = document.getElementById('meditation-library-toolbar');
        const filtersContainer = document.getElementById('meditation-library-filters');
        const announcer = document.getElementById('library-a11y-announcer');
        if (!container) return;

        const allModels = await this.getMeditationLibraryModels();
        const options = this.getLibraryFilterOptions(allModels);
        const hasMeditations = allModels.length > 0;
        this.normalizeLibraryStateForOptions(options, allModels.length);

        if (!hasMeditations) {
            if (toolbar) toolbar.hidden = true;
            this.updateMeditationLibraryContainer(container, this.renderMeditationLibraryState({
                id: 'library-empty-title',
                kicker: 'Todavía no hay meditaciones guardadas',
                title: 'Tu primera meditación empieza hoy.',
                body: 'Cuando escribas en Profundiza, tu meditación aparecerá aquí. Podrás continuarla, recordarla y volver al pasaje.'
            }));
            return;
        }

        if (toolbar) toolbar.hidden = false;
        this.updateMeditationLibraryFilters(filtersContainer, this.renderMeditationLibraryFilters(allModels, options));

        const results = this.applyMeditationLibraryFilters(allModels);
        this.librarySearchHasResults = results.length > 0;
        if (announcer) {
            announcer.textContent = results.length === 1 ? 'Se encontró 1 meditación' : `Se encontraron ${results.length} meditaciones`;
        }

        if (this.libraryState.exploreBy === 'books' && !this.libraryState.filters.selectedBookId) {
            const bookIndex = this.getMeditationBookIndex(this.getMeditationBookIndexModels(allModels));
            if (announcer) {
                announcer.textContent = `Se encontraron ${bookIndex.length} libros con meditaciones`;
            }
            if (bookIndex.length === 0) {
                this.updateMeditationLibraryContainer(container, this.renderMeditationLibraryState({
                    id: 'library-no-books-title',
                    kicker: 'Libros Bíblicos',
                    title: 'Todavía no hay libros para explorar.',
                    body: 'Cuando tus meditaciones tengan referencia bíblica, aparecerán agrupadas aquí automáticamente.'
                }));
                return;
            }
            this.updateMeditationLibraryContainer(container, this.renderMeditationBookList(bookIndex));
            return;
        }

        if (results.length === 0) {
            this.updateMeditationLibraryContainer(container, this.renderMeditationLibraryState(this.getMeditationLibraryNoResultsCopy()));
            return;
        }

        if (this.libraryState.exploreBy === 'timeline') {
            this.updateMeditationLibraryContainer(container, this.renderMeditationTimeline(results));
            if (this.libraryScrollTop > 0) {
                const scrollTop = this.libraryScrollTop;
                this.libraryScrollTop = 0;
                requestAnimationFrame(() => window.scrollTo(0, scrollTop));
            }
            return;
        }

        const bookIndex = this.libraryState.exploreBy === 'books'
            ? this.getMeditationBookIndex(this.getMeditationBookIndexModels(allModels))
            : [];
        const selectedBook = this.libraryState.exploreBy === 'books'
            ? this.getLibrarySelectedBook(bookIndex)
            : null;
        const paginatedResults = results.slice(0, this.libraryState.limit);
        this.updateMeditationLibraryContainer(container, `
            ${selectedBook ? this.renderMeditationBookResultsHeader(selectedBook, results.length) : ''}
            <div class="meditation-library-count">${results.length} ${results.length === 1 ? 'meditación' : 'meditaciones'}</div>
            <div class="meditation-library-grid">
                ${paginatedResults.map(model => this.renderMeditationCard(model)).join('')}
            </div>
            ${results.length > this.libraryState.limit ? `
                <div class="library-load-more meditation-library-load-more">
                    <button class="btn-secondary" data-action="library-load-more">Mostrar más (${results.length - this.libraryState.limit})</button>
                </div>
            ` : ''}
        `);

        if (this.libraryScrollTop > 0) {
            const scrollTop = this.libraryScrollTop;
            this.libraryScrollTop = 0;
            requestAnimationFrame(() => window.scrollTo(0, scrollTop));
        }
    },

    renderMeditationDetailSections: function(model) {
        const sections = [
            { key: 'dios', title: 'Cómo es Dios' },
            { key: 'aprendizaje', title: 'Enseñanza' },
            { key: 'respuesta', title: 'Aplicación' },
            { key: 'oracion', title: 'Oración' }
        ];

        return sections
            .filter(section => model.notes[section.key])
            .map(section => `
                <section class="meditation-detail-section">
                    <h3>${this.escapeHtml(section.title)}</h3>
                    <p>${this.escapeHtml(model.notes[section.key])}</p>
                </section>
            `)
            .join('');
    },

    renderMeditationDetail: async function(sessionId) {
        const decodedSessionId = decodeURIComponent(String(sessionId || ''));
        if (decodedSessionId.startsWith('legacy:')) {
            this.currentMeditationSessionId = null;
            this.openNoteDate = decodedSessionId.slice(7);
            this.navigate('reading', this.openNoteDate);
            return;
        }
        const session = MeditationSessionStorage.get(decodedSessionId);

        if (!session) {
            this.$content.innerHTML = `
                <section class="meditation-detail-view meditation-detail-missing">
                    <button class="meditation-detail-back" type="button" data-action="library-back" aria-label="Volver a Mis meditaciones">← Mis meditaciones</button>
                    <div class="meditation-library-state">
                        <p class="meditation-library-state-kicker">No disponible</p>
                        <h2>No encontré esta meditación.</h2>
                        <p>Puede haberse archivado o eliminado de este dispositivo.</p>
                    </div>
                </section>
            `;
            return;
        }

        const model = await this.getMeditationDisplayModel(session);
        const actionLabel = model.statusId === 'archived' ? 'Restaurar' : 'Archivar';
        const actionName = model.statusId === 'archived' ? 'restore-library-meditation' : 'archive-library-meditation';
        const favoriteActionLabel = model.favorite ? 'Quitar de favoritos' : 'Agregar a favoritos';
        const detailFacts = this.getMeditationDetailFacts(model);
        const sectionsHtml = model.hasContent
            ? this.renderMeditationDetailSections(model)
            : `
                <section class="meditation-library-state">
                    <p class="meditation-library-state-kicker">Sin contenido</p>
                    <h2>Esta meditación todavía no tiene texto guardado.</h2>
                    <p>Puedes editarla para continuar escribiendo.</p>
                </section>
            `;

        this.$content.innerHTML = `
            <article class="meditation-detail-view" aria-labelledby="meditation-detail-title">
                <header class="meditation-detail-header">
                    <button class="meditation-detail-back" type="button" data-action="library-back" aria-label="Volver a Mis meditaciones">← Mis meditaciones</button>
                    <div class="meditation-detail-title-block">
                        <p class="meditation-library-kicker">Meditación</p>
                        <h2 id="meditation-detail-title">${this.escapeHtml(model.reference)}</h2>
                        <div class="meditation-detail-meta">
                            <span>${this.escapeHtml(model.readingDateLabel)}</span>
                            <span class="meditation-library-card-status" data-status="${this.escapeHtml(model.statusId)}">${this.escapeHtml(model.statusLabel)}</span>
                        </div>
                    </div>
                </header>

                <div class="meditation-detail-paper">
                    ${sectionsHtml}
                </div>

                ${detailFacts.length ? `
                    <ul class="meditation-detail-facts" aria-label="Información de la meditación">
                        ${detailFacts.map(fact => `<li>${this.escapeHtml(fact)}</li>`).join('')}
                    </ul>
                ` : ''}

                <p class="library-local-note">El PDF incluye los apartados escritos, incluida tu oración. Para Comunidad, prepara y revisa solo el extracto que quieras compartir.</p>
                <div id="library-excerpt-editor"></div>
                <footer class="meditation-detail-actions" aria-label="Acciones de meditación">
                    <button type="button" data-action="edit-library-meditation" data-session-id="${this.escapeHtml(model.id)}">${model.statusId === 'draft' ? 'Continuar meditación' : 'Editar meditación'}</button>
                    <button type="button" data-action="share-library-meditation" data-session-id="${this.escapeHtml(model.id)}">Exportar PDF</button>
                    <button type="button" data-action="library-reading" data-session-id="${this.escapeHtml(model.id)}">Leer el pasaje</button>
                    <button type="button" data-action="library-application" data-session-id="${this.escapeHtml(model.id)}">Revisar mi aplicación</button>
                    <button type="button" data-action="library-excerpt" data-session-id="${this.escapeHtml(model.id)}">Preparar extracto para Comunidad</button>
                    <button
                        type="button"
                        data-action="toggle-library-favorite"
                        data-session-id="${this.escapeHtml(model.id)}"
                        aria-pressed="${model.favorite ? 'true' : 'false'}"
                    >${favoriteActionLabel}</button>
                    <button type="button" data-action="${actionName}" data-session-id="${this.escapeHtml(model.id)}">${actionLabel}</button>
                </footer>
            </article>
        `;
    },

    openMeditationLibraryEditor: async function(sessionId, field = null) {
        const session = MeditationSessionStorage.get(sessionId);
        if (!session) {
            this.showToast('No se encontró la meditación');
            return;
        }

        this.openMeditationSession(sessionId);
        const reading = await this.getReadingByDate(session.readingId);
        if (!reading) {
            this.showToast('No se pudo cargar la lectura de esta meditación');
            return;
        }

        await this.resolveMeditationMetadata(session, { persist: true, reading });
        if (field) this.activeNoteField = field;
        this.libraryEditorSessionId = sessionId;
        document.body.classList.add('meditation-library-editor-open');
        this.openSlidingNotebook(reading);
    },

    closeMeditationLibraryEditor: function(options = {}) {
        const { refreshDetail = true } = options;
        const sessionId = this.libraryEditorSessionId;
        this.closeSlidingNotebook();
        this.libraryEditorSessionId = null;
        document.body.classList.remove('meditation-library-editor-open');

        if (refreshDetail && this.currentView === 'stats') this.renderStats();

        if (
            refreshDetail &&
            sessionId &&
            this.currentView === 'meditations-history' &&
            decodeURIComponent(window.location.hash.split('/')[1] || '') === sessionId
        ) {
            this.renderMeditationDetail(sessionId).catch(error => {
                console.error('[Library] Error actualizando detalle:', error);
            });
        }
    },

    shareMeditationFromLibrary: async function(sessionId) {
        const previousSessionId = this.currentMeditationSessionId;
        const previousOpenDate = this.openNoteDate;
        const previousOverride = this.sessionOverrideBibleVersion;
        const session = MeditationSessionStorage.get(sessionId);

        if (!session) {
            this.showToast('No se encontró la meditación');
            return;
        }

        try {
            this.openMeditationSession(sessionId);
            await this.exportReflectionPDF(session.readingId);
        } finally {
            this.currentMeditationSessionId = previousSessionId;
            this.openNoteDate = previousOpenDate;
            this.sessionOverrideBibleVersion = previousOverride;
        }
    },

    updateMeditationFavoriteActionUI: function(session) {
        const button = Array.from(document.querySelectorAll('[data-action="toggle-library-favorite"]'))
            .find(item => item.getAttribute('data-session-id') === session.id);
        if (!button) return;

        const isFavorite = session.favorite === true;
        button.textContent = isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos';
        button.setAttribute('aria-pressed', isFavorite ? 'true' : 'false');
    },

    toggleMeditationFavorite: async function(sessionId) {
        const session = MeditationSessionStorage.get(sessionId);
        if (!session) {
            this.showToast('No se encontró la meditación');
            return;
        }

        session.favorite = session.favorite !== true;
        MeditationSessionStorage.save(session);
        this.invalidateMeditationLibraryCache();
        this.updateMeditationFavoriteActionUI(session);
        this.showToast(session.favorite ? 'Meditación agregada a favoritas' : 'Meditación quitada de favoritas');
    },

    archiveMeditationFromLibrary: async function(sessionId) {
        const session = MeditationSessionStorage.get(sessionId);
        if (!session) return;
        if (!confirm('¿Quieres archivar esta meditación? Podrás verla de nuevo desde el filtro Archivadas.')) return;

        session.status = 'archived';
        session.updatedAt = Date.now();
        this.attachMeditationMetadataSync(session);
        MeditationSessionStorage.save(session);
        this.invalidateMeditationLibraryCache();
        this.showToast('Meditación archivada');
        history.pushState(null, '', '#meditations-history');
        await this.handleRoute();
    },

    restoreMeditationFromLibrary: async function(sessionId) {
        const session = MeditationSessionStorage.get(sessionId);
        if (!session) return;

        session.status = session.completedAt ? 'completed' : 'draft';
        session.updatedAt = Date.now();
        this.attachMeditationMetadataSync(session);
        MeditationSessionStorage.save(session);
        this.invalidateMeditationLibraryCache();
        this.showToast('Meditación restaurada');
        history.pushState(null, '', '#meditations-history');
        await this.handleRoute();
    },
    
    initTheme: function() {
        const savedTheme = localStorage.getItem('theme');
        const toggleBtn = document.getElementById('theme-toggle');
        
        const applyTheme = (isDark) => {
            if (isDark) {
                document.body.classList.add('dark-mode');
                document.body.classList.remove('light-mode');
                if (toggleBtn) toggleBtn.textContent = '☀️';
            } else {
                document.body.classList.remove('dark-mode');
                document.body.classList.add('light-mode');
                if (toggleBtn) toggleBtn.textContent = '🌙';
            }
        };
        
        if (savedTheme === 'dark') {
            applyTheme(true);
        } else if (savedTheme === 'light') {
            applyTheme(false);
        } else {
            const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            applyTheme(systemDark);
        }
        
        if (toggleBtn && !this.themeListenerReady) {
    toggleBtn.addEventListener('click', () => {
        const isDark = document.body.classList.contains('dark-mode');
        applyTheme(!isDark);
        localStorage.setItem('theme', !isDark ? 'dark' : 'light');
        this.showToast(!isDark ? 'Modo oscuro activado' : 'Modo claro activado');
    });

    this.themeListenerReady = true;
}
    }
};

// ================================
// MANEJO GLOBAL DE ERRORES
// ================================
class ErrorHandler {
    constructor() {
        this.errorLog = [];
        this.setupGlobalHandler();
    }
    
    setupGlobalHandler() {
        window.addEventListener('error', (e) => {
            this.logError({
                type: 'error',
                message: e.message,
                filename: e.filename,
                lineno: e.lineno,
                colno: e.colno,
                timestamp: new Date().toISOString()
            });
            
           const errorMessage = (e.message || '');

            if (!errorMessage.includes('NetworkError')) {
                App.showToast('Ocurrió un error. Por favor, recarga la página.');
        }
        });
        
        window.addEventListener('unhandledrejection', (e) => {
            this.logError({
                type: 'unhandledRejection',
                reason: e.reason,
                timestamp: new Date().toISOString()
            });
        });
    }

    logError(errorData) {
        this.errorLog.push(errorData);

        if (this.errorLog.length > 50) {
            this.errorLog.shift();
        }

        console.error('[ErrorHandler]', errorData);
    }
}

const errorHandler = new ErrorHandler();

// ================================
// SANITIZADOR BÁSICO DE CONTENIDO
// ================================
const Sanitizer = {
    
    sanitizeText(text) {
        if (!text || typeof text !== 'string') return '';

        return sanitizeCommunityHtml(text);
    },

    sanitizeUsername(name) {
        if (!name) return 'Anónimo';

        let cleaned = name.trim().substring(0, 30);

        cleaned = cleaned.replace(/[^a-zA-ZáéíóúñÑüÁÉÍÓÚÜ\s]/g, '');

        return cleaned || 'Anónimo';
    },

    sanitizeReference(ref) {
        if (!ref) return 'Lectura del día';

        let cleaned = ref.trim().substring(0, 100);

        cleaned = cleaned.replace(/[^a-zA-Z0-9\s:;.,\-]/g, '');

        return cleaned || 'Lectura del día';
    },

    validateText(text) {
        if (!text || typeof text !== 'string') {
            return { valid: false, message: 'Escribe algo para compartir' };
        }

        const plainText = communityPlainText(text);

        if (plainText.length === 0) {
            return { valid: false, message: 'Escribe algo para compartir' };
        }

        if (plainText.length < 10) {
            return { valid: false, message: 'Escribe un poco más (mínimo 10 caracteres)' };
        }

        if (plainText.length > 1200) {
            return { valid: false, message: 'Texto demasiado largo (máximo 1200 caracteres)' };
        }

        return { valid: true };
    }
};

function hideSplashScreen(delay = 0) {
    if (typeof window.suVozHideSplash === 'function') {
        window.suVozHideSplash(delay);
        return;
    }

    const splash = document.getElementById('splash-screen');
    if (!splash) return;

    setTimeout(() => {
        if (!splash.isConnected) return;
        let removalFallback = null;
        const removeSplash = () => {
            if (removalFallback) {
                clearTimeout(removalFallback);
                removalFallback = null;
            }

            splash.removeEventListener('transitionend', handleSplashTransitionEnd);
            if (splash.isConnected) splash.remove();
        };
        const handleSplashTransitionEnd = (event) => {
            if (event.target === splash && event.propertyName === 'opacity') {
                removeSplash();
            }
        };

        splash.classList.add('intro-exiting', 'is-hidden');
        if (typeof splash.getAnimations === 'function' && splash.getAnimations().length === 0) {
            removeSplash();
            return;
        }
        splash.addEventListener('transitionend', handleSplashTransitionEnd);
        removalFallback = setTimeout(removeSplash, 900);
    }, delay);
}

// Inicializar la app
document.addEventListener('DOMContentLoaded', () => {
    const splashFallback = setTimeout(() => {
        hideSplashScreen();
    }, 3500);

    App.init()
        .catch(error => {
            console.error('[App] Error al inicializar:', error);
        })
        .finally(() => {
            clearTimeout(splashFallback);
            hideSplashScreen(250);
        });
});

App.hasPendingPrivateWork = () => Boolean(App.workshopMemoryState || App.libraryEditorSessionId ||
    Object.keys(App.journeyDrafts || {}).length || Object.keys(App.pendingMeditationNotes || {}).length ||
    MeditationSessionStorage.pendingSessions.size);
window.App = App;
window.addEventListener('beforeunload', event => {
    if (!Object.keys(App.pendingMeditationNotes || {}).length && !MeditationSessionStorage.pendingSessions.size) return;
    event.preventDefault();
    event.returnValue = '';
});

window.addEventListener('load', () => {
    hideSplashScreen(1200);
});

// ========================================
// FASE 8: BIBLE REFERENCE SERVICE & DIAGNOSTICS
// ========================================

const NotebookDiagnostics = {
    _metrics: {
        openTime: 0,
        renderTime: 0,
        activeTimers: 0,
        activeListeners: 0
    },
    logTime: function(metric, timeMs) {
        this._metrics[metric] = timeMs;
    },
    trackTimer: function(change) {
        this._metrics.activeTimers += change;
    },
    trackListener: function(change) {
        this._metrics.activeListeners += change;
    }
};

const BibleReferenceService = {
    /**
     * Resuelve el ID interno del libro dado su nombre corto (ej. "Juan").
     */
    getBookId: function(bookName, bibleBooksArray = []) {
        return bibleBooksArray.find(b => b.name === bookName)?.id;
    },

    /**
     * Filtra y formatea versículos de un capítulo.
     * Retorna HTML.
     */
    generateVersesHTML: function(versesArray, startNum, endNum) {
        return versesArray
            .filter(v => {
                const vNum = parseInt(v.number, 10);
                return vNum >= startNum && vNum <= endNum;
            })
            .map(v => `<span class="preview-verse-number">${v.number}</span>${this.escapeHtml(v.text)}`)
            .join(' ');
    },

    /**
     * Utilidad interna para sanitizar strings (simula App.escapeHtml)
     */
    escapeHtml: function(str) {
        if (typeof str !== 'string') return str;
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    }
};

// Inicializamos el módulo MeditationLibrary con un adaptador para el storage y los libros
MeditationLibrary.init({
    storage: MeditationSessionStorage,
    bibleBooks: App.bibleBooks
});

/**
 * Funciones de generación y estado para el Cuadernillo
 */
App.generateUUID = function() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c =>
        (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)
    );
};

App.loadDevotionalReferences = function(dateStr) {
    // Ya no se usa para cargar datos reales.
    // openMeditationSession() se encarga de esto.
    if (!this.devotionalReferences) {
        this.devotionalReferences = { 'whoIsGod': [], 'teaching': [], 'application': [], 'prayer': [] };
    }
    if (!this.pinnedReferences) {
        this.pinnedReferences = { 'whoIsGod': {}, 'teaching': {}, 'application': {}, 'prayer': {} };
    }
};

App.saveDevotionalReferences = function(dateStr) {
    if (!this.devotionalReferences || !this.currentMeditationSessionId) return;
    
    const session = MeditationSessionStorage.get(this.currentMeditationSessionId);
    if (session) {
        session.references = this.devotionalReferences;
        session.updatedAt = Date.now();
        this.attachMeditationMetadataSync(session);
        MeditationSessionStorage.save(session);
        this.invalidateMeditationLibraryCache();
    }
};

App.saveNotebookUIState = function(dateStr) {
    if (!this.pinnedReferences || !this.currentMeditationSessionId) return;
    
    MeditationSessionUIStateStorage.save(this.currentMeditationSessionId, { pinnedReferences: this.pinnedReferences });
};

/**
 * 1. Extrae la referencia de la selección actual del DOM
 */
App.extractReferenceFromSelection = function() {
    const versesNodes = this.getSelectionNodes();
    if (!versesNodes || !versesNodes.length) return null;

    let bookName = '';
    let chapterNum = 0;
    let minVerse = Infinity;
    let maxVerse = -Infinity;

    versesNodes.forEach(node => {
        const p = node.closest('.verse-item');
        if (p) {
            const vNum = parseInt(p.getAttribute('data-verse-number'), 10);
            if (!isNaN(vNum)) {
                if (vNum < minVerse) minVerse = vNum;
                if (vNum > maxVerse) maxVerse = vNum;
            }
            if (!bookName) {
                bookName = p.getAttribute('data-book-name') || '';
                chapterNum = parseInt(p.getAttribute('data-chapter-number'), 10) || 0;
            }
        }
    });

    if (!bookName) return null;
    return { bookName, chapterNum, minVerse, maxVerse };
};

/**
 * 2. Construye el modelo de la referencia
 * Modelo: { id, book, chapter, verseStart, verseEnd, label, createdAt, metadata }
 */
App.createMeditationReferenceModel = function(extractedData) {
    const { bookName, chapterNum, minVerse, maxVerse } = extractedData;
    const label = minVerse === maxVerse
        ? `${bookName} ${chapterNum}:${minVerse}`
        : `${bookName} ${chapterNum}:${minVerse}-${maxVerse}`;

    // Find the bookId
    let bookId = '';
    const book = this.bibleBooks.find(b => b.name === bookName);
    if (book) {
        bookId = book.id;
    }

    return {
        id: this.generateUUID(),
        versionId: 'rvr60',
        bookId: bookId,
        book: bookName,
        chapter: chapterNum,
        verseStart: minVerse,
        verseEnd: maxVerse,
        label: label,
        createdAt: Date.now(),
        metadata: {}
    };
};

/**
 * 3. Valida si la referencia ya existe en este paso de reflexión
 */
App.isDuplicateReference = function(stepId, refModel) {
    const stepRefs = this.devotionalReferences[stepId] || [];
    return stepRefs.some(ref => 
        ref.book === refModel.book && 
        ref.chapter === refModel.chapter && 
        ref.verseStart === refModel.verseStart && 
        ref.verseEnd === refModel.verseEnd
    );
};

/**
 * Orquestador principal: Añade una referencia al cuadernillo
 * Sigue el ciclo: Extracción -> Modelo -> Validación -> Estado -> Persistencia -> Visual -> Feedback
 */
App.handleAddMeditationReference = function(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }

    // Extracción
    const extractedData = this.extractReferenceFromSelection();
    if (!extractedData) return;

    // Modelo
    const newRef = this.createMeditationReferenceModel(extractedData);
    
    // Validación
    const stepId = this.activeReflectionStep || 'whoIsGod';
    if (this.isDuplicateReference(stepId, newRef)) {
        this.showToast('Esta referencia ya está en tu meditación');
        this.hideSelectionPanel();
        this.clearVerseSelection();
        return;
    }

    // Actualización Estado
    if (!this.devotionalReferences[stepId]) {
        this.devotionalReferences[stepId] = [];
    }
    this.devotionalReferences[stepId].push(newRef);

    // Persistencia
    const readingDate = this.openNoteDate || this.getTodayDateStr();
    this.saveDevotionalReferences(readingDate);

    // Visual
    this.addReferenceChip(stepId, newRef);

    // Feedback
    this.showToast('Referencia añadida a tu meditación');
    this.hideSelectionPanel();
    this.clearVerseSelection();
};

App.deleteMeditationReference = function(stepId, refId) {
    if (!this.devotionalReferences[stepId]) return;
    
    this.devotionalReferences[stepId] = this.devotionalReferences[stepId].filter(ref => ref.id !== refId);
    
    const readingDate = this.openNoteDate || this.getTodayDateStr();
    this.saveDevotionalReferences(readingDate);
    
    this.removeReferenceChip(stepId, refId);
};

// ==============================
// FASE 7: ANALÍTICAS Y ESTADO UI
// ==============================
App.updateNotebookSaveStatus = function(statusText) {
    const statusEl = document.getElementById('notebook-save-status');
    if (statusEl) {
        statusEl.textContent = statusText === 'Guardado' ? 'Guardado en Mis meditaciones' : statusText;
        statusEl.className = 'notebook-save-status ' + (statusText === 'Guardado' ? 'is-saved' : 'is-saving');
    }
};

App.updateNotebookAnalytics = function(dateStr, activeStepId) {
    if (typeof NotebookAnalytics === 'undefined') return;
    
    const note = this.getNote(dateStr);
    const globalStats = NotebookAnalytics.getGlobalStats(note, this.devotionalReferences);
    
    // 1. Actualizar progreso global
    const progressEl = document.getElementById('notebook-global-progress');
    if (progressEl) progressEl.textContent = `${globalStats.completedSteps} de ${globalStats.totalSteps} completadas`;
    
    const progressFill = document.getElementById('devotional-progress-fill');
    if (progressFill) progressFill.style.width = `${(globalStats.completedSteps / globalStats.totalSteps) * 100}%`;
    
    // 2. Actualizar estado de las pestañas (is-complete)
    ['dios', 'aprendizaje', 'respuesta', 'oracion'].forEach(stepId => {
        const tabEl = document.getElementById(`tab-${stepId}`);
        if (tabEl) {
            const stepRefs = this.devotionalReferences && this.devotionalReferences[stepId] ? this.devotionalReferences[stepId] : [];
            const stepStats = NotebookAnalytics.getStepStats(note[stepId], stepRefs);
            if (stepStats.isComplete) {
                tabEl.classList.add('completed', 'is-complete');
            } else {
                tabEl.classList.remove('completed', 'is-complete');
            }
        }
    });
    
    // 3. Actualizar contadores del paso activo
    if (activeStepId) {
        const stepRefs = this.devotionalReferences && this.devotionalReferences[activeStepId] ? this.devotionalReferences[activeStepId] : [];
        const stepStats = NotebookAnalytics.getStepStats(note[activeStepId], stepRefs);
        
        const wordCountEl = document.getElementById(`step-word-count-${activeStepId}`);
        if (wordCountEl) wordCountEl.textContent = `${stepStats.words} palabras`;
        
        const charCountEl = document.getElementById(`step-char-count-${activeStepId}`);
        if (charCountEl) charCountEl.textContent = `${stepStats.chars} caracteres`;
        
        const refsSummaryEl = document.getElementById(`step-refs-summary-${activeStepId}`);
        if (refsSummaryEl) {
            refsSummaryEl.textContent = stepStats.refsCount > 0 
                ? `${stepStats.refsCount} referencia${stepStats.refsCount > 1 ? 's' : ''}` 
                : '';
        }
    }
};

/**
 * Funciones Visuales (DOM Incremental)
 */
App.addReferenceChip = function(stepId, refObj) {
    const container = document.querySelector(`.devotional-refs-container[data-step="${stepId}"]`);
    if (!container) return;

    // Crear wrapper para agrupar el chip y su texto anclado
    const wrapper = document.createElement('div');
    wrapper.className = 'devotional-ref-wrapper';
    wrapper.setAttribute('data-ref-id', refObj.id);
    
    // Si está anclada, ocupará todo el ancho para no romper el flex
    const isPinned = this.pinnedReferences && this.pinnedReferences[stepId] && this.pinnedReferences[stepId][refObj.id];
    if (isPinned) {
        wrapper.classList.add('is-pinned-wrapper');
    }

    const chip = document.createElement('div');
    chip.className = 'devotional-ref-chip';
    chip.setAttribute('data-ref-id', refObj.id);
    chip.setAttribute('data-step-id', stepId);
    chip.setAttribute('role', 'button');
    chip.setAttribute('tabindex', '0');
    
    // Fase 8: Botón sr-only para accesibilidad de la vista previa
    chip.innerHTML = `
        <span class="devotional-ref-icon" aria-hidden="true">📖</span>
        <span class="devotional-ref-label">${refObj.label}</span>
        <button class="sr-only preview-sr-btn" data-action="preview-meditation-ref">Ver vista previa</button>
        <button class="devotional-ref-delete" aria-label="Eliminar referencia" data-action="delete-meditation-ref">✕</button>
    `;

    wrapper.appendChild(chip);

    if (isPinned) {
        const pinnedBlock = document.createElement('div');
        pinnedBlock.className = 'devotional-ref-pinned';
        pinnedBlock.innerHTML = `
            <div class="devotional-ref-pinned-content" aria-live="polite">
                <div class="ref-preview-state">Cargando...</div>
            </div>
            <div class="devotional-ref-pinned-actions">
                <button class="devotional-ref-hide" data-action="hide-pinned-ref">Ocultar</button>
            </div>
        `;
        wrapper.appendChild(pinnedBlock);
        
        // Cargar texto asíncronamente
        this.loadPinnedReferenceText(stepId, refObj, pinnedBlock.querySelector('.devotional-ref-pinned-content'));
    }

    container.appendChild(wrapper);
};

App.getNotebookReferenceVersion = function(ref = null) {
    const available = this.getBibleReaderVersions();
    for (const candidate of [ref?.versionId, this.sessionOverrideBibleVersion]) {
        const versionId = String(candidate || '').trim().toLowerCase();
        if (available.some(version => version.id === versionId)) return versionId;
    }
    return 'rvr60';
};

App.loadPinnedReferenceText = async function(stepId, ref, contentContainer) {
    const bookId = ref.bookId || BibleReferenceService.getBookId(ref.book, this.bibleBooks);
    if (!bookId || !contentContainer) return;

    const requestedVersion = this.getNotebookReferenceVersion(ref);
    const sessionId = this.currentMeditationSessionId;
    const requestId = this._pinnedReferenceRequestId = (this._pinnedReferenceRequestId || 0) + 1;
    this._pinnedReferenceRequests ||= new WeakMap();
    this._pinnedReferenceRequests.set(contentContainer, requestId);
    const isCurrent = () => contentContainer.isConnected
        && this._pinnedReferenceRequests.get(contentContainer) === requestId
        && this.currentMeditationSessionId === sessionId
        && this.devotionalReferences?.[stepId]?.includes(ref)
        && this.getNotebookReferenceVersion(ref) === requestedVersion;

    try {
        const chapterData = await getBibleChapter(bookId, ref.chapter, requestedVersion);
        if (!isCurrent()) return;
        if (chapterData?.versionId !== requestedVersion || !Array.isArray(chapterData.verses)) {
            throw new Error('No se encontraron versículos de la versión solicitada');
        }
        const versesHtml = BibleReferenceService.generateVersesHTML(chapterData.verses, ref.verseStart, ref.verseEnd);
        contentContainer.innerHTML = versesHtml.trim() || '<div class="ref-preview-state">Texto no encontrado.</div>';
    } catch (error) {
        if (isCurrent()) contentContainer.innerHTML = '<div class="ref-preview-state">Error al cargar texto.</div>';
    }
};

App.refreshPinnedReferences = function() {
    if (!this.pinnedReferences || !this.devotionalReferences) return;
    
    Object.keys(this.pinnedReferences).forEach(stepId => {
        let hasPinned = false;
        Object.keys(this.pinnedReferences[stepId]).forEach(refId => {
            if (this.pinnedReferences[stepId][refId]) {
                hasPinned = true;
            }
        });
        
        if (hasPinned) {
            this.renderAllReferencesForStep(stepId);
        }
    });
};

App.removeReferenceChip = function(stepId, refId) {
    const container = document.querySelector(`.devotional-refs-container[data-step="${stepId}"]`);
    if (!container) return;

    const wrapper = container.querySelector(`.devotional-ref-wrapper[data-ref-id="${refId}"]`);
    if (wrapper) {
        wrapper.remove();
    }
};

App.renderAllReferencesForStep = function(stepId) {
    const container = document.querySelector(`.devotional-refs-container[data-step="${stepId}"]`);
    if (!container) return;

    container.innerHTML = '';
    const refs = this.devotionalReferences[stepId] || [];
    refs.forEach(ref => this.addReferenceChip(stepId, ref));
};

App.renderAllReferences = function() {
    if (!this.devotionalReferences) return;
    Object.keys(this.devotionalReferences).forEach(stepId => {
        this.renderAllReferencesForStep(stepId);
    });
};

/**
 * Fase 4: Navegación desde el Cuadernillo
 */

App.isChapterLoaded = function(bookId, chapterNum, versionId = this.getNotebookReferenceVersion()) {
    // Daily passages do not expose the Bible reader's versioned chapter shell.
    if (this.currentView !== 'bible-reading') return false;
    return this.currentBibleVersion === versionId
        && this.selectedBibleBook === bookId
        && Number(this.selectedBibleChapter) === Number(chapterNum)
        && (!this.currentBibleChapterData || this.currentBibleChapterData.versionId === versionId);
};

App.handleReferenceClick = function(refId, stepId) {
    const ref = this.devotionalReferences?.[stepId]?.find(item => item.id === refId);
    if (!ref) return;
    const bookId = ref.bookId || this.bibleBooks.find(book => book.name === ref.book)?.id;
    if (!bookId) return;

    const versionId = this.getNotebookReferenceVersion(ref);
    const alreadyLoaded = this.isChapterLoaded(bookId, ref.chapter, versionId);
    this.lastNotebookReference = ref;
    this.hideSelectionPanel();
    this.clearVerseSelection();
    this.currentBibleVersion = versionId;
    localStorage.setItem('current-bible-version', versionId);
    this.targetVerse = ref.verseStart;
    this.targetVerseStart = ref.verseStart;
    this.targetVerseEnd = ref.verseEnd;

    const chip = document.querySelector(`.devotional-ref-chip[data-ref-id="${refId}"]`);
    if (chip) {
        chip.classList.add('devotional-ref-chip-active');
        setTimeout(() => chip.classList.remove('devotional-ref-chip-active'), 2000);
    }
    if (alreadyLoaded) {
        this.scrollToTargetVerse();
        return;
    }
    this.selectedBibleBook = bookId;
    this.selectedBibleChapter = ref.chapter;
    this.bibleChapterPickerMode = false;
    this.bibleRestoreScrollPending = false;
    this.bibleStudyRestoreAnchor = null;
    this.saveBibleLastLocation(bookId, ref.chapter, { versionId, scrollY: 0 });
    this.navigate('bible-reading');
};

/**
 * Fase 8: Popover Events
 */
App._handlePopoverClickOutside = function(e) {
    const popover = document.getElementById('ref-preview-popover');
    if (popover && popover.classList.contains('is-visible')) {
        if (!popover.contains(e.target) && !e.target.closest('.devotional-ref-chip')) {
            window.App?.closeReferencePreview();
        }
    }
};

App._handlePopoverEscape = function(e) {
    if (e.key === 'Escape') {
        window.App?.closeReferencePreview();
    }
};

/**
 * Fase 5: Vista Previa de Referencia (Popover) Refactorizada
 */
App.showReferencePreview = async function(refId, stepId, chipElement) {
    const ref = this.devotionalReferences?.[stepId]?.find(item => item.id === refId);
    if (!ref) return;
    const bookId = ref.bookId || BibleReferenceService.getBookId(ref.book, this.bibleBooks);
    if (!bookId) return;

    const popover = this._getOrCreatePopover();
    const titleEl = popover.querySelector('.ref-preview-title');
    const bodyEl = popover.querySelector('.ref-preview-body');
    const versionId = this.getNotebookReferenceVersion(ref);
    const sessionId = this.currentMeditationSessionId;
    const requestId = this._referencePreviewRequestId = (this._referencePreviewRequestId || 0) + 1;
    const isCurrent = () => this._referencePreviewRequestId === requestId
        && popover.isConnected && chipElement?.isConnected !== false
        && popover.classList.contains('is-visible')
        && popover.querySelector('.ref-preview-body') === bodyEl
        && this.currentMeditationSessionId === sessionId
        && this.devotionalReferences?.[stepId]?.includes(ref)
        && this.getNotebookReferenceVersion(ref) === versionId;

    titleEl.textContent = `${ref.label} (${this.getBibleVersionLabel(versionId)})`;
    bodyEl.innerHTML = '<div class="ref-preview-state" aria-live="polite">Cargando...</div>';
    popover.querySelector('.ref-preview-actions').style.display = 'none';
    this.positionReferencePreview(popover, chipElement);
    popover.classList.add('is-visible');
    popover.focus();
    this.lastFocusedChip = chipElement;

    try {
        const chapterData = await getBibleChapter(bookId, ref.chapter, versionId);
        if (!isCurrent()) return;
        if (chapterData?.versionId !== versionId || !Array.isArray(chapterData.verses)) {
            throw new Error('No se encontraron versículos de la versión solicitada');
        }
        const versesHtml = BibleReferenceService.generateVersesHTML(chapterData.verses, ref.verseStart, ref.verseEnd);
        bodyEl.innerHTML = versesHtml.trim()
            || '<div class="ref-preview-state">No se encontró texto para esta referencia.</div>';
        this._setupPopoverActions(popover, stepId, refId);
    } catch (error) {
        if (isCurrent()) bodyEl.innerHTML = '<div class="ref-preview-state">Error al cargar el pasaje. Verifica tu conexión.</div>';
    }
};

App._getOrCreatePopover = function() {
    let popover = document.getElementById('ref-preview-popover');
    if (!popover) {
        popover = document.createElement('div');
        popover.id = 'ref-preview-popover';
        popover.className = 'ref-preview-popover';
        popover.setAttribute('role', 'dialog');
        popover.setAttribute('aria-modal', 'false');
        popover.setAttribute('aria-labelledby', 'ref-preview-title');
        popover.setAttribute('tabindex', '-1'); // Crucial para foco
        
        popover.innerHTML = `
            <div class="ref-preview-header">
                <h3 id="ref-preview-title" class="ref-preview-title"></h3>
                <button class="ref-preview-close" aria-label="Cerrar vista previa">✕</button>
            </div>
            <div class="ref-preview-body" id="ref-preview-body" aria-live="polite"></div>
            <div class="ref-preview-actions" id="ref-preview-actions" style="display: none;"></div>
        `;
        document.body.appendChild(popover);

        popover.querySelector('.ref-preview-close').addEventListener('click', () => this.closeReferencePreview());
    }
    
    // Attach dynamic listeners
    document.addEventListener('click', this._handlePopoverClickOutside);
    document.addEventListener('keydown', this._handlePopoverEscape);
    
    if (typeof NotebookDiagnostics !== 'undefined') NotebookDiagnostics.trackListener(2);
    
    return popover;
};

App._setupPopoverActions = function(popover, stepId, refId) {
    const actionsEl = popover.querySelector('.ref-preview-actions');
    actionsEl.style.display = 'flex';
    
    const isPinned = this.pinnedReferences && this.pinnedReferences[stepId] && this.pinnedReferences[stepId][refId];
    
    actionsEl.innerHTML = `
        <button class="ref-preview-action-btn pin-action-btn" ${isPinned ? 'disabled' : ''}>
            ${isPinned ? '📌 Anclado' : '📌 Anclar texto'}
        </button>
    `;
    
    if (!isPinned) {
        const btn = actionsEl.querySelector('.pin-action-btn');
        // Eliminar listeners viejos si existen mediante re-asignación limpia
        btn.onclick = () => {
            if (!this.pinnedReferences[stepId]) this.pinnedReferences[stepId] = {};
            this.pinnedReferences[stepId][refId] = true;
            
            const readingDate = this.openNoteDate || this.getTodayDateStr();
            this.saveNotebookUIState(readingDate);
            
            this.closeReferencePreview();
            
            // Render Incremental: No reconstruir todo
            this.pinReferenceIncrementally(stepId, refId);
        };
    }
};

App.pinReferenceIncrementally = function(stepId, refId) {
    const wrapper = document.querySelector(`.devotional-ref-wrapper[data-ref-id="${refId}"]`);
    if (!wrapper) return;
    
    // Si ya tiene anclado, salir
    if (wrapper.classList.contains('is-pinned-wrapper')) return;
    
    wrapper.classList.add('is-pinned-wrapper');
    const pinnedBlock = document.createElement('div');
    pinnedBlock.className = 'devotional-ref-pinned';
    pinnedBlock.innerHTML = `
        <div class="devotional-ref-pinned-content" aria-live="polite">
            <div class="ref-preview-state">Cargando...</div>
        </div>
        <div class="devotional-ref-pinned-actions">
            <button class="devotional-ref-hide" data-action="hide-pinned-ref">Ocultar</button>
        </div>
    `;
    wrapper.appendChild(pinnedBlock);
    
    const refs = this.devotionalReferences[stepId];
    const ref = refs ? refs.find(r => r.id === refId) : null;
    if (ref) {
        this.loadPinnedReferenceText(stepId, ref, pinnedBlock.querySelector('.devotional-ref-pinned-content'));
    }
};

App.unpinReferenceIncrementally = function(stepId, refId) {
    const wrapper = document.querySelector(`.devotional-ref-wrapper[data-ref-id="${refId}"]`);
    if (!wrapper) return;
    
    wrapper.classList.remove('is-pinned-wrapper');
    const pinnedBlock = wrapper.querySelector('.devotional-ref-pinned');
    if (pinnedBlock) {
        pinnedBlock.remove();
    }
};

App.positionReferencePreview = function(popover, chipElement) {
    const chipRect = chipElement.getBoundingClientRect();
    const visualViewport = window.visualViewport;
    const viewportLeft = Number(visualViewport?.offsetLeft) || 0;
    const viewportWidth = Number(visualViewport?.width) || window.innerWidth;
    const viewportRight = viewportLeft + viewportWidth;
    const viewportPadding = Math.min(16, Math.max(10, viewportWidth * 0.04));
    const popoverWidth = Math.max(0, Math.min(320, viewportWidth - viewportPadding * 2));
    
    // Attempt to position below the chip
    let top = chipRect.bottom + 10;
    let left = chipRect.left;

    // Adjust left if it overflows
    if (left + popoverWidth > viewportRight - viewportPadding) {
        left = viewportRight - popoverWidth - viewportPadding;
    }
    
    // Prevent negative left
    left = Math.max(viewportLeft + viewportPadding, left);

    popover.style.width = `${popoverWidth}px`;
    popover.style.top = `${top}px`;
    popover.style.left = `${left}px`;
};

App.closeReferencePreview = function() {
    this._referencePreviewRequestId = (this._referencePreviewRequestId || 0) + 1;
    const popover = document.getElementById('ref-preview-popover');
    if (popover && popover.classList.contains('is-visible')) {
        popover.classList.remove('is-visible');
        if (this.lastFocusedChip?.isConnected) this.lastFocusedChip.focus();
        document.removeEventListener('click', this._handlePopoverClickOutside);
        document.removeEventListener('keydown', this._handlePopoverEscape);
        if (typeof NotebookDiagnostics !== 'undefined') NotebookDiagnostics.trackListener(-2);
    }
    this.lastFocusedChip = null;
};

App.toggleReferenceBubble = function(e, btn) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }

    if (!btn) return;
    if (this.bibleFootnotePopover?.anchor === btn) {
        this.closeBibleFootnotePopover({ restoreFocus: true });
        return;
    }
    try {
        const refs = JSON.parse(decodeURIComponent(btn.getAttribute('data-refs') || ''));
        const notes = [
            ...(Array.isArray(refs.f) ? refs.f : []),
            ...(Array.isArray(refs.c) ? refs.c : [])
        ].filter(note => typeof note === 'string' && note.trim());
        if (!notes.length) return;
        const number = Number(btn.textContent) || 1;
        this.mountBibleFootnotePopover(btn, number, notes.join('\n\n'));
    } catch (error) {
        console.warn('[Bible] No se pudo abrir la nota:', error);
    }
};

App.openReferencePanel = App.toggleReferenceBubble;

// Listeners for closing the reference panel
document.addEventListener('DOMContentLoaded', () => {
    const closeReferenceBtn = document.getElementById('closeReferenceViewPanel');
    const referenceBackdrop = document.getElementById('referenceViewBackdrop');
    const panel = document.getElementById('referenceViewPanel');
    
    const closePanel = (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        if (panel) {
            panel.classList.remove('visible');
            setTimeout(() => {
                document.body.classList.remove('selection-panel-open');
            }, 300); // match transition duration
        }
    };
    
    if (closeReferenceBtn) closeReferenceBtn.addEventListener('click', closePanel);
    if (referenceBackdrop) referenceBackdrop.addEventListener('click', closePanel);
});
