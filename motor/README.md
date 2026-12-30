# SELLO · núcleo nativo 1.0.0-beta.1

Biblioteca Rust y CLI de laboratorio. Verificación local sin acceso al almacén privado. La rama 0.1 del diseño queda intacta y no está conectada. No usar todavía con documentación sensible o para declaraciones oficiales.

## Compilación y verificación de ejemplo

Desde motor/ con Rust 1.101, compilador C, pkg-config y OpenSSL 3.5 con cabeceras. Se probó Linux x86-64 en Debian 13 con OpenSSL 3.5.10. La primera preparación de dependencias necesita caché, un medio previamente abastecido o acceso al registro. El ejecutable usa la biblioteca OpenSSL del sistema. No es un instalador autónomo.

```sh
cargo fetch --locked
cargo build --offline --locked --release
cargo test --offline --locked
target/release/sello verificar ML-DSA-65 vectors/ejemplo.txt vectors/ML-DSA-65.jws 3cP5K9x9kWtWZrV6WUGebnmOCyG3eUeCshj_2lVBudU
target/release/sello verificar Ed25519 vectors/ejemplo.txt vectors/Ed25519.jws 65UWnO-RArMCey0269HoSxkjBGKTcneO62OXueQStww
```

Las huellas incluidas sirven solo para reproducir pruebas. Para confiar en un emisor, obtener y confirmar su huella completa por un canal independiente. No copiar la huella de la misma evidencia que se intenta validar.

## Uso

- crear ALG devuelve clave pública, huella y tipo de almacén. Registrar la huella para poder recuperar la clave.
- firmar ALG HUELLA ARCHIVO EVIDENCIA crea un acompañante nuevo sin sustituir el original. Conservar ambos archivos. Se excluyen rutas y nombre de la cobertura.
- verificar ALG ARCHIVO EVIDENCIA [HUELLA] requiere una política elegida fuera del archivo. Un valor incorrecto de huella no confirma la clave.
- inventario ALG CARPETA [HUELLA] comprueba un envío completo con su inventario firmado. Ver [INVENTORY.md](../INVENTORY.md).
- aprobacion ALG_AUT HUELLA_AUT REVISION_MINIMA REGLA FIRMA DOCUMENTO CARPETA evalúa las decisiones .sello-acto de una carpeta. Ver [GOVERNMENT.md](../GOVERNMENT.md).
- api atiende peticiones JSON por entrada y salida estándar. Ver [LOCAL_API.md](../LOCAL_API.md).
- retirar HUELLA borra localmente la clave privada y puede ser irreversible. No revoca copias, firmas históricas ni la confianza de terceros.
- ALG admite únicamente Ed25519 o ML-DSA-65. Un modo desconocido, incluido el híbrido, se rechaza.

| Salida de verificación | Significado |
|---|---|
| 0 | Firma válida, bytes coincidentes y huella indicada coincidente. Sin acreditación de identidad. |
| 1 | Error de lectura, evidencia ausente o malformada, algoritmo fuera de política, versión o proveedor no admitido. No aceptar. |
| 2 | Firma y contenido coinciden, clave sin confirmar. |
| 3 | Evidencia firmada válida y documento distinto. Puede ser un par equivocado. |
| 4 | Firma inválida, integridad indeterminada. |

No inferir fecha cierta, vigencia, identidad legal, revocación ni veracidad. verificar no detecta la eliminación completa de un par ni autentica una carpeta. Para eso usa inventario.

## Claves

La compilación predeterminada usa keyring 3.6.3 con Secret Service en Linux, Keychain en macOS y Credential Manager en Windows. Solo se compiló Linux. En Linux se exige un bus de sesión Unix. Con un almacén no disponible fallan el alta y la firma. Comprobar el cifrado y bloqueo efectivos del almacén antes de cualquier piloto. El código conserva identificadores por huella, sin catálogo de identidades. Las semillas de 32 bytes se generan con OpenSSL. Se limpian búferes administrados con zeroize, sin garantía de borrado de todas las copias internas, memoria intercambiada o fallos del SO.

Para laboratorio Linux, la compilación explícita session-only usa el llavero de sesión del kernel, no guarda claves en disco, exige posesión del llavero y configura caducidad de una hora. Otros procesos de la misma sesión podrían acceder a claves. Usar una sesión de prueba privada compartida por los procesos, por ejemplo una shell iniciada con keyctl session - del paquete keyutils. Las pruebas crean su propio llavero aislado. Si cada proceso recibe uno diferente, el alta no servirá para firmar desde otro proceso. Nunca se selecciona este modo como sustitución automática.

## Perfil de evidencia preliminar

