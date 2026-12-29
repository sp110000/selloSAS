# SELLO 1.6.0-beta.2 · 29 de diciembre de 2026

Producto 93f86cfa8106ba4afca8da833100435d1f83166d en selloSAS. SHA-256 892408364ddd447f1fc5c000293c001967d48a3e9eb46a8fc5069dc818e5f14e. [Compilación y regresión](https://github.com/sp110000/selloSAS/actions/runs/52606797119) satisfactorias. Dominio en 1.5.0. Sin coste nuevo.

Pasaron localmente test_position.py y test_studio.py con captura de ratón, recuperación de trazo cifrado, cotejo de posición con Poppler, PAdES y verificación nativa Ed25519 y ML-DSA-65. pdfsig avisó sobre NSS, se comprobó la firma matemática con certificado sintético. test_verifica.py agotó el tiempo de espera en una ejecución local y pasó al repetir y en CI. También pasaron check.py, PDF, Forense y Custodia.

Fase 1.6 abierta. Usar muestras sintéticas. Ver SELLO_ESTUDIO.md y SEAL_TESTING.md.