use anyhow::{Result, bail};
use sello::Algorithm;
use serde_json::json;
fn prompt() -> Result<String> {
    Ok(rpassword::prompt_password("Frase de protección: ")?)
}
fn run() -> Result<u8> {
    let args: Vec<_> = std::env::args().skip(1).collect();
    if args == ["api"] {
        sello::api::serve(std::io::stdin().lock(), std::io::stdout().lock())?;
        return Ok(0);
    }
    let (code, value) = match args
        .iter()
        .map(String::as_str)
        .collect::<Vec<_>>()
        .as_slice()
    {
        ["boveda", a, store] => {
            let one = zeroize::Zeroizing::new(prompt()?);
            let two = zeroize::Zeroizing::new(prompt()?);
            anyhow::ensure!(one == two, "frases diferentes");
            (
                0,
                sello::vault::create(store.as_ref(), Algorithm::parse(a)?, (*one).clone())?,
            )
        }
        [op @ ("sellar" | "autorizar"), a, store, fp, path, out] => {
            let key = sello::vault::open(store.as_ref(), prompt()?)?;
            (
                0,
                sello::sign_seed(
                    Algorithm::parse(a)?,
                    fp,
                    path.as_ref(),
                    out.as_ref(),
                    &key,
                    *op == "autorizar",
                )?,
            )
        }
        [
            "validar",
            a,
            path,
            ev,
            pa,
            authority,
            scope,
            rev,
            registry,
            signature,
        ] => sello::policy::verify_with_policy(
            Algorithm::parse(a)?,
            path.as_ref(),
            ev.as_ref(),
            sello::policy::Trust {
                authority,
                algorithm: Algorithm::parse(pa)?,
                scope,
                revision: rev.parse()?,
                registry: registry.as_ref(),
                signature: signature.as_ref(),
            },
        )?,
        ["crear", a] => (0, sello::create(Algorithm::parse(a)?)?),
        ["retirar", fp] => {
            sello::forget(fp)?;
            (0, json!({"retirada_local":true}))
        }
        ["firmar", a, fp, path, out] => (
            0,
            sello::sign(Algorithm::parse(a)?, fp, path.as_ref(), out.as_ref())?,
        ),
        ["verificar", a, path, ev, rest @ ..] if rest.len() <= 1 => sello::verify(
            Algorithm::parse(a)?,
            path.as_ref(),
            ev.as_ref(),
            rest.first().copied(),
        )?,
        ["inventario", a, folder, rest @ ..] if rest.len() <= 1 => {
            sello::inventory::review(Algorithm::parse(a)?, folder.as_ref(), rest.first().copied())?
        }
        [
            "aprobacion",
            a,
            fingerprint,
            rev,
            rule,
            signature,
            doc,
            folder,
        ] => sello::approval::review(
            sello::approval::Authority {
                algorithm: Algorithm::parse(a)?,
                fingerprint,
                revision: rev.parse()?,
            },
            rule.as_ref(),
            (*signature != "-").then(|| signature.as_ref()),
            doc.as_ref(),
            folder.as_ref(),
        )?,
        _ => bail!(
            "boveda ALG BOVEDA | sellar/autorizar ALG BOVEDA HUELLA ARCHIVO EVIDENCIA | validar ALG ARCHIVO EVIDENCIA ALG_AUT HUELLA_AUT AMBITO REVISION DIRECTORIO FIRMA | crear ALG | retirar HUELLA | firmar ALG HUELLA ARCHIVO EVIDENCIA | verificar ALG ARCHIVO EVIDENCIA [HUELLA] | inventario ALG CARPETA [HUELLA] | aprobacion ALG_AUT HUELLA_AUT REVISION_MINIMA REGLA FIRMA DOCUMENTO CARPETA | api"
        ),
    };
    println!("{value}");
    Ok(code)
}
fn main() -> std::process::ExitCode {
    // A key-handling process should not create core dumps.
    #[cfg(target_os = "linux")]
    if unsafe { libc::prctl(libc::PR_SET_DUMPABLE, 0, 0, 0, 0) } != 0 {
        return 1.into();
    }
    match run() {
        Ok(code) => code.into(),
        Err(e) => {
            eprintln!("SELLO: {e}");
            1.into()
        }
    }
}
