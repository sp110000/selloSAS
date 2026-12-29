# Modelo de amenazas inicial

Activos principales: originales, claves, lista de confianza, manifiestos, informes y actualizador. Fronteras: medio de entrada, interfaz nativa, almacén del SO, distribución de políticas y, después, origen web y servicios PKI.

| Riesgo y prioridad | Control propuesto | Riesgo residual y prueba |
|---|---|---|
| Sustitución de archivo, acompañante y clave, crítica | Anclaje independiente y política por uso | Canal de alta comprometido. Probar par nuevo válido de origen desconocido. |
| Robo de sesión, crítica | Confirmación de intención por lote, almacén SO y bloqueo | Malware con privilegios puede operar en sesión. Ensayar bloqueo y retirada. |
| Alteración concurrente, alta | Descriptor estable, comprobación final e instantánea | SO comprometido fuera de garantía. Mutar durante lectura. |
| Entrada hostil, alta | Límites de manifiesto, profundidad y CPU. PDF/OCR aislados sin red | Parser vulnerable. Probar corpus inválido y cancelación. |
| Pérdida de lote o disco lleno, alta | Publicación exclusiva, diario mínimo y revalidación | Pares omitidos indetectables sin inventario. Interrumpir escritura. |
| Política obsoleta, alta | Versión, caducidad, rechazo de retroceso | Red aislada ignora noticias posteriores. Probar reloj incierto. |
| Fuga por historial o web, alta | Sin terceros, datos mínimos y exportación explícita | El informe también es sensible. Inspeccionar red y residuos. |
| Actualización manipulada, crítica | Firma de distribución, SBOM y revisión independiente | Clave de release comprometida. Ensayar retirada y recuperación. |
| Error humano, alta | Resultados separados, texto comprensible | Confundir identidad con veracidad. Prueba de comprensión con receptores. |

Aceptar riesgo residual corresponde al propietario institucional. Bloquear distribución ante falsa aceptación, pérdida del original, exposición de secreto o conexión inesperada.

## Riesgos de transición

Críticos: degradación de perfil, omisión de componente y sustitución de claves. Exigir política mínima local y validación íntegra del mecanismo reconocido. Altos: retroceso de listas, confusión de versiones, memoria agotada por entradas grandes, lectores históricos inseguros y confianza convencional residual. Limitar recursos, aislar lectores, controlar secuencias y exponer cobertura real. Comprobar con corpus defensivo antes de habilitar.

## D003

QR copiado o expediente incompleto requiere cotejo de campos y cobertura del manifiesto. Visor hostil y temporales expuestos requieren aislamiento y limpieza. Instrucciones de documentos y resultados de modelos no deciden confianza ni autorizan acciones. Exigir pruebas FOR, ARC y GOV.

## Actualización del 28-12-2026 · beta

Se consideran sustitución de página, extensiones, robo de la bóveda cifrada, recuperación de firmas de un lote y reversión del reloj. Usar origen aislado, frase aleatoria y revisión administrativa externa. Recuperación optativa con revalidación y borrado. Sin garantía ante compromiso del sistema anfitrión.

## Versión 1.1.1 · 28 de diciembre de 2026

Ventanas concurrentes pueden perder claves si escriben sobre la misma revisión. Web Locks y comprobación de revisión protegen la actualización dentro del mismo origen. Una copia cifrada extraviada conserva valor para terceros. Mantener frase única de alta entropía, inventario y retirada distribuida.

## 1.2.0 · 29 de diciembre de 2026

Se consideran certificados equivocados, credenciales caducadas, documentos manipulados y revisiones posteriores. Se limita el tiempo del worker y se exige cobertura de la última revisión al cofirmar. Una firma anterior no protege contenido añadido después. Una página de constancia copiada carece de valor sin validación de los bytes. La memoria disponible, los motores de PDF y los dispositivos comprometidos siguen siendo riesgos.

## 1.3.0 · 29 de diciembre de 2026

Sustituir documento, evidencia y QR a la vez puede conservar coherencia matemática con una clave desconocida. Solicitar la huella o raíz por una vía independiente. Una imagen puede revelar una firma pública o un resumen correlacionable. El máximo comprimido es 16 MiB, la decodificación puede consumir más memoria. Las pruebas sintéticas no miden rendimiento en fotografías reales.

## 1.4.0 · 29 de diciembre de 2026

Fuentes, objetos comprimidos, imágenes grandes, PDFs dañados y archivos con capas pueden provocar vistas incompletas o consumo elevado. Se limita la resolución y hay cancelación y temporizador de inactividad. La decodificación inicial y las tareas sincrónicas pueden agotar memoria o bloquear antes de llegar a esos controles. No tratar esta versión como entorno aislado acreditado para evidencia hostil.

## 1.5.0 · 29 de diciembre de 2026

Considerar borrado de datos del sitio, regresión a una instantánea anterior, copia de perfiles, historial bifurcado, divulgación de notas, extensiones y código web comprometido. Las huellas de cierre deben proceder de un medio externo confiable. Una frase compartida impide atribuir operaciones a individuos. Ensayar restauración periódica y limitar el acceso al equipo.
