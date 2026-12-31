# SELLO · 1.7.2 web

**La confianza deja huella.** [Abrir la edición local](https://sello.historiasclinicas.net/) · [Uso y respaldo](web/README.md) · [Operación y reversión](OPERATIONS.md) · [Motor nativo](motor/README.md) · [Mediciones](BENCHMARKS.md).

En [Custodia](CUSTODY.md) puedes cifrar archivos, conservar versiones y recuperar un respaldo en otro perfil. El registro firmado se puede revisar por separado.

Con el [inventario firmado](INVENTORY.md) disponible desde 1.6.2, el receptor puede comprobar si falta, sobra o cambió algún archivo de un envío. Los [emisores de confianza](TRUST_DIRECTORY.md) se aprueban una vez y se pueden compartir con firma. [Gobierno](GOVERNMENT.md) añade aprobaciones con roles separados. El [piloto](piloto/LEEME.md) incluye guía, documentos ficticios y hoja de observación.

En [Forense](FORENSICS.md) puedes comparar dos versiones, revisar mapas y localizar diferencias de texto con OCR español opcional. En Verificar puedes comprobar un PDF, cotejar una firma separada, leer un QR de SELLO y descargar informes PDF o JSON. Versión pública de evaluación. Usar muestras y claves desechables. Firma PDF permite integrar PAdES B-B con un certificado PKCS#12. Firma separada con Ed25519 o ML-DSA-65. La versión nativa es 1.0.0-beta.1. Las dos versiones leen evidencias SELLO JWS v1.

**Recomendación** — validar un piloto de intercambio de expedientes entre dos equipos aislados. El emisor conserva los originales. El receptor recibe archivos y evidencias separadas, y coteja la clave por un canal independiente. Un resultado favorable se limita a los bytes y a la política de confianza indicada.

| Pregunta | Documento |
|---|---|
| ¿Qué se aprueba? | [Mandato y alcance](PROJECT_MASTER.md) · [Mercado](MARKET.md) · [Competencia](COMPETITORS.md) |
| ¿Qué se puede ofrecer? | [Marco colombiano y nombre](LEGAL_AND_COMPLIANCE.md) |
| ¿Cómo se construiría? | [Arquitectura](ARCHITECTURE.md) · [Licencias](LICENSES.md) · [Decisiones](DECISIONS.md) |
| ¿Cómo se protege y prueba? | [Seguridad](SECURITY.md) · [Amenazas](THREAT_MODEL.md) · [Pruebas](TESTING.md) |
| ¿Qué sigue? | [Ruta](ROADMAP.md) · [Diseño aprobado](DESIGN_SYSTEM.md) · [Estado](CURRENT_STATUS.md) · [Continuidad](NEXT_SESSION.md) · [Cambios](CHANGELOG.md) |

Abrir los Markdown en GitHub sobre la rama selloSAS. Sin instalación, servicios ni credenciales. Fuentes enlazadas en contexto. La investigación documental no equivale a pruebas de producto, dictamen jurídico o certificación.

## Diseño y transición criptográfica

Descargar [SELLO_0.1.1.html](design/SELLO_0.1.1.html). Abrir sin servidor. Trece vistas, dos temas y datos de ejemplo. Verificar → Profesional → Perfil de protección. Sin procesamiento real.

[Estándares y proveedores](POST_QUANTUM.md) · [Motor](CRYPTO_AGILITY.md) · [Perfiles](CRYPTOGRAPHIC_POLICY.md) · [Claves](KEY_MANAGEMENT.md) · [Confianza offline](OFFLINE_TRUST.md) · [Conservación](LONG_TERM_VALIDATION.md) · [Interoperabilidad](INTEROPERABILITY.md)

## Directriz 003

[Alcance](FEATURE_MATRIX.md) · [Trazabilidad](REQUIREMENTS_TRACEABILITY.md) · [Comparación](COMPETITIVE_MATRIX.md) · [Cyte](CYTE_RESEARCH.md) · [Pruebas](BENCHMARKS.md) · [Modelo comercial](BUSINESS_MODEL.md)

## 1.6.0-beta.1 · Estudio · 2026-12-29

La rama de desarrollo incluye [Estudio](SELLO_ESTUDIO.md). Consulta [Firma por lotes y recuperación](PADES_BATCH.md) y [Campos y CSV](DYNAMIC_FIELDS.md).
