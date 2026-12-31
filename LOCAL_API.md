# API local · sello.api.v1

sello api permite a un programa del mismo equipo comprobar documentos sin interfaz. Lee una petición JSON por línea en la entrada estándar y responde una línea por petición, en el mismo orden. No abre puertos, no usa la red y no firma ni accede a claves privadas. Termina al cerrarse la entrada.

    {"id":1,"op":"verificar","alg":"Ed25519","archivo":"acta.pdf","evidencia":"acta.pdf.sello.jws","huella":"HUELLA"}
    {"id":1,"codigo":0,"resultado":{…}}

| op | Campos |
|---|---|
| version | ninguno |
| verificar | alg, archivo, evidencia, huella opcional |
| inventario | alg, carpeta, huella opcional |
| aprobacion | alg y huella de la autoridad, revision_minima, regla, firma (omitir con .sello-regla), documento, decisiones (carpeta) |

alg es Ed25519 o ML-DSA-65. id es obligatorio y admite cualquier valor JSON. Los campos desconocidos se rechazan. Cada línea admite hasta 64 KiB en UTF-8. Una línea mayor recibe un error y cierra la sesión.

codigo es el mismo que devuelve cada comando. 0 conforme, 1 error con el texto en error, y 2, 3 o 4 según la operación. Solo 0 equivale a aceptar. Los mensajes de error pueden cambiar entre versiones.

## Seguridad

El proceso lee con los permisos del usuario que lo ejecuta. No conectes esta entrada a un servicio de red ni reenvíes rutas de terceros sin validarlas. La huella esperada debe llegar por una vía independiente del documento.

## Ejemplo en Python

    import json, subprocess
    p = subprocess.Popen(["sello", "api"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, encoding="utf-8")
    def pedir(**datos):
        p.stdin.write(json.dumps(datos) + "\n"); p.stdin.flush()
        return json.loads(p.stdout.readline())
    print(pedir(id=1, op="version"))
