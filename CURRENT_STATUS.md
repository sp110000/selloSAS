# SELLO 1.6.0-beta.1 · Directriz 004 · 2026-12-29

Rama selloSAS, producto 5257f6cfc573db45fa08a9ef84217c6fbc57fb6b. SHA-256 del HTML 707c01274ca4c19a1e629874f29f376bc2bdef698c3614d0a415d95a1e129245. [Compilación validada](https://github.com/sp110000/selloSAS/actions/runs/52605399580). La web pública sigue en 1.5.0. No se desplegó esta beta.

Pruebas locales de Chromium sin red. Pasaron test_studio.py, check.py, concurrency.py, recovery.py, test_pdf.py, test_verifica.py, test_forensic.py, test_custody.py y test_custody_tabs.py. pdfsig confirmó la firma del PDF estampado con certificado de prueba y avisó de base NSS no disponible. No acredita confianza. El motor nativo verificó ambos JWS con la huella correcta tras sincronizar la prueba con la creación de claves.

Ver SELLO_ESTUDIO.md y NEXT_SESSION.md. Guardado manual, sin roles ni uso institucional validado. Fase 1.6 abierta. Ningún coste nuevo.
