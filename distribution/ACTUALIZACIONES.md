# Actualizaciones locales de SELLO web · 1.6

Este paquete incorpora el verificador de actualizaciones de la edición HTML. La aplicación 1.6.0 no cambia. No se incluye una clave oficial ni una actualización firmada de la empresa. La instalación inicial comprueba el catálogo de huellas del instalador. Obtén el instalador desde una fuente independiente de confianza antes de usarlo. No uses un verificador recibido dentro de una actualización no comprobada.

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

Solo al disponer de una huella auténtica, y con la base 1.6.0 instalada, sustituye HUELLA por los 43 caracteres base64url de la identidad de distribución. No uses una huella copiada de un paquete desconocido.

    python3 actualizar.py confiar HUELLA
    python3 actualizar.py estado

El registro inicial bloquea el uso del instalador básico para sustituir la versión activa. No hay sustitución automática de la clave fijada. La rotación y recuperación de claves requieren un procedimiento independiente.

Coloca los archivos recibidos en paquete, separado de la instalación. Ejecuta desde la carpeta de herramientas originales

    python3 actualizar.py comprobar paquete
    python3 actualizar.py aplicar paquete
    python3 actualizar.py estado

La aplicación se mantiene en SELLO.html. Si se interrumpe la operación, estado comprueba la revisión activa y reconcilia el cambio pendiente. Si no coincide con ninguna revisión se detiene. Para regresar a la última versión respaldada usa

    python3 actualizar.py volver

La reversión solo está disponible una vez por actualización y conserva el máximo de versión aceptado. Se requiere una versión superior para volver a avanzar. No recupera datos del navegador ni valida compatibilidad de sus esquemas con versiones anteriores.

## Límites

El manifiesto cubre exclusivamente el HTML, el canal de SELLO web, su versión, tamaño y SHA-256. El actualizador reconoce el perfil de firma separada SELLO v1 con Ed25519 y usa cryptography para la verificación. No hay consulta de revocación ni autoridad de tiempo. La firma no acredita por sí sola la identidad jurídica del distribuidor. Un administrador que controle la carpeta local puede alterar el programa o su estado. El journal no detecta una reversión completa del disco. No se garantiza recuperación ante daños físicos, pérdida de energía ni fallos simultáneos del disco y el respaldo. Las copias anteriores ocupan espacio local. Tamaño máximo de cada HTML de 16 MiB.
