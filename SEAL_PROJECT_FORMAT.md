# SEAL PROJECT FORMAT

Estudio 8. .sello es JSON UTF-8 con format sello/1, name, mm y layers. Cada capa contiene kind, text, x, y, size, angle, color, stroke, opacity, count, seed, hidden y locked. Imagen usa PNG en URL de datos. El modelo no incorpora claves ni contraseñas. Tratar como confidenciales los campos introducidos. Hasta 200 capas, 5 MB de importación. Versiones locales manuales en claro con sello1:studio:. Para imágenes exportar el proyecto y archivarlo cifrado en Custodia. La exportación inicial sigue en claro hasta que se proteja.

## 1.6.0-beta.2 · 29 de diciembre de 2026

La bóveda registra cada versión como un archivo .sello. El editor acepta el mismo esquema al recuperar la versión y registra la extracción en Custodia. Sigue disponible el guardado manual en claro para diseños sin imágenes.
