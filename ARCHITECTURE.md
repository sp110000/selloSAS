# Arquitectura aprobada en 0.0 y ampliada en 0.1

Flutter/Dart → FFI mínima versionada → motor Rust sin red → archivos elegidos y almacén del sistema. La UI recibe progreso y resultados tipados. Ninguna clave privada cruza a Dart. Sin servidor local obligatorio, activación remota ni recursos de terceros.

| Módulo futuro | Responsabilidad |
|---|---|
| core | Lectura secuencial, digest, formato, política y verificación. Sin sockets ni parser PDF. |
| keys | Adaptadores por sistema, consentimiento, rotación y retirada mediante identificadores opacos. |
| jobs | Cola acotada, cancelación, recuperación y publicación atómica. SQLite opcional. |
| desktop | Selección, consentimiento, gestión de confianza e informes. |
| verify-web | Verificación Rust/WASM en trabajador web, sin claves privadas. |
| pki y pdf | X.509, PKCS#11, PKCS#12, CMS y PAdES en procesos separados. |
| forensic, custody, api | Límites de privilegios propios en fases posteriores. |

Flutter facilita reutilización móvil. Medir paquete, accesibilidad y FFI frente a Tauri si no cabe en los equipos objetivo. Rust comparte lógica con WASM. DSS opcional evita exigir JVM para el flujo básico. Comprobar macOS y Xcode en el Mac Intel antes de comprometer compatibilidad.

## Evidencia v1 propuesta

