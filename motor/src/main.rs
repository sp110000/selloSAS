use anyhow::{Result, bail};
use sello::Algorithm;
use serde_json::json;
fn run() -> Result<u8> {
    let args: Vec<_> = std::env::args().skip(1).collect();
    let (code, value) = match args
        .iter()
        .map(String::as_str)
        .collect::<Vec<_>>()
        .as_slice()
    {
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
        _ => bail!(
            "crear ALG | retirar HUELLA | firmar ALG HUELLA ARCHIVO EVIDENCIA | verificar ALG ARCHIVO EVIDENCIA [HUELLA]"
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
