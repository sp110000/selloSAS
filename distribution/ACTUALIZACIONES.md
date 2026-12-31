# Actualizaciones locales de SELLO web · 1.7

Este paquete incorpora el verificador de actualizaciones de la edición HTML. Incluye la aplicación 1.7.2. No se incluye una clave oficial ni una actualización firmada de la empresa. La instalación inicial comprueba el catálogo de huellas del instalador. Obtén el instalador desde una fuente independiente de confianza antes de usarlo. No uses un verificador recibido dentro de una actualización no comprobada.

## Preparación

Para abrir el HTML directamente basta un navegador compatible. Para instalar en una ruta estable utiliza Python 3.9 o superior con instalar.py. Para verificar actualizaciones utiliza Python 3.12 con cryptography instalado. No se requieren APIs ni conexiones durante la comprobación. Para entornos aislados, el administrador puede preparar en un equipo de la misma plataforma y versión de Python las ruedas de instalación con sus dependencias y trasladarlas por un medio autorizado, verificando su procedencia antes de instalar. Las ruedas no están incluidas.

    python3 -m pip download --only-binary=:all: -d ruedas cryptography
    python3 -m pip install --no-index --find-links ruedas cryptography

En Windows se puede sustituir python3 por py -3.12. Antes de actualizar cierra la aplicación, conserva los originales y comprueba los respaldos de Custodia. Guarda por separado los borradores y lotes que desees preservar. La ubicación predeterminada es SELLO-Piloto dentro de la carpeta de usuario. Para otra ubicación inserta --carpeta RUTA antes de cada subcomando.

## Responsable de distribución

1. Usa una identidad Ed25519 exclusiva de distribución, bajo control del responsable, en un equipo protegido. No emplees una clave de documentos, pruebas o de usuarios finales. Verifica el respaldo de la clave. Las credenciales privadas no deben acompañar al paquete.
2. Crea una carpeta llamada paquete con la compilación revisada bajo el nombre SELLO.html. Para generar el manifiesto sustituye VERSION por la versión real autorizada, en tres números, superior a la anterior.

       python3 actualizar.py preparar paquete VERSION

3. Abre el módulo Proteger en una copia confiable de SELLO, selecciona Ed25519 y firma únicamente release.json. Conserva la evidencia separada como release.json.sello.jws junto al HTML y al manifiesto. No modifiques esos tres archivos. Distribuye la huella pública de la clave por un canal autenticado independiente. El firmante responde por el contenido revisado.

## Equipo receptor

Solo al disponer de una huella auténtica, y con una versión estable reconocida por el instalador, 1.6.0, 1.6.1, 1.6.2, 1.6.3, 1.7.0, 1.7.1 o 1.7.2, sustituye HUELLA por los 43 caracteres base64url de la identidad de distribución. No uses una huella copiada de un paquete desconocido.

    python3 actualizar.py confiar HUELLA
    python3 actualizar.py estado

El registro inicial bloquea el uso del instalador básico para sustituir la versión activa. La clave fijada solo cambia mediante una rotación autorizada por la clave actual, descrita más abajo.

Coloca los archivos recibidos en paquete, separado de la instalación. Ejecuta desde la carpeta de herramientas originales

    python3 actualizar.py comprobar paquete
    python3 actualizar.py aplicar paquete
    python3 actualizar.py estado

La aplicación se mantiene en SELLO.html. Si se interrumpe la operación, estado comprueba la revisión activa y reconcilia el cambio pendiente. Si no coincide con ninguna revisión se detiene. Para regresar a la última versión respaldada usa

    python3 actualizar.py volver

La reversión solo está disponible una vez por actualización y conserva el máximo de versión aceptado. Se requiere una versión superior para volver a avanzar. No recupera datos del navegador ni valida compatibilidad de sus esquemas con versiones anteriores.

## Rotación de la identidad de distribución

Permite sustituir la clave fijada sin reinstalar ni perder la versión máxima aceptada ni el respaldo. Exige dos firmas sobre el mismo archivo, una de la clave actual y otra de la nueva.

Responsable de distribución

1. Crea la identidad nueva en otro perfil de navegador o en otro equipo protegido. No pulses Rotar clave en el perfil de la identidad actual antes de terminar, porque SELLO elimina de ese perfil la clave privada anterior. Guarda la copia cifrada de ambas.
2. Crea una carpeta vacía llamada rotacion y genera el documento con las dos huellas públicas.

       python3 actualizar.py preparar-rotacion rotacion HUELLA_ACTUAL HUELLA_NUEVA

3. Firma rotation.json desde Proteger con la identidad actual y guarda la evidencia como rotation.actual.jws. Fírmalo de nuevo con la identidad nueva y guarda la evidencia como rotation.nueva.jws. Coloca ambas junto a rotation.json sin modificarlo.
4. Anuncia la huella nueva por el canal autenticado independiente. Firma las versiones siguientes solo con la identidad nueva. Un equipo que no haya rotado rechazará esas versiones, por lo que conviene conservar la carpeta de rotación disponible para los equipos rezagados.

Equipo receptor

    python3 actualizar.py rotar rotacion
    python3 actualizar.py estado

Una huella retirada no puede volver a fijarse mediante otra rotación en ese equipo. Si hay varias rotaciones pendientes, aplícalas en orden.

La rotación sirve para un relevo planificado. No resuelve el robo de la clave actual, porque quien la tenga también puede autorizar una rotación. Tampoco sirve si se perdió, porque falta la primera firma. En ambos casos suspende las actualizaciones y vuelve a instalar en una carpeta nueva con una huella confirmada por otro canal. Los datos del navegador dependen de la ruta del archivo, así que respalda antes Custodia y claves.

## Autenticar el paquete inicial

El responsable puede firmar el ZIP completo desde Proteger y publicar su evidencia y la huella por canales distintos. pack.py muestra el SHA-256 del ZIP generado. Quien lo recibe comprueba el ZIP en SELLO Verifica, abierto desde el dominio oficial e indicando la huella, antes de descomprimirlo o ejecutar instalar.py. No uses para esa comprobación la copia de SELLO incluida en el mismo ZIP. Todavía no hay una firma oficial publicada.

## Límites

El manifiesto cubre exclusivamente el HTML, el canal de SELLO web, su versión, tamaño y SHA-256. El actualizador reconoce el perfil de firma separada SELLO v1 con Ed25519 y usa cryptography para la verificación. No hay consulta de revocación ni autoridad de tiempo. La firma no acredita por sí sola la identidad jurídica del distribuidor. Un administrador que controle la carpeta local puede alterar el programa o su estado. El journal no detecta una reversión completa del disco. No se garantiza recuperación ante daños físicos, pérdida de energía ni fallos simultáneos del disco y el respaldo. Las copias anteriores ocupan espacio local. Tamaño máximo de cada HTML de 16 MiB.
