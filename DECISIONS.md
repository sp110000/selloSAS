# Decisiones para ratificar

| ID | Propuesta | Motivo | Revisar si |
|---|---|---|---|
| D01 | Separar firma del original | Cualquier binario y sin reescritura | Comprador exige PAdES desde inicio. |
| D02 | JWS de manifiesto versionado | Lectura incremental y verificador independiente | Falla interoperabilidad JOSE. Evaluar CMS antes de emitir. |
| D03 | Rust y Flutter, DSS opcional | Reutilización y límites de memoria | Falla soporte de equipo o empaquetado. |
| D04 | Anclaje explícito fuera del archivo | Evitar confianza circular | Directorio institucional disponible. |
| D05 | Sin red por defecto | Reducir transferencia y dependencia | Revocación o tiempo exigen canal autorizado separado. |
| D06 | Licencia perpetua por versión mayor | Evitar cobro obligatorio por archivo | Coste de soporte excede margen validado. |
| D07 | Marca provisional | Distintividad y homonimia pendientes | Examen registral indica conflicto. |

Decisiones ejecutivas vigentes: repositorio independiente, rama selloSAS, sin despliegue ni diseño en fase 0.0. Mantener estrategia privada y secretos fuera del repositorio público.

## D08 · Directriz permanente aprobada el 28-12-2026

Conservar D01–D07. Ampliar D02 desde la primera versión con agilidad, perfiles Estándar, Híbrido y Poscuántico, estándares FIPS 203/204/205 por propósito, proveedores mantenidos, formatos reconocidos, conservación histórica y prohibición de degradación silenciosa. Sin algoritmos propios. La adopción de cada proveedor y formato requiere evidencia independiente. Fase 0.0 aprobada. Fase 0.1 en revisión.

## D09 · DIRECTRIZ PRESIDENCIAL 003 · 28-12-2026

Conservar 0.0 y D08. Incorporar ocho módulos y API, distribución aislada, conservación independiente, análisis local y evidencia comparativa por producto. Conservar emblema frontal original. Sin declarar superioridad ni pasar de fase sin aprobación.

## D10 · Fase 1.0 autorizada

0.1 aprobada. JWS v1 estricto provisional. El llamante fija el algoritmo y la huella externa. Clave desconocida no devuelve éxito. Backend persistente por SO sujeto a pruebas. Modo de sesión temporal solo por compilación explícita Linux. Ningún cambio de perfil automático.

## Actualización del 28-12-2026 · beta

Adoptar el mismo formato estricto para dos proveedores independientes. Se añade age con scrypt como alternativa explícita al llavero y un cliente local autocontenido para el MVP. Compromiso aceptado en beta técnica de mantener dos validadores y comparar resultados en ambas direcciones.

## Versión 1.1.1 · 28 de diciembre de 2026

Santiago confirmó el subdominio y autorizó publicar. Conservar la restricción de GitHub Pages a main. Esta rama solo fija la revisión de selloSAS en el flujo de distribución. Consultar OPERATIONS.md.

## 1.2.0 · 29 de diciembre de 2026

Mantener PDF separado de JWS y añadir la constancia únicamente en la primera revisión firmada para evitar superposiciones. B-B evita dependencia de TSA. Cadenas limitadas al material local suministrado. Las comprobaciones de vigencia y confianza no sustituyen revocación.

## 1.3.0 · 29 de diciembre de 2026

Mantener QR externo para evitar reescribir un documento firmado. Usar referencia de la evidencia cuando esta no cabe en un QR. Los informes PDF locales facilitan lectura e impresión. No hay registro público, identificadores de rastreo ni API.

## 1.4.0 · 29 de diciembre de 2026

Integrar español y OCR local para mantener redes aisladas. Preferir análisis por página con renderizado bajo demanda, sin subir capturas. Comparar contenido rasterizado y texto extraído por separado del SHA-256 de los originales. Mostrar posiciones cambiadas sin atribuir intención ni garantizar correspondencia.

## 1.5.0 · 29 de diciembre de 2026

Separar la auditoría de los documentos. Usar un registro firmado exportable y una huella pública cotejada externamente. Exigir control al restaurar y rechazar la sustitución de bóvedas. No borrar documentos al alcanzar su fecha de revisión. Elegir IndexedDB en el piloto sin costes de servidor ni integraciones remotas.
