# Su Voz a Diario

Aplicación de lectura bíblica diaria, meditación privada y Comunidad. Web/PWA con JavaScript modular, Android/iOS con Capacitor y backend Firebase.

## Desarrollo

Usar Node.js 22 y Java 21 para las pruebas del emulador y Android.

```sh
npm ci
npm --prefix functions ci
npm run android:copy
python3 -m http.server 8765 --bind 127.0.0.1 --directory www
```

Abrir `http://localhost:8765/`. Servir solamente `www`, nunca la raíz del repositorio: puede contener configuración de firma y archivos operativos privados. La vista local todavía utiliza los servicios Firebase configurados; las pruebas automatizadas usan proyectos `demo-*` aislados y datos ficticios.

## Validación

```sh
npm test
npm run test:all:emulator
npm audit --audit-level=moderate
npm --prefix functions audit --audit-level=moderate
git diff --check
```

`test:all:emulator` requiere Firebase CLI. El workflow instala una versión fijada y ejecuta las mismas pruebas con Node 22/Java 21. El runner rechaza direcciones no locales cuando se solicita el emulador. Los resultados locales quedan en `artifacts/validation/tests.json`, ignorado por Git.

La validación de cobertura avisa si quedan menos de 120 días de catálogo y falla si falta una lectura de los próximos 30 días. El contenido de 2027 requiere revisión editorial; las pruebas no generan textos ni autorizan licencias.

## Recursos y Versiones

- Fuentes web: `index.html`, `sw.js`, `js`, `css`, `data` y páginas públicas.
- `www` es la copia distribuible. `npm run android:copy` la sincroniza mediante una lista explícita de archivos públicos.
- Versión PWA: `scripts/version.mjs`; actualizar con `npm run pwa:sync-version` y revisar el diff.
- Android: `android/app/build.gradle`. No reutilizar un AAB antiguo para publicar correcciones nuevas.
- iOS: `ios/App`. Un build de simulador sin firma no equivale a una release validada.

## Backend y Publicación

`firebase.json` define Functions, Firestore y Storage, no Hosting. `suvoz.app` se publica con GitHub Pages desde `main`, carpeta raíz (legacy); un push publica la web. No suponer que `firebase deploy` publica la web.

Las nuevas funciones de moderación necesitan publicarse antes de la interfaz que las utiliza. El acceso de moderador no se concede automáticamente. App Check y la exigencia estricta de términos permanecen desactivados hasta completar la configuración y una transición compatible con clientes nativos existentes.

Procedimiento, límites de recuperación y comprobaciones de release: [Estabilización y Operación](docs/producto/estabilizacion-2026-10-01.md).

## Aprender a meditar

El quinto botón se llama `Aprender` y abre `Aprender a meditar` en `#workshop`, con `Vivir la Palabra` como frase de acompañamiento. Las lecciones conservan rutas estables y `Retomar` recupera la última. Se retiran los accesos generales a Mi camino; `#stats` conserva el historial personal y sus revisiones por compatibilidad, sin borrar registros. `#meditations-history` conserva la biblioteca personal y vuelve a Aprender. La lectura diaria abierta desde una lección permite regresar a ella, sin crear otro cuaderno de meditación.

El avance y los ejercicios se guardan localmente en `su-voz-workshop-v1`, entran en el respaldo completo y quedan fuera de Analytics. Solo se incluyen en Firestore si el usuario confirma la sincronización cifrada de su biblioteca. Contactar a un asesor prepara un correo para `appsuvoz@gmail.com`; nunca incorpora los ejercicios ni envía el mensaje automáticamente.

Los pasajes de Aprender se consultan en NBLA mediante el repositorio bíblico existente, solo al abrirlos. Se conservan en memoria durante la sesión, sin guardarlos en el respaldo ni crear una copia persistente de NBLA. Sin conexión, un pasaje no cargado muestra un reintento y conserva los ejercicios; nunca se sustituye silenciosamente por otra traducción. No se amplían los permisos ni el alcance del servicio bíblico existente.

El propietario confirmó el 22 de octubre de 2026 que cuenta con autorización para adaptar el material de Meditación Bíblica México en web y Android. Se conserva su reconocimiento y el de Lee Jeong Book; esta confirmación no equivale a nuevas licencias de traducciones bíblicas. Validación: `node scripts/validate-workshop.mjs`, `npm test` y la suite con emuladores. La QA física de cada paquete se registra por separado antes de promoverlo a producción. No se ha añadido ninguna suscripción ni cobro.

## Mi biblioteca personal · versión 297

En Ajustes → Mi cuenta Su Voz → Revisar y sincronizar, una cuenta con correo verificado puede revisar y combinar sus datos. La primera revisión es manual. La sincronización automática requiere autorización explícita en cada instalación. Se incluyen sesiones y favoritos de meditación, cuaderno, referencias, subrayados, notas de selección, fechas, rachas, actividad, revisiones y taller. Quedan fuera las credenciales, preferencias, Comunidad y archivos multimedia.

- Al autorizar la sincronización automática, IndexedDB guarda una CryptoKey no exportable y una referencia cifrada del último estado común. El código de recuperación no se guarda. Cerrar sesión, desactivar la opción, solicitar la eliminación de cuenta o confirmar una importación retira la autorización local. Si el navegador no admite guardar la clave, la copia manual sigue disponible.
- Mientras la app está visible se detectan cambios locales y revisiones remotas. La biblioteca local conserva los cambios sin conexión. Se vuelve a comparar al abrir la app o recuperar la red. Los cambios en el mismo registro que no puedan combinarse sin descartar contenido requieren revisión. Los conflictos no impiden intercambiar otros registros. No se interpreta una clave local ausente como autorización para borrar la copia remota.
- La primera revisión genera una clave aleatoria de 256 bits que debe conservar el usuario. Cada sincronización usa AES-GCM con un IV aleatorio de 96 bits y el identificador de cuenta como parte de los datos autenticados. Restablecer la contraseña no recupera la clave.
- Firestore guarda la cabecera en `privateLibraries/{uid}` y hasta 12 bloques de 600 000 bytes en `privateLibraryParts/{uid}.{n}`. Se comprueba la revisión en una transacción antes de reemplazar los bloques. El contenido cifrado incluye las versiones anteriores. Si se alcanza el límite, se detiene el proceso sin truncar el historial. Las eliminaciones locales no se propagan.
- Se vincula el almacenamiento de cada perfil de navegador o instalación a una cuenta al confirmar. Tras sincronizar, el bloqueo de pantalla permite el acceso mediante la cuenta original o la clave sin conexión. El contenido local sigue sin cifrar. La exportación ofrece un archivo AES-GCM con una clave nueva por archivo y permite usar explícitamente el formato JSON anterior sin cifrado. Antes de importar se verifican la clave, la integridad del archivo cifrado y los datos del respaldo. El bloqueo visual no protege frente a quien acceda directamente al almacenamiento. Usar perfiles individuales.
- Antes de publicar la web, aplicar las reglas e índices de Firestore revisados, actualizar el inventario operativo de eliminación y validar con cuentas de prueba. La versión web y la emulación no sustituyen la prueba de dos instalaciones físicas antes de promover una versión interna a producción. Comprobar en Android la recuperación con clave, el cierre de sesión, el arranque sin conexión y el retorno desde el gestor de contraseñas.
- Las pruebas de combinación y cifrado están en `scripts/validate-private-library.mjs` y `scripts/validate-automatic-library.mjs`. La suite `npm run test:all:emulator` añade la comprobación de permisos, la concurrencia entre dispositivos y el bloqueo por eliminación de cuenta.
