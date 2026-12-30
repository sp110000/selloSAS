# Registro experimental

| Fuente | Entorno y alcance | Resultado | Límite |
|---|---|---|---|
| Antecedente comunicado · D003 §16 | OpenSSL 3.5.10 y Python cryptography 50.0.0, PDF y PNG, ML-DSA-65 | Se comunicaron alta local, firma separada, validación cruzada, rechazo de cambios y CMS. Firma 3.309 bytes, CMS 9.213 bytes | Sin réplica, binarios ni trazas aquí. Dos interfaces pueden compartir proveedor. |
| SELLO 0.1.1 | Chromium 133.0.6943.0, Playwright offline, dos temas y dos anchos | 52 combinaciones sin error JS, solicitudes HTTP detectadas ni desbordamiento horizontal | Solo diseño. |
| Motor y plataformas | [Protocolo](PERFORMANCE.md) | Sin ejecutar | Ninguna cifra de rendimiento certificada. |

Reproducir el antecedente en 1.0 con entradas sintéticas, versiones fijadas y segundo proveedor distinto cuando sea posible. Registrar hashes, salida y limitaciones. No exigir tamaño CMS idéntico con certificados diferentes.

## 1.0.0-alpha.1 · 28 de diciembre de 2026

Linux Debian 13 x86-64, CPU virtualizada reportada Intel Xeon Platinum 8573C. Rust 1.101.0, OpenSSL 3.5.10, Node 24.24.0. Datos sintéticos. [Pasos y advertencias](motor/README.md).

- Cargo test sin red y bloqueo de versiones: 3 pruebas pasaron. RFC 8032, 25 casos ACVP keyGen de ML-DSA-65 y dos evidencias públicas v1 con y sin huella. Clippy con advertencias denegadas pasó en ambas configuraciones.
- 115 invocaciones de CLI completadas con los códigos esperados en session-only y filtro seccomp, incluidos rechazos. Archivos de 0 bytes, PDF de 346 bytes, PNG de un píxel y binario de 2.100.001 bytes. Conservación de original y fecha de modificación, cambio de un byte y de un píxel, firma inválida, clave desconocida, algoritmo incorrecto, evidencia malformada, enlace final, colisión de destino y retirada local.
- PDF de 346 bytes: Ed25519 firma 64 bytes y JWS 388. ML-DSA-65 firma 3.309 bytes y JWS 8.135. jose 6.3.1 verificó ambos JWS y huellas. Noble curves 2.5.2 y post-quantum 0.8.1 verificaron y emitieron en sentido inverso con claves desechables. No se probó CMS ni PAdES.
- Una pasada sobre archivo disperso de 10.737.418.240 bytes, ML-DSA-65, evidencia 8.145 bytes, firma 12,52 s y verificación 12,61 s. El máximo de procesos hijos observado fue 12.800 KiB, no es una medición aislada del motor en reposo. Sin lotes de 10.000, percentiles ni disco físico de referencia. No extrapolar al Mac.
- El entorno denegó abrir el socket de D-Bus. Alta persistente sin bus rechazada. Verificación sin bus satisfactoria. Un primer ensayo con llaveros separados no recuperó las claves. La batería Linux usa explícitamente un llavero de sesión común temporal con caducidad. Sin prueba positiva de persistencia, instalador ni red física aislada.


## Beta · 28-12-2026

Persistencia positiva con bóveda age en Linux, sin probar aún el servicio de secretos del escritorio. OpenSSL aprobó 15 verificaciones ACVP ML-DSA-65 externas puras. Noble en Node aprobó 30 casos de generación y 15 de verificación de la misma modalidad en web/acvp.mjs. Ensayo SLH-DSA-SHA2-128s de 7856 bytes con dos proveedores, sin habilitarlo en la interfaz. Estas comprobaciones no constituyen certificación. La cancelación web se probó con un archivo lógico de 256 MiB. SHA-256 de dist/index.html de esta entrega d500ed4f232f43564b57a1b65ecb6de3d5c425998f096520382ef25efbf06a93.

## 1.1.1 · Lotes sintéticos en Chromium y Linux x86-64

Ejecutar python web/batch.py con Playwright y CHROMIUM apuntando al navegador. Una pasada por perfil con 10.000 archivos pequeños distintos creados en memoria, sin red en el contexto del navegador. Cronómetro desde pulsar Firmar hasta ver el botón de descarga. Incluye desbloqueo, lectura, firma y autocomprobación. Excluye generación y descarga del ZIP.

| Perfil | Archivos | Tiempo de lote | ZIP en bytes |
|---|---:|---:|---:|
| Ed25519 | 10.000 | 85,78 s | 5.116.802 |
| ML-DSA-65 | 10.000 | 160,15 s | 82.586.802 |

Ambos informes contienen 10.000 registros firmados, cada uno con la huella de clave esperada y un resumen de archivo distinto. Los ZIP pasaron CRC e inventario completo. No se hizo verificación independiente individual de estas 20.000 evidencias. No equivale a un ensayo con expedientes reales, disco físico, carga multiusuario, percentiles o rendimiento garantizado. El ZIP se construye en memoria.

## Inventario firmado · 1.6.1

Una sola medición en contenedor Linux de 4 núcleos, 3.000 archivos de texto pequeños y Ed25519. Firma con inventario 9,4 s. Revisión web con un archivo omitido 3,9 s, detectado como 2.999 de 3.000. Revisión nativa del conjunto completo con todas las evidencias 0,56 s. No representa el equipo del usuario ni archivos grandes.
