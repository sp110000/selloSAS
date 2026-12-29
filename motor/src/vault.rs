//! Explicit portable encrypted store. Never activated after an OS keyring failure.
use crate::{Algorithm, Jwk, files};
use age::{scrypt, secrecy::SecretString};
use anyhow::{Result, ensure};
use serde_json::{Value, json};
use std::path::Path;
use zeroize::Zeroizing;

pub fn create(path: &Path, alg: Algorithm, pass: String) -> Result<Value> {
    let pass = Zeroizing::new(pass);
    ensure!(
        pass.chars().count() >= 16,
        "frase de al menos 16 caracteres"
    );
    let mut seed = Zeroizing::new([0u8; 32]);
    openssl::rand::rand_priv_bytes(&mut seed[..])?;
    let jwk = Jwk::new(alg, &alg.key(&seed)?.raw_public_key()?);
    let fp = jwk.fingerprint()?;
    let mut recipient = scrypt::Recipient::new(SecretString::from((*pass).clone()));
    recipient.set_work_factor(17);
    let wrapped = age::encrypt(&recipient, &seed[..])?;
    files::publish(path, &wrapped)?;
    Ok(json!({"huella":fp,"alg":alg,"jwk":jwk,"almacen":"age"}))
}
pub fn open(path: &Path, pass: String) -> Result<Zeroizing<[u8; 32]>> {
    let mut identity = scrypt::Identity::new(SecretString::from(pass));
    identity.set_max_work_factor(17);
    let blob = files::bounded(path, 4096)?;
    let clear = Zeroizing::new(
        age::decrypt(&identity, &blob)
            .map_err(|_| anyhow::anyhow!("frase incorrecta o almacén no válido"))?,
    );
    ensure!(clear.len() == 32, "contenido de almacén no válido");
    let mut key = Zeroizing::new([0u8; 32]);
    key.copy_from_slice(&clear);
    Ok(key)
}
