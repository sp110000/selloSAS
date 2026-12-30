# SEAL TESTING

Estudio 13–14. Ejecutar npm run build en web, compilar previamente motor en release y disponer de CHROMIUM, Playwright, pdfsig y dependencias de fixtures.py. Ejecutar python test_studio.py. SHOTS=1 registra vistas de escritorio. Revisar además check.py, recovery.py, concurrency.py, test_pdf.py, test_verifica.py, test_forensic.py y test_custody.py. Pendientes impresión real, corpus de SVG no confiable, tablet física, macOS Intel y recuperación automática.

## 1.6.0-beta.2 · 29 de diciembre de 2026

Ejecutar python web/test_position.py con Pillow y pdftoppm. El ensayo dibuja con ratón, deshace y rehace, guarda y recupera la capa PNG en Custodia y coteja el SVG rasterizado sobre un PDF sintético de 600 × 800 puntos. Poppler a 72 ppp localiza el borde con tolerancia inferior a 6 píxeles respecto de la esquina de la caja, incluido el margen interior. Se compara también el original byte por byte.

## Borradores de Estudio

Con Playwright y CHROMIUM configurado, ejecutar python web/test_drafts.py desde la raíz después de compilar. El ensayo usa una bóveda sintética en un contexto desechable, desconecta la red y abre tres pestañas a lo largo del flujo. Comprueba recuperación tras cerrar una pestaña, rechazo de edición obsoleta, separación al iniciar un proyecto, contraseña incorrecta y alteración de un byte de la copia cifrada. No simula pérdida de energía durante una escritura.

## Combinación CSV

Ejecutar python web/test_merge.py después de compilar con CHROMIUM, Playwright, dependencias de fixtures.py y pdftoppm. Chromium desconectado tras la carga. Pruebas de encabezados duplicados, campo vacío, bloqueo del envío directo sin resolver, BOM, comillas dobles, separadores dentro de comillas, previsualización, dos PDF con renderizados diferentes, SHA-256, preservación del original, transferencia al motor y dos verificaciones por perfil. El PDF base y las claves se generan durante la prueba.
