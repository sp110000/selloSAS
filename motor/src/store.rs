//! Platform credential vault. No key material in CLI arguments or local files.
use anyhow::{Result, ensure};
use keyring::Entry;
use zeroize::Zeroizing;

fn entry(fp: &str) -> Result<Entry> {
    ensure!(
        fp.len() == 43
            && fp
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_'),
        "huella inválida"
    );
    #[cfg(target_os = "linux")]
    {
        let bus = std::env::var("DBUS_SESSION_BUS_ADDRESS").unwrap_or_default();
        ensure!(
            bus.starts_with("unix:") && !bus.contains(';'),
            "se requiere un bus local de sesión y Secret Service"
        );
    }
    Ok(Entry::new("net.historiasclinicas.sello.v1", fp)?)
}
pub fn save(fp: &str, seed: &[u8; 32]) -> Result<()> {
    let vault = entry(fp)?;
    vault.set_secret(seed)?;
    if !load(fp).is_ok_and(|copy| openssl::memcmp::eq(&copy[..], seed)) {
        let _ = vault.delete_credential();
        anyhow::bail!("no se pudo confirmar la clave en el almacén")
    }
    Ok(())
}
pub fn load(fp: &str) -> Result<Zeroizing<[u8; 32]>> {
    let stored = Zeroizing::new(entry(fp)?.get_secret()?);
    ensure!(stored.len() == 32, "longitud de clave incorrecta");
    let mut key = Zeroizing::new([0; 32]);
    key.copy_from_slice(&stored);
    Ok(key)
}
pub fn forget(fp: &str) -> Result<()> {
    entry(fp)?.delete_credential()?;
    Ok(())
}
