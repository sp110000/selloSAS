# Matriz de interoperabilidad · 28-12-2026

| Objeto | Referencia | Límite pendiente |
|---|---|---|
| Binarios y JWS | Ed25519 en RFC 9864. ML-DSA en [RFC 9964](https://www.rfc-editor.org/rfc/rfc9964) | El manifiesto de SELLO requiere lector de aplicación. Ensayar segunda biblioteca y preservar v1. |
| X.509 | [RFC 9881](https://www.rfc-editor.org/rfc/rfc9881) y [RFC 10073](https://www.rfc-editor.org/rfc/rfc10073) | Validar cada cadena, usos, políticas, emisión y disponibilidad de claves compuestas. |
| CMS | [RFC 9882](https://www.rfc-editor.org/rfc/rfc9882) y [RFC 10082](https://www.rfc-editor.org/rfc/rfc10082) | Exigir dos implementaciones independientes y muestras de conformidad antes de habilitar. |
| PDF y PAdES | Acrobat, DSS y pyHanko por versión | Soporte de CMS no garantiza aceptación PDF, interfaz de confianza o perfil PAdES. Conservar PDF intacto y emitir evidencia externa identificada si procede. |
| CAdES | Perfil y política de atributos específicos | Comprobar creación, validación, sellos y ampliación LT por producto. |
| XAdES | Firma XML y URI del mecanismo | No trasladar identificadores CMS a XML. Bloquear emisión sin perfil interoperable comprobado. |
| ASiC | Contenedor y validación de su contenido | Ensayar estructura, cobertura de cada entrada y verificación con lector externo. |
| WASM y dispositivos | Capacidad por plataforma y proveedor | Verificar offline y medir recursos. Mostrar no evaluable si falta soporte. |

Las referencias normativas acreditan especificación, no disponibilidad en aplicaciones ni reconocimiento legal. Ningún cruce de producto y versión fue probado en 0.1. Conservar el original. No rotular una evidencia complementaria como firma PDF embebida ni como perfil híbrido.

## Expediente autónomo

Evaluar ASiC-E según [ETSI EN 319 162-1](https://www.etsi.org/deliver/etsi_en/319100_319199/31916201/) con firmas CAdES/CMS y manifiesto protegido que cubra originales y conjunto esperado. Conservar por versión certificados, emisor declarado, pruebas de revocación y tiempo, material histórico y evidencia poscuántica solo si el perfil lo admite. Nada de raíces confiables por estar dentro del contenedor. Rechazar duplicados, rutas ambiguas y referencias sin cobertura. Probar omisión, adjunto extra, exportación íntegra y verificación offline con otro lector. Mantener JWS separado como opción independiente y no etiquetar un ZIP cualquiera como ASiC.

## Actualización del 28-12-2026 · beta

Lectura bidireccional comprobada entre Rust/OpenSSL y Chromium/Noble para los dos perfiles JWS v1. No se extiende a otras serializaciones JOSE, certificados, PAdES ni otros navegadores.

## 1.2.0 · 29 de diciembre de 2026

Comprobadas salidas del navegador con pyHanko y pdfsig. Perfil implementado y límites en web/README.md. No se ha probado Acrobat ni una credencial de una entidad acreditada. El verificador integrado no es un validador universal de PAdES.

## 1.3.0 · 29 de diciembre de 2026

El contenido SELLO:1 es un formato de transporte específico de la aplicación, explicado en web/README.md. No es un estándar de verificación de terceros. No cambia PAdES ni los archivos de evidencia JWS. Los informes PDF son copias informativas sin firma.

## 1.4.0 · 29 de diciembre de 2026

Los mapas usan PNG. El resumen PDF no contiene una firma. El JSON incluye huellas SHA-256 hexadecimales, metadatos y posiciones de página. No cambia los formatos JWS ni PAdES. Las representaciones dependen de fuentes disponibles y navegador.
