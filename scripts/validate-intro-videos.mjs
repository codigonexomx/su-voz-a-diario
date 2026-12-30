import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { parse } from 'acorn';
import { INTRO_VIDEO_CONFIGS, INTRO_VIDEO_CONFIG_2PETER, INTRO_VIDEO_CONFIG_HOSEA, INTRO_VIDEO_CONFIG_REVELATION, INTRO_VIDEO_CONFIG_HAGGAI, INTRO_VIDEO_CONFIG_MALACHI, INTRO_VIDEO_CONFIG_ESTHER, getIntroVideoConfig, shouldShowIntroVideo } from '../js/core/constants.js';
import { getIntroVideoId, renderIntroVideoHtml } from '../js/utils/formatters.js';

const readings = JSON.parse(readFileSync('data/readings/2026-10.json', 'utf8'));
const introDates = ['2026-10-24', '2026-10-25', '2026-10-26', '2026-10-27'];
for (const date of introDates) {
    assert(readings.find(reading => reading.date === date)?.reference.startsWith('2 Pedro '));
    assert.equal(shouldShowIntroVideo(date), true);
    assert.equal(getIntroVideoConfig(date), INTRO_VIDEO_CONFIG_2PETER);
}
for (const date of ['2026-10-23', '2026-10-28', '2026-10-31', '2027-10-24']) {
    assert.equal(shouldShowIntroVideo(date), false);
    assert.equal(getIntroVideoConfig(date), null);
}
const novemberReadings = JSON.parse(readFileSync('data/readings/2026-11.json', 'utf8'));
for (const date of ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04']) {
    assert(novemberReadings.find(reading => reading.date === date)?.reference.startsWith('Oseas '));
    assert.equal(shouldShowIntroVideo(date), true);
    assert.equal(getIntroVideoConfig(date), INTRO_VIDEO_CONFIG_HOSEA);
}
const revelationDates = ['2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22'];
for (const date of revelationDates) {
    assert(novemberReadings.find(reading => reading.date === date)?.reference.startsWith('Apocalipsis '));
    assert.equal(shouldShowIntroVideo(date), true);
    assert.equal(getIntroVideoConfig(date), INTRO_VIDEO_CONFIG_REVELATION);
}
assert.deepEqual(novemberReadings.filter(reading => getIntroVideoConfig(reading.date) === INTRO_VIDEO_CONFIG_REVELATION).map(reading => reading.date), revelationDates, 'Revelation must appear on exactly its first five reading dates');
for (const date of ['2026-11-05', '2026-11-17', '2026-11-23', '2027-11-01', '2027-11-18']) {
    assert.equal(shouldShowIntroVideo(date), false);
    assert.equal(getIntroVideoConfig(date), null);
}
assert.equal(getIntroVideoId(INTRO_VIDEO_CONFIG_HOSEA), 'wyEJ9jynm0M');
assert.equal(getIntroVideoId(INTRO_VIDEO_CONFIG_REVELATION), 'DOIFL7tllR4');
for (const config of INTRO_VIDEO_CONFIGS) {
    assert.equal(getIntroVideoConfig(config.startDate), config);
    assert.equal(getIntroVideoConfig(config.endDate), config);
    assert.equal(getIntroVideoId(config).length, 11);
}
assert.equal(getIntroVideoId(INTRO_VIDEO_CONFIG_2PETER), 'c3FzB5MiJ38');
for (const url of ['javascript:alert(1)', 'https://evil.example/embed/c3FzB5MiJ38',
    'https://www.youtube.com/embed/invalid', 'https://evil@www.youtube.com/embed/c3FzB5MiJ38',
    'https://www.youtube.com/embed/c3FzB5MiJ38?autoplay=1']) {
    assert.equal(getIntroVideoId({ url }), '');
    assert.equal(renderIntroVideoHtml({ url }), '');
}

