# Política propuesta de confianza

La clave incluida permite comprobar la firma. Confiar en ella requiere una decisión independiente. Confirmar la huella completa mediante directorio institucional autenticado o canal presencial y registrar ámbito, autoridad, fecha y responsable. No aceptar automáticamente la primera clave encontrada. Separar ámbitos personal e institucional. Rotar con aprobación independiente, conservar claves públicas retiradas y documentar exposición y fechas inciertas.

| Dimensión | Resultados independientes |
|---|---|
| Evidencia | Ausente, malformada, versión incompatible o legible. Sin acompañante, informar que no hay evidencia SELLO. Puede existir otra firma. |
| Firma | Válida, inválida o no evaluable. |
| Contenido | Coincidente, distinto o indeterminado. Solo comparar contra evidencia válida. |
| Emisor | Clave desconocida, aprobada para ese uso, retirada o fuera de política. |
| Certificado | No aplica, cadena desconocida, no vigente aún, vencido o vigente según fecha de evaluación. |
| Revocación | No aplica, revocado, sin revocación indicada por evidencia vigente o desconocido. |
| Tiempo | Declarado localmente, acreditado por sello validado o insuficiente. |
| Negocio | Vigencia del documento, verdad de contenido e intención material quedan fuera del resultado. |

Ejemplo de salida permitida: «El archivo coincide con la firma. La clave del emisor es desconocida. No hay fecha acreditada». Si difiere, mencionar posible par equivocado. Evitar atribuir fraude.

## Operación

