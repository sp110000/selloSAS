# Política de perfiles · borrador 1

| Perfil | Requisito de emisión y validación |
|---|---|
| SELLO Estándar | En v1 JWS Ed25519 sobre manifiesto. Para X.509 existentes, admitir solo algoritmos y usos aprobados por perfil de formato. |
| SELLO Híbrido | Candidato Composite ML-DSA en CMS, RFC 10073 y 10082. Evaluar id-MLDSA65-Ed25519-SHA512. Ambos componentes obligatorios según estándar, misma evidencia y vinculación de claves definida por el mecanismo. Sin composición casera. |
| SELLO Poscuántico | ML-DSA-65 como candidato para JWS según RFC 9964 o CMS según RFC 9882. SLH-DSA requiere perfil separado validado. |

El perfil híbrido permanece bloqueado hasta disponer de proveedor y segundo lector conformes. Una firma compuesta se verifica como unidad. Mostrar detalles por componente solamente si hay diagnósticos fiables. Si el proveedor solo ofrece un resultado agregado, informar la exigencia de ambos y ese resultado agregado. No inferir cuál falló.

| Situación | Interpretación |
|---|---|
| Componente requerido ausente o inválido | Incumplimiento, sin aceptación parcial. |
| Mecanismo no soportado | No evaluable. Nunca cambiar a estándar. |
| Firma válida con clave no anclada | Informar coincidencia y emisor desconocido. |
| Perfil por debajo de la política local | Informar rechazo de política aunque la firma sea válida. |
| Algoritmo retirado para emisión | Preservar evidencia y evaluar bajo política histórica y actual separadas. |

La política activa define versiones aceptadas, fechas de retiro, requisitos de frescura, uso, autoridad y mínimos por colección. Las excepciones requieren aprobación registrada y no operan retroactivamente. No atribuir al documento resistencia integral si certificados, tiempo o distribución de confianza siguen siendo convencionales.

## Actualización del 28-12-2026 · beta

La selección es explícita en ambos clientes. Se rechaza la discrepancia de perfil y la evidencia de propósito incorrecto. Una huella discordante impide confiar en la clave aunque la firma sea correcta.

## 1.2.0 · 29 de diciembre de 2026

PDF usa PAdES B-B con SHA-256 y certificado X.509 de firma. JWS v1 conserva Ed25519 y ML-DSA-65. No hay sustitución automática de perfil ni firma híbrida. Firma de aprobación y certificación de documento son operaciones distintas.

## 1.3.0 · 29 de diciembre de 2026

QR v1 no añade algoritmos de firma. La referencia SHA-256 del PDF cubre la revisión completa y la de ML-DSA-65 identifica el .jws exacto. Para Ed25519 se verifica directamente la evidencia JWS leída de la imagen. El código no cambia automáticamente de perfil.