const created = [];
const document = { createElement(tag) {
    if (tag === 'iframe') {
        const player = { tag, focus(options) { this.focusOptions = options; } };
        created.push(player);
        return player;
    }
    return { textContent: '', get innerHTML() {
        return String(this.textContent).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    } };
} };
globalThis.document = document;
const markup = renderIntroVideoHtml(INTRO_VIDEO_CONFIG_2PETER);
assert(markup.includes('data-action="load-intro-video"'));
assert(markup.includes('data-intro-date="2026-10-24"'));
assert(markup.includes('Ver introducción'));
assert(markup.includes('Al reproducir, te conectas con YouTube.'));
assert(!/<iframe|<script|<link/.test(markup), 'No remote player before explicit activation');
assert(markup.includes('src="./assets/video-intros/c3FzB5MiJ38.jpg"'));
assert(!/src="https?:/.test(markup), 'Only a local poster can load before activation');
assert(existsSync('assets/video-intros/c3FzB5MiJ38.jpg'));
assert(readFileSync('sw.js', 'utf8').includes("'./assets/video-intros/c3FzB5MiJ38.jpg'"));
const hoseaMarkup = renderIntroVideoHtml(INTRO_VIDEO_CONFIG_HOSEA);
assert(hoseaMarkup.includes('Introducción al libro de Oseas'));
assert(hoseaMarkup.includes('data-intro-date="2026-11-01"'));
assert(hoseaMarkup.includes('data-action="load-intro-video"'));
assert(hoseaMarkup.includes('src="./assets/video-intros/wyEJ9jynm0M.jpg"'));
assert(!/<iframe|<script|<link/.test(hoseaMarkup));
assert(!/src="https?:/.test(hoseaMarkup), 'Hosea must not contact YouTube before activation');
assert(existsSync('assets/video-intros/wyEJ9jynm0M.jpg'));
assert(readFileSync('sw.js', 'utf8').includes("'./assets/video-intros/wyEJ9jynm0M.jpg'"));
const revelationMarkup = renderIntroVideoHtml(INTRO_VIDEO_CONFIG_REVELATION);
assert(revelationMarkup.includes('Introducción al libro de Apocalipsis'));
assert(revelationMarkup.includes('data-intro-date="2026-11-18"'));
assert(revelationMarkup.includes('data-action="load-intro-video"'));
assert(revelationMarkup.includes('Ver introducción'));
assert(revelationMarkup.includes('Al reproducir, te conectas con YouTube.'));
assert(revelationMarkup.includes('src="./assets/video-intros/DOIFL7tllR4.jpg"'));
assert(revelationMarkup.includes('href="https://www.youtube.com/watch?v=DOIFL7tllR4"'));
assert(!/<iframe|<script|<link/.test(revelationMarkup));
assert(!/src="https?:/.test(revelationMarkup), 'Revelation must not contact YouTube before activation');
assert(existsSync('assets/video-intros/DOIFL7tllR4.jpg'));
assert(readFileSync('sw.js', 'utf8').includes("'./assets/video-intros/DOIFL7tllR4.jpg'"));
const decemberReadings = JSON.parse(readFileSync('data/readings/2026-12.json', 'utf8'));
const haggaiDates = ['2026-12-24', '2026-12-25', '2026-12-26'];
assert.deepEqual(decemberReadings.filter(r => r.reference.startsWith('Hageo ')).map(r => r.date), haggaiDates);
for (const { date } of decemberReadings) {
    assert.equal(getIntroVideoConfig(date) === INTRO_VIDEO_CONFIG_HAGGAI, haggaiDates.includes(date));
}
assert.equal(getIntroVideoId(INTRO_VIDEO_CONFIG_HAGGAI), 'RzcfNEg_N9U');
const haggaiMarkup = renderIntroVideoHtml(INTRO_VIDEO_CONFIG_HAGGAI);
assert(haggaiMarkup.includes('Introducción al libro de Hageo'));
assert(haggaiMarkup.includes('data-action="load-intro-video"'));
assert(haggaiMarkup.includes('src="./assets/video-intros/RzcfNEg_N9U.jpg"'));
assert(haggaiMarkup.includes('href="https://www.youtube.com/watch?v=RzcfNEg_N9U"'));
assert(!/<iframe|src="https?:/.test(haggaiMarkup));
assert(existsSync('assets/video-intros/RzcfNEg_N9U.jpg'));
assert(readFileSync('sw.js', 'utf8').includes("'./assets/video-intros/RzcfNEg_N9U.jpg'"));
const malachiDates = ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31'];
assert.deepEqual(decemberReadings.filter(r => r.reference.startsWith('Malaquías ')).map(r => r.date), malachiDates);
for (const { date } of decemberReadings) {
    assert.equal(getIntroVideoConfig(date) === INTRO_VIDEO_CONFIG_MALACHI, malachiDates.includes(date));
}
assert.equal(getIntroVideoId(INTRO_VIDEO_CONFIG_MALACHI), 'ok2GX3XNZr8');
const malachiMarkup = renderIntroVideoHtml(INTRO_VIDEO_CONFIG_MALACHI);
assert(malachiMarkup.includes('Introducción al libro de Malaquías'));
assert(malachiMarkup.includes('data-action="load-intro-video"'));
assert(malachiMarkup.includes('src="./assets/video-intros/ok2GX3XNZr8.jpg"'));
assert(malachiMarkup.includes('href="https://www.youtube.com/watch?v=ok2GX3XNZr8"'));
assert(!/<iframe|src="https?:/.test(malachiMarkup));
assert(existsSync('assets/video-intros/ok2GX3XNZr8.jpg'));
assert(readFileSync('sw.js', 'utf8').includes("'./assets/video-intros/ok2GX3XNZr8.jpg'"));
const januaryReadings = JSON.parse(readFileSync('data/readings/2027-01.json', 'utf8'));
const estherDates = ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05', '2027-01-06'];
for (const date of estherDates) {
    assert(januaryReadings.find(r => r.date === date)?.reference.startsWith('Ester '));
    assert.equal(getIntroVideoConfig(date), INTRO_VIDEO_CONFIG_ESTHER);
}
for (const { date, reference } of januaryReadings) {
    if (reference.startsWith('Ester ') && date > '2027-01-06') assert.equal(getIntroVideoConfig(date), null);
}
assert.equal(getIntroVideoId(INTRO_VIDEO_CONFIG_ESTHER), 'HHI7lRIvcBY');
const estherMarkup = renderIntroVideoHtml(INTRO_VIDEO_CONFIG_ESTHER);
assert(estherMarkup.includes('Introducción al libro de Ester'));
assert(estherMarkup.includes('data-action="load-intro-video"'));
assert(estherMarkup.includes('src="./assets/video-intros/HHI7lRIvcBY.jpg"'));
assert(estherMarkup.includes('href="https://www.youtube.com/watch?v=HHI7lRIvcBY"'));
assert(!/<iframe|src="https?:/.test(estherMarkup));
assert(existsSync('assets/video-intros/HHI7lRIvcBY.jpg'));
assert(readFileSync('sw.js', 'utf8').includes("'./assets/video-intros/HHI7lRIvcBY.jpg'"));
const escaped = renderIntroVideoHtml({ ...INTRO_VIDEO_CONFIG_2PETER, title: '<script>bad</script>', note: '<img src=x>' });
assert(!/<script|<img src=x/.test(escaped));
for (const config of INTRO_VIDEO_CONFIGS.filter(config => config.inlinePlayer !== true)) {
    const previous = renderIntroVideoHtml(config);
    assert(previous.includes('Abrir en YouTube'));
    assert(!previous.includes('data-action="load-intro-video"'));
    assert(!/<iframe|<img|<script/.test(previous));
}
delete globalThis.document;

const source = readFileSync('js/app.js', 'utf8');
const tree = parse(source, { ecmaVersion: 'latest', sourceType: 'module' });
function find(node, name) {
    if (node.type === 'Property' && node.key.name === name) return node;
    for (const value of Object.values(node)) for (const child of Array.isArray(value) ? value : [value]) {
        if (child?.type) { const result = find(child, name); if (result) return result; }
    }
}
const context = vm.createContext({ document, navigator: { onLine: true }, getIntroVideoConfig, getIntroVideoId });
const node = find(tree, 'loadIntroVideo');
assert(node);
const load = vm.runInContext(`(${source.slice(node.value.start, node.value.end)})`, context);
const frame = { player: null, querySelector() { return this.player; }, replaceChildren(player) { this.player = player; } };
const card = { dataset: { introDate: '2026-10-24' }, querySelector: () => frame };
const button = { closest: () => card };
let stopped = 0;
const notices = [];
const app = { $content: { contains: value => value === card }, stopDailyReadingVoice: () => stopped++, showToast: message => notices.push(message) };
assert.equal(load.call(app, button), true);
assert.equal(created.length, 1);
assert.equal(stopped, 1);
const player = created[0];
assert.equal(player.src, 'https://www.youtube-nocookie.com/embed/c3FzB5MiJ38?autoplay=1&playsinline=1&rel=0');
assert.equal(player.title, INTRO_VIDEO_CONFIG_2PETER.title);
assert.equal(player.referrerPolicy, 'strict-origin-when-cross-origin', 'YouTube requires an origin referrer to avoid error 153');
assert(player.allowFullscreen);
assert(player.allow.includes('picture-in-picture'));
assert.equal(player.focusOptions.preventScroll, true);
assert.equal(load.call(app, button), false, 'Repeated activation must not restart playback');
frame.player = null;
context.navigator.onLine = false;
assert.equal(load.call(app, button), false);
assert.equal(created.length, 1);
assert.equal(notices.length, 1);
context.navigator.onLine = true;
card.dataset.introDate = '2026-10-28';
assert.equal(load.call(app, button), false);
card.dataset.introDate = '2026-09-01';
assert.equal(load.call(app, button), false, 'Historical links keep their previous behavior');
card.dataset.introDate = '2026-11-01';
assert.equal(load.call(app, button), true);
assert.equal(created.length, 2);
assert.equal(frame.player.src, 'https://www.youtube-nocookie.com/embed/wyEJ9jynm0M?autoplay=1&playsinline=1&rel=0');
assert.equal(frame.player.title, INTRO_VIDEO_CONFIG_HOSEA.title);
assert.equal(frame.player.referrerPolicy, 'strict-origin-when-cross-origin');
assert.equal(load.call(app, button), false, 'Hosea must not create duplicate players');
frame.player = null;
context.navigator.onLine = false;
assert.equal(load.call(app, button), false);
assert.equal(created.length, 2);
context.navigator.onLine = true;
card.dataset.introDate = '2026-11-05';
assert.equal(load.call(app, button), false);
card.dataset.introDate = '2026-11-18';
assert.equal(load.call(app, button), true);
assert.equal(created.length, 3);
assert.equal(stopped, 3);
assert.equal(frame.player.src, 'https://www.youtube-nocookie.com/embed/DOIFL7tllR4?autoplay=1&playsinline=1&rel=0');
assert.equal(frame.player.title, INTRO_VIDEO_CONFIG_REVELATION.title);
assert.equal(frame.player.referrerPolicy, 'strict-origin-when-cross-origin');
assert(frame.player.allowFullscreen);
assert(frame.player.allow.includes('picture-in-picture'));
assert.equal(frame.player.focusOptions.preventScroll, true);
assert.equal(load.call(app, button), false, 'Revelation must not create duplicate players');
assert.equal(created.length, 3);
frame.player = null;
context.navigator.onLine = false;
assert.equal(load.call(app, button), false);
assert.equal(created.length, 3);
assert.equal(stopped, 3);
assert.equal(notices.length, 3);
context.navigator.onLine = true;
for (const date of ['2026-11-17', '2026-11-23']) {
    card.dataset.introDate = date;
    assert.equal(load.call(app, button), false);
}
assert.equal(created.length, 3);
assert.equal(load.call(app, { closest: () => null }), false);
for (const date of haggaiDates) {
    assert(shouldShowIntroVideo(date));
    card.dataset.introDate = date;
    frame.player = null;
    assert.equal(load.call(app, button), true);
    assert.equal(frame.player.src, 'https://www.youtube-nocookie.com/embed/RzcfNEg_N9U?autoplay=1&playsinline=1&rel=0');
    assert.equal(frame.player.title, INTRO_VIDEO_CONFIG_HAGGAI.title);
    assert.equal(load.call(app, button), false);
}
for (const date of malachiDates) {
    assert(shouldShowIntroVideo(date));
    card.dataset.introDate = date;
    frame.player = null;
    assert.equal(load.call(app, button), true);
    assert.equal(frame.player.src, 'https://www.youtube-nocookie.com/embed/ok2GX3XNZr8?autoplay=1&playsinline=1&rel=0');
    assert.equal(frame.player.title, INTRO_VIDEO_CONFIG_MALACHI.title);
    assert.equal(load.call(app, button), false);
}
for (const date of estherDates) {
    assert(shouldShowIntroVideo(date));
    card.dataset.introDate = date;
    frame.player = null;
    assert.equal(load.call(app, button), true);
    assert.equal(frame.player.src, 'https://www.youtube-nocookie.com/embed/HHI7lRIvcBY?autoplay=1&playsinline=1&rel=0');
    assert.equal(frame.player.title, INTRO_VIDEO_CONFIG_ESTHER.title);
    assert.equal(load.call(app, button), false);
}
for (const name of ['renderHome', 'renderViewContent']) {
    const method = find(tree, name);
    const body = source.slice(method.start, method.end);
    assert(body.includes('renderIntroVideoHtml(introVideoConfig)'));
    assert(body.indexOf('${introVideoHtml}') < body.indexOf('this.renderDailyReadingEntry(reading)'));
    assert(body.indexOf('${introVideoHtml}') < body.indexOf('<div class="reading-card">'));
}
assert(source.includes('this.loadIntroVideo(introVideoBtn)'));
const css = readFileSync('css/styles.css', 'utf8');
assert.match(css, /\.intro-video-title\s*\{[^}]*color:\s*var\(--text-main\)/);
assert.match(css, /\.intro-video-frame-inline\s*\{[^}]*min-height:\s*200px/);
console.log('OK: 2 Peter October 24-27, Hosea November 1-4 Revelation November 18-22, Haggai December 24-26, Malachi December 27-31 and Esther January 1-6 only; historical dates preserved; opt-in inline player, safe URLs, offline guard, no duplicate player and unchanged reading position');
