# SELLO 1.6.0 web

[Aplicación](https://sello.historiasclinicas.net/) y [copia offline](https://sello.historiasclinicas.net/SELLO.html) verificadas por HTTPS con estado 200. SHA-256 ccd0f52cb5d6d37638753a1fae0bf411e3aaeb9bb7c0e3362d43ac6dd679bc69. Revisión de producto fb563f8466f1caa1caa02c5c2cacefe2273815c1 en selloSAS. Publicación main 1471ccbf3df18287cfc3e95c8b2f6d346eee3413. Sin nuevas dependencias comerciales.

[Validación previa](https://github.com/sp110000/selloSAS/actions/runs/52668785222) y [publicación con verificación en el dominio](https://github.com/sp110000/selloSAS/actions/runs/52668837417) satisfactorias. En Linux pasaron test_session, test_pades_batch, test_pdf, test_merge, test_drafts, test_position, test_verifica, test_custody y test_forensic. También pasaron la alteración local de una copia temporal y la comprobación de anchura del cuadro de recuperación en 390, 768 y 1440 px, claro y grafito, con el HTML descargado del dominio. Son tamaños de ventana simulados. El entorno CI advirtió sobre la versión de pyOpenSSL preinstalada frente a cryptography. Estas dependencias de prueba no se empaquetan en el HTML.

[Compatibilidad del paquete](https://github.com/sp110000/selloSAS/actions/runs/52668947456). Instalación, reinicio, borradores y Custodia con Chromium en Windows, macOS Intel y macOS Apple Silicon verificados. No se ha medido el equipo personal del fundador. Ver PADES_BATCH.md para recuperación y limitaciones. No hay actualización automática firmada ni revisión externa de seguridad.

[Validación ampliada en entorno aislado](https://github.com/sp110000/selloSAS/actions/runs/52669671953) satisfactoria. Incluye detección de lote alterado y control de ancho del cuadro en ambos temas.