1. Original más acompañante .sello.jws. Se cubre contenido, sin vincular nombre, ruta, orden o completitud del lote.
2. [JWS compacto](https://www.rfc-editor.org/info/rfc7515/) con manifiesto JSON UTF-8 incorporado y separado del archivo. Cabecera protegida con tipo específico, algoritmo Ed25519 según [RFC 9864](https://www.rfc-editor.org/rfc/rfc9864.html) y clave pública OKP Ed25519 bajo [RFC 8037](https://www.rfc-editor.org/info/rfc8037/). Identificar mediante [huella JWK SHA-256](https://www.rfc-editor.org/rfc/pdfrfc/rfc7638.txt.pdf#page=3). Prohibir componentes privados y referencias remotas.
3. Carga firmada con versión, propósito, longitud decimal canónica y SHA-256 en base64url sin relleno. Fecha declarada opcional identificada como local. Firmar mediante biblioteca y verificar representación exacta sin volver a serializar. Rechazar duplicados, tipos incorrectos, campos ambiguos y algoritmos fuera de política. Informar versiones incompatibles aparte.
4. Verificar firma antes de aceptar el resumen de referencia. Comparar longitud y digest y resolver confianza independientemente. Dos archivos de igual contenido son equivalentes. Publicar vectores y exigir segunda implementación antes de congelar v1. Verificar soporte JOSE del identificador nuevo. SHA-512, RSA y ECDSA requieren perfiles explícitos.

## Procesamiento

Solo archivos regulares, sin recorrer enlaces ni extraer archivos comprimidos. Bloques iniciales de 1 MiB y dos tareas simultáneas ajustables. Verificar identidad, tamaño y marcas de cambio al final. Abortar ante duda o exigir instantánea estable. Los metadatos no eliminan carreras ante administrador hostil. Salida temporal exclusiva en el mismo volumen, sincronización y publicación sin sobrescribir. Revalidar al reanudar. Guardar solo estados mínimos e identificadores, sin rutas en claro. Permitir reseleccionar la carpeta.

Instalador y política precargados, distribución de actualizaciones firmadas por canal separado. Web mediante entrega inicial o alojamiento institucional. Una caché PWA puede borrarse y un origen comprometido puede alterar el programa. Para alta garantía preferir paquete firmado fijado. Desactivar conexiones externas durante verificación.

## Extensiones

PDF sobre copia incremental. Analizar revisiones y permisos de modificación por firma con Acrobat y DSS. PAdES B-B primero, luego B-T, LT y LTA con tiempo y revocación. CAdES, XAdES y ASiC según demanda. Forense comparará bytes, páginas, texto y OCR con parámetros y versiones registrados. Custodia exige cifrado, recuperación, roles y retención WORM comprobada. API futura autenticada en infraestructura del cliente con autorización por operación.

## Extensión obligatoria

El contrato Ed25519 anterior constituye el perfil convencional inicial. Separar motor, registro, formato, proveedor, confianza y política según [agilidad](CRYPTO_AGILITY.md). Aplicar la [matriz](INTEROPERABILITY.md) por versión. Preservar los bytes de documentos históricos. Ningún algoritmo global fijo ni combinación propia.

## D003 · composición

Una biblioteca de dominio compartida expone casos de uso a Flutter, SDK y CLI. Sin servicio en el flujo individual. Núcleo común para identidad, permisos, documentos, evidencias, política, proveedores, diario, configuración, internacionalización y actualización. Firma produce evidencias, Verifica las evalúa, Identidad administra confianza. Visor y Forense consumen copias aisladas de solo lectura. Custodia controla acceso y versiones. Archivo conserva pruebas históricas. Gobierno coordina roles. API adaptará estos mismos casos a procesos autorizados, sin duplicar reglas. Ver [matriz](FEATURE_MATRIX.md).

Toda extensión se firma como binario, incluidos CSV y DICOM. Exponer capacidades independientes de lectura, análisis y modificación. Comparar cada revisión antes de añadir firmas PDF y advertir incompatibilidades. Un servicio de red opcional exige autenticación, ámbito, autorización por operación y registro mínimo. Para automatizar carpetas usar permisos mínimos, deduplicación y exclusión del directorio de salidas.

## Implementación alfa

[Motor](motor/README.md) separa biblioteca, CLI, entrada y salida, proveedor OpenSSL y almacenamiento por SO. La verificación no abre el almacén de secretos. La huella confirmada acredita solo coincidencia con la referencia externa indicada. Sin catálogo de políticas ni integración Flutter en esta fase.

## Actualización del 28-12-2026 · beta

Rust CLI y HTML estático intercambian el JWS SELLO v1. La aplicación ES2022 usa un worker con Noble y jose y no invoca Rust. Esta separación permite distribuir un archivo sin servidor ni compilación en el destino. Exige pruebas cruzadas en cada cambio de perfil. Las bóvedas no son intercambiables. Flutter y FFI siguen como objetivo de escritorio.

## Versión 1.1.1 · 28 de diciembre de 2026

Distribución por Pages en origen dedicado. Dos archivos idénticos permiten uso HTTPS y descarga. Backend ausente. Almacenamiento de cada origen aislado, intercambio de claves web mediante copia cifrada únicamente. Para integración institucional, el CLI administra políticas firmadas y la web aún solo coteja huellas.

## 1.2.0 · 29 de diciembre de 2026

Se añade un segundo worker a la aplicación web local. LibPDF realiza guardado incremental y firma CAdES. PKIjs valida el CMS y construye una cadena con la raíz elegida para esa operación. La ruta PDF no pasa por el motor JWS ni por servicios del alojamiento. Las pruebas separadas usan pyHanko y Poppler.

## 1.3.0 · 29 de diciembre de 2026

Verificar envía un PDF único al lector PAdES y las parejas de archivos al worker JWS. qr.js genera y decodifica códigos de la aplicación en memoria. report.js usa un worker PDF temporal. El núcleo Rust conserva el formato JWS v1 y no se modifica.

## 1.4.0 · 29 de diciembre de 2026

Forense se ejecuta en el cliente estático. PDF.js utiliza workers Blob para analizar documentos, canvas para rasterización, Tesseract LSTM en WebAssembly en un worker independiente y jsdiff para texto. La interfaz permite seleccionar páginas y exportar hallazgos. No se modifica la CLI. La descarga integra el motor y el modelo de español. Conservar la política de conexiones deshabilitadas.

## 1.5.0 · 29 de diciembre de 2026

web/custody-ui.js separa las vistas del almacenamiento en web/custody-store.js. Una transacción IndexedDB compara el encabezado anterior y escribe el nuevo con sus objetos. Si cambió en otra ventana, se exige reabrir. Cada versión se procesa en bloques de 1 MiB con AES-256-GCM y un IV aleatorio de 96 bits por operación. Los datos autenticados enlazan identificador, posición y tamaño. El registro JWS incluye SHA-256 de los originales, secuencia y huella del evento previo. Su envoltura cifrada autentica también el JWE de las claves. No hay nuevas dependencias.

## 1.6.0-beta.1 · Estudio · 2026-12-29

La interfaz web utiliza SVG, Canvas y almacenamiento de navegador existentes. El worker PDF añade la imagen antes de la firma. Flutter, Skia, HarfBuzz y resvg quedan diferidos para evitar nuevos binarios en esta beta.

## 1.6.0-beta.2 · 29 de diciembre de 2026

studio-tools.js reutiliza Investigation para renderizar la página y Vault para gestionar proyectos. Las coordenadas de arrastre se normalizan y el worker valida la geometría antes de dibujar. Pillow se requiere únicamente en pruebas.

## 1.6 · Recuperación de firma

batchStore reutiliza el almacén de Custodia bajo un prefijo independiente. Un único lote activo conserva originales pendientes y copias verificadas. La recuperación valida las etiquetas de cada bloque, SHA-256 del contenido, huella del firmante y cobertura de cada copia completada. La política de reanudación se comprueba dentro del worker antes de usar el firmante. El manifiesto no concede permisos de firma ni reproduce operaciones de autorización. Los borradores de Estudio y los respaldos siguen independientes.
