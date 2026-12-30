# Inventario firmado de un envío · 1.6.1

Una firma por archivo demuestra que ese archivo no cambió, pero no revela que otro se omitió. El inventario cubre el conjunto completo.

## Emisor

1. En Proteger selecciona los archivos y marca Añadir inventario firmado del conjunto. La referencia es opcional y sirve para distinguir envíos, por ejemplo un folio.
2. Firma y descarga el ZIP. Contiene una evidencia por archivo, SELLO-inventario.json y SELLO-inventario.json.sello.jws. Si algún archivo falla o se cancela el lote, no se genera inventario.
3. Entrega los originales y el contenido del ZIP. Comunica por otra vía tu huella pública, la referencia y que el envío lleva inventario.

## Receptor

Descomprime el ZIP. En Verificar elige el perfil del emisor, selecciona el inventario, su firma y todos los archivos recibidos, e indica la huella. Las evidencias individuales son opcionales. Primero se comprueba la firma del inventario. Si no es válida o la huella no corresponde, no se evalúa el resto.

| Resultado | Significado |
|---|---|
| Incluido en el inventario | Nombre, longitud y SHA-256 coinciden. |
| Distinto del inventario | Mismo nombre y contenido diferente. |
| Incluido con otro nombre | El contenido figura con otro nombre. |
| No figura en el inventario | Archivo ajeno al envío firmado. |
| Falta | El inventario lo declara y no se recibió. |

El conjunto solo se considera completo sin ninguna diferencia y sin firmas individuales inválidas o de otra clave.

## Formato sello.inventory.v1

JSON UTF-8 sin espacios con las claves format, ref y files en ese orden. Cada archivo tiene name, size y sha256 en Base64URL, en ese orden. El emisor ordena por nombre. Se rechaza cualquier otra serialización, nombres repetidos sin distinguir mayúsculas ni forma Unicode, rutas y más de 30.000 entradas. La firma es SELLO JWS v1 sin cambios, y hay dos implementaciones independientes, la web y la nativa. Los vectores públicos están en motor/vectors/inventario, firmados con claves descartadas.

## Revisión con la versión nativa

    sello inventario ALG CARPETA [HUELLA]

Revisa los archivos situados directamente en la carpeta junto al inventario y su firma. Una subcarpeta, un enlace u otro objeto no regular cuenta como sin evaluar e impide declarar completo el conjunto. La salida JSON incluye nombres.

| Salida | Significado |
|---|---|
| 0 | Conjunto completo y huella confirmada. |
| 1 | Error de lectura, falta el inventario o su firma, o formato no admitido. |
| 2 | Conjunto completo con clave sin confirmar, o huella distinta de la indicada y conjunto sin evaluar. |
| 3 | Conjunto con diferencias, o inventario alterado y conjunto sin evaluar. |
| 4 | Firma del inventario inválida. |

## Límites

Los nombres y la referencia quedan en claro. El inventario no acredita fecha ni identidad. Si alguien retira el inventario y su firma, la aplicación no puede saber que existían, y un inventario anterior del mismo emisor sigue siendo válido. Por eso conviene confirmar la referencia por otra vía. Las carpetas se tratan como una lista plana de nombres. Los informes PDF y JSON omiten nombres y referencia.
