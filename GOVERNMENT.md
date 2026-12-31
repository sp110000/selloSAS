# Gobierno · aprobaciones sin servidor

Primera entrega de la fase 2.0, desde la web 1.7.0. Permite exigir decisiones firmadas de varias personas con roles separados sobre un documento exacto. Piloto con documentos de prueba.

## Recorrido

1. Cada responsable crea su clave en Identidad y entrega su huella. La autoridad la confirma por otra vía.
2. La autoridad prepara la regla en Gobierno, con dependencia, revisión, vencimiento opcional, responsables, roles y número de decisiones por rol. Desde 1.7.2 la firma allí mismo y obtiene un solo archivo .sello-regla, ya cargado en su navegador. Si su clave está en otro equipo, descarga SELLO-regla.json y lo firma en Proteger.
3. Cada responsable carga la regla firmada con la huella de la autoridad, lee el documento y firma su decisión. Obtiene un archivo .sello-acto.
4. Quien comprueba carga la misma regla, el documento y todas las decisiones. No necesita clave.

## Reglas de evaluación

- Una persona tiene una sola clave y un solo rol. Repetir una decisión no suma.
- Un rechazo válido de cualquier responsable prevalece, también sobre una aprobación de la misma persona. Para reconsiderar se emite otra revisión de la regla o del documento.
- Cada decisión queda ligada a la huella y tamaño del documento y a la huella de la regla. Cambiar la revisión exige decidir de nuevo.
- El navegador recuerda la última revisión por autoridad y dependencia. Rechaza las anteriores y dos reglas distintas con el mismo número.
- Una regla vencida no admite nuevas firmas en la aplicación. Al comprobar se señala el vencimiento, que depende del reloj local.
- Una clave retirada en el directorio de emisores deja de contar en ese navegador.

## Formatos

JSON canónico en UTF-8, sin espacios, con el orden de campos indicado. Se rechaza cualquier otra forma.

- sello.rule.v1 · format, scope, revision, until, roles [name, need], members [name, role, alg, fp]. Firmada como SELLO JWS v1.
- sello.rule.file.v1 · format, rule, jws. rule es el texto exacto firmado. Extensión .sello-regla. No aporta confianza por sí mismo.
- sello.act.v1 · format, rule, document [size, sha256], member, role, decision, note, at. rule es el SHA-256 base64url de los bytes de la regla.
- sello.act.file.v1 · format, act, jws. act es el texto exacto firmado y jws su evidencia.

## Límites

La hora y el orden de las decisiones son declarados. El resultado solo refleja las decisiones entregadas. Quien las reúne puede omitir un rechazo, por lo que conviene que cada responsable envíe su decisión directamente a quien comprueba. La regla y las decisiones no van cifradas y contienen nombres y observaciones. Una regla firmada en Proteger no entra en el registro de la autoridad hasta que la carga en Gobierno, por lo que la aplicación no puede avisar de una revisión repetida. El registro de revisiones está en localStorage y se pierde al borrar los datos del navegador. No acredita identidad legal, cargo ni firma institucional cualificada. La separación se comprueba por nombre y huella, por lo que la autoridad debe confirmar que cada huella pertenece a una persona distinta.

## Comprobación automatizada

    sello aprobacion ALG_AUT HUELLA_AUT REVISION_MINIMA REGLA FIRMA DOCUMENTO CARPETA

El motor nativo evalúa la misma regla y los .sello-acto de una carpeta, y devuelve JSON. Código 0 aprobado con regla vigente, 2 faltan decisiones o regla vencida, 3 rechazado y 1 error, regla no auténtica o revisión anterior a la mínima. Con un archivo .sello-regla, FIRMA es un guion. El motor no recuerda revisiones, por lo que la mínima es obligatoria. No consulta el directorio de emisores del navegador. Vectores públicos en motor/vectors/aprobacion.

## Auditoría periódica · 1.7.1

Conserva el expediente en Custodia, que registra cada operación en una secuencia encadenada y firmada. El auditor guarda por su cuenta el control mostrado en cada auditoría. En la siguiente usa ese control con el registro nuevo. SELLO confirma que el historial de entonces sigue intacto y cuántos eventos se añadieron, o avisa si el control no aparece. [Custodia](CUSTODY.md).

La [API local](LOCAL_API.md) ofrece la misma comprobación a otros programas.

Pendientes de la fase: directorios corporativos, PKI y HSM.