Generación con biblioteca mantenida y aleatoriedad del SO. Usar [Keychain](https://developer.apple.com/documentation/security/keychain-services?changes=latest_major&language=o_8), [DPAPI de usuario](https://learn.microsoft.com/es-es/windows/win32/api/dpapi/nf-dpapi-cryptprotectdata) o [Secret Service](https://specifications.freedesktop.org/secret-service/latest/ch01.html) tras validar configuración. Si el almacén falta o está bloqueado, impedir firma y permitir verificación. Preferir clave no exportable cuando el proveedor admita el algoritmo. Si solo se protege en reposo, minimizar vida del secreto en memoria y documentar el riesgo. No prometer HSM. En MVP sin exportación privada, pérdida implica alta nueva y retirada de confianza.

En PKI validar [ruta, extensiones y CRL](https://www.rfc-editor.org/rfc/pdfrfc/rfc5280.txt.pdf#page=4), uso y política. [OCSP](https://www.rfc-editor.org/pdfrfc/rfc6960.txt.pdf#page=7) solo con autorización y cliente separado. Paquetes sin conexión firmados, numerados, con fecha de emisión y caducidad, rechazo de retrocesos y procedimiento ante reloj incierto. Si faltan datos frescos, estado desconocido. [RFC 3161](https://www.rfc-editor.org/rfc/rfc3161) requiere autoridad y validación independiente. Evaluar validez histórica por separado de situación actual.

Sin secretos ni documentos reales en incidencias públicas. Antes de distribuir habilitar canal confidencial y proceso de respuesta, firmar entregas con clave distinta de las de usuario, fijar dependencias y generar SBOM por plataforma.

## Migración

Aplicar [claves](KEY_MANAGEMENT.md), [confianza aislada](OFFLINE_TRUST.md), [política](CRYPTOGRAPHIC_POLICY.md) y [preservación](LONG_TERM_VALIDATION.md). La exigencia local de perfil es independiente del documento. Diferenciar resultados históricos y actuales. Sin evidencia suficiente, no declarar vigencia.

## D003

Exigir [privacidad](PRIVACY.md), aislamiento de parsers y modelos, mínimos privilegios, SBOM y CBOM por entrega. Operación compartida opcional sujeta a GOV y auditoría externa antes de uso crítico.

## Alfa de laboratorio

No hay aprobación de uso crítico. Claves de sesión accesibles a otros procesos con permisos del llavero. La verificación sin pin devuelve 2. Eliminar la clave privada no retira anclajes externos. [Detalles](motor/README.md).

## Actualización del 28-12-2026 · beta

Para beta se admiten claves desechables. No usar con documentos sensibles. El CSP del HTML restringe scripts por hash y prohíbe conexiones. No protege contra sustitución del HTML completo. Distribuir su resumen por vía independiente. Revisar licencias y dependencias transitivas antes de publicación.

## Versión 1.1.1 · 28 de diciembre de 2026

Uso público piloto con claves de prueba. Se mantienen los límites para documentos sensibles. Descarga verificable con web/release.sha256. Respaldo cifrado también requiere custodia. Ver OPERATIONS.md para incidentes, canales de distribución y restricciones del alojamiento.

## 1.2.0 · 29 de diciembre de 2026

Se mantiene el uso piloto. Elegir una raíz independiente. Comprobar huellas y autorización del titular por separado. Sin información de revocación ni hora acreditada se informa incertidumbre. No firmar un documento cuyo contenido no haya sido revisado. El informe JSON puede incluir datos personales. Mantener fuera de Git los PFX, contraseñas, documentos e informes de clientes.

## 1.3.0 · 29 de diciembre de 2026

Un QR es entrada no confiable. El lector restringe formato y tamaño y no navega a enlaces. Se exige la firma o su evidencia además del original. La imagen no se usa como anclaje de identidad. La confianza se evalúa por separado. No se deben compartir informes ni QR de documentos privados por canales abiertos.

## 1.4.0 · 29 de diciembre de 2026

La política de contenidos incorpora wasm-unsafe-eval para WebAssembly y fuentes de datos o Blob. Los scripts siguen restringidos por SHA-256 y las conexiones por connect-src none. El renderizado no ejecuta el JavaScript incrustado en un documento. El aislamiento de workers no protege frente a todos los fallos del navegador. Las copias de análisis, las huellas y los informes requieren protección.

## 1.5.0 · 29 de diciembre de 2026

[Custodia](CUSTODY.md) es un piloto individual. No usar como única copia de documentos sensibles. La extracción entrega bytes sin cifrar y el registro público contiene metadatos sensibles. La revisión de firmas no acredita al titular. El reloj local no aporta evidencia temporal independiente.

## 1.6.0-beta.1 · Estudio · 2026-12-29

Archivos .sello y versiones de texto en claro. No incluir secretos. Proyectos con imágenes requieren exportación explícita y custodia separada. No se acepta SVG externo. El sello no acredita al titular. Usar solo datos de prueba.

## 1.6.0-beta.2 · 29 de diciembre de 2026

La autenticación con Custodia se realiza al guardar o recuperar diseños. El bloqueo de la bóveda no borra el proyecto en edición ni sus versiones en memoria. El trazo manuscrito es copiable. El editor no comprueba la identidad de quien lo dibuja. Usar datos sintéticos en el piloto.

## Estudio · beta 3

El editor usa la clave AES no extraíble de la bóveda abierta con frase para cifrar el borrador en IndexedDB. Cada escritura usa un IV aleatorio de 96 bits y autentica como datos adicionales el espacio de nombres, la revisión y la hora local. No se retiene la clave de firma en el editor. Identificadores, tamaño aproximado y fechas quedan visibles en el almacén. El control transaccional impide colisiones entre pestañas cooperantes. No permite detectar la restauración maliciosa de una revisión anterior completa. Detener el autoguardado deja el diseño en memoria. No hay garantía de borrado físico.

## Firma masiva

Cada inicio o reanudación requiere consentimiento y nueva entrada de credenciales. El formulario se limpia al comenzar el procesamiento autorizado. El contenedor y la contraseña siguen disponibles durante el intento para que cada trabajador pueda abrir la clave. No se guardan en el progreso. Comprobar las copias y conservar el ZIP en un medio protegido. No hay garantía de borrado físico de la memoria. No se delega una autorización entre lotes.

## Lote PAdES recuperable · 1.6

La sesión de recuperación solo retiene la clave AES no extraíble de la bóveda. El manifiesto de trabajo está cifrado y autenticado con AES-GCM vinculado al identificador de la bóveda y la revisión aleatoria. Cada documento usa los mismos bloques verificados de Custodia con identificador independiente. Una transacción estricta sustituye el PDF pendiente por el firmado y registra el nuevo índice. Antes de cada escritura se compara la revisión para bloquear colisiones entre pestañas. Los documentos que ya terminaron se vuelven a verificar al abrir el lote.

El PKCS#12, la contraseña de firma y la frase de la bóveda no se guardan en el avance. Los archivos PDF seleccionados sí quedan cifrados localmente, incluidas sus firmas y certificados públicos. El tamaño y la cantidad de objetos pueden quedar visibles. El mecanismo no detecta por sí solo una reversión completa del perfil del navegador. El borrado lógico no garantiza el borrado forense. Un lote corrupto puede quedar inaccesible. Mantener originales y respaldos por separado.

## Actualizaciones de HTML

El canal sello.web.stable.v1 admite únicamente manifiestos de versión estable firmados con SELLO JWS Ed25519 v1 y huella registrada por un administrador. La verificación de firma usa Ed25519PublicKey de cryptography. Las entradas de instalación no son autoautenticadas. Confirmar la procedencia del programa y la huella del canal antes de fijarla. Nunca registrar claves de ensayo o claves de firma documental en equipos reales. Mantener permisos restringidos sobre el directorio y las herramientas. Ver distribution/ACTUALIZACIONES.md para el alcance y los límites de confianza.

## Rotación del canal de actualización

La rotación sello.web.rotation.v1 vincula la huella fijada con la nueva y exige evidencia SELLO v1 de ambas claves. La primera autoriza el relevo y la segunda demuestra posesión. El cambio de estado es una sola sustitución atómica. La lista local de huellas retiradas impide repetir rotaciones antiguas. No protege frente a una clave actual robada ni recupera una clave perdida. No hay revocación remota. Esos casos requieren volver a fijar la confianza por un canal independiente.

## Inventario de envío

El contenido del inventario solo se interpreta después de validar firma, bytes y, si se indicó, huella del emisor. La serialización debe ser canónica. Una evidencia individual inválida o de otra clave impide declarar completo el conjunto. No hay protección frente a la retirada del propio inventario ni frente a la repetición de uno anterior. Ver INVENTORY.md.

## Directorio local de emisores

La aprobación es siempre una acción explícita con vía de confirmación registrada. Se guarda en localStorage sin cifrar ni firmar, por lo que protege frente a documentos y no frente a quien controle el navegador. Si está dañado no se usa ni se sobrescribe y las claves vuelven a mostrarse como desconocidas, incluidas las retiradas.

## Gobierno · 1.7.0

La regla solo se acepta con firma válida y autoridad fijada por huella o aprobada en el directorio local. Las decisiones se verifican contra la huella que figura en la regla. No hay garantía de haber recibido todas las decisiones, ni hora independiente. El registro contra retrocesos es local y no protege frente a quien controle el navegador. [Límites](GOVERNMENT.md).

La API local usa entrada y salida estándar, no abre puertos y no firma. Lee cualquier ruta accesible al usuario que la ejecuta, por lo que no se deben reenviar peticiones de terceros sin validar.
