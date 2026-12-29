# Claves y credenciales

Generar claves localmente con proveedor mantenido y fuente segura del sistema. Separar persona, institución, propósito, perfil y versión. Registrar clave pública, identificador, titular declarado, autoridad, estado, fechas y motivo del cambio. Ningún secreto en registros, repositorio, interfaz o informe.

Preferir proveedores no exportables. Comprobar capacidades de Keychain, DPAPI de usuario, Secret Service o PKCS#11 para la operación exacta. Proteger un secreto cifrado en reposo no equivale a ejecutarlo dentro de hardware. Sin soporte ni política de almacenamiento aprobada, denegar creación y firma. Para compuestas gestionar el conjunto según estándar y retirar el conjunto si se compromete un componente.

Importar certificados públicos con validación de estructura y uso, sin confiar automáticamente. PKCS#12 solo por canal local controlado, sin volcar secretos y con restricciones de importación del proveedor. Confirmar huella completa por canal independiente. Rotar antes del vencimiento, conservar verificadores públicos y registrar pérdida, exposición y retirada. Sin exportación privada en MVP. La recuperación de identidad autoriza una clave nueva.

## Alfa 1.0

Secret Service, Keychain y Credential Manager seleccionados por destino. Ensayo positivo solo del backend session-only Linux. Una retirada local no comunica revocación externa. Ver límites y semilla de prueba en [guía](motor/README.md).

## Actualización del 28-12-2026 · beta

CLI con bóveda age scrypt log N 17 y frase por terminal. Web con semilla cifrada por JWE PBES2-HS512+A256KW, 600000 iteraciones y A256GCM. Rotar en navegador elimina la clave privada previa local. Las firmas existentes siguen siendo verificables. No hay sincronización de retiradas ni recuperación de frases.

## Versión 1.1.1 · 28 de diciembre de 2026

Copia .sello-key versión sello.key.v1. El token JWE se conserva cifrado con su frase original. Al restaurar se exige el algoritmo, huella independiente y descifrado correcto, y se deriva la identidad para cotejarla antes de guardar. La retirada no anula respaldos externos. Ver web/README.md.

## 1.2.0 · 29 de diciembre de 2026

PKCS#12 protegido de un solo uso. Se vacía el selector y el campo de contraseña, se limpia la copia de bytes del contenedor en el worker y se termina ese worker. No se guarda el PFX en el almacén de claves web. No se garantiza borrado de todas las copias internas. No exportar llaves sujetas a restricciones institucionales.

## 1.5.0 · 29 de diciembre de 2026

La bóveda utiliza claves distintas de las de firma documental. JWE con PBES2-HS512+A256KW, 600 000 iteraciones y A256GCM protege el secreto AES y la clave privada Ed25519. La sesión importa claves operativas no extraíbles. Durante la generación y apertura existe material de clave temporal en memoria. No hay depósito central, recuperación ni rotación automática. Conservar la frase por separado.
