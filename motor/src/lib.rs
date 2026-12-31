//! SELLO 1.0 alpha · detached evidence, version 1.
pub mod api;
pub mod approval;
mod files;
pub mod inventory;
pub mod policy;
pub mod vault;
#[cfg(not(any(target_os = "linux", target_os = "windows", target_os = "macos")))]
compile_error!("plataforma no integrada");
#[cfg(all(feature = "session-only", not(target_os = "linux")))]
compile_error!("session-only requiere Linux");
#[cfg_attr(feature = "session-only", path = "session.rs")]
mod store;
use anyhow::{Result, bail, ensure};
use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD as B64};
#[cfg(all(target_os = "linux", feature = "session-only"))]
use keyring as _;
use openssl::{
    pkey::{Id, KeyType, PKey, Private},
    sha::sha256,
    sign::{Signer, Verifier},
};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::path::Path;
use zeroize::Zeroizing;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum Algorithm {
    Ed25519,
    #[serde(rename = "ML-DSA-65")]
    Ml65,
}
impl Algorithm {
    pub fn parse(s: &str) -> Result<Self> {
        match s {
            "Ed25519" => Ok(Self::Ed25519),
            "ML-DSA-65" => Ok(Self::Ml65),
            _ => bail!("perfil no admitido"),
        }
    }
    fn key(self, seed: &[u8; 32]) -> Result<PKey<Private>> {
        Ok(match self {
            Self::Ed25519 => PKey::private_key_from_raw_bytes(seed, Id::ED25519)?,
            Self::Ml65 => PKey::private_key_from_seed(None, KeyType::ML_DSA_65, None, seed)?,
        })
    }
    fn params(self) -> (KeyType, usize, usize) {
        match self {
            Self::Ed25519 => (KeyType::ED25519, 32, 64),
            Self::Ml65 => (KeyType::ML_DSA_65, 1952, 3309),
        }
    }
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Jwk {
    #[serde(skip_serializing_if = "Option::is_none")]
    alg: Option<Algorithm>,
    #[serde(skip_serializing_if = "Option::is_none")]
    crv: Option<String>,
    kty: String,
    #[serde(rename = "pub", skip_serializing_if = "Option::is_none")]
    public: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    x: Option<String>,
}
impl Jwk {
    fn new(alg: Algorithm, raw: &[u8]) -> Self {
        let pq = alg == Algorithm::Ml65;
        Self {
            alg: pq.then_some(alg),
            crv: (!pq).then(|| "Ed25519".into()),
            kty: if pq { "AKP" } else { "OKP" }.into(),
            public: pq.then(|| B64.encode(raw)),
            x: (!pq).then(|| B64.encode(raw)),
        }
    }
    // Members are declared in lexicographic order, with only mandatory fields.
    fn fingerprint(&self) -> Result<String> {
        Ok(B64.encode(sha256(&serde_json::to_vec(self)?)))
    }
    fn raw(&self, alg: Algorithm) -> Result<Vec<u8>> {
        let raw = B64.decode(
            match alg {
                Algorithm::Ed25519 => self.x.as_ref(),
                Algorithm::Ml65 => self.public.as_ref(),
            }
            .ok_or_else(|| anyhow::anyhow!("JWK incompleta"))?,
        )?;
        ensure!(
            raw.len() == alg.params().1
                && serde_json::to_vec(self)? == serde_json::to_vec(&Self::new(alg, &raw))?,
            "JWK incompatible"
        );
        Ok(raw)
    }
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Header {
    alg: Algorithm,
    typ: String,
    jwk: Jwk,
}
#[derive(Serialize, Deserialize, PartialEq)]
#[serde(deny_unknown_fields)]
struct Manifest {
    v: u8,
    purpose: String,
    bytes: String,
    sha256: String,
}
fn manifest(path: &Path) -> Result<Manifest> {
    let (n, h) = files::digest(path)?;
    Ok(Manifest {
        v: 1,
        purpose: "sello.document".into(),
        bytes: n.to_string(),
        sha256: B64.encode(h),
    })
}
const TYPE: &str = "sello+jws";
const POLICY: &str = "sello-policy+jws";
pub fn create(alg: Algorithm) -> Result<Value> {
    let mut seed = Zeroizing::new([0; 32]);
    openssl::rand::rand_priv_bytes(&mut seed[..])?;
    let key = alg.key(&seed)?;
    let jwk = Jwk::new(alg, &key.raw_public_key()?);
    let fp = jwk.fingerprint()?;
    store::save(&fp, &seed)?;
    Ok(
        json!({"alg":alg,"huella":fp,"jwk":jwk,"almacen":if cfg!(feature="session-only"){"sesion-linux-3600s"}else{"sistema"}}),
    )
}
pub fn forget(fp: &str) -> Result<()> {
    store::forget(fp)
}
pub fn sign(alg: Algorithm, fp: &str, path: &Path, dest: &Path) -> Result<Value> {
    sign_seed(alg, fp, path, dest, &store::load(fp)?, false)
}
pub fn sign_seed(
    alg: Algorithm,
    fp: &str,
    path: &Path,
    dest: &Path,
    seed: &Zeroizing<[u8; 32]>,
    policy: bool,
) -> Result<Value> {
    let m = if policy {
        policy::checked_manifest(path)?
    } else {
        manifest(path)?
    };
    let key = alg.key(seed)?;
    let jwk = Jwk::new(alg, &key.raw_public_key()?);
    ensure!(jwk.fingerprint()? == fp, "clave o algoritmo incorrectos");
    let header = Header {
        alg,
        typ: if policy { POLICY } else { TYPE }.into(),
        jwk,
    };
    let input = format!(
        "{}.{}",
        B64.encode(serde_json::to_vec(&header)?),
        B64.encode(serde_json::to_vec(&m)?)
    );
    let sig = Signer::new_without_digest(&key)?.sign_oneshot_to_vec(input.as_bytes())?;
    let jws = format!("{input}.{}", B64.encode(&sig));
    let (h, parsed, valid) = inspect(alg, &jws, policy)?;
    ensure!(
        valid && m == parsed && h.jwk.fingerprint()? == fp,
        "falló autoverificación"
    );
    files::publish(dest, jws.as_bytes())?;
    Ok(
        json!({"alg":alg,"huella":fp,"bytes":m.bytes,"firma_bytes":sig.len(),"evidencia_bytes":jws.len(),"sha256":m.sha256}),
    )
}
fn inspect(expected: Algorithm, jws: &str, policy: bool) -> Result<(Header, Manifest, bool)> {
    let (input, sig) = jws
        .rsplit_once('.')
        .ok_or_else(|| anyhow::anyhow!("falta firma"))?;
    let (h, p) = input
        .split_once('.')
        .ok_or_else(|| anyhow::anyhow!("falta manifiesto"))?;
    let hb = B64.decode(h)?;
    let header: Header = serde_json::from_slice(&hb)?;
    ensure!(
        header.alg == expected && header.typ == if policy { POLICY } else { TYPE },
        "perfil fuera de política"
    );
    // v1 accepts only the exact wire encoding, including JWK fields (no null).
    ensure!(
        serde_json::to_vec(&header)? == hb,
        "cabecera fuera del perfil v1"
    );
    let (kind, _, sig_len) = expected.params();
    let key = PKey::public_key_from_raw_bytes_ex(None, kind, None, &header.jwk.raw(expected)?)?;
    let s = B64.decode(sig)?;
    let valid = s.len() == sig_len
        && Verifier::new_without_digest(&key)?.verify_oneshot(&s, input.as_bytes())?;
    let pb = B64.decode(p)?;
    let m: Manifest = serde_json::from_slice(&pb)?;
    ensure!(
        m.v == 1
            && m.purpose
                == if policy {
                    "sello.policy"
                } else {
                    "sello.document"
                }
            && m.bytes.parse::<u64>()?.to_string() == m.bytes
            && B64.decode(&m.sha256)?.len() == 32
            && serde_json::to_vec(&m)? == pb,
        "manifiesto fuera de perfil"
    );
    Ok((header, m, valid))
}
pub fn verify(
    expected: Algorithm,
    path: &Path,
    evidence: &Path,
    pin: Option<&str>,
) -> Result<(u8, Value)> {
    let (h, m, valid) = inspect(expected, &files::evidence(evidence)?, false)?;
    let fp = h.jwk.fingerprint()?;
    let known = pin == Some(&fp);
    let (code, integrity) = if !valid {
        (4, "indeterminada")
    } else if manifest(path)? != m {
        (3, "diferente")
    } else if !known {
        (2, "coincide")
    } else {
        (0, "coincide")
    };
    Ok((
        code,
        json!({"alg":expected,"firma_valida":valid,"integridad":integrity,"huella":fp,
 "clave":if known{"huella confirmada"}else{"desconocida"},"identidad":"sin acreditar","certificado":"no aplica","revocacion":"no evaluada","tiempo":"sin acreditar","codigo":code}),
    ))
}

#[cfg(test)]
mod tests {
    use super::*;
    fn unhex(h: &str) -> Vec<u8> {
        (0..h.len())
            .step_by(2)
            .map(|i| u8::from_str_radix(&h[i..i + 2], 16).unwrap())
            .collect()
    }
    #[test]
    fn acvp_keygen_65() {
        let test: Vec<Value> = serde_json::from_str(include_str!("../tests/acvp.json")).unwrap();
        assert_eq!(test.len(), 25);
        for v in test {
            let seed = unhex(v["seed"].as_str().unwrap()).try_into().unwrap();
            let key = Algorithm::Ml65.key(&seed).unwrap();
            assert_eq!(
                sha256(&key.raw_public_key().unwrap()).to_vec(),
                unhex(v["pk_sha256"].as_str().unwrap()),
                "tcId {}",
                v["tcId"]
            );
        }
    }
    #[test]
    fn rfc8032_test_1() {
        let seed = unhex("9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60")
            .try_into()
            .unwrap();
        let key = Algorithm::Ed25519.key(&seed).unwrap();
        assert_eq!(
            key.raw_public_key().unwrap(),
            unhex("d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a")
        );
        let sig = Signer::new_without_digest(&key)
            .unwrap()
            .sign_oneshot_to_vec(b"")
            .unwrap();
        assert_eq!(
            sig,
            unhex(
                "e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b"
            )
        );
    }
}

#[cfg(test)]
mod regression {
    use super::*;
    #[test]
    fn public_approvals() {
        let v = Path::new(env!("CARGO_MANIFEST_DIR")).join("vectors/aprobacion");
        let pins: Value =
            serde_json::from_slice(&std::fs::read(v.join("huellas.json")).unwrap()).unwrap();
        let alg = Algorithm::parse(pins["alg"].as_str().unwrap()).unwrap();
        let run = |fingerprint: &str, revision, doc: &str, case: &str| {
            approval::review(
                approval::Authority {
                    algorithm: alg,
                    fingerprint,
                    revision,
                },
                &v.join("SELLO-regla.json"),
                Some(&v.join("SELLO-regla.json.sello.jws")),
                &v.join(doc),
                &v.join(case),
            )
        };
        let pin = pins["autoridad"].as_str().unwrap();
        for (case, code) in [("aprobado", 0), ("incompleto", 2), ("rechazado", 3)] {
            let (got, r) = run(pin, 1, "contrato.txt", case).unwrap();
            assert_eq!((got, r["estado"].as_str()), (code, Some(case)));
        }
        // Decisions about another document never count.
        let (code, r) = run(pin, 1, "huellas.json", "aprobado").unwrap();
        assert!(code == 2 && r["decisiones"][0]["valida"] == false);
        assert!(run(&"A".repeat(43), 1, "contrato.txt", "aprobado").is_err());
        assert!(run(pin, 2, "contrato.txt", "aprobado").is_err());
    }
    #[test]
    fn public_inventory() {
        let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("vectors/inventario");
        let pins: Value =
            serde_json::from_str(include_str!("../vectors/inventario/huellas.json")).unwrap();
        for name in ["Ed25519", "ML-DSA-65"] {
            let alg = Algorithm::parse(name).unwrap();
            let pin = pins[name].as_str();
            let copy = tempfile::tempdir().unwrap();
            for f in std::fs::read_dir(root.join(name)).unwrap() {
                let f = f.unwrap();
                std::fs::copy(f.path(), copy.path().join(f.file_name())).unwrap();
            }
            let review = |pin| inventory::review(alg, copy.path(), pin).unwrap();
            assert_eq!(review(pin).0, 0);
            assert_eq!(review(None).0, 2);
            assert_eq!(review(Some("x")).1["conjunto"], "sin evaluar");
            let (a, b) = (copy.path().join("acta.txt"), copy.path().join("b.txt"));
            std::fs::rename(&a, &b).unwrap();
            let (code, v) = review(pin);
            assert_eq!(
                (code, &v["renombrados"][0]["inventario"]),
                (3, &json!("acta.txt"))
            );
            std::fs::remove_file(&b).unwrap();
            let (code, v) = review(pin);
            assert_eq!((code, &v["faltan"][0]["archivo"]), (3, &json!("acta.txt")));
            std::fs::write(&a, "otro").unwrap();
            let (code, v) = review(pin);
            assert_eq!((code, &v["distintos"][0]), (3, &json!("acta.txt")));
            let doc = copy.path().join("SELLO-inventario.json");
            std::fs::write(&doc, "{}").unwrap();
            let (code, v) = review(pin);
            assert_eq!((code, &v["conjunto"]), (3, &json!("sin evaluar")));
        }
    }
    #[test]
    fn public_v1_files() {
        let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("vectors");
        let doc = root.join("ejemplo.txt");
        let pins: Value = serde_json::from_str(include_str!("../vectors/huellas.json")).unwrap();
        for name in ["Ed25519", "ML-DSA-65"] {
            let evidence = root.join(format!("{name}.jws"));
            let algorithm = Algorithm::parse(name).unwrap();
            assert_eq!(verify(algorithm, &doc, &evidence, None).unwrap().0, 2);
            assert_eq!(
                verify(algorithm, &doc, &evidence, pins[name].as_str())
                    .unwrap()
                    .0,
                0
            );
        }
    }
}
