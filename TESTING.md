# Validación y reproducibilidad

En 0.0 solo se verifican documentos. Las pruebas siguientes están diseñadas y sin ejecutar. En cada ensayo registrar versión, SO, CPU, memoria, tipo de disco, política, hora, generador y semilla, entradas sintéticas, salidas esperadas y reales. Repetir tres veces con caché fría y caliente por separado y conservar incidencias y mediciones.

| Caso | Procedimiento | Resultado exigido |
|---|---|---|
| T01 M1–M4 | Firmar vacío, un byte, PDF, imágenes, Office y ZIP. Verificar en segundo equipo con y sin anclaje | Coincidencia, identidad solo si aprobada. Original y fecha de modificación intactos. |
| T02 M3–M4 | Cambiar un byte inicial, medio y final en copias. Renombrar una copia idéntica | Detectar los tres cambios. Renombrar conserva coincidencia. |
| T03 M4 | Alterar firma, mezclar pares, sustituir ambos con clave distinta, retirar acompañante | Firma inválida, discrepancia, clave desconocida y ausencia respectivamente. |
| T04 M2 | Bloquear almacén, retirar clave, reinstalar | Fallo seguro, sin claves en logs ni archivos temporales. |
| T05 M5–M7 | Ejecutar sin red y repetir con red monitorizada incluyendo DNS y procesos hijos | Cero tráfico de aplicación. Informe reproducible sin rutas ni datos ocultos. |
| T06 M6 | Procesar 10.000 archivos pequeños y uno de 10 GiB en equipo autorizado con espacio. Cancelar, agotar destino e interrumpir proceso | Memoria acotada, sin salidas finales parciales, reanudación por revalidación. |
| T07 M7 | Verificar vectores con segunda biblioteca JOSE y generar vectores en sentido inverso | Coincidencia cruzada antes de fijar formato. |
| T08 1.2 | PDF con firmas sucesivas, sustitución de página, cadena sin raíz, vencida, revocada y OCSP caduco | Contrastar por revisión con DSS y Acrobat. Documentar diferencias de política. |
| T09 1.3 | Repetir corpus web offline, borrar caché y abrir QR ajeno | Paridad local, aviso sin recursos, ninguna confianza otorgada por QR. |
| T10 1.4 | Cambiar un píxel en PNG, una cifra, orden y número de páginas. Añadir control de recompresión sin cambio textual | Separar diferencias binarias de localización visual. Medir errores por región y OCR. |
| T11 1.5 | Restaurar respaldo y simular pérdida de medio y denegación de borrado bajo retención | Recuperación medida y límites de custodia documentados. |

Objetivos iniciales sin medir: memoria adicional del motor inferior a 128 MiB para un archivo de 10 GiB, cancelación percibida en dos segundos salvo E/S bloqueada, cero falsas aceptaciones críticas. Registrar rendimiento respecto de lectura secuencial del mismo disco. Priorizar Mac Intel i5 con 16 GB y HDD y PC de 8 GB. No extrapolar resultados entre sistemas.

## Resultado 0.1 · diseño

Se ejecutó el HTML local en Chromium 133 sin interfaz gráfica. Matriz de ocho pantallas por dos temas a 1360 y 390 px de ancho, 32 combinaciones sin desbordamiento horizontal de página ni errores JS detectados. Se recorrieron tres perfiles, tres accesos desde Inicio, cuatro filtros de historial y el aviso de operación de muestra. Sin solicitudes HTTP/HTTPS observadas desde la página en el recorrido. Esto no constituye auditoría de red, prueba en dispositivos físicos ni prueba criptográfica.

Repetir abriendo el HTML, alternando el tema y recorriendo cada opción a ambos anchos. Confirmar el título activo y comparar ancho de documento con viewport. En Verificar alternar perfiles. En Historial esperar 5, 2, 2 y 1 registros. En Firma comprobar aviso de diseño.

## Ensayos criptográficos pendientes de 1.0 en adelante

