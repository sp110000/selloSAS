# Mandato y criterios de aceptación

Dirección ejecutiva y aprobación por fase a cargo de Santiago Polo. Proyecto independiente para Colombia, con expansión condicionada por jurisdicción. Fuentes consultadas el 28-12-2026. El alcance de esta entrega termina en investigación y decisiones propuestas.

## Caso inicial

Una secretaría académica entrega actas y anexos a archivo. El receptor debe poder contestar qué archivos llegaron sin cambios, qué clave respaldó cada uno y qué falta para confiar. El correo, el medio extraíble y la carpeta de recepción se consideran canales sin confianza.

| ID | Condición de entrega del primer producto de escritorio |
|---|---|
| M1 | Arrastrar o seleccionar uno o varios binarios, mostrar destino, omisiones y conflictos antes de confirmar. |
| M2 | Crear una clave local protegida, exportar solo la pública, mostrar huella completa y registrar la aprobación de la clave receptora de confianza. |
| M3 | Firmar por archivo con lectura incremental. Producir evidencia externa versionada. Conservar bytes, nombres originales y fechas de modificación. |
| M4 | Verificar en un segundo equipo desconectado. Separar contenido, firma, clave, tiempo y estado de credenciales. |
| M5 | Exportar un informe técnico local con versión, política, resultados, errores y limitaciones. Omitir rutas personales y nombres por defecto. |
| M6 | Cancelar, recuperar resultados terminados, revalidarlos al reanudar y distinguir fallos parciales. Sin activación remota ni cuota por archivo. |
| M7 | Permitir verificación gratuita sin cuenta. Documentar formato y publicar vectores sintéticos reproducibles antes de distribuir. |

PDF, imágenes, Office, XML, JSON, TXT, ZIP, DICOM, audio y video son secuencias de bytes. En este alcance se desconoce su semántica. Cada evidencia ampara un archivo. La omisión de un par completo exige inventario firmado adicional, fuera del MVP.

## Frontera de producto

Firma y Verifica local constituyen el MVP de las fases 1.0–1.1. Una firma PDF nativa requiere 1.2. Verifica web y QR dependen de 1.3. Forense, Custodia, Gobierno y API siguen separados. Sin confianza automática en identidad, prueba de autoría material, fecha cierta, vigencia de diploma, control físico del original ni promesa de inmutabilidad.

Toda fase exige decisión expresa, documentación actualizada, pruebas ejecutadas y pendientes separadas, costos, riesgos y plan de reversión cuando aplique. Prohibido subir expedientes a terceros, incluir secretos, sustituir controles por simulaciones o publicar sin autorización.

## Directriz permanente · 28-12-2026

Fase 0.0 aprobada. Desde la primera versión diseñar para transición poscuántica en equipos convencionales sin dependencia de servidores, blockchain o APIs comerciales. [Requisitos](POST_QUANTUM.md) y [perfiles](CRYPTOGRAPHIC_POLICY.md) obligatorios en planificación. Conservar aprobación fase por fase. El alcance documental individual del MVP se mantiene.

## Directriz presidencial 003

Alcance ampliado por [requisito](REQUIREMENTS_TRACEABILITY.md). Se preservan los hitos y límites del MVP. La ampliación se distribuye por fases. Cualquier estado futuro requiere evidencia y aprobación.

## Fase 1.0 abierta

0.1 aprobada. Primer motor de laboratorio y pruebas según [estado](CURRENT_STATUS.md). La interfaz sigue en la versión de diseño aprobada.

## Actualización del 28-12-2026 · beta

Nueva autorización para llegar al MVP. La orden mantiene procesamiento local y operación sin servicios pagos. No autoriza producción.

## Versión 1.1.1 · 28 de diciembre de 2026

Autorización del fundador para publicación y estabilización. Entrega pública 1.1.1 para evaluación. Las funciones institucionales conservan sus criterios de aceptación.

## 1.2.0 · 29 de diciembre de 2026

Santiago aprobó 1.1 y autorizó implementación y despliegue de 1.2. El alcance cubre PAdES local con credenciales existentes. No incluye emisión de certificados institucionales ni acreditación.

## 1.3.0 · 29 de diciembre de 2026

Se retoma el desarrollo en la fase 1.3 tras la indicación de continuar. Se mantiene la identidad aprobada, la ejecución offline y la separación entre integridad y confianza. La propuesta de análisis forense corresponde a 1.4.

## 1.4.0 · 29 de diciembre de 2026

La indicación de continuar se interpretó como aprobación de 1.3 e inicio de 1.4. La edición mantiene procesamiento local y activos de lectura en el HTML, sin APIs ni licencias de pago. Mantener pendiente la autorización de 1.5.

## 1.5.0 · 29 de diciembre de 2026

La continuación de desarrollo tras 1.4 se interpretó como autorización para el piloto web [Custodia](CUSTODY.md). Sin servicios contratados ni modificaciones al motor nativo. Se mantiene la aprobación para 1.6.

## 1.6.0-beta.1 · Estudio · 2026-12-29

Directriz presidencial 004 registrada. Santiago Polo autoriza 1.6 con rediseño y Estudio. Se mantiene el emblema original y sigue pendiente el cierre de distribución.

## 1.6.1 · inventario firmado

El mandato dejaba fuera del MVP la detección de la omisión de un par completo. Se incorpora en 1.6.1 como inventario firmado opcional, que responde a la pregunta del caso inicial sobre qué falta en el envío.

## Fase 2.0 Gobierno

Aprobada expresamente por el titular el 30 de diciembre de 2026. Entregas progresivas en 1.7.x hasta completar el alcance de 2.0. [Gobierno](GOVERNMENT.md).
