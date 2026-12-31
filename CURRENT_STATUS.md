# SELLO 1.7.2 web · publicada

[Aplicación](https://sello.historiasclinicas.net/) y [copia offline](https://sello.historiasclinicas.net/SELLO.html) con estado 200 y SHA-256 31d9b3d749f3a213d45b930e93cd6b0b65ce86571a727ab7db3d7915bd131586 el 31 de diciembre de 2026 (UTC). Producto 15a8204, publicación main 4698afe. [Matriz](https://github.com/sp110000/selloSAS/actions/runs/52880725942) satisfactoria en Windows, macOS Intel y Ubuntu 24.04. [Publicación con verificación en el dominio](https://github.com/sp110000/selloSAS/actions/runs/52884472760) satisfactoria. Motor nativo con archivo .sello-regla satisfactorio en [Windows y Linux](https://github.com/sp110000/selloSAS/actions/runs/52880725943), macOS pendiente de corredor.

## 1.7.1 web · anterior

[Aplicación](https://sello.historiasclinicas.net/) y [copia offline](https://sello.historiasclinicas.net/SELLO.html) con estado 200 y SHA-256 cebc0ffd5c0c5ad8615b49580454f6791fb26b84bf442be4a09a6365e2ffbd79 el 30 de diciembre de 2026. Producto 2afba31, publicación main 90ce739. [Matriz](https://github.com/sp110000/selloSAS/actions/runs/52773041355) satisfactoria en Windows, macOS Intel, macOS Apple Silicon y Ubuntu 24.04. [Publicación con verificación en el dominio](https://github.com/sp110000/selloSAS/actions/runs/52774352625) satisfactoria. Motor nativo con aprobaciones y API local satisfactorio en [Windows, macOS y Linux](https://github.com/sp110000/selloSAS/actions/runs/52773041400).

## 1.7.0 web · anterior

[Aplicación](https://sello.historiasclinicas.net/) y [copia offline](https://sello.historiasclinicas.net/SELLO.html) con estado 200 y SHA-256 8619ce621523cac4658b9713d5a4d1fbb3a8f8b0508caa5acf6233724c206252 el 30 de diciembre de 2026. Primera entrega de Gobierno, fase 2.0 aprobada por el titular. Producto 6ae095a, publicación main fdb772e. [Matriz](https://github.com/sp110000/selloSAS/actions/runs/52770713763) satisfactoria en Windows, macOS Intel y Ubuntu 24.04. macOS Apple Silicon sin ejecutar al publicar. Un [primer intento](https://github.com/sp110000/selloSAS/actions/runs/52769454514) falló en macOS Intel por una espera de carga de 10 s en la prueba, ampliada sin cambiar el HTML. [Publicación con verificación en el dominio](https://github.com/sp110000/selloSAS/actions/runs/52771867562) satisfactoria. Motor nativo con aprobaciones satisfactorio en [Windows, macOS y Linux](https://github.com/sp110000/selloSAS/actions/runs/52769816841).

## 1.6.3 web · anterior

[Aplicación](https://sello.historiasclinicas.net/) y [copia offline](https://sello.historiasclinicas.net/SELLO.html) con estado 200 y SHA-256 fd19b3496245c77a3afc7f7d6338ddd86adc1490ff0feb4a82f327d5b29412f5 el 30 de diciembre de 2026. Producto 3afb680, publicación main 3d716d0. [Matriz](https://github.com/sp110000/selloSAS/actions/runs/52758491276) satisfactoria en Windows, macOS Intel, macOS Apple Silicon y Ubuntu 24.04. [Publicación con verificación en el dominio](https://github.com/sp110000/selloSAS/actions/runs/52763540314) satisfactoria. Motor nativo en macOS pendiente de corredor.

## 1.6.2 web · anterior

[Aplicación](https://sello.historiasclinicas.net/) y [copia offline](https://sello.historiasclinicas.net/SELLO.html) con estado 200 y SHA-256 eec7a9b31d999be3e1f1e21494cfdc73a69cc31316159898a368227738f18e9c el 30 de diciembre de 2026. Producto 93c5f728ec60350dd86ffa639bd46ad987cf4566, publicación main f155e99. [Matriz](https://github.com/sp110000/selloSAS/actions/runs/52753471556) satisfactoria en Windows, macOS Intel y Ubuntu 24.04. macOS Apple Silicon sin ejecutar por falta de corredores en GitHub. [Publicación con verificación en el dominio](https://github.com/sp110000/selloSAS/actions/runs/52758486344) satisfactoria. Motor nativo con inventario satisfactorio en [Windows y Linux](https://github.com/sp110000/selloSAS/actions/runs/52751586276), macOS pendiente.

## 1.6.0 web · anterior

[Aplicación](https://sello.historiasclinicas.net/) y [copia offline](https://sello.historiasclinicas.net/SELLO.html) verificadas por HTTPS con estado 200. SHA-256 ccd0f52cb5d6d37638753a1fae0bf411e3aaeb9bb7c0e3362d43ac6dd679bc69. Revisión de producto fb563f8466f1caa1caa02c5c2cacefe2273815c1 en selloSAS. Publicación main 1471ccbf3df18287cfc3e95c8b2f6d346eee3413. Sin nuevas dependencias comerciales.

[Validación previa](https://github.com/sp110000/selloSAS/actions/runs/52668785222) y [publicación con verificación en el dominio](https://github.com/sp110000/selloSAS/actions/runs/52668837417) satisfactorias. En Linux pasaron test_session, test_pades_batch, test_pdf, test_merge, test_drafts, test_position, test_verifica, test_custody y test_forensic. También pasaron la alteración local de una copia temporal y la comprobación de anchura del cuadro de recuperación en 390, 768 y 1440 px, claro y grafito, con el HTML descargado del dominio. Son tamaños de ventana simulados. El entorno CI advirtió sobre la versión de pyOpenSSL preinstalada frente a cryptography. Estas dependencias de prueba no se empaquetan en el HTML.

[Compatibilidad del paquete](https://github.com/sp110000/selloSAS/actions/runs/52668947456). Instalación, reinicio, borradores y Custodia con Chromium en Windows, macOS Intel y macOS Apple Silicon verificados. No se ha medido el equipo personal del fundador. Ver PADES_BATCH.md para recuperación y limitaciones. No hay actualización automática firmada ni revisión externa de seguridad.

[Validación ampliada en entorno aislado](https://github.com/sp110000/selloSAS/actions/runs/52669671953) satisfactoria. Incluye detección de lote alterado y control de ancho del cuadro en ambos temas.

## Distribución R2 · HTML 1.6.0 sin cambios

Actualizador opcional en distribution/actualizar.py. El titular puede preparar manifiestos y firmarlos offline desde el módulo Proteger de SELLO utilizando una identidad dedicada Ed25519. No se generó una identidad corporativa ni se firmó oficialmente el paquete. Huella SHA-256 del ZIP R2 local 57763b01bf76a22d22ceacc28c2ae715e9762242b7caa4a37f0efaf410191be3.

Ensayo de firma en el navegador, comprobación, alteración, rechazo de emisor, fallo de escritura simulado, interrupción y reversión satisfactorios en Linux local. Pruebas en corredores Windows, Ubuntu 24.04, macOS Apple Silicon y macOS Intel. La primera ejecución encontró una incompatibilidad del navegador de ensayo con Ubuntu 26.04. Se fijó Ubuntu 24.04. [Matriz R2](https://github.com/sp110000/selloSAS/actions/runs/52682436533) y [prueba Intel inicial](https://github.com/sp110000/selloSAS/actions/runs/52682257076/job/163039039197). No se modificó producción.

## Distribución R3 · HTML 1.6.0 sin cambios

Rotación autenticada de la clave de distribución en distribution/actualizar.py y corrección de huellas con guion inicial. Ensayada en Linux local con Chromium. Falta ejecutar la matriz de portable.yml en Windows y macOS, que ahora también se activa con cambios en distribution. No se generó ni registró una identidad oficial. No se modificó producción.

## 1.6.1 web · incluida en 1.6.2

Añade inventario firmado para detectar omisiones en un envío.

El motor nativo incorpora la orden inventario y coincide con la web en los casos de test_inventory.py, ejecutados en Linux.

## 1.6.2 web · publicada

Añade el directorio local de emisores y el ingreso de varios archivos en Custodia.
