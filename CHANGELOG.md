# Cambios

## 0.0.0 · 2026-12-28

Inicialización documental. Investigación comercial y normativa, propuesta técnica, matriz de amenazas, licencias, pruebas futuras y protocolo de continuidad. Sin código de producto ni artefactos ejecutables.

## 0.1.0 · 2026-12-28

Fase 0.0 aprobada. Diseño local con Santander y seguridad criptográfica en ambos temas. Directriz poscuántica, matriz de interoperabilidad y plan de ensayos. Sin implementación del motor ni despliegue.

## 0.1.1 · 2026-12-28

Directriz 003. Trece vistas, PNG original ampliable, pruebas UI, comparación Cyte, matriz de requisitos y plan de instalación offline.

## 1.0.0-alpha.1 · 2026-12-28

Fase 0.1 aprobada. Rust, CLI, claves del SO, dos perfiles de firma externa, lectura incremental, verificación offline, vectores y ensayos cruzados. Sin integración UI, despliegue ni certificado.

## Actualización del 28-12-2026 · beta

Motor 1.0 beta 1 con age, políticas firmadas, pruebas de persistencia y matriz CI. MVP 1.1 beta con interfaz local, recuperación opcional, firma y verificación cruzada. Sin despliegue.

## Versión 1.1.1 · 28 de diciembre de 2026

Despliegue solicitado por Santiago. Página y descarga estática con verificación SHA-256, control de marco y contexto seguro, copias JWE, coordinación de escrituras, recuperación entre perfiles y prueba pública tras publicación.

## 1.2.0 · 29 de diciembre de 2026

Firma PDF local, cofirmas, credenciales PKCS#12, anclaje opcional de confianza X.509, informe de revisiones, hoja de constancia opcional y pruebas de despliegue con PKI de laboratorio.

## 1.3.0 · 29 de diciembre de 2026

SELLO Verifica admite documentos con firma integrada o separada, generación y lectura de QR de imagen, referencia de revisión, informes PDF y JSON y ensayos de regresión sin red.

## 1.4.0 · 29 de diciembre de 2026

Nueva vista Forense, comparación de páginas, texto y valores, mapa PNG, superposición, OCR español local y exportación PDF y JSON. El acceso Comparar conserva su operación SHA-256.

## 1.5.0 · 29 de diciembre de 2026

Custodia local con selección y arrastre, versiones, revisión, prórrogas, recuperación cifrada y auditoría JWS. Diez pantallas en la prueba móvil. Prueba de recuperación incluida en la validación y en la publicación.

## 1.6.0-beta.1 · Estudio · 2026-12-29

Estudio web, marca simplificada, 40 composiciones, exportación y preparación de copias PDF. Disponible para ensayo offline.

## 1.6.0-beta.2 · 29 de diciembre de 2026

Captura manuscrita, archivo cifrado de diseños por versiones y posicionamiento sobre una página PDF. Integración de test_position.py en la compilación de la rama.

## 1.6.0-beta.3

Autoguardado opcional de cambios confirmados en Estudio. Recuperación desde Mis sellos. Control de revisión con transacciones IndexedDB y autenticación del contenido. Los respaldos de Custodia incluyen solo versiones archivadas expresamente.

## 1.6.0-beta.4

Estudio admite combinación CSV local, campos de texto y QR, fecha y hora locales, intervalos, vista del sello por registro, ZIP con huellas y firma separada opcional desde Proteger. Sin dependencias nuevas.

## 1.6.0-beta.5

PAdES B-B por lotes desde Firma PDF y desde Estudio. Control de continuidad de certificado y raíz. Pausa, descarga parcial y empaquetado progresivo en memoria. [Manual](PADES_BATCH.md).

## 1.6.0 web

Integra Estudio, campos CSV, firma PAdES por lotes y recuperación cifrada opcional en la distribución pública. Archivo HTML autocontenido e instalador Python opcional con catálogo de huellas. No incluye firma del instalador ni agente automático de actualizaciones.

## Distribución 1.6.0 revisión 2

Nuevo actualizador offline opcional de HTML con manifiesto firmado por el titular mediante SELLO Ed25519, clave fijada, control de versión y recuperación tras interrupciones. El HTML y el despliegue web permanecen sin cambios. No se incluye una firma oficial de esta distribución.

## Distribución 1.6.0 revisión 3

actualizar.py incorpora preparar-rotacion y rotar para sustituir la clave de distribución fijada con doble firma, de la identidad actual y de la nueva. Las huellas retiradas no se vuelven a aceptar por rotación. Se conservan la versión máxima y el respaldo. Corregido el rechazo de huellas que empiezan por guion en la línea de comandos. pack.py muestra el SHA-256 del ZIP. Documentada la comprobación del ZIP inicial. HTML 1.6.0 sin cambios.

## 1.6.1 web · publicada dentro de 1.6.2

[Inventario firmado](INVENTORY.md) opcional en Proteger y revisión del conjunto en Verificar. Detecta archivos ausentes, alterados, ajenos y renombrados. Formato SELLO JWS v1 y motor sin cambios. El instalador reconoce 1.6.1 y conserva la reversión a 1.6.0. confiar admite cualquier versión estable reconocida.

## Motor nativo · orden inventario

sello inventario revisa una carpeta recibida contra su inventario firmado, con el mismo formato que la web 1.6.1. Nueva dependencia unicode-normalization, (MIT o Apache-2.0) y Unicode-3.0. Vectores públicos en motor/vectors/inventario.

## 1.6.2 web · publicada el 30 de diciembre de 2026

[Emisores de confianza](TRUST_DIRECTORY.md) en Identidad. Aprobación única por huella y perfil, con registro de cómo se confirmó, retirada y aplicación a archivos, QR e inventarios. Custodia admite el ingreso de varios archivos en una operación indivisible.

## 1.6.3 web · publicada el 30 de diciembre de 2026

Exportación del directorio de emisores e importación con firma y huella obligatorias. Las retiradas locales prevalecen sobre cualquier directorio importado.

## 1.7.0 web · publicada el 30 de diciembre de 2026

[Gobierno](GOVERNMENT.md), primera entrega de la fase 2.0. Reglas firmadas por una autoridad, roles separados, aprobaciones y rechazos firmados por documento, revisiones sin retroceso e informe JSON.

## Motor nativo · comprobación de aprobaciones

sello aprobacion evalúa reglas y decisiones con el mismo resultado que la web 1.7.0. Vectores públicos en motor/vectors/aprobacion.

## 1.7.1 web · publicada el 30 de diciembre de 2026

Auditoría de continuidad en Custodia. El control de una auditoría anterior demuestra que el registro actual conserva sin cambios ese historial.

## Motor nativo · API local

[sello api](LOCAL_API.md) comprueba firmas, inventarios y aprobaciones para otros programas del equipo, sin red ni claves privadas.

## Piloto de Gobierno

[Guía para tres personas](piloto/LEEME.md), comprobada con un recorrido automático. Pendiente de ejecutar con personas.

## 1.7.2 web · publicada el 31 de diciembre de 2026

La autoridad firma la regla desde Gobierno y entrega un solo archivo .sello-regla. El perfil de su clave se detecta al cargarla. Aviso si ya firmó otra regla con la misma revisión. El borrador se conserva al cambiar de pantalla. El motor nativo y la API local admiten el mismo archivo.