JWS compacto UTF-8 sin salto final, tres campos base64url sin relleno. Cabecera protegida con orden alg, typ y jwk. typ vale sello+jws. JWK de Ed25519 en orden crv,kty,x. Para ML-DSA-65 se usa alg,kty,pub según [RFC 9964](https://www.rfc-editor.org/rfc/rfc9964). Huellas SHA-256 conforme a los miembros requeridos de cada JWK. Manifiesto compacto en orden v (número 1), purpose (sello.document), bytes (cadena decimal), sha256 (base64url). Formato estricto que excluye claves privadas, campos desconocidos, duplicados y serializaciones alternativas. Se verifican exactamente los bytes recibidos. El perfil de manifiesto es de SELLO, no constituye PAdES, CMS ni una firma integrada en PDF.

Lectura secuencial de 1 MiB, comprobación de metadatos, rechazo de enlace final, evidencia v1 limitada a 16 KiB y publicación temporal sin sobrescritura. Usar directorios de confianza. No defiende frente a un administrador hostil, rutas padre sustituidas ni cambios posteriores a la lectura. La salida debe volver a verificarse al recibirla.

## Pruebas locales reproducibles

Ejecutar las siguientes instrucciones desde motor/. Se requieren Linux x86-64, Python 3, libseccomp, Node.js 24 y caché preparada para npm. La instalación de dependencias de prueba es independiente del motor.

```sh
(cd tests && npm ci --ignore-scripts --no-fund --no-audit)
cargo build --offline --locked --release --features session-only
python3 tests/accept.py target/release/sello --session
python3 tests/large.py target/release/sello
```

No ejecutar Python con optimizaciones que deshabiliten assert. La prueba activa un filtro seccomp heredado que bloquea socket, connect, sendto, sendmsg e io_uring_setup. No constituye una auditoría completa de todas las comunicaciones ni prueba del instalador. El corpus se genera en directorio temporal. Las pruebas no incluyen credenciales reales.

Los vectores públicos de tests/acvp.json incluyen semillas de prueba y resúmenes de las claves públicas de [ACVP ML-DSA keyGen FIPS 204](https://github.com/usnistgov/ACVP-Server/blob/master/gen-val/json-files/ML-DSA-keyGen-FIPS204/internalProjection.json), casos 26–50. SHA-256 del JSON original d4f2771fcb883f8cb77503b6e10416b0e2d4f7c20f5cd4998fa387a3b8ac9c8c. También se usa [RFC 8032 §7.1](https://www.rfc-editor.org/rfc/rfc8032#section-7.1), prueba pública 1. Nunca usar esas semillas para producción. tests/vectors.py solo crea muestras en una carpeta vectors vacía. Las muestras publicadas son referencias de compatibilidad y no se vuelven a generar durante el ensayo normal.

## Beta 1 · bóveda portátil y directorio firmado

La firma normal del sistema conserva su comportamiento. Para equipos sin llavero disponible se añade una modalidad **explícita**, independiente de Secret Service, que usa el formato age con scrypt (log N 17). Solo se publica cifrado autenticado en un archivo nuevo. Se necesita una frase única de alta entropía, de al menos 16 caracteres, introducida en el terminal sin eco. Nunca pasarla por argumento. La pérdida de frase o archivo impide recuperar la clave. No se exportan claves anteriores desde el almacén del SO. No reutilizar una misma semilla para distintos algoritmos.

- boveda ALG NUEVO.age genera una clave nueva. Conservar su huella pública por un canal independiente.
- sellar ALG ARCHIVO.age HUELLA DOCUMENTO EVIDENCIA produce el mismo JWS de documento v1.
- autorizar ALG ADMIN.age HUELLA_ADMIN REGISTRO FIRMA usa una clave administrativa dedicada y propósito separado sello.policy.
- validar ALG DOCUMENTO EVIDENCIA ALG_ADMIN HUELLA_ADMIN AMBITO REVISION REGISTRO FIRMA comprueba el registro antes de resolver el firmante. Código 5 indica retirada explícita, 2 clave desconocida, 1 error de política o de procesamiento. No confundir el fichero de políticas con una CA.

Registro JSON v1 de hasta 1 MiB con scope (texto), revision (entero positivo), from y until (segundos Unix, fin exclusivo), v igual a 1 y keys (lista de objetos con alg, fp y active booleano). No duplicar huellas. Para rotar, crear otra clave, emitir la siguiente revisión con la anterior inactiva y la nueva activa y distribuir la revisión esperada independientemente. El llamante fija la revisión exacta y el anclaje, y debe conservarlos fuera del paquete. Se requiere reloj fiable. No hay reloj certificado ni contador antirretroceso protegido por hardware.

Ensayo Linux en versión release con Python, pexpect, libseccomp y terminal de prueba: python3 tests/persistence.py target/release/sello. Para la comprobación auxiliar de proveedor, usar cryptography 50.0.0, OpenSSL 3.5.10 y dependencias npm de tests. Ejecutar python3 tests/pqc.py RUTA_JSON con internalProjection.json del directorio ML-DSA-sigVer-FIPS204 de usnistgov/ACVP-Server (SHA-256 4854f7925098fab1a5d934ad9d18c7173588257fded326749977630d5fe9173a). La firma SLH es un ensayo aislado, no un perfil activado. El proveedor 3.5.10 probado no anuncia Composite ML-DSA y el modo híbrido sigue bloqueado.
