# SELLO Forense 1.4.0 · 29 de diciembre de 2026

[Aplicación](https://sello.historiasclinicas.net/) y [copia offline](https://sello.historiasclinicas.net/SELLO.html) con SHA-256 b5af2eab17d35d8b1f825131ba1f6529f7fb3cd6d02440a5af323ec701589c74, 13.531.378 bytes. Revisión de producto 6c2c9e214def62c7002fa2e7624364713c50f692 en selloSAS. Publicación desde main 8d8d6b6a416d4fa732349298f79805bbf3a9e6c1.

[Construcción y publicación](https://github.com/sp110000/selloSAS/actions/runs/52599683963) exitosas. La fase posterior marcó fallo al solicitar el cuerpo HTML expulsado de la caché del inspector. Los dos archivos se comprobaron byte por byte por separado. a1739a93d479e6a43807da15632c5401e0c9536e corrige las pruebas comprobando la respuesta HTTP antes de una navegación independiente. No se cambió el HTML publicado.

[Repetición en producción satisfactoria](https://github.com/sp110000/selloSAS/actions/runs/52600601158) con Chrome desconectado una vez abierta la página. Pasaron JWS, PAdES, QR, informes, comparación de texto y píxeles, estructura de páginas y OCR de imágenes y escaneos sintéticos. Mantener live_check.py en próximas distribuciones.

Sin servicios de pago añadidos. Piloto sin acreditación pericial. Consultar FORENSICS.md y web/README.md. Pendiente aprobación de 1.4.