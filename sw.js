const APP_VERSION = '297';
const CACHE_NAME = `su-voz-${APP_VERSION}`;
const DYNAMIC_CACHE = `su-voz-dynamic-${APP_VERSION}`;
const OFFICIAL_ORIGIN = 'https://suvoz.app';

const PRIVATE_ASSETS = [
  './js/services/BackupService.js',
  './js/services/AppCheckService.js',
  './js/core/securityConfig.js',
  './js/vendor/jspdf-4.2.1.umd.min.js',
  './css/fonts-local.css?v=297',
  './assets/fonts/inter-normal-400.ttf',
  './assets/fonts/inter-normal-500.ttf',
  './assets/fonts/inter-normal-600.ttf',
  './assets/fonts/inter-normal-700.ttf',
  './assets/fonts/cormorant-garamond-normal-400.ttf',
  './assets/fonts/cormorant-garamond-normal-500.ttf',
  './assets/fonts/cormorant-garamond-normal-600.ttf',
  './assets/fonts/cormorant-garamond-normal-700.ttf',
  './assets/fonts/merriweather-normal-300.ttf',
  './assets/fonts/merriweather-normal-400.ttf',
  './assets/fonts/merriweather-normal-700.ttf',
  './assets/fonts/merriweather-italic-400.ttf'
];

