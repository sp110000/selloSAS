# Transición poscuántica · directriz permanente del 28-12-2026

Aplicación desde el primer diseño del motor. Subsiste el alcance aprobado de 0.0. Esta fase documenta contratos y prototipos. No se ha incorporado ninguna biblioteca a un producto.

| Estándar publicado por NIST | Alcance y decisión de integración |
|---|---|
| [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) | ML-KEM establece un secreto compartido. Reservar para intercambio seguro posterior mediante protocolos establecidos. No firma ni autentica por sí solo. |
| [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) | ML-DSA para evidencias separadas. Evaluar primero ML-DSA-65. La elección del conjunto de parámetros queda sujeta a política, interoperabilidad y medidas. |
| [FIPS 205](https://csrc.nist.gov/pubs/fips/205/final) | SLH-DSA, alternativa sin estado basada en hash para requisitos específicos. Medir tamaño de firma, latencia y soporte antes de habilitar. |

Revisar erratas de NIST, perfil y versión antes de fijar dependencia y al actualizar. Hash para integridad, firma para vincular clave y mensaje, cifrado para confidencialidad, KEM para acuerdo de material secreto, identidad por anclaje verificable y fecha por autoridad independiente. Ninguna de estas propiedades implica automáticamente las demás.

## Evaluación de proveedores gratuitos

- **Candidato principal para producción nativa condicionada**: [OpenSSL 3.5 LTS](https://openssl-library.org/post/2025-04-08-openssl-35-final-release/) incluye los tres estándares, con mantenimiento anunciado hasta el 8 de abril de 2030. [Apache 2.0](https://github.com/openssl/openssl/blob/master/LICENSE.txt). Evaluar la revisión parcheada con soporte en el momento de compilar. Usar EVP a través de un adaptador Rust pequeño, revisar ABI, errores y propiedad de memoria. [Documentación ML-DSA](https://docs.openssl.org/3.5/man7/EVP_SIGNATURE-ML-DSA/). Una primitiva disponible no acredita un contenedor, proveedor validado ni firma compuesta.
- **Solo laboratorio**: [liboqs y ecosistema Open Quantum Safe](https://openquantumsafe.org/liboqs/api/doxygen/security-policy.html). La política del proyecto limita liboqs a investigación y prototipado. Revisar MIT y licencias por implementación antes de redistribuir pruebas. Excluir del artefacto de producción.
- **Rust y WASM**: Rust orquesta y aplica política. Para web exigir biblioteca mantenida compatible con el destino y vectores idénticos. No trasladar FFI nativa al navegador ni admitir una API experimental por defecto. Flutter/Dart presentan resultados. DSS y pyHanko permanecen candidatos de PDF sujetos a prueba por versión.

Pendiente verificar auditorías independientes aplicables a cada versión, binarios Intel, Windows y Linux, uso de memoria, tamaños, tiempo y claves del sistema. Bloquear distribución sin evaluación de riesgo residual, mantenimiento activo, inventario de dependencias, revisión de seguridad e interoperabilidad reproducible. Cumplir un algoritmo FIPS no concede validación FIPS 140 de un módulo ni acreditación a SELLO.

Objetivo de $0 COP por licencia de biblioteca, API obligatoria, servidor, cómputo externo e infraestructura mensual del núcleo. Operación en hardware convencional sin blockchain. Separar costos de certificados reconocidos, TSA, HSM, auditorías, certificaciones, infraestructura empresarial, soporte y mantenimiento. No se ha contratado nada.

## D003 · revisión

Reconsultados FIPS 203/204/205 y RFC 9881/9882/10073/10082. Registrar dependencias criptográficas, usos, parámetros, vigencia, proveedor, responsable y retiro siguiendo las [consideraciones NIST de agilidad](https://csrc.nist.gov/News/2025/considerations-for-achieving-crypto-agility). Sin cambio de perfil ni proveedor aprobado.

## Actualización del 28-12-2026 · beta

ML-DSA-65 activo en ambos clientes. SLH-DSA-SHA2-128s probado fuera del producto. El proveedor OpenSSL 3.5.10 ensayado no anunció Composite ML-DSA. Mantener bloqueado el híbrido. ML-KEM se reserva para intercambio.