Usar [vectores NIST ACVP](https://github.com/usnistgov/ACVP-Server/tree/master/gen-val/json-files) fijando revisión, parámetros y archivos de resultado. Ejecutar generación, firma, validación positiva y negativa de ML-DSA y SLH-DSA. Para ML-KEM ensayar encapsulación y desencapsulación cuando se incorpore intercambio. Contrastar con segunda implementación y ejemplos de los RFC, bloquear degradación y política expirada, probar claves ajenas, documento alterado, confianza retirada, perfil incompleto y lectura entre versiones. Ejecutar T01–T11 por perfil aplicable.

En Mac Intel Core i5, RAM 16 GB, HDD 500 GB, registrar SO, versiones, bytes de entrada y evidencia, tiempo por fase, pico RSS, rendimiento por lote y fallos, con y sin conectividad, inspección de tráfico y evidencias sintéticas. Sin medidas reales todavía.

## 0.1.1

Con Python, Playwright y Chromium 133 disponibles, ejecutar desde la raíz `CHROMIUM=/ruta/al/chromium python tests/diseno.py`. No requiere servidor. Revisar [resultados](BENCHMARKS.md) y [puertas](ACCEPTANCE_CRITERIA.md).

## 1.0.0-alpha.1

[Instrucciones de reproducción](motor/README.md) y [resultados con limitaciones](BENCHMARKS.md). La evidencia de 0.1 se refiere únicamente al diseño.


## 1.0 beta 1 y 1.1 beta

Reproducir con [motor](motor/README.md) y [cliente](web/README.md). En Linux x86-64 pasaron cargo test offline (3), Clippy, 115 invocaciones de sesión y tests/persistence.py para bóveda, reapertura en proceso independiente, frase incorrecta, sustitución, rotación, retirada, revisión, vigencia, propósito y alteración. El modo sesión y la bóveda se prueban por separado. La batería de sesión precede al último ajuste de lectura de política, cubierto por persistencia. CI externa no confirmada.

En Chromium sin conexión, web/check.py terminó sin errores de página ni solicitudes HTTP(S) observadas. Incluye vectores históricos, intercambio con CLI, frase errónea, clave desconocida y discrepante, cambio de contenido, ZIP, informe, recarga, recuperación con cambio del mismo tamaño, limpieza, pausa y cancelación y ancho de 390 px. Sin medición de equipos Apple, Windows ni tráfico físico.

## Versión 1.1.1 · 28 de diciembre de 2026

[Matriz nativa](https://github.com/sp110000/selloSAS/actions/runs/52441731232) con OpenSSL bundled. Cada uno de los tres sistemas completó 3 pruebas Rust y 115 invocaciones CLI con llavero temporal o del agente de CI. No demuestra persistencia tras reinicio del SO ni rendimiento en Mac Intel.

En Linux Chromium se repitieron check.py, recovery.py y concurrency.py. Se verificó restauración en un segundo perfil, rechazo de frase errónea, huella equivocada, restauración sobre identidad activa o retirada, almacén dañado y contención de dos ventanas. npm audit no informó avisos web en el momento del ensayo. La primera prueba HTTPS de la actualización encontró dos botones Verificar y falló en el selector. Se precisó el control y se [confirmó el dominio real](https://github.com/sp110000/selloSAS/actions/runs/52443355566) con Chrome, ambas descargas y verificación sin red. Ver web/README.md.

## 1.2.0 · 29 de diciembre de 2026

[Prueba de integración](https://github.com/sp110000/selloSAS/actions/runs/52468409136). El navegador sin red generó un PDF firmado con RSA 2048 y hoja adicional. ECDSA P-256 cofirmó sin alterar el prefijo previo. pyHanko validó integridad y confianza contra una CA sintética y pdfsig confirmó las firmas. Se probaron ausencia de firma, clave incorrecta, expiración, falta de raíz, raíz distinta, cofirma con hoja adicional, PDF malformado, un byte cambiado y datos añadidos. Pasaron las regresiones locales check.py, recovery.py y concurrency.py. Ver web/README.md.

La [prueba posterior al despliegue](https://github.com/sp110000/selloSAS/actions/runs/52468470432/job/162314576745) confirmó en Chrome Ed25519 y ML-DSA-65, firma PDF RSA y cofirma EC con red bloqueada después de abrir el sitio. Ambos validadores confirmaron integridad de las revisiones en las muestras generadas.

## 1.3.0 · 29 de diciembre de 2026

En Chromium pasaron check.py, concurrency.py, recovery.py y test_verifica.py. En la [compilación de selloSAS](https://github.com/sp110000/selloSAS/actions/runs/52479891359) Chrome completó PAdES y los tres formatos de QR con la red del navegador desactivada. Se contrastaron claves indicadas y desconocidas, intercambio de evidencia ML-DSA, PDF distinto y contenido textual del informe. Se usaron imágenes PNG digitales de prueba. No se ensayaron capturas de cámara reales.

## 1.4.0 · 29 de diciembre de 2026

En Chromium local, test_forensic.py comprobó una modificación de un píxel con coordenadas [73,28,73,28], imagen idéntica, cambios numéricos de texto, imágenes con OCR, PDF con páginas en otra posición, modificada, añadida y eliminada, dos PDF compuestos por imágenes con OCR, exportación de mapa, lectura del informe mediante pdftotext, JSON, cancelación y ancho de 390 px. Regresión local correcta de check.py, test_pdf.py y test_verifica.py. El corpus determinista es pequeño y no mide sensibilidad o precisión forense en documentos reales. Ver web/README.md.

## 1.5.0 · 29 de diciembre de 2026

Desde web, compilar con npm ci --ignore-scripts y npm run build. Comprobar sha256sum -c release.sha256. Con Playwright y CHROMIUM apuntando al ejecutable de Chrome, ejecutar python test_custody.py. Repetir con SELLO_LIVE=1 desde la versión publicada. Dos perfiles temporales, cada uno desconectado tras la carga. Archivo de más de 1 MiB y versión vacía, revisión de plazos, bloqueo, frase errónea, huella ajena, JWS alterado, respaldo modificado, control atrasado, rechazo de sobrescritura, recuperación byte por byte, ancho 390 px y corrupción directa de un objeto sintético. La prueba observa solicitudes HTTP del navegador. No equivale a una auditoría de red del sistema.

En web ejecutar python test_custody_tabs.py para comprobar el rechazo de escrituras desde una pestaña con estado desactualizado y la reapertura posterior.

## 1.6.0-beta.1 · Estudio · 2026-12-29

Consultar SEAL_TESTING.md para el circuito de pruebas desde la plantilla hasta pdfsig y el verificador nativo.

## PAdES masivo · beta 5

Ejecutar python web/test_pades_batch.py tras compilar, con Playwright, CHROMIUM, Poppler y pyHanko 0.38.2. El ensayo genera una CA desechable. Comprueba contraseña errónea, raíz incorrecta, pausa y continuidad, rechazo de certificado cambiado, igualdad de bytes al reanudar, error en el segundo documento, ZIP parcial, preservación de originales y lotes RSA directos y EC generados por CSV. pdf_validation.py reúne las comprobaciones de pyHanko y pdfsig para el ensayo individual y por lotes. Revisar también las regresiones de test_merge.py, test_pdf.py, test_verifica.py, test_position.py, test_drafts.py, test_custody.py y test_forensic.py.

## 1.6 · Reinicio de navegador

Con Playwright, cryptography y Chromium instalados, compilar web y ejecutar python web/test_session.py. SELLO_LIVE=1 utiliza la raíz del dominio y verifica la huella antes de desconectar el navegador. La prueba inicia tres veces un contexto persistente en una carpeta temporal, usa una CA desechable, rechaza una frase equivocada y otro certificado, coteja las copias firmadas byte por byte y elimina el avance. No simula un corte eléctrico. portable.yml comprueba la instalación, recuperación, borradores y Custodia en corredores estándar de GitHub.

test_batch_corruption.py altera un objeto de un perfil efímero y comprueba que el lote no se cargue. test_batch_layout.py admite SELLO_HTML con una ruta absoluta al HTML descargado. Comprueba el ancho de la interfaz de recuperación, sin inferir compatibilidad táctil. Ambos requieren Chromium y Playwright.

## Actualizador revisión 2

Con el HTML 1.6.0 verificado en web/dist/index.html, Python 3.12, Playwright, cryptography y Chromium disponibles, ejecutar python distribution/test_install.py y python distribution/test_update.py. CHROMIUM permite usar un ejecutable local. El segundo ensayo firma un manifiesto temporal dentro de la aplicación desconectada. La versión 1.6.1 del ensayo es una etiqueta sintética y no debe publicarse. Comprueba alteración de HTML, firma y manifiesto, pin ajeno, intento de volver a registrar el pin, bloqueo del instalador anterior revisado, rechazo de versiones repetidas y restauración en un directorio temporal. Los fallos inyectados son excepciones de proceso, no cortes reales de energía. Generar el ZIP mediante python distribution/pack.py DESTINO.zip con una ruta de salida nueva.

## Rotación de la clave de distribución · revisión 3

python distribution/test_update.py crea dos identidades efímeras en perfiles separados del navegador desconectado y firma con ellas la rotación. Comprueba firmas intercambiadas, ausentes y documento alterado sin cambios en el estado, rechazo de la clave retirada, de repeticiones y del regreso a la clave anterior, continuidad de la versión máxima, actualización con la clave nueva y reversión posterior. Incluye huellas que empiezan por guion en la línea de comandos.

## Inventario firmado · 1.6.1

python web/test_inventory.py usa dos perfiles desconectados con Ed25519 y ML-DSA-65. Comprueba conjunto completo, omisión del original y del par, archivo alterado, renombrado y ajeno, inventario modificado, sin firma, de otro emisor o firmado con formato inválido, nombres reservados y ausencia de nombres en el informe. SHOTS indica un directorio para capturas.

SELLO_NATIVE con la ruta del ejecutable nativo añade a test_inventory.py el cotejo de cada envío con el motor Rust. cargo test revisa además los vectores públicos de motor/vectors/inventario y el formato estricto.

## Emisores de confianza · 1.6.2

python web/test_trust.py usa los vectores públicos de ambos perfiles. Comprueba aprobación, confirmación obligatoria, separación entre perfiles, precedencia de la huella escrita, documento diferente, inventario, retirada y nueva aprobación, dos pestañas, almacén dañado sin sobrescritura y ausencia de nombres en el informe.

test_trust.py comprueba desde 1.6.3 la exportación, firma e importación entre dos perfiles, los rechazos por firma ausente, huella ajena, archivo cruzado o formato alterado, y que un directorio antiguo no reactiva un emisor retirado.

## Gobierno · 1.7.0

test_government.py usa seis perfiles de navegador separados y sin red. Cubre regla sin firma o con autoridad ajena, persona o clave repetida, decisiones insuficientes, otro documento, decisión editada, firma trasplantada, suplantación de responsable, rechazo tras aprobación, cambio de revisión, reposición de una revisión anterior, dos reglas con el mismo número, vencimiento, formato no canónico y registro local dañado.

test_government.py con SELLO_NATIVE contrasta cada expediente con el motor nativo. cargo test evalúa los vectores públicos de aprobación, incompleto y rechazo.

test_custody.py comprueba desde 1.7.1 la continuidad con un control anterior, el control ajeno, el registro desactualizado y el aviso sin control.

La prueba api::tests::session cubre orden, códigos, campos desconocidos, operación no admitida, archivo ausente, JSON inválido y línea excesiva.

test_government.py comprueba desde 1.7.2 la firma en Gobierno, la frase incorrecta, la revisión repetida, el vencimiento pasado, el archivo único alterado o sin huella y su lectura en el motor nativo. piloto/generar.py recorre la guía.
