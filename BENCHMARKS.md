# Registro experimental

| Fuente | Entorno y alcance | Resultado | Límite |
|---|---|---|---|
| Antecedente comunicado · D003 §16 | OpenSSL 3.5.10 y Python cryptography 50.0.0, PDF y PNG, ML-DSA-65 | Se comunicaron alta local, firma separada, validación cruzada, rechazo de cambios y CMS. Firma 3.309 bytes, CMS 9.213 bytes | Sin réplica, binarios ni trazas aquí. Dos interfaces pueden compartir proveedor. |
| SELLO 0.1.1 | Chromium 133.0.6943.0, Playwright offline, dos temas y dos anchos | 52 combinaciones sin error JS, solicitudes HTTP detectadas ni desbordamiento horizontal | Solo diseño. |
| Motor y plataformas | [Protocolo](PERFORMANCE.md) | Sin ejecutar | Ninguna cifra de rendimiento certificada. |

Reproducir el antecedente en 1.0 con entradas sintéticas, versiones fijadas y segundo proveedor distinto cuando sea posible. Registrar hashes, salida y limitaciones. No exigir tamaño CMS idéntico con certificados diferentes.
