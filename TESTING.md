# Validación y reproducibilidad

En 0.0 solo se verifican documentos. Las pruebas siguientes están diseñadas y sin ejecutar. En cada ensayo registrar versión, SO, CPU, memoria, tipo de disco, política, hora, generador y semilla, entradas sintéticas, salidas esperadas y reales. Repetir tres veces con caché fría y caliente por separado y conservar incidencias y mediciones.

| Caso | Procedimiento | Resultado exigido |
|---|---|---|
| T01 M1–M4 | Firmar vacío, un byte, PDF, imágenes, Office y ZIP. Verificar en segundo equipo con y sin anclaje | Coincidencia, identidad solo si aprobada. Original y fecha de modificación intactos. |
| T02 M3–M4 | Cambiar un byte inicial, medio y final en copias. Renombrar una copia idéntica | Detectar los tres cambios. Renombrar conserva coincidencia. |
| T03 M4 | Alterar firma, mezclar pares, sustituir ambos con clave distinta, retirar acompañante | Firma inválida, discrepancia, clave desconocida y ausencia respectivamente. |
| T04 M2 | Bloquear almacén, retirar clave, reinstalar | Fallo seguro, sin claves en logs ni archivos temporales. |
| T05 M5–M7 | Ejecutar sin red y repetir con red monitorizada incluyendo DNS y procesos hijos | Cero tráfico de aplicación. Informe reproducible sin rutas ni datos ocultos. |
| T06 M6 | Procesar 10.000 archivos pequeños y uno de 10 GiB en equipo autorizado con espacio. Cancelar, agotar destino e interrumpir proceso | Memoria acotada, sin salidas finales parciales, reanudación por revalidación. |
| T07 M7 | Verificar vectores con segunda biblioteca JOSE y generar vectores en sentido inverso | Coincidencia cruzada antes de fijar formato. |
| T08 1.2 | PDF con firmas sucesivas, sustitución de página, cadena sin raíz, vencida, revocada y OCSP caduco | Contrastar por revisión con DSS y Acrobat. Documentar diferencias de política. |
| T09 1.3 | Repetir corpus web offline, borrar caché y abrir QR ajeno | Paridad local, aviso sin recursos, ninguna confianza otorgada por QR. |
| T10 1.4 | Cambiar un píxel en PNG, una cifra, orden y número de páginas. Añadir control de recompresión sin cambio textual | Separar diferencias binarias de localización visual. Medir errores por región y OCR. |
| T11 1.5 | Restaurar respaldo y simular pérdida de medio y denegación de borrado bajo retención | Recuperación medida y límites de custodia documentados. |

Objetivos iniciales sin medir: memoria adicional del motor inferior a 128 MiB para un archivo de 10 GiB, cancelación percibida en dos segundos salvo E/S bloqueada, cero falsas aceptaciones críticas. Registrar rendimiento respecto de lectura secuencial del mismo disco. Priorizar Mac Intel i5 con 16 GB y HDD y PC de 8 GB. No extrapolar resultados entre sistemas.
