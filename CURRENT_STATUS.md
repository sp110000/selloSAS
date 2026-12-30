# SELLO 1.6.0 web

[Aplicación](https://sello.historiasclinicas.net/) y [copia offline](https://sello.historiasclinicas.net/SELLO.html) verificadas por HTTPS con estado 200. SHA-256 ccd0f52cb5d6d37638753a1fae0bf411e3aaeb9bb7c0e3362d43ac6dd679bc69. Revisión de producto fb563f8466f1caa1caa02c5c2cacefe2273815c1 en selloSAS. Publicación main 1471ccbf3df18287cfc3e95c8b2f6d346eee3413. Sin nuevas dependencias comerciales.

[Validación previa](https://github.com/sp110000/selloSAS/actions/runs/52668785222) y [publicación con verificación en el dominio](https://github.com/sp110000/selloSAS/actions/runs/52668837417) satisfactorias. En Linux pasaron test_session, test_pades_batch, test_pdf, test_merge, test_drafts, test_position, test_verifica, test_custody y test_forensic. También pasaron la alteración local de una copia temporal y la comprobación de anchura del cuadro de recuperación en 390, 768 y 1440 px, claro y grafito, con el HTML descargado del dominio. Son tamaños de ventana simulados. El entorno CI advirtió sobre la versión de pyOpenSSL preinstalada frente a cryptography. Estas dependencias de prueba no se empaquetan en el HTML.

[Compatibilidad del paquete](https://github.com/sp110000/selloSAS/actions/runs/52668947456). Instalación, reinicio, borradores y Custodia con Chromium en Windows, macOS Intel y macOS Apple Silicon verificados. No se ha medido el equipo personal del fundador. Ver PADES_BATCH.md para recuperación y limitaciones. No hay actualización automática firmada ni revisión externa de seguridad.

[Validación ampliada en entorno aislado](https://github.com/sp110000/selloSAS/actions/runs/52669671953) satisfactoria. Incluye detección de lote alterado y control de ancho del cuadro en ambos temas.

## Distribución R2 · HTML 1.6.0 sin cambios

Actualizador opcional en distribution/actualizar.py. El titular puede preparar manifiestos y firmarlos offline desde el módulo Proteger de SELLO utilizando una identidad dedicada Ed25519. No se generó una identidad corporativa ni se firmó oficialmente el paquete. Huella SHA-256 del ZIP R2 local 57763b01bf76a22d22ceacc28c2ae715e9762242b7caa4a37f0efaf410191be3.

Ensayo de firma en el navegador, comprobación, alteración, rechazo de emisor, fallo de escritura simulado, interrupción y reversión satisfactorios en Linux local. Pruebas en corredores Windows, Ubuntu 24.04, macOS Apple Silicon y macOS Intel. La primera ejecución encontró una incompatibilidad del navegador de ensayo con Ubuntu 26.04. Se fijó Ubuntu 24.04. [Matriz R2](https://github.com/sp110000/selloSAS/actions/runs/52682436533) y [prueba Intel inicial](https://github.com/sp110000/selloSAS/actions/runs/52682257076/job/163039039197). No se modificó producción.

## Distribución R3 · HTML 1.6.0 sin cambios

Rotación autenticada de la clave de distribución en distribution/actualizar.py y corrección de huellas con guion inicial. Ensayada en Linux local con Chromium. Falta ejecutar la matriz de portable.yml en Windows y macOS, que ahora también se activa con cambios en distribution. No se generó ni registró una identidad oficial. No se modificó producción.

## 1.6.1 web · preparada, sin publicar

Añade inventario firmado para detectar omisiones en un envío. El dominio sigue sirviendo 1.6.0. La publicación desde main requiere autorización del titular.

El motor nativo incorpora la orden inventario y coincide con la web en los casos de test_inventory.py, ejecutados en Linux.

## 1.6.2 web · preparada, sin publicar

Añade el directorio local de emisores. Se desarrolla en la rama de trabajo hasta que termine la publicación de 1.6.1.