const STATIC_ASSETS = [
  ...PRIVATE_ASSETS,
  './js/workshop/WorkshopContent.js',
  './js/workshop/WorkshopView.js',
  './js/workshop/WorkshopController.js',
  './js/workshop/WorkshopScripture.js',
  './js/services/WorkshopStorage.js',
  './css/workshop.css?v=297',
  './js/AccountPanel.js',
  './js/PrivateLibraryPanel.js',
  './js/AutomaticLibrary.js',
  './js/services/ProtectedBackup.js',
  './js/services/LibrarySync.js',
  './js/PrivateLibraryLock.js',
  './js/services/PrivateLibrary.js',
  './js/services/PrivateLibraryCloud.js',
  './js/services/AccountRecoveryService.js',
  './js/utils/bibleIcons.js',
  './js/utils/readingIcons.js',
  './js/reading/DailyReadingNarrator.js',
  './js/calendar/CalendarModel.js',
  './js/calendar/CalendarView.js',
  './js/calendar/CalendarController.js',
  './js/community/CommunityExperience.js',
  './css/community.css?v=297',
  './css/calendar.css?v=297',
  './js/vendor/lucide-LICENSE.txt',
  './js/services/DeepLinkService.js',
  './',
  './index.html',
  './manifest.json?v=297',
  './css/styles.css?v=297',
  './css/deepening-mode.css?v=297',
  './css/deepening-shell.css?v=297',
  './css/meditation-document-viewer.css?v=297',
  './css/meditation-actions-panel.css?v=297',
  './js/NotebookGestureController.js?v=297',
  './js/app.js?v=297',
  './js/ReadingPositionManager.js?v=297',
  './js/ReadingDocument.js?v=297',
  './js/DocumentFactory.js?v=297',
  './js/DocumentExporter.js?v=297',
  './js/PdfDocumentBuilder.js?v=297',
  './js/PdfExporter.js?v=297',
  './js/ShareService.js?v=297',
  './js/MeditationDocumentViewer.js?v=297',
  './js/MeditationActionsPanel.js?v=297',
  './js/MeditationDocument.js?v=297',
  './js/KeyboardManager.js?v=297',
  './js/KeyboardViewportManager.js?v=297',
  './js/DeepeningFocusDiagnostics.js?v=297',
  './js/DeepeningShell.js?v=297',
  './js/utils/dompurify.min.js?v=297',
  './js/communityIdentity.js?v=297',
  './js/avatarGenerator.js?v=297',
  './js/richTextEditor.js?v=297',
  './js/voiceReflections.js?v=297',
  './js/liveFeed.js?v=297',
  './js/moderation.js?v=297',
  './js/userMetrics.js?v=297',
  './js/notifications.js?v=297',
  './js/performance.js?v=297',
  './js/accessibility.js?v=297',
  './js/i18n.js?v=297',
  './js/toastManager.js?v=297',
  './js/communityAnalytics.js?v=297',
  './js/searchCommunity.js?v=297',
  './js/filters.js?v=297',
  './js/offlineSupport.js?v=297',
  './js/core/constants.js',
  './assets/video-intros/c3FzB5MiJ38.jpg',
  './assets/video-intros/wyEJ9jynm0M.jpg',
  './assets/video-intros/DOIFL7tllR4.jpg',
  './assets/video-intros/RzcfNEg_N9U.jpg',
  './assets/video-intros/ok2GX3XNZr8.jpg',
  './assets/video-intros/HHI7lRIvcBY.jpg',
  './js/core/appLinks.js',
  './js/core/defaults.js',
  './js/bible/bibleModel.js',
  './js/bible/bibleErrors.js',
  './js/bible/bibleBookIds.js',
  './js/bible/bibleInternalTest.js',
  './js/bible/BibleApiClient.js',
  './js/bible/BibleRepository.js',
  './js/bible/FirebaseBibleApiClient.js',
  './js/bible/LocalRv1909Provider.js',
  './js/bible/LocalRvr1960Provider.js',
  './js/bible/LocalRvr1960StrongProvider.js',
  './js/bible/LocalNtvProvider.js',
  './js/bible/LocalTlaProvider.js',
  './js/bible/StrongRepository.js',
  './js/bible/StrongStudyPanel.js',
  './js/bible/CommentaryRepository.js',
  './js/bible/commentaryLookup.js',
  './js/bible/CommentaryPanel.js',
  './css/commentary-panel.css?v=297',
  './js/bible/CrossReferencesRepository.js',
  './js/bible/SectionHeadingsRepository.js',
  './js/bible/ContinuousReader.js',
  './js/bible/BibleReaderPresentation.js',
  './js/bible/BibleReaderSelection.js',
  './css/bible-reader.css?v=297',
  './js/bible/FootnotesRepository.js',
  './js/bible/RemoteBibleProvider.js',
  './js/services/AnalyticsService.js',
  './js/services/storageService.js',
  './js/NotebookStorage.js',
  './js/NotebookUIStateStorage.js',
  './js/NotebookAnalytics.js',
  './js/services/JourneyService.js',
  './js/JourneyView.js',
  './js/MeditationSessionStorage.js',
  './js/MeditationSessionUIStateStorage.js',
  './js/MeditationLibrary.js',
  './js/utils/dates.js',
  './js/utils/dom.js',
  './js/utils/formatters.js',
  './js/utils/platform.js',
  './js/utils/progress.js',
  './js/utils/text.js',
  './js/utils/communityHtml.js',
  './data/readings.json',
  './data/readings/index.json',
  './data/readings/2026-04.json',
  './data/readings/2026-05.json',
  './data/readings/2026-06.json',
  './data/readings/julio-2026.json',
  './data/readings/2026-07.json',
  './data/readings/2026-08.json',
  './data/readings/2026-09.json',
  './data/readings/2026-10.json',
  './data/readings/2026-11.json',
  './data/readings/2026-12.json',
  './data/readings/2027-01.json',
  './data/readings/2027-02.json',
  './data/rv1909.json',
  './data/rvr1960.json',
  './data/rvr1960-source.json',
  './data/ntv.json',
  './data/tla.json',
  './data/commentaries/hendriksen-apocalipsis.json',
  './data/commentaries/NOTICE.txt',
  './data/commentaries/matthew-henry-apocalipsis.json',
  './data/commentaries/MATTHEW-HENRY-NOTICE.txt',
  './data/strong/hebrew.json',
  './data/strong/greek.json',
  './data/strong/lexicon-source.json',
  './data/strong/NOTICE.txt',
  './data/strong/rvr1960-map-manifest.json',
  './data/strong/books/1ch.json',
  './data/strong/books/1co.json',
  './data/strong/books/1jn.json',
  './data/strong/books/1ki.json',
  './data/strong/books/1pe.json',
  './data/strong/books/1sa.json',
  './data/strong/books/1th.json',
  './data/strong/books/1ti.json',
  './data/strong/books/2ch.json',
  './data/strong/books/2co.json',
  './data/strong/books/2jn.json',
  './data/strong/books/2ki.json',
  './data/strong/books/2pe.json',
  './data/strong/books/2sa.json',
  './data/strong/books/2th.json',
  './data/strong/books/2ti.json',
  './data/strong/books/3jn.json',
  './data/strong/books/act.json',
  './data/strong/books/amo.json',
  './data/strong/books/col.json',
  './data/strong/books/dan.json',
  './data/strong/books/deu.json',
  './data/strong/books/ecc.json',
  './data/strong/books/eph.json',
  './data/strong/books/est.json',
  './data/strong/books/exo.json',
  './data/strong/books/ezk.json',
  './data/strong/books/ezr.json',
  './data/strong/books/gal.json',
  './data/strong/books/gen.json',
  './data/strong/books/hab.json',
  './data/strong/books/hag.json',
  './data/strong/books/heb.json',
  './data/strong/books/hos.json',
  './data/strong/books/isa.json',
  './data/strong/books/jas.json',
  './data/strong/books/jdg.json',
  './data/strong/books/jer.json',
  './data/strong/books/jhn.json',
  './data/strong/books/job.json',
  './data/strong/books/jol.json',
  './data/strong/books/jon.json',
  './data/strong/books/jos.json',
  './data/strong/books/jud.json',
  './data/strong/books/lam.json',
  './data/strong/books/lev.json',
  './data/strong/books/luk.json',
  './data/strong/books/mal.json',
  './data/strong/books/mat.json',
  './data/strong/books/mic.json',
  './data/strong/books/mrk.json',
  './data/strong/books/nam.json',
  './data/strong/books/neh.json',
  './data/strong/books/num.json',
  './data/strong/books/oba.json',
  './data/strong/books/phm.json',
  './data/strong/books/php.json',
  './data/strong/books/pro.json',
  './data/strong/books/psa.json',
  './data/strong/books/rev.json',
  './data/strong/books/rom.json',
  './data/strong/books/rut.json',
  './data/strong/books/sng.json',
  './data/strong/books/tit.json',
  './data/strong/books/zec.json',
  './data/strong/books/zep.json',
  './data/section-headings-español.json',
  './data/footnotes-espanol-rv1909-FINAL.json',
  './imagendefondo.png',
  './icons/icon-48.png',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-pdf.png',
  './media/intro-2026-11-24-poster.jpg',
  './media/intro-2026-11-24.mp4'
];

