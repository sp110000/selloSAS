# Emisores de confianza · 1.6.2

Permite aprobar una sola vez la huella de cada emisor en lugar de escribirla en cada verificación. Cumple en la web la parte de M2 que pide registrar la aprobación de la clave receptora de confianza.

1. Obtén la huella completa por una vía distinta de la del documento, por ejemplo una llamada al número oficial o una entrega presencial.
2. En Identidad elige el perfil del emisor. En Emisores de confianza escribe su nombre, la huella y cómo la confirmaste. Marca la confirmación y pulsa Aprobar emisor.
3. Verifica con normalidad. Un documento coincidente firmado por esa clave aparece como Coincide · emisor aprobado, con el nombre que registraste. También sirve para el inventario firmado.
4. Si el emisor cambia de clave o la pierde, pulsa Retirar confianza. Sus firmas se señalan en rojo aunque escribas la huella. Para volver a confiar hay que aprobarla de nuevo.

SELLO nunca añade emisores por su cuenta. Si escribes una huella al verificar, esa huella manda sobre las aprobadas. Una firma inválida o un archivo diferente no mejoran por el directorio.

El nombre es el que tú escribiste y no acredita identidad legal. El directorio queda sin cifrar en este navegador, no se incluye en el respaldo de Custodia y no se sincroniza. Desde 1.6.3 puedes exportarlo. Quien controle el equipo puede alterarlo. No aplica a los certificados de Firma PDF. El directorio firmado por una autoridad sigue disponible solo en la versión nativa, orden validar. Los informes omiten el nombre del emisor.

## Compartir o recuperar el directorio · 1.6.3

1. En Identidad abre Compartir o recuperar el directorio y pulsa Exportar directorio. Se descarga SELLO-emisores.json.
2. Fírmalo desde Proteger. Entrega el archivo y su .jws, y comunica tu huella por otra vía.
3. El receptor elige el perfil de esa firma, selecciona ambos archivos, escribe la huella y pulsa Importar directorio. Sin una firma válida de esa huella no se importa nada.

La importación añade emisores nuevos y aplica las retiradas. Nunca reactiva un emisor retirado en el equipo receptor, por lo que repetir un directorio antiguo no deshace una retirada. Los nombres ya registrados se conservan. Cada entrada importada indica qué huella firmó el directorio. Quien importa delega en ese firmante la comprobación de todas las huellas incluidas. El archivo no caduca ni acredita fecha.

Formato sello.issuers.v1, JSON sin espacios con format e issuers. Cada emisor lleva alg, fp, name, via, at y retired, en ese orden. Es distinto de la política administrativa de la versión nativa.
