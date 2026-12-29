# Dependencias y distribución comercial

Preselección documental. No se instaló ni auditó ningún binario. Confirmar el archivo LICENSE exacto por versión, plataforma y dependencia transitiva antes de adoptar.

| Candidato | Régimen inicial | Decisión y coste |
|---|---|---|
| [Flutter](https://github.com/flutter/flutter/blob/master/LICENSE) y [Dart](https://github.com/dart-lang/sdk/blob/main/LICENSE) | BSD permisiva, comprobar componentes | Conservar avisos de motor, fuentes y plugins. Validar tamaño y compatibilidad Intel. |
| [Rust](https://github.com/rust-lang/rust) y [RustCrypto sha2](https://github.com/RustCrypto/hashes/blob/master/sha2/Cargo.toml) | MIT o Apache 2.0 según componente | Candidatos para núcleo. Conservar licencias y NOTICE aplicables. |
| [ed25519-dalek](https://docs.rs/crate/ed25519-dalek/latest) | BSD-3-Clause, verificar versión fijada | Solo si proveedor permite clave software. Falta elegir biblioteca JOSE con soporte RFC 9864. No implementar primitivas propias. |
| [SQLite](https://sqlite.org/copyright.html) | Dominio público del núcleo | Diario opcional. Extensiones y cifrado requieren análisis separado. |
| [DSS](https://interoperable-europe.ec.europa.eu/eu-oss-catalogue/solutions/dss) | LGPL 2.1 | Evaluar como proceso Java opcional, documentar fuente, modificaciones y posibilidad de sustitución. Revisar también JVM y transitivas. |
| [pyHanko](https://pypi.org/project/pyHanko/) | MIT | Alternativa PAdES o comprobador externo. Empaquetado Python y dependencias adicionales. |
| [SignServer CE](https://github.com/Keyfactor/signserver-ce/blob/main/LICENSE) | Familia LGPL, confirmar edición | Evaluar en despliegue institucional. Separar condiciones Enterprise y operación de servidor. |
| [OpenCV](https://opencv.org/license/) y [Tesseract](https://github.com/tesseract-ocr/tesseract/blob/main/README.md) | Apache 2.0 para OpenCV desde 4.5 y Tesseract actual | Diferir a 1.4. Revisar por separado modelos, códecs y datos de idioma. |

Para rasterizar evaluar [PDFium](https://pdfium.googlesource.com/pdfium/+/refs/heads/main/LICENSE) con sus avisos transitivos y proceso aislado. Excluir dependencias AGPL de distribución cerrada hasta resolver obligaciones o licencia comercial. Separar procesos no exime por sí mismo de obligaciones.

Cada entrega debe incluir versiones bloqueadas, origen, hashes de paquetes, inventario SPDX o CycloneDX, avisos, revisión de vulnerabilidades, responsable y fecha de actualización. Repositorio público no implica autorización general de reutilización. Pendiente decidir licencia propia del verificador, derechos de contribución y ubicación del código comercial antes de iniciar 1.0.

## Evaluación poscuántica

Véase [evaluación de proveedores](POST_QUANTUM.md). OpenSSL 3.5 LTS es candidato sujeto a evaluación, liboqs queda en laboratorio. No se han agregado dependencias de producto.
