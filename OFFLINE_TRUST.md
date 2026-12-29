# Confianza en redes aisladas

Aprovisionar raíz institucional por canal independiente con doble revisión de huella. El emisor de políticas firma paquetes que identifican organización, ámbito, secuencia, versión, intervalo de vigencia, anclajes, restricciones, retiradas y evidencias de revocación. No aceptar la propia raíz incluida como autorización del paquete.

En equipo aislado validar firma, ámbito, secuencia creciente y reloj fiable. Aplicar atómicamente, conservar versión anterior como evidencia y registrar responsable. Rechazar retroceso, paquete corrupto o fuera de ámbito. Para cambio de raíz exigir ceremonia independiente y continuidad documentada. Si falla la actualización, evaluar frescura de la última política aceptada. Una copia de seguridad antigua exige revisar estado antes de reactivar emisión.

Verificar CRL y respuestas OCSP importadas, emisor, correspondencia, fechas y alcance. Con información insuficiente, indicar revocación desconocida o evidencia temporal insuficiente. Sin reloj confiable no afirmar vigencia. Sin red no prometer conocimiento posterior al corte. Desactivar consultas automáticas de certificados, QR, recursos remotos y telemetría. La verificación local puede continuar indicando límites.

## Actualización del 28-12-2026 · beta

La CLI exige anclaje, ámbito y revisión externos para validar registros administrativos firmados. La web solo coteja la huella proporcionada en la sesión. No se importa una política desde una firma documental. Tiempo y revocación externa siguen sin acreditar.