const REQUIRED_ASSETS = new Set([
  './js/bible/CommentaryRepository.js',
  './js/bible/commentaryLookup.js',
  './js/bible/CommentaryPanel.js',
  './css/commentary-panel.css?v=297',
  './js/workshop/WorkshopContent.js',
  './js/workshop/WorkshopView.js',
  './js/workshop/WorkshopController.js',
  './js/workshop/WorkshopScripture.js',
  './js/services/WorkshopStorage.js',
  './css/workshop.css?v=297',
  './js/community/CommunityExperience.js',
  './css/community.css?v=297',
  './js/notifications.js?v=297',
  './js/calendar/CalendarModel.js',
  './js/calendar/CalendarView.js',
  './js/calendar/CalendarController.js',
  './css/calendar.css?v=297',
  './js/bible/BibleReaderPresentation.js',
  './js/bible/BibleReaderSelection.js',
  './css/bible-reader.css?v=297',
  ...PRIVATE_ASSETS,
  './js/AccountPanel.js',
  './js/PrivateLibraryPanel.js',
  './js/AutomaticLibrary.js',
  './js/services/ProtectedBackup.js',
  './js/services/LibrarySync.js',
  './js/PrivateLibraryLock.js',
  './js/services/PrivateLibrary.js',
  './js/services/PrivateLibraryCloud.js',
  './js/services/AccountRecoveryService.js',
  './js/utils/text.js',
  './js/utils/communityHtml.js',
  './js/utils/progress.js',
  './js/utils/platform.js',
  './js/utils/formatters.js',
  './js/utils/dom.js',
  './js/utils/dates.js',
  './js/utils/bibleIcons.js',
  './js/utils/readingIcons.js',
  './js/reading/DailyReadingNarrator.js',
  './js/services/storageService.js',
  './js/services/JourneyService.js',
  './js/services/DeepLinkService.js',
  './js/services/AnalyticsService.js',
  './js/core/defaults.js',
  './js/core/constants.js',
  './js/bible/bibleModel.js',
  './js/bible/bibleInternalTest.js',
  './js/bible/bibleErrors.js',
  './js/bible/bibleBookIds.js',
  './js/bible/SectionHeadingsRepository.js',
  './js/bible/ContinuousReader.js',
  './js/bible/RemoteBibleProvider.js',
  './js/bible/LocalRv1909Provider.js',
  './js/bible/LocalRvr1960Provider.js',
  './js/bible/LocalRvr1960StrongProvider.js',
  './js/bible/LocalNtvProvider.js',
  './js/bible/LocalTlaProvider.js',
  './js/bible/StrongRepository.js',
  './js/bible/StrongStudyPanel.js',
  './js/bible/FootnotesRepository.js',
  './js/bible/FirebaseBibleApiClient.js',
  './js/bible/CrossReferencesRepository.js',
  './js/bible/BibleRepository.js',
  './js/bible/BibleApiClient.js',
  './js/NotebookUIStateStorage.js',
  './js/NotebookStorage.js',
  './js/NotebookAnalytics.js',
  './js/MeditationSessionUIStateStorage.js',
  './js/MeditationSessionStorage.js',
  './js/MeditationLibrary.js',
  './js/JourneyView.js',
  './js/KeyboardViewportManager.js?v=297',
  './js/DeepeningFocusDiagnostics.js?v=297',
  './',
  './index.html',
  './manifest.json?v=297',
  './css/styles.css?v=297',
  './css/deepening-mode.css?v=297',
  './css/deepening-shell.css?v=297',
  './css/meditation-document-viewer.css?v=297',
  './css/meditation-actions-panel.css?v=297',
  './js/NotebookGestureController.js?v=297',
  './js/app.js?v=297',
  './js/ReadingPositionManager.js?v=297',
  './js/ReadingDocument.js?v=297',
  './js/DocumentFactory.js?v=297',
  './js/DocumentExporter.js?v=297',
  './js/PdfDocumentBuilder.js?v=297',
  './js/PdfExporter.js?v=297',
  './js/ShareService.js?v=297',
  './js/MeditationDocumentViewer.js?v=297',
  './js/MeditationActionsPanel.js?v=297',
  './js/MeditationDocument.js?v=297',
  './js/KeyboardManager.js?v=297',
  './js/DeepeningShell.js?v=297',
  './js/communityIdentity.js?v=297',
  './js/core/appLinks.js',
  './media/intro-2026-11-24-poster.jpg'
]);

