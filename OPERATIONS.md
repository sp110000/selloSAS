# SELLO · Manual de operación 1.5.0

## Superficie publicada

La página https://sello.historiasclinicas.net/ ofrece una edición local gratuita para pilotos. La descarga SELLO.html y la raíz son los mismos bytes. El alojamiento sirve archivos estáticos. El navegador descarga el cliente, por lo que el alojamiento ve la petición de visita. Ninguna operación del motor requiere subir documentos. Se puede limitar el contacto con el alojamiento al aprovisionamiento inicial de la copia offline.

El piloto no debe recibir secretos reales o evidencia sensible hasta completar revisión de seguridad y validación operativa institucional. Mantener el sitio sin transacciones ni SaaS comercial. Revisar [límites de Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) antes de cambiar el alcance. Para producción institucional construir desde una revisión revisada y distribuir en infraestructura propia con HTTPS, cabeceras de aislamiento y control de actualizaciones. El control de marco en JavaScript no sustituye frame-ancestors en una cabecera HTTP.

## Responsabilidades de lanzamiento

1. En selloSAS modificar web, mantener el lector JWS v1 y ejecutar las pruebas de web/README.md. Usar solo archivos de prueba. Si hay cambios en el motor esperar la matriz native. Validar la compilación reproducible con Node 24 y package-lock.json. Rechazar dependencias sin revisión de mantenimiento y licencia.
2. Conservar el último HTML aprobado y obtener el SHA-256 de dist/index.html dentro de web. Comparar por dos vías y actualizar release.sha256. Confirmar coincidencia en GitHub Actions. No mostrar material secreto en trazas.
3. Solo main puede publicar en el entorno github-pages. Su archivo .github/workflows/release.yml fija el commit de selloSAS en ambos checkout. Ajustar ambas referencias a la misma revisión autorizada. No cambiar políticas de rama. No publicar raíz del repositorio, prototipos ni vectores privados. El artefacto contiene exclusivamente index.html y SELLO.html.
4. Comprobar construcción, publicación y prueba posterior por separado. La prueba consulta HTTPS, exige respuesta 200 y resumen exacto de ambos archivos, desconecta el navegador y verifica los dos ejemplos con huella. Un fallo posterior a publicar no revierte automáticamente el sitio. Comparar respuesta, artefacto y logs antes de actuar.
5. Para revertir, fijar la revisión anterior revisada en el flujo de publicación, comprobar otra vez la descarga y probar lectura de claves y evidencias desechables. No borrar almacenamiento de los usuarios. El procedimiento documentado aún requiere simulacro de reversión. Las copias guardadas fuera del sitio deben actualizarse por separado.

## Gestión de incidentes

- Si el resumen cambia sin autorización, suspender la distribución afectada, preservar registro de revisión y horas, determinar alcance y aislar orígenes comprometidos. No solicitar archivos de clientes, frases ni copias privadas como diagnóstico.
- Si se sospecha exposición de claves, detener firma, identificar huellas afectadas, retirar claves y publicar nueva política por vía independiente. Conservar evidencias antiguas y registrar qué periodo carece de garantía temporal. Evaluar notificaciones con el responsable de protección de datos.
- Ante fallo de almacenamiento, evitar borrar datos o reinstalar hasta comprobar el respaldo cifrado. Ante fallo del servicio, verificar desde la copia local y los anclajes independientes. Si no se dispone de estado de revocación reciente, mantenerlo como desconocido.
- Para soporte utilizar algoritmo, versión, sistema, navegador y un caso mínimo sintético. El informe JSON contiene huellas y debe tratarse como información potencialmente vinculable. Sin telemetría ni soporte remoto automático.

## Límites de uso

Firmar separadamente preserva el contenido original. El archivo JWS acompaña al original. Los archivos con extensión .jws se clasifican como evidencias en la interfaz. La identidad legal, la vigencia del documento, la fecha acreditada, la veracidad y el cumplimiento institucional no se infieren de la coincidencia de una firma. Probar reloj, rotación, retiro, rendimiento de disco y restauración en cada institución antes de firmar documentos reales.

## Verificación de PDF

La edición 1.2 añade firma incremental con certificado institucional aportado localmente. La salida es otro PDF con las revisiones previas preservadas. Usar Firma PDF para comprobarlo y Proteger para evidencias JWS separadas. Ver web/README.md para formatos, restricciones y pruebas. Una reversión a 1.1.1 elimina la opción PDF de la interfaz. Conservar las copias firmadas para verificación independiente.

El flujo de producción ejecuta web/test_pdf.py antes de subir el artefacto y después de publicarlo con SELLO_LIVE=1. La prueba en vivo comprueba el resumen de la aplicación, desconecta Chrome y usa PKI sintética. Si se cambia de navegador, proveedor PKCS#12 o política de CA, repetir las pruebas de aceptación con credenciales institucionales de laboratorio.

## Verificación de QR e informes

Desde 1.3.0 ejecutar también web/test_verifica.py con la misma versión de Playwright. Se comprueba generación y lectura en Chrome antes y después de la publicación. Las imágenes de prueba se generan digitalmente. Falta medir lectura de impresiones, fotografías con inclinación, baja iluminación y degradación. Para soporte no solicitar documentos privados, informes ni códigos reales. Probar con datos desechables. No usar un QR de una revisión anterior para validar un PDF cofirmado.

## Lanzamiento de Forense

A partir de 1.4.0 ejecutar test_forensic.py antes y después de la publicación. El agente de pruebas necesita Node y las dependencias de web para fabricar el corpus. Conservar release.sha256 junto a la revisión distribuida. No publicar los archivos de ensayo ni las dependencias de desarrollo. Los modelos y ejecutables locales están dentro del HTML. Para actualizar una copia antigua, hacer respaldo de claves, comprobar la nueva descarga y mantener la misma ruta y perfil. No borrar datos de navegador.

Usar de preferencia una copia local revisada en Chrome actualizado y un perfil de pruebas sin extensiones. El navegador recibe material no confiable y procesa imágenes y fuentes. Ante un consumo excesivo cancelar, cerrar la pestaña si es necesario y conservar los originales. Recopilar solo versión, navegador y dimensiones de prueba. Nunca solicitar documentos sensibles para reproducir incidencias.

## 1.5.0 · 29 de diciembre de 2026

Consultar la [guía de Custodia](CUSTODY.md). Antes de migrar, probar en un perfil vacío la restauración del respaldo cifrado con su control y frase. Generar un respaldo nuevo tras cambios. El respaldo de las claves de firma y la recuperación de lotes no incluyen la bóveda. Ejecutar web/test_custody.py tanto localmente como desde el origen publicado.

## Distribución beta 5

Empaquetar web/dist/index.html con el nombre SELLO_1.6.0_beta5.html junto con distribution/instalar.py, distribution/LEEME.txt y PADES_BATCH.md. Ejecutar python distribution/test_install.py tras compilar. Añadir como argumento una copia auténtica de la beta 4 para comprobar la reversión. No ejecutar revisiones futuras con la tabla de hashes de otra distribución. No sustituye una actualización firmada.

## Distribución 1.6.0 revisión 2

Preparar el ZIP con distribution/pack.py. El flujo de distribución y reversión se describe en [ACTUALIZACIONES.md](distribution/ACTUALIZACIONES.md). La actualización instala exclusivamente el HTML autenticado. No reemplaza el programa Python, no mueve datos del navegador y no cambia GitHub Pages.
