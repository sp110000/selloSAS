//! Local API over standard input and output, one JSON object per line. It opens
//! no port and has no access to private keys: it only verifies.
use super::*;
use std::io::{BufRead, Read, Write};

const LINE: u64 = 65_536;

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "lowercase", deny_unknown_fields)]
enum Call {
    Version {},
    Verificar {
        alg: Algorithm,
        archivo: String,
        evidencia: String,
        huella: Option<String>,
    },
    Inventario {
        alg: Algorithm,
        carpeta: String,
        huella: Option<String>,
    },
    Aprobacion {
        alg: Algorithm,
        huella: String,
        revision_minima: u64,
        regla: String,
        firma: Option<String>,
        documento: String,
        decisiones: String,
    },
}

fn call(c: Call) -> Result<(u8, Value)> {
    match c {
        Call::Version {} => Ok((
            0,
            json!({"api":"sello.api.v1","motor":env!("CARGO_PKG_VERSION")}),
        )),
        Call::Verificar {
            alg,
            archivo,
            evidencia,
            huella,
        } => verify(alg, archivo.as_ref(), evidencia.as_ref(), huella.as_deref()),
        Call::Inventario {
            alg,
            carpeta,
            huella,
        } => inventory::review(alg, carpeta.as_ref(), huella.as_deref()),
        Call::Aprobacion {
            alg,
            huella,
            revision_minima,
            regla,
            firma,
            documento,
            decisiones,
        } => approval::review(
            approval::Authority {
                algorithm: alg,
                fingerprint: &huella,
                revision: revision_minima,
            },
            regla.as_ref(),
            firma.as_deref().map(Path::new),
            documento.as_ref(),
            decisiones.as_ref(),
        ),
    }
}

/// Answers every line in order until the input ends. A failed request never
/// stops the session. An oversized line does, as its end cannot be trusted.
pub fn serve(mut input: impl BufRead, mut output: impl Write) -> Result<()> {
    loop {
        let mut line = Vec::new();
        if input.by_ref().take(LINE + 1).read_until(b'\n', &mut line)? == 0 {
            return Ok(());
        }
        let oversized = line.len() as u64 > LINE;
        let reply = if oversized {
            json!({"id":null,"codigo":1,"error":"petición demasiado grande"})
        } else {
            let mut value = serde_json::from_slice::<Value>(&line).unwrap_or_default();
            let id = value.as_object_mut().and_then(|o| o.remove("id"));
            let answer = match (&id, serde_json::from_value::<Call>(value)) {
                (Some(_), Ok(c)) => call(c),
                (None, _) => Err(anyhow::anyhow!("petición inválida: falta id")),
                (_, Err(e)) => Err(anyhow::anyhow!("petición inválida: {e}")),
            };
            match answer {
                Ok((code, r)) => json!({"id":id,"codigo":code,"resultado":r}),
                Err(e) => json!({"id":id,"codigo":1,"error":e.to_string()}),
            }
        };
        writeln!(output, "{reply}")?;
        output.flush()?;
        ensure!(!oversized, "petición demasiado grande");
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn run(input: &str) -> (bool, Vec<Value>) {
        let mut out = Vec::new();
        let ok = serve(input.as_bytes(), &mut out).is_ok();
        let text = String::from_utf8(out).unwrap();
        (
            ok,
            text.lines()
                .map(|l| serde_json::from_str(l).unwrap())
                .collect(),
        )
    }
    #[test]
    fn session() {
        let v = Path::new(env!("CARGO_MANIFEST_DIR")).join("vectors");
        let at = |s: &str| v.join(s).to_str().unwrap().to_string();
        let pins: Value =
            serde_json::from_slice(&std::fs::read(v.join("huellas.json")).unwrap()).unwrap();
        let rule: Value =
            serde_json::from_slice(&std::fs::read(v.join("aprobacion/huellas.json")).unwrap())
                .unwrap();
        let mut good = json!({"id":"a","op":"verificar","alg":"Ed25519","archivo":at("ejemplo.txt"),
            "evidencia":at("Ed25519.jws"),"huella":pins["Ed25519"]});
        let mut requests = vec![good.clone()];
        good["archivo"] = json!(at("huellas.json"));
        requests.push(good.clone());
        good["archivo"] = json!(at("no existe"));
        requests.push(good.clone());
        good["extra"] = json!(1);
        requests.push(good);
        requests.push(json!({"id":2,"op":"firmar"}));
        requests.push(
            json!({"id":3,"op":"aprobacion","alg":rule["alg"],"huella":rule["autoridad"],
            "revision_minima":1,"regla":at("aprobacion/SELLO-regla.json"),
            "firma":at("aprobacion/SELLO-regla.json.sello.jws"),
            "documento":at("aprobacion/contrato.txt"),"decisiones":at("aprobacion/aprobado")}),
        );
        requests.push(
            json!({"id":4,"op":"inventario","alg":"Ed25519","carpeta":at("inventario/Ed25519")}),
        );
        requests.push(json!({"id":5,"op":"version"}));
        let text: String = requests.iter().map(|r| format!("{r}\n")).collect();
        let (ok, r) = run(&format!("{text}no es JSON\n"));
        let codes: Vec<_> = r.iter().map(|x| x["codigo"].as_u64().unwrap()).collect();
        assert!(ok);
        assert_eq!(codes, [0, 3, 1, 1, 1, 0, 2, 0, 1], "{r:?}");
        assert!(r[3]["id"] == "a" && r[8]["id"].is_null());
        assert!(r[0]["id"] == "a" && r[5]["resultado"]["estado"] == "aprobado");
        // An oversized line is answered once and ends the session.
        let (ok, r) = run(&format!("{}\n{text}", "x".repeat(LINE as usize)));
        assert!(!ok && r.len() == 1 && r[0]["codigo"] == 1);
    }
}
