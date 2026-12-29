# Forense y papel

Preservar bytes e identificar cada entrada antes de decodificar. Comparar huellas y revisiones, alinear páginas, inventariar fuentes, formularios, capas, imágenes y adjuntos. Comparar texto nativo y OCR por separado. Normalizar perspectiva, orientación y escala sobre copias, conservar transformaciones y coordenadas originales. Vista paralela, superposición, deslizador, zoom sincronizado y mapa de diferencias compartirán coordenadas. Reportar falta de referencia o alineación insuficiente.

Informe con ID, reloj local, versiones, hashes, métodos, zonas, capturas y limitaciones. Separar A firma y evidencia, B diferencia reproducible, C anomalía probabilística con incertidumbre, D juicio humano. Probar controles de recompresión y escáneres distintos. Un cambio no demuestra fraude.

Impresos: 1 verificar únicamente campos firmados presentes o evidencia previamente distribuida, 2 contrastar por OCR y señalar calidad deficiente, 3 consultar opcionalmente vigencia y revocación al emisor con autorización. El [límite QR binario](https://www.qrcode.com/en/about/standards.html) de 2.953 bytes en condiciones máximas ya es inferior a los 3.309 bytes de firma ML-DSA-65 del antecedente. No colocar firma completa ahí ni recortarla. Usar referencia a paquete independiente y pedirlo si falta. Ensayar QR válido trasladado a una hoja diferente, baja resolución y campos alterados.

## 1.4.0 · 29 de diciembre de 2026

### Método y límites reales

- Se calculan huellas SHA-256 leyendo bloques de 1 MiB. El documento PDF completo sí se carga para su procesamiento. La huella no identifica la ubicación del cambio ni prueba autoría.
- Se comparan dimensiones, rotación de página, texto y píxeles RGBA decodificados. PDF se rasteriza a escala 2, limitada como las imágenes a unos 4 millones de píxeles y 8192 por lado. Se usan coordenadas de la vista, origen superior izquierdo, extremos incluidos. Un cambio menor puede perderse al reducir resolución. No se normaliza desplazamiento, perspectiva o iluminación.
- Se reservan primero las páginas coincidentes en la misma posición. El resto se asocia por coincidencia de representación y texto nativo. Los elementos no coincidentes se emparejan por orden. Las etiquetas son hipótesis de correspondencia. No prueban que una página concreta fue sustituida. Una inserción puede desplazar todas las páginas posteriores.
- OCR español se aplica opcionalmente cuando no hay texto extraíble. La confianza media es una puntuación interna, no una probabilidad de autenticidad. Las cifras se comparan como secuencias de caracteres numéricos. No se interpretan formatos monetarios, valores legales o separadores de miles.
- La comparación textual usa UTF-8 hasta 8 MiB por archivo de texto. Si hay más de 150.000 caracteres combinados o se supera el presupuesto del algoritmo de diferencias, se muestran fragmentos de hasta 30.000 caracteres por entrada. Los indicadores de cambio se calculan con el texto extraído completo.
- Metadatos PDF disponibles según documento, como autor, título, productor, modificación, versión y presencia de formularios. No hay inventario exhaustivo de adjuntos, fuentes, capas ni historial de objetos. La comparación de imágenes describe resolución y formato, sin análisis EXIF completo.
- Un proceso sin progreso durante dos minutos puede interrumpirse. El mapa es una visualización, no evidencia determinista de manipulación. El resultado reproducible exige conservar ambos archivos originales, versión de SELLO y entorno de renderizado.
