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

JSON UTF-8 sin espacios con las claves format, ref y files en ese orden. Cada archivo tiene name, size y sha256 en Base64URL, en ese orden. El emisor ordena por nombre. Se rechaza cualquier otra serialización, nombres repetidos sin distinguir mayúsculas ni forma Unicode, rutas y más de 30.000 entradas. La firma es SELLO JWS v1 sin cambios, por lo que la versión nativa también puede verificar la firma del inventario. La versión nativa todavía no compara el conjunto.

## Límites

Los nombres y la referencia quedan en claro. El inventario no acredita fecha ni identidad. Si alguien retira el inventario y su firma, la aplicación no puede saber que existían, y un inventario anterior del mismo emisor sigue siendo válido. Por eso conviene confirmar la referencia por otra vía. Las carpetas se tratan como una lista plana de nombres. Los informes PDF y JSON omiten nombres y referencia.
