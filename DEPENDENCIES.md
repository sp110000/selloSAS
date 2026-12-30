# Evaluación preliminar · 0.1.1

No hay dependencias de motor instaladas. Para todas las candidatas, salvo rama de evaluación indicada, versión exacta, estado de mantenimiento al congelar, auditoría, plataformas compatibles, tamaño del instalador, consumo y licencias transitivas siguen sin validar. No aprobar distribución con esos campos pendientes.

| Componente | Uso y licencia preliminar | Decisión y alternativa |
|---|---|---|
| Flutter/Dart, Rust, SQLite | Interfaz, motor y diario. BSD, MIT/Apache y dominio público respectivamente | Objetivo escritorio x86-64 y ARM64. Comparar con Tauri. Sin servidor de base de datos. |
| OpenSSL 3.5 LTS | EVP nativo, Apache 2.0 | Candidato parcheado, comprobar empaquetado por SO. liboqs solo laboratorio. WASM requiere proveedor compatible aparte. |
| [PDFBox](https://pdfbox.apache.org/) y DSS | PDF Java y validación avanzada, Apache 2.0 y LGPL 2.1 | Proceso opcional aislado. Medir JVM, licencias y actualizaciones frente a PDFium y pyHanko antes de distribuir. |
| OpenCV y Tesseract | Alineación y OCR CPU, Apache 2.0 en ramas actuales | Primera opción en 1.4 con idioma local. Separar procesamiento del firmante. |
| [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) | OCR alternativo, Apache 2.0 | Evaluar mejora por documento frente a tamaño y latencia del runtime. |
| [ONNX Runtime](https://github.com/microsoft/onnxruntime) | Inferencia local, MIT | Opcional CPU. Comprobar operadores, memoria y licencia de cada modelo. |
| [llama.cpp](https://github.com/ggml-org/llama.cpp) | Asistencia de informes, MIT | Diferir, evitar en equipos sin memoria suficiente. Mantener informes deterministas sin modelo. |

Ficha obligatoria por artefacto: nombre, función, versión y hash, licencia y autorización comercial, mantenedor y último parche, auditorías, destino y ABI, bytes comprimidos e instalados, RAM máxima y requisitos CPU, alternativa, motivo y responsable. Emitir SBOM y CBOM asociados a cada entrega.

## 1.0.0-alpha.1

Rust con [dependencias fijadas](motor/Cargo.lock), OpenSSL de sistema 3.5.10 vía openssl 0.10.83, keyring 3.6.3, serde, base64, tempfile, zeroize y libc. D-Bus compilado en Linux. [Node de prueba](motor/tests/package-lock.json) queda fuera del núcleo. No se han contratado servicios. Revisar licencias transitivas, parches, SBOM y CBOM antes de distribución.

## 1.2.0 · 29 de diciembre de 2026

Cliente PDF con @libpdf/core 0.5.4 (MIT), pkijs 3.4.3 y asn1js 3.1.0 (BSD-3-Clause). Versiones transitivas en web/package-lock.json y avisos incorporados en Ajustes. npm audit del cliente sin alertas conocidas en la ejecución local. pyHanko y Poppler se usan para pruebas, no se distribuyen en el HTML. Revisar avisos y licencias antes de distribución comercial.

## 1.3.0 · 29 de diciembre de 2026

Se fijan qrcode-generator 2.0.4 y jsqr 1.4.0. Licencias y atribuciones incluidas en Ajustes. npm audit --omit=dev informó cero vulnerabilidades conocidas en la ejecución local. Esto no sustituye una auditoría independiente.

## 1.4.0 · 29 de diciembre de 2026

PDF.js pdfjs-dist 6.5.438, tesseract.js-core 6.1.2, @tesseract.js-data/spa 1.0.0 con 4.0.0_best_int y diff 10.0.1. Versiones fijadas en web/package-lock.json. Incluidos avisos locales. npm audit --omit=dev sin alertas conocidas al ejecutar el ensayo. Auditar procedencia de los datos y obligaciones de redistribución antes de venta.

## 1.6.0-beta.1 · Estudio · 2026-12-29

Se reutilizan qrcode-generator, jsQR y @libpdf/core fijados en web/package-lock.json. Sin CDN. No se modificaron los proveedores criptográficos.

## Motor · inventario

unicode-normalization 0.1.26 y tinyvec 1.13.3, incorporadas para comparar nombres en forma NFC entre plataformas. Licencias (MIT o Apache-2.0) y Unicode-3.0 la primera, y Zlib, Apache-2.0 o MIT la segunda. Incluir sus avisos al distribuir el ejecutable.
