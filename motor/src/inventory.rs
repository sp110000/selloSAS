//! Reviews a received folder against a signed `sello.inventory.v1` document.
use super::*;
use std::collections::{BTreeMap, HashMap, HashSet};
use unicode_normalization::UnicodeNormalization;

const NAME: &str = "SELLO-inventario.json";
const SUFFIX: &str = ".sello.jws";
const LIMIT: u64 = 32 * 1024 * 1024;

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Inventory {
    format: String,
    #[serde(rename = "ref")]
    reference: String,
    files: Vec<Entry>,
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Entry {
    name: String,
    size: u64,
    sha256: String,
}
fn key(name: &str) -> String {
    name.nfc().collect()
}
fn control(s: &str) -> bool {
    s.chars().any(|c| c < ' ')
}
fn parse(bytes: &[u8]) -> Result<Inventory> {
    let v: Inventory = serde_json::from_slice(bytes)?;
    ensure!(
        v.format == "sello.inventory.v1"
            && v.reference.encode_utf16().count() <= 120
            && !control(&v.reference)
            && (1..=30_000).contains(&v.files.len())
            && serde_json::to_vec(&v)? == bytes,
        "inventario incompatible"
    );
    let mut seen = HashSet::from([NAME.to_lowercase()]);
    for e in &v.files {
        ensure!(
            !e.name.is_empty()
                && e.name.encode_utf16().count() <= 1024
                && !e.name.contains(['/', '\\'])
                && !control(&e.name)
                && e.size <= 9_007_199_254_740_991
                && B64.decode(&e.sha256)?.len() == 32
                && seen.insert(key(&e.name).to_lowercase()),
            "entrada de inventario inválida o repetida"
        );
    }
    Ok(v)
}

/// Exit codes follow `verify`: 0 complete and confirmed issuer, 2 issuer not
/// confirmed, 3 differences, 4 invalid signature.
pub fn review(alg: Algorithm, folder: &Path, pin: Option<&str>) -> Result<(u8, Value)> {
    let bytes = files::bounded(&folder.join(NAME), LIMIT)?;
    let token = files::evidence(&folder.join(format!("{NAME}{SUFFIX}")))?;
    let (h, m, valid) = inspect(alg, &token, false)?;
    let fp = h.jwk.fingerprint()?;
    let known = pin == Some(&fp);
    let same = m.sha256 == B64.encode(sha256(&bytes)) && m.bytes == bytes.len().to_string();
    if !valid || !same || (pin.is_some() && !known) {
        // Never interpret content that the expected issuer did not sign.
        let code = if !valid {
            4
        } else if !same {
            3
        } else {
            2
        };
        return Ok((
            code,
            json!({"alg":alg,"firma_valida":valid,"huella":fp,"conjunto":"sin evaluar",
            "clave":if known{"huella confirmada"}else{"desconocida"},"codigo":code}),
        ));
    }
    let inventory = parse(&bytes)?;
    let mut expected: BTreeMap<String, &Entry> =
        inventory.files.iter().map(|e| (key(&e.name), e)).collect();
    let mut names = Vec::new();
    for item in std::fs::read_dir(folder)? {
        let item = item?;
        let name = item
            .file_name()
            .into_string()
            .map_err(|_| anyhow::anyhow!("nombre de archivo no Unicode"))?;
        if name != NAME && !name.to_lowercase().ends_with(".jws") {
            names.push(name);
        }
    }
    names.sort();
    let mut result: BTreeMap<&str, Vec<Value>> = BTreeMap::new();
    let mut extra = Vec::new();
    let mut rejected = Vec::new();
    let mut included = 0usize;
    for name in names {
        let path = folder.join(&name);
        let found = files::digest(&path).ok();
        let own = folder.join(format!("{name}{SUFFIX}"));
        // An individual evidence is optional, but it cannot contradict the set.
        if own.symlink_metadata().is_ok()
            && !matches!(verify(alg, &path, &own, Some(&fp)), Ok((0, _)))
        {
            rejected.push(json!(name));
        }
        let entry = expected.remove(&key(&name));
        match (entry, found) {
            (_, None) => result.entry("sin_evaluar").or_default().push(json!(name)),
            (Some(e), Some((size, digest))) => {
                if e.size == size && e.sha256 == B64.encode(digest) {
                    included += 1;
                } else {
                    result.entry("distintos").or_default().push(json!(name));
                }
            }
            (None, Some((_, digest))) => extra.push((name, B64.encode(digest))),
        }
    }
    let mut by_hash: HashMap<&str, Vec<String>> = HashMap::new();
    for (id, e) in &expected {
        by_hash.entry(&e.sha256).or_default().push(id.clone());
    }
    for (name, digest) in extra {
        match by_hash.get_mut(digest.as_str()).and_then(Vec::pop) {
            Some(id) => {
                let entry = expected.remove(&id).map(|e| &e.name);
                result
                    .entry("renombrados")
                    .or_default()
                    .push(json!({"archivo":name,"inventario":entry}));
            }
            None => result.entry("ajenos").or_default().push(json!(name)),
        }
    }
    let missing: Vec<_> = expected
        .values()
        .map(|e| json!({"archivo":e.name,"sha256":e.sha256}))
        .collect();
    let complete = missing.is_empty() && result.is_empty() && rejected.is_empty();
    let code = if !complete {
        3
    } else if known {
        0
    } else {
        2
    };
    let mut list = |k: &str| result.remove(k).unwrap_or_default();
    Ok((
        code,
        json!({"alg":alg,"firma_valida":true,"huella":fp,
        "clave":if known{"huella confirmada"}else{"desconocida"},
        "conjunto":if complete{"completo"}else{"con diferencias"},
        "referencia":inventory.reference,"total":inventory.files.len(),"incluidos":included,
        "faltan":missing,"distintos":list("distintos"),"renombrados":list("renombrados"),
        "ajenos":list("ajenos"),"sin_evaluar":list("sin_evaluar"),"firmas_rechazadas":rejected,
        "identidad":"sin acreditar","tiempo":"sin acreditar","codigo":code}),
    ))
}

#[cfg(test)]
mod tests {
    use super::*;
    fn doc(name: &str) -> String {
        format!(
            r#"{{"format":"sello.inventory.v1","ref":"","files":[{{"name":"{name}","size":0,"sha256":"{}"}}]}}"#,
            "A".repeat(43)
        )
    }
    #[test]
    fn strict_format() {
        assert!(parse(doc("acta ñ.txt").as_bytes()).is_ok());
        for name in ["", "../x", "a\\\\b", "sello-INVENTARIO.json", "a\\u0001"] {
            assert!(parse(doc(name).as_bytes()).is_err(), "{name}");
        }
        assert!(parse(format!("{} ", doc("a")).as_bytes()).is_err());
        assert!(parse(doc("a").replace("\"ref\"", "\"x\":1,\"ref\"").as_bytes()).is_err());
        assert!(parse(doc("a").replace(".v1", ".v2").as_bytes()).is_err());
        // The same name in another case or Unicode form is a duplicate.
        for (a, b) in [("A", "a"), ("\u{f1}", "n\u{303}")] {
            let mut v: Value = serde_json::from_str(&doc(a)).unwrap();
            let mut other = v["files"][0].clone();
            other["name"] = json!(b);
            v["files"].as_array_mut().unwrap().push(other);
            let typed: Inventory = serde_json::from_value(v).unwrap();
            assert!(parse(&serde_json::to_vec(&typed).unwrap()).is_err());
        }
    }
}
