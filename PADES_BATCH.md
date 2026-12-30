# Firma de PDF por lotes · piloto 1.6 beta 5

Desde Firma PDF, pulsa Firmar varios PDF y selecciona los documentos. Desde Estudio, genera el ZIP sin firma, revisa las copias y pulsa Firmar PDF · PAdES en Campos y CSV. Si necesitas firmas separadas con Ed25519 o ML-DSA-65, utiliza Firmas separadas en vez del flujo PKCS#12.

1. Confirma los documentos y su orden. Usa material de ensayo hasta completar la revisión institucional.
2. Selecciona un PKCS#12 protegido y escribe su contraseña. Si cuentas con la raíz X.509 confirmada por un canal independiente, selecciónala. Sin esa raíz no se acredita la cadena institucional.
3. Confirma la autorización para todo el lote y pulsa Firmar y verificar. Cada copia recibe una firma invisible incremental. Las restricciones del motor individual sobre las firmas existentes continúan vigentes.
4. Descarga el ZIP y revisa informe.json. Las copias numeradas conservan el orden de selección. El informe contiene nombres de origen, huellas SHA-256 de salida, certificado, raíz y estado de confianza. El informe está en claro y no está firmado. El ZIP tampoco está cifrado.
5. Pausar detiene el procesamiento tras el documento en curso. Para continuar hay que volver a autorizar, proporcionar el mismo certificado y mantener la elección de raíz inicial. Las copias ya verificadas no se vuelven a firmar.
6. Si falla una entrada, se muestra su índice. Descargar avance permite guardar las copias anteriores verificadas. El indicador completo del informe será falso. Para sustituir una entrada incorrecta, guarda el avance, cierra el cuadro y selecciona solo los documentos pendientes corregidos.

## Recuperar después de cerrar el navegador

El guardado entre sesiones es opcional. Sin activarlo, el avance solo se conserva mientras esté abierto el cuadro.

1. Crea una bóveda en Custodia. Guarda la frase en un lugar seguro. Si ya tienes una, utiliza su frase.
2. Abre Firma PDF → Firmar varios PDF. Selecciona el lote. También puedes iniciar desde las copias generadas por Estudio.
3. Despliega Recuperación cifrada entre sesiones. Introduce la frase de la bóveda y pulsa Guardar lote cifrado antes de firmar. Espera la confirmación. Hay espacio para un lote activo por bóveda. El navegador puede limitar el espacio disponible.
4. Firma con las credenciales del certificado. Para interrumpir, pulsa Pausar y espera el contador de avance confirmado. Un cierre inesperado puede perder el documento en curso.
5. Para continuar, abre la misma aplicación en la misma ubicación, perfil y navegador. En Firma PDF → Firmar varios PDF → Recuperación cifrada entre sesiones, introduce la frase y pulsa Recuperar lote. No selecciones de nuevo los originales. SELLO comprueba los documentos ya firmados. Para los pendientes vuelve a introducir el mismo certificado y la misma raíz, si la usaste, y autoriza el lote. Un lote terminado se puede volver a descargar.
6. Una vez que tengas una copia externa verificada, usa Eliminar avance. Cerrar la ventana no borra el avance cifrado. El respaldo de Custodia no incluye estos lotes. Borrar los datos del navegador puede destruirlos. No hay recuperación de la frase.

El instalador no mueve los datos de un archivo HTML anterior a otra ubicación. No alternes entre el dominio y el archivo local durante un lote. La aplicación procesa un documento por vez y empaqueta las salidas por partes. El volumen de PDF de salida está limitado a 96 MiB, con estimación previa del coste de las firmas. El consumo real de memoria puede superar esa cantidad. Para lotes mayores, emplea intervalos más pequeños.

La validación de las copias utiliza el motor de SELLO en otro proceso de trabajo del navegador. Las pruebas de desarrollo además utilizan pyHanko y pdfsig. Estas dos herramientas no se distribuyen con la aplicación. No se consulta revocación externa ni se solicita sello temporal. Una firma válida no acredita por sí sola la identidad del titular.
