# SELLO · Edición local 1.1.1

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