// Firebase compat en Service Worker.
// Firebase documenta compat en SW cuando no estás bundling el worker.
importScripts('https://www.gstatic.com/firebasejs/12.11.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.11.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyBuU5X87K-zyHvkFT7xirBZjN90MpID7Uo",
  authDomain: "su-voz-a-diario-v2-f3a87.firebaseapp.com",
  projectId: "su-voz-a-diario-v2-f3a87",
  storageBucket: "su-voz-a-diario-v2-f3a87.firebasestorage.app",
  messagingSenderId: "112607423194",
  appId: "1:112607423194:web:62a17cfe618a81b3ac53e3"
});

const messaging = firebase.messaging();

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const failedRequiredAssets = [];

    for (const asset of STATIC_ASSETS) {
      try {
        const request = new Request(asset, { cache: 'reload' });
        const response = await fetch(request);

        if (!response.ok) {
          console.warn('[SW] No se pudo precachear:', asset, response.status);
          if (REQUIRED_ASSETS.has(asset)) {
            failedRequiredAssets.push(`${asset} (${response.status})`);
          }
          continue;
        }

        await cache.put(request, response.clone());
      } catch (error) {
        console.warn('[SW] Error precacheando:', asset, error);
        if (REQUIRED_ASSETS.has(asset)) {
          failedRequiredAssets.push(asset);
        }
      }
    }

    if (failedRequiredAssets.length > 0) {
      throw new Error(`[SW] Instalación incompleta. Recursos críticos faltantes: ${failedRequiredAssets.join(', ')}`);
    }

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys.map(key => {
          const isSuVozCache = key.startsWith('su-voz-');
          const isCurrentCache = key === CACHE_NAME || key === DYNAMIC_CACHE;

          if (isSuVozCache && !isCurrentCache) {
            return caches.delete(key);
          }

          return Promise.resolve();
        })
      );

      await self.clients.claim();

      const clientsList = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true
      });

      clientsList.forEach(client => {
        client.postMessage({
          type: 'SW_ACTIVATED',
          version: APP_VERSION,
          cacheName: CACHE_NAME,
          dynamicCacheName: DYNAMIC_CACHE
        });
      });
    })()
  );
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data?.type === 'GET_VERSION') {
    const versionMessage = {
      type: 'SW_VERSION',
      version: APP_VERSION,
      cacheName: CACHE_NAME,
      dynamicCacheName: DYNAMIC_CACHE
    };

    if (event.ports?.[0]) {
      event.ports[0].postMessage(versionMessage);
    } else {
      event.source?.postMessage(versionMessage);
    }
  }
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET') return;

  if (url.pathname === '/.well-known/assetlinks.json') return;

  if (
    self.location.hostname.includes('github.io') &&
    (
      request.mode === 'navigate' ||
      request.destination === 'document'
    )
  ) {
    const targetUrl = new URL('/', OFFICIAL_ORIGIN);
    targetUrl.search = url.search;
    targetUrl.hash = url.hash;
    event.respondWith(Response.redirect(targetUrl.href, 302));
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (
    request.mode === 'navigate' ||
    request.destination === 'document' ||
    request.destination === 'script' ||
    request.destination === 'style' ||
    request.destination === 'manifest'
  ) {
    event.respondWith(networkFirstStrategy(request, { bypassHttpCache: true }));
    return;
  }

  if (url.pathname.includes('/data/readings.json')) {
    event.respondWith(networkFirstStrategy(request, { bypassHttpCache: true }));
    return;
  }

  if (url.pathname.includes('/data/readings/')) {
    event.respondWith(staleWhileRevalidateStrategy(request));
    return;
  }

  if (url.pathname.endsWith('/data/cross-references.json')) {
    event.respondWith(cacheFirstStrategy(request));
    return;
  }

  if (request.destination === 'video' || url.pathname.endsWith('.mp4')) {
    event.respondWith(cacheFirstMediaStrategy(request));
    return;
  }

  if (request.destination === 'image') {
    event.respondWith(cacheFirstStrategy(request));
    return;
  }

  event.respondWith(staleWhileRevalidateStrategy(request));
});

