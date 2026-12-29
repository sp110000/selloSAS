# Contratos de agilidad criptográfica

1. La interfaz solicita una intención de firma y recibe capacidades. No aporta identificadores libres de algoritmo. El motor consulta una política local autenticada y versionada.
2. Un registro local cerrado relaciona propósito, identificador estándar exacto (OID o identificador JOSE), conjunto de parámetros, variante, formato y versión, proveedor compatible y estado de uso. Separar emitir, verificar histórico y renovar. Rechazar parámetros ambiguos, duplicados y combinaciones no admitidas.
3. Un adaptador de evidencia produce o interpreta los bytes protegidos según su estándar. El adaptador de claves devuelve identificadores opacos. El proveedor criptográfico implementa operaciones mediante bibliotecas. Un evaluador de confianza independiente consume anclajes, fecha y evidencia de estado. Registrar resultados por componente y por política.
4. Para binarios grandes leer incrementalmente y firmar el manifiesto del contenido por el mecanismo publicado. No sustituir unilateralmente mensaje por prehash, ni confundir una variante de algoritmo con otra. Incluir propósito, versión y perfil en datos protegidos y contrastar con política mínima local.
5. Actualizaciones firmadas, pruebas de lectura histórica y activación explícita. Prohibir proveedores descargados por indicación del archivo. Un proveedor ausente produce estado no evaluable. Conservar lectores antiguos aislados y corpus de regresión.

Ruta de integración: verificar capacidades → seleccionar perfil autorizado → confirmar intención → producir evidencia temporal en disco → autoverificar → publicar sin reemplazar el original. La validación independiente reconstruye la política exigible sin confiar en etiquetas de la UI.
