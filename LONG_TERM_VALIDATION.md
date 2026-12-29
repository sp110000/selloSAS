# Preservación y renovación

Conservar original, todas las evidencias separadas, revisiones PDF, certificados y cadena, estado de revocación, fuentes temporales, versiones de políticas, informes, software y metadatos de custodia. Inventario por expediente, control de acceso y restauración probada. El archivista define retención y disposición.

Revisar por calendario y al anunciarse retiro de un mecanismo, proveedor o anclaje. Antes de perder validez probatoria, verificar expediente, reunir material de validación y añadir una nueva evidencia que cubra la historia de acuerdo con un formato compatible. Evaluar [RFC 4998](https://www.rfc-editor.org/rfc/rfc4998) y perfiles LT/LTA donde apliquen. Registrar qué se renovó, autoridad, política y resultado independiente. Nunca sobrescribir firmas ni presentar una renovación como consentimiento del firmante inicial.

Si falta una TSA de confianza, preservar y reportar carencia. Una marca posterior no reconstruye la fecha original. Al migrar a WORM ensayar retención, rechazo efectivo de borrado, recuperación y exportación. La protección del repositorio no se extiende a copias distribuidas.

## 1.5.0 · 29 de diciembre de 2026

Respaldo SELLO-CUSTODIA-1 con salto de línea, longitud de encabezado de cuatro bytes en orden de red, JSON cifrado por campos y bloques cifrados en orden de ingreso. Conservar versión de la aplicación, hash de distribución, respaldo, control externo y credenciales separadas. Realizar restauraciones de ensayo. No hay renovación automática ni archivo WORM.
