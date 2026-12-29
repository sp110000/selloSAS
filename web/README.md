# SELLO · Edición local 1.5.0

[Abrir SELLO](https://sello.historiasclinicas.net/) y pulsar Descargar para usar sin internet. Guarda SELLO.html, ábrelo en Chromium desde una ubicación estable y verifica el resumen de release.sha256 por un canal independiente antes del uso. La copia local requiere volver a descargar cada actualización. Las muestras públicas se encuentran en motor/vectors. Para probar sin firmar, en Verificar elige Poscuántico y selecciona ejemplo.txt y ML-DSA-65.jws de las muestras. Puedes repetirlo con Estándar y Ed25519.jws. Las huellas de muestra son públicas y solo sirven para pruebas.

## Uso sin servidor

1. En Identidad selecciona un perfil y crea una clave con una frase larga, única y aleatoria de al menos 16 caracteres. Guarda la huella pública para comunicarla al receptor por otro canal.
2. En Proteger selecciona archivos o una carpeta, revisa el perfil, introduce la frase y firma. Conserva el original y descarga la firma o el ZIP. Los nombres deben ser únicos dentro del lote. El perfil firma los bytes y su longitud, no el nombre ni la ruta.
3. La opción de recuperación conserva evidencias locales. Para reanudar, vuelve a elegir los archivos, la misma clave y la opción. Se comprueban de nuevo la firma, clave y contenido antes de reutilizar resultados. Pausa entre archivos. Cancelar descarta el trabajo incompleto. Borra los avances en Ajustes.
4. En Verificar elige el perfil esperado y selecciona el original junto a su .jws. Descomprime antes de procesar lotes y conserva la convención nombre.sello.jws. Usa la huella confirmada por separado. Una clave desconocida no identifica al emisor. Informe JSON local sin nombres, con huellas y orden de selección. Comparar coteja dos resúmenes SHA-256, sin localizar regiones.
5. La retirada y rotación eliminan el acceso local anterior. No notifican a terceros. Las claves web están cifradas en el almacenamiento del navegador, no tienen copia de seguridad automática ni se importan en el motor nativo. El cambio de ruta, sitio, navegador o perfil y la limpieza de datos pueden dejarte sin acceso. No uses esta edición piloto para información sensible.

## Compilación y pruebas

Desde web con Node 24 y el prototipo aprobado en design, ejecutar npm ci --ignore-scripts --no-audit --no-fund y npm run build. Añadir --offline al primer comando con caché preparada. Se genera dist/index.html autocontenido con licencias. Abrir desde disco o servirlo en un origen HTTPS dedicado. Para trabajar sin red guarda el archivo local antes de desconectar. El sitio no incorpora un service worker. El archivo web no necesita el ejecutable Rust.

Para la prueba cruzada compilar motor en release y ejecutar python3 check.py con Playwright y Chromium instalado. CHROMIUM admite la ruta del ejecutable. SHOTS opcional indica un directorio existente. No usar python -O. Para vectores de proveedor ejecutar node acvp.mjs SIGGEN SIGVER con los internalProjection.json de ML-DSA-sigGen-FIPS204 y ML-DSA-sigVer-FIPS204 de https://github.com/usnistgov/ACVP-Server/tree/master/gen-val/json-files. El script fija ambos SHA-256 y no descarga nada. Las semillas y la aleatoriedad de ensayo no entran en la aplicación.

El worker procesa bloques de 1 MiB. El conjunto de firmas, ZIP e informe quedan en RAM y la recuperación depende de la cuota local. El navegador debe permitir Web Crypto, trabajadores blob y almacenamiento local para firmar. Una actualización web maliciosa, una extensión, una sesión comprometida o una frase predecible pueden exponer secretos. No se garantiza borrado físico de memoria en JavaScript. La verificación de política administrativa es exclusiva de la CLI.

## Recuperación y rotación

En Identidad usa Copia cifrada y guarda la huella pública aparte. Custodia el archivo .sello-key como secreto, aun cifrado. La copia contiene la misma clave JWE y conserva la frase original. Desde un perfil de navegador limpio selecciona el mismo algoritmo, escribe la frase en el primer campo y carga la copia y la huella confirmada en Restaurar una clave. Prueba la restauración antes de borrar, rotar o cambiar de dispositivo. Mantén un inventario de copias. Para retirar una identidad distribuye también la retirada a los receptores y elimina las demás copias conforme a la política institucional.

La aplicación rechaza restauraciones sobre una clave activa o una retirada local. Datos corruptos bloquean escritura. Los bloqueos de navegador coordinan actualizaciones en ventanas del mismo origen. La retirada en una ventana no constituye una revocación global. Al cerrar la ventana se pierden resultados no descargados, salvo evidencias conservadas con recuperación opcional.

## Controles de lanzamiento

Con Playwright ejecutar python recovery.py y python concurrency.py con el mismo entorno de check.py. batch.py genera localmente 10.000 archivos sintéticos por algoritmo, ajustable mediante BATCH. smoke.py comprueba el sitio publicado, los dos resúmenes de distribución y la verificación tras desconectar el contexto. Requiere que release.sha256 corresponda a lo desplegado.

## Firma PDF · 1.2.0

1. Abre Firma PDF. Selecciona un PDF sin cifrar y un contenedor .p12 o .pfx protegido con contraseña. Debe incluir la clave privada, primero el certificado de firma y después los certificados intermedios necesarios. No envíes esa clave ni su contraseña al destinatario.
2. Si tienes una raíz de confianza obtenida de forma independiente, carga su certificado X.509 de CA en formato DER o PEM. SELLO comprueba la ruta local antes de emitir la firma. Sin raíz, puede firmar y verificar integridad, pero deja la confianza sin confirmar.
3. La firma predeterminada es invisible. Para una constancia visible, marca la casilla al firmar por primera vez. Se añade una página al final antes de firmar. La hoja forma parte del documento firmado. No es una imagen superpuesta, un campo gráfico arrastrable ni prueba por sí misma.
4. Descarga el PDF firmado. Para cofirmar, carga el resultado con otra credencial y deja la casilla sin marcar. Cada firma cubre su propia revisión. La aplicación comprueba las firmas anteriores y la conservación de los bytes originales.
5. En Firma PDF elige Verificar PDF y vuelve a cargar el documento. No hace falta la clave privada. Examina la revisión, huella del certificado, vigencia y cadena. El informe JSON contiene nombres y huellas, trátalo como información personal. Revisa los cambios de contenido entre revisiones aparte.

Proteger y Verificar siguen destinados a las evidencias .jws. ML-DSA-65 no está integrado dentro del PDF. La opción de raíz espera una CA autofirmada, no un certificado de usuario final. Una raíz extraída del propio PDF no acredita confianza. Una cadena válida tampoco determina la autoridad del titular para obligar a una institución.

### Alcance de interoperabilidad

Emisión de firmas de aprobación PAdES B-B con SHA-256 y subfiltro ETSI.CAdES.detached. El lector se limita al subconjunto implementado, con una firma CMS por campo, SigningCertificateV2 con resumen SHA-256 implícito y Contents hexadecimal continuo. No certifica conformidad normativa de un PDF externo. No se evalúan cambios semánticos permitidos, todas las políticas X.509, revocación, TSA, certificados cualificados ni conservación B-LT o B-LTA. La fecha se basa en el reloj local. Se rechazan documentos cifrados, reconstruidos por recuperación de emergencia o incompatibles con guardado incremental. Para la firma se rechaza un catálogo con Perms.

Los documentos PDF se leen en memoria en un worker independiente. El máximo operativo depende del equipo. El procesamiento se cancela a los 120 segundos. El límite para el PKCS#12 es 8 MiB y para una raíz 1 MiB. No se promete compatibilidad con contenedores antiguos, llaves no exportables, tarjetas, HSM ni almacenes del SO desde el navegador. Para instituciones que prohíben exportar claves, no usar esta modalidad. No se garantiza borrado físico de RAM por el navegador.

### Ensayo reproducible

Desde web ejecutar npm ci --ignore-scripts --no-audit --no-fund, npm run build y sha256sum -c release.sha256. Con Python, Playwright, pyHanko 0.38.2, Chromium y poppler-utils ejecutar CHROMIUM=/ruta/al/navegador python test_pdf.py. Para la misma prueba sobre el sitio publicado usar SELLO_LIVE=1. Solo se usan claves de prueba generadas localmente en cada ejecución y se desconecta el contexto antes de seleccionar los archivos. Nunca usar credenciales reales en CI. La instalación inicial requiere red o una caché preparada.

## SELLO Verifica · 1.3.0

En Verificar, arrastra un único PDF con firmas integradas o el documento y su .jws. Para una firma separada selecciona el perfil esperado. Si recibiste la huella de clave por una vía independiente, escríbela en el campo de emisor. Para comprobar la cadena de un PDF con una raíz institucional usa Firma PDF → Verificar PDF y proporciona una CA X.509 independiente. La verificación directa de PDF no presupone ninguna raíz.

### Cómo utilizar el QR

Quien firma puede guardar la imagen PNG desde Resultados o desde el resultado de Firma PDF. Al verificar, utiliza Leer QR de imagen y selecciona un PNG, JPEG o WebP de hasta 16 MiB. Una fotografía nítida debe conservar el código completo y el margen blanco. No se solicita acceso a la cámara ni se abren enlaces codificados en la imagen. No se inserta una imagen nueva en el PDF ya firmado.

| Perfil | Material para verificar | Contenido del QR v1 |
|---|---|---|
| Ed25519 | Original + QR, sin añadir .jws | SELLO:1:ED: seguido del JWS compacto |
| ML-DSA-65 | Original + .jws + QR | SELLO:1:ML: seguido de SHA-256 de los bytes del JWS |
| PDF firmado | PDF + QR | SELLO:1:PDF: seguido de SHA-256 del PDF completo |

Los dos resúmenes se codifican en hexadecimal minúsculo. El QR de firma separada poscuántica requiere el archivo de evidencia porque la firma completa excede la capacidad de un solo código. Una cofirma PDF genera otra revisión y requiere un QR nuevo. El código no es un certificado, no establece vigencia y no permite reconstruir el archivo desde una impresión. No confíes en una huella recibida únicamente junto al documento. El perfil de verificación debe confirmarse si difiere del que indica el código.

### Informes

Informe PDF genera un resumen legible sin firma y con hora local. Para lotes se conserva el orden de los archivos. El JSON permite consultar los campos sin la transliteración de la fuente PDF. Los informes pueden contener identificadores, nombres de certificados o huellas. Guarda los originales y las evidencias para repetir la comprobación.

### Pruebas

Reutiliza el entorno de test_pdf.py y ejecuta python web/test_verifica.py con CHROMIUM configurado. Usa SELLO_LIVE=1 para cargar el sitio publicado y comparar el resumen antes de bloquear la red. La prueba genera documentos, credenciales temporales e imágenes QR y comprueba los textos de los informes con pdftotext.

## SELLO Forense · 1.4.0

1. En Forense selecciona el original y la copia a revisar. También puedes soltarlos juntos, revisar el orden e intercambiarlos. Comparar conserva el cotejo rápido SHA-256 para cualquier archivo y ofrece un acceso al análisis detallado.
2. Usa dos PDF, imágenes PNG, JPEG, BMP o WebP, o dos textos UTF-8 con extensión TXT, CSV, JSON, XML, MD o LOG. Las imágenes se tratan como una página. Puedes comparar una imagen con un PDF. Las animaciones y estructuras internas de contenedores no se analizan.
3. Para documentos escaneados, activa OCR en español antes de analizar. Se aplica a las páginas sin texto extraíble. La primera inicialización puede tardar más. Revisa los caracteres reconocidos, especialmente cifras, fechas y nombres. Las columnas, la orientación y la calidad de entrada influyen.
4. Revisa cada pareja en Páginas comparadas. Alterna entre Original, Copia, Mapa y Superponer. En esta última opción el deslizador controla la opacidad. El mapa rojo identifica píxeles diferentes en la representación. El marco muestra los extremos globales en coordenadas de imagen, no polígonos independientes. Los cambios de texto se marcan como supresiones e inserciones.
5. Guarda el mapa PNG por pareja, el informe PDF de resumen o los datos JSON con huellas, metadatos disponibles, dimensiones y coordenadas. Son resultados informativos sin firma. Los archivos pueden contener información sensible. Limpiar descarta la selección y la sesión de análisis.

Para cotejar una firma utiliza Verificar. El resultado forense no acredita al emisor ni determina autenticidad, intención o fraude. La documentación técnica y las limitaciones constan en FORENSICS.md.

### Ensayo sin red

Instala dependencias en web con npm ci --ignore-scripts --no-audit --no-fund. Ejecuta npm run build y sha256sum -c release.sha256. Con Playwright, Chromium y pdftotext disponibles, ejecuta CHROMIUM=/ruta/al/navegador python test_forensic.py. SELLO_LIVE=1 activa la descarga y comprobación de la versión publicada antes de desconectar el contexto. Solo se usan archivos sintéticos. Node genera los PDF del ensayo. El usuario final solo necesita el HTML y un navegador compatible.

## 1.5.0 · 29 de diciembre de 2026

Consultar la [guía de Custodia](../CUSTODY.md). Antes de migrar, probar en un perfil vacío la restauración del respaldo cifrado con su control y frase. Generar un respaldo nuevo tras cambios. El respaldo de las claves de firma y la recuperación de lotes no incluyen la bóveda. Ejecutar web/test_custody.py tanto localmente como desde el origen publicado.