async function buildRangeResponse(request, fullResponse) {
  const rangeHeader = request.headers.get('range');
  if (!rangeHeader) return fullResponse;

  const buffer = await fullResponse.arrayBuffer();
  const total = buffer.byteLength;
  const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);

  if (!match) {
    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Type': fullResponse.headers.get('Content-Type') || 'video/mp4',
        'Content-Length': String(total),
        'Accept-Ranges': 'bytes'
      }
    });
  }

  const start = match[1] ? Number.parseInt(match[1], 10) : 0;
  const end = match[2] ? Math.min(Number.parseInt(match[2], 10), total - 1) : total - 1;

  if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
    return new Response(null, {
      status: 416,
      headers: {
        'Content-Range': `bytes */${total}`
      }
    });
  }

  const sliced = buffer.slice(start, end + 1);
  return new Response(sliced, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': fullResponse.headers.get('Content-Type') || 'video/mp4',
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Content-Length': String(sliced.byteLength),
      'Accept-Ranges': 'bytes'
    }
  });
}

async function cacheFirstMediaStrategy(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request.url);
  if (cached) {
    return buildRangeResponse(request, cached.clone());
  }

  try {
    const response = await fetch(request);
    if (response && response.ok && response.status === 200) {
      try {
        await cache.put(request.url, response.clone());
      } catch (e) {
        console.warn('[SW] No se pudo guardar medio en caché:', request.url, e);
      }
    }
    return response;
  } catch (error) {
    return new Response('Sin conexión', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

async function cacheFirstStrategy(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && response.ok && response.status !== 206) {
    try {
      await cache.put(request, response.clone());
    } catch (e) {
      console.warn('[SW] No se pudo guardar en caché:', request.url, e);
    }
  }
  return response;
}

async function networkFirstStrategy(request, options = {}) {
  try {
    const networkRequest = options.bypassHttpCache
      ? new Request(request, { cache: 'reload' })
      : request;
    const response = await fetch(networkRequest);
    if (response && response.ok && response.status !== 206) {
      try {
        const cache = await caches.open(DYNAMIC_CACHE);
        await cache.put(request, response.clone());
      } catch (e) {
        console.warn('[SW] No se pudo guardar en caché dinámico:', request.url, e);
      }
    }
    return response;
  } catch (error) {
    for (const name of [DYNAMIC_CACHE, CACHE_NAME]) {
      const cache = await caches.open(name);
      const cached = await cache.match(request);
      if (cached) return cached;
    }

    return new Response(
      JSON.stringify({ error: 'Sin conexión' }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}

async function staleWhileRevalidateStrategy(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  const networkFetch = fetch(request)
    .then(response => {
      if (response && response.ok && response.status !== 206) {
        try {
          cache.put(request, response.clone());
        } catch (e) {
          console.warn('[SW] No se pudo actualizar caché stale-while-revalidate:', request.url, e);
        }
      }
      return response;
    })
    .catch(() => null);

  if (cached) return cached;

  const networkResponse = await networkFetch;
  if (networkResponse) return networkResponse;

  return new Response('Sin conexión', {
    status: 503,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
}

async function updateCommunityAppBadge(rawBadgeCount) {
  const badgeCount = Number(rawBadgeCount);
  const workerNavigator = self.navigator;

  try {
    if (Number.isFinite(badgeCount) && badgeCount > 0) {
      if ('setAppBadge' in workerNavigator) {
        await workerNavigator.setAppBadge(badgeCount);
      }
      return;
    }

    if ('clearAppBadge' in workerNavigator) {
      await workerNavigator.clearAppBadge();
    }
  } catch (error) {
    console.warn('[SW] No se pudo actualizar el badge de Comunidad:', error);
  }
}

async function handleCommunityBadgeMessage(data) {
  await updateCommunityAppBadge(data?.badgeCount);

  const badgeCount = Number(data?.badgeCount);
  if (!Number.isFinite(badgeCount) || badgeCount <= 0) {
    return;
  }

  const title = data?.title || 'Su Voz a Diario';
  const options = {
    body: data?.body || 'Hay nueva actividad en Comunidad.',
    icon: './icons/icon-192.png',
    badge: './icons/icon-48.png',
    data: {
      url: data?.url || './#community',
      type: 'community-badge',
      badgeCount: data?.badgeCount || '0',
      postId: data?.postId || '',
      prayerId: data?.prayerId || ''
    },
    tag: data?.tag || 'community-activity',
    renotify: false,
    requireInteraction: false
  };

  return self.registration.showNotification(title, options);
}

// Background messages con Firebase Messaging
messaging.onBackgroundMessage(async (payload) => {
  console.log('[sw] Notificación recibida');

  if (payload?.data?.type === 'community-badge') {
    return handleCommunityBadgeMessage(payload.data);
  }

  const title =
    payload?.data?.title ||
    'Su Voz a Diario';

  const body =
    payload?.data?.body ||
    'Es momento de escuchar Su voz hoy.';

  const url =
    payload?.data?.url ||
    payload?.fcmOptions?.link ||
    './#home';

  const tag =
    payload?.data?.tag ||
    `notif-${Date.now()}`;

  const options = {
    body,
    icon: './icons/icon-192.png',
    badge: './icons/icon-48.png',
    data: { url },
    tag,
    renotify: false,
    requireInteraction: false
  };

  return self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', event => {
  event.notification.close();

  const rawUrl = event.notification?.data?.url || './#home';
  const targetUrl = new URL(rawUrl, self.location.origin).href;

  event.waitUntil(openAppAndNavigate(targetUrl));
});

async function openAppAndNavigate(url) {
  const clientsList = await self.clients.matchAll({
    type: 'window',
    includeUncontrolled: true
  });

  for (const client of clientsList) {
    const clientUrl = client.url || '';
    const sameApp = clientUrl.startsWith(self.location.origin);

    if (sameApp && 'focus' in client) {
      await client.focus();

      if ('navigate' in client) {
        return client.navigate(url);
      }

      return;
    }
  }

  if (self.clients.openWindow) {
    return self.clients.openWindow(url);
  }
}

console.log(`[SW] sw.js ${APP_VERSION} cargado correctamente`);
