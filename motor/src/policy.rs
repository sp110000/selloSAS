//! A policy is signed for a distinct purpose. Caller supplies authority and revision.
use super::*;
use std::{
    collections::HashSet,
    time::{SystemTime, UNIX_EPOCH},
};
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Policy {
    v: u8,
    scope: String,
    revision: u64,
    from: u64,
    until: u64,
    keys: Vec<Anchor>,
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Anchor {
    alg: Algorithm,
    fp: String,
    active: bool,
}
fn parse(bytes: &[u8]) -> Result<Policy> {
    let p: Policy = serde_json::from_slice(bytes)?;
    let mut seen = HashSet::new();
    ensure!(
        p.v == 1 && !p.scope.is_empty() && p.revision > 0 && p.from < p.until,
        "política inválida"
    );
    for k in &p.keys {
        ensure!(
            B64.decode(&k.fp)?.len() == 32 && seen.insert(&k.fp),
            "huella inválida o repetida"
        );
    }
    Ok(p)
}
pub(super) fn checked_manifest(path: &Path) -> Result<Manifest> {
    let bytes = files::bounded(path, 1_048_576)?;
    parse(&bytes)?;
    Ok(Manifest {
        v: 1,
        purpose: "sello.policy".into(),
        bytes: bytes.len().to_string(),
        sha256: B64.encode(sha256(&bytes)),
    })
}
pub struct Trust<'a> {
    pub authority: &'a str,
    pub algorithm: Algorithm,
    pub scope: &'a str,
    pub revision: u64,
    pub registry: &'a Path,
    pub signature: &'a Path,
}
pub fn verify_with_policy(
    alg: Algorithm,
    doc: &Path,
    jws: &Path,
    t: Trust<'_>,
) -> Result<(u8, Value)> {
    let bytes = files::bounded(t.registry, 1_048_576)?;
    let (h, m, valid) = inspect(t.algorithm, &files::evidence(t.signature)?, true)?;
    ensure!(
        valid
            && h.jwk.fingerprint()? == t.authority
            && m.sha256 == B64.encode(sha256(&bytes))
            && m.bytes == bytes.len().to_string(),
        "política no autenticada"
    );
    let p = parse(&bytes)?;
    let now = SystemTime::now().duration_since(UNIX_EPOCH)?.as_secs();
    ensure!(
        p.scope == t.scope && p.revision == t.revision && now >= p.from && now < p.until,
        "política fuera de ámbito, revisión o vigencia"
    );
    let (mut code, mut v) = verify(alg, doc, jws, None)?;
    if code == 2
        && let Some(k) = p.keys.iter().find(|k| k.alg == alg && v["huella"] == k.fp)
    {
        if k.active {
            code = 0;
            v["clave"] = json!("autorizada en el directorio");
        } else {
            code = 5;
            v["clave"] = json!("retirada del directorio");
        }
    }
    v["codigo"] = json!(code);
    v["revision"] = json!(p.revision);
    v["ambito"] = json!(p.scope);
    Ok((code, v))
}
