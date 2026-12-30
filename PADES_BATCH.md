# Firma de PDF por lotes · piloto 1.6 beta 5

Desde Firma PDF, pulsa Firmar varios PDF y selecciona los documentos. Desde Estudio, genera el ZIP sin firma, revisa las copias y pulsa Firmar PDF · PAdES en Campos y CSV. Si necesitas firmas separadas con Ed25519 o ML-DSA-65, utiliza Firmas separadas en vez del flujo PKCS#12.

1. Confirma los documentos y su orden. Usa material de ensayo hasta completar la revisión institucional.
2. Selecciona un PKCS#12 protegido y escribe su contraseña. Si cuentas con la raíz X.509 confirmada por un canal independiente, selecciónala. Sin esa raíz no se acredita la cadena institucional.
3. Confirma la autorización para todo el lote y pulsa Firmar y verificar. Cada copia recibe una firma invisible incremental. Las restricciones del motor individual sobre las firmas existentes continúan vigentes.
4. Descarga el ZIP y revisa informe.json. Las copias numeradas conservan el orden de selección. El informe contiene nombres de origen, huellas SHA-256 de salida, certificado, raíz y estado de confianza. El informe está en claro y no está firmado. El ZIP tampoco está cifrado.
5. Pausar detiene el procesamiento tras el documento en curso. Para continuar hay que volver a autorizar, proporcionar el mismo certificado y mantener la elección de raíz inicial. Las copias ya verificadas no se vuelven a firmar.
6. Si falla una entrada, se muestra su índice. Descargar avance permite guardar las copias anteriores verificadas. El indicador completo del informe será falso. Para sustituir una entrada incorrecta, guarda el avance, cierra el cuadro y selecciona solo los documentos pendientes corregidos.

El avance se conserva en memoria mientras esté abierto el cuadro. No hay recuperación automática después de cerrar la pestaña. La aplicación procesa un documento por vez y empaqueta las salidas por partes. El volumen de PDF de salida está limitado a 96 MiB, con estimación previa del coste de las firmas. El consumo real de memoria puede superar esa cantidad. Para lotes mayores, emplea intervalos más pequeños.

La validación de las copias utiliza el motor de SELLO en otro proceso de trabajo del navegador. Las pruebas de desarrollo además utilizan pyHanko y pdfsig. Estas dos herramientas no se distribuyen con la aplicación. No se consulta revocación externa ni se solicita sello temporal. Una firma válida no acredita por sí sola la identidad del titular.
