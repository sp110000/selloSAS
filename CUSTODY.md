# Custodia · guía del piloto local

Para ensayos, utiliza datos desechables en un perfil dedicado. Mantén los originales y una segunda copia en almacenamiento independiente. La bóveda reside en IndexedDB del navegador. Cambiar de origen, equipo o perfil puede dejarla inaccesible. La página web y el archivo descargado pueden tener almacenes distintos.

## Guardar y recuperar

1. En Custodia → Crear, proporciona un nombre de responsable y una frase única de al menos 16 caracteres. Guárdala en un gestor seguro. SELLO carece de recuperación de contraseñas.
2. Arrastra un archivo. Selecciona Nuevo documento o una versión de un ingreso existente. La nota es opcional. La fecha de revisión usa días UTC y se puede ampliar. La aplicación conserva también las versiones anteriores. La fecha no dispara borrados.
3. Pulsa Cifrar y guardar. Cada ingreso genera un identificador propio. Revisa periódicamente las copias con Revisar integridad. Abrir la bóveda solo autentica el registro.
4. Genera el respaldo y guarda su control de 43 caracteres en otro medio protegido, asociado a esa copia. Verifica que ambas descargas se completaron. El control actual cambia con cada evento. Si cambió desde el respaldo, vuelve a generar ambos. Un control anterior junto a su copia antigua no demuestra actualidad.
5. Ensaya Restaurar en un perfil vacío con el respaldo, su control y la frase. Revisa todas las versiones y coteja los originales por un medio independiente. La restauración agrega un evento. Repite el respaldo antes de cambiar de equipo. Elige una sola copia de trabajo para evitar historiales divergentes.
6. Descargar original crea un archivo en claro en el destino de descargas. El evento registra la preparación de la extracción. El navegador controla la escritura al disco. Bloquea la bóveda al terminar. Cambiar de pantalla, salir o permanecer cinco minutos sin interacción también bloquea la vista. Una operación ya iniciada puede terminar en segundo plano.

## Revisión independiente

El custodio exporta un JWS con la secuencia completa. Los nombres, huellas, notas, fechas y alias se pueden leer sin contraseña. Restringe su circulación. Entrega por un canal autenticado separado la huella pública del custodio y el control de cierre esperado. En Custodia → Auditar selecciona el JWS e introduce ambos valores. El auditor puede revisar la firma y el encadenamiento sin acceder al contenido. Para verificar el contenido hace falta recuperar y cotejar los archivos.

## Alcance

La firma Ed25519 corresponde a la clave de la bóveda. Quien tenga la frase y los datos puede firmar como custodio y reconstruir historiales. Los controles externos solo son útiles cuando se preservan de forma independiente. El alias y las horas del equipo son declarativos. El bloqueo descarta referencias de la interfaz y no garantiza purga física de la memoria. El navegador o un administrador pueden borrar o sustituir datos. Sin almacenamiento WORM, autenticación institucional, autorización multiusuario ni sellado temporal externo. No se acredita una cadena de custodia judicial.

La cuota disponible depende del navegador y del disco. El cifrado procesa bloques de 1 MiB. La copia, la descarga y la restauración todavía pueden requerir espacio proporcional a los archivos. El encabezado cifrado tiene un límite de 32 MiB. Conservar respaldos frecuentes y rotar a un perfil nuevo antes de agotar la cuota. Ante un error, conservar el perfil, el último respaldo verificado y los originales. Nunca comunicar la frase a soporte.

## Ingreso de varios archivos · 1.6.2

Selecciona o arrastra hasta 1.000 archivos y 256 MiB por operación. Cada uno entra como documento nuevo con la misma nota y fecha de revisión. Se guardan todos o ninguno. Bloquear la bóveda antes de la escritura final descarta la operación. Para archivar una entrega con inventario, compruébala primero en Verificar e incluye también SELLO-inventario.json y las firmas. Custodia no verifica esas firmas al ingresar. Las nuevas versiones siguen siendo de una en una. El formato del registro no cambia.

## Auditoría de continuidad · 1.7.1

Auditar acepta el control del último evento o el de una auditoría anterior. Si aparece en la secuencia, los eventos hasta ese punto son los mismos que entonces y se indica cuántos hay después. Si no aparece, el registro es anterior al control, pertenece a otra bóveda o fue reescrito. Sin control no se detecta la omisión de eventos finales. Al abrir y restaurar se sigue exigiendo el control exacto.
