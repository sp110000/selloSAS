//! Evaluates signed `sello.act.v1` decisions against a signed `sello.rule.v1`.
use super::*;
use anyhow::Context;
use std::collections::{HashMap, HashSet};
use unicode_normalization::UnicodeNormalization;

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Rule {
    format: String,
    scope: String,
    revision: u64,
    until: String,
    roles: Vec<Role>,
    members: Vec<Member>,
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Role {
    name: String,
    need: usize,
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Member {
    name: String,
    role: String,
    alg: String,
    fp: String,
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Act {
    format: String,
    rule: String,
    document: Document,
    member: String,
    role: String,
    decision: String,
    note: String,
    at: String,
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Document {
    size: u64,
    sha256: String,
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct ActFile {
    format: String,
    act: String,
    jws: String,
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct RuleFile {
    format: String,
    rule: String,
    jws: String,
}

fn text(s: &str, max: usize) -> bool {
    let blank = |c: char| (c.is_whitespace() && c != '\u{85}') || c == '\u{feff}';
    !s.is_empty()
        && s.encode_utf16().count() <= max
        && !s.starts_with(blank)
        && !s.ends_with(blank)
        && !s.chars().any(|c| {
            matches!(c, '\0'..='\u{1f}' | '\u{200b}'..='\u{200f}' | '\u{202a}'..='\u{202e}' | '\u{2066}'..='\u{2069}')
        })
}
fn same(s: &str) -> String {
    s.nfc().collect::<String>().to_lowercase()
}
fn digest(s: &str) -> bool {
    s.len() == 43
        && s.bytes()
            .all(|c| c.is_ascii_alphanumeric() || c == b'-' || c == b'_')
}
fn shape(s: &str, mask: &str) -> bool {
    s.len() == mask.len()
        && s.bytes().zip(mask.bytes()).all(|(c, m)| {
            if m == b'0' {
                c.is_ascii_digit()
            } else {
                c == m
            }
        })
}
fn day(s: &str) -> bool {
    if !shape(s, "0000-00-00") {
        return false;
    }
    let n = |r: std::ops::Range<usize>| s[r].parse::<u32>().unwrap_or(0);
    let (y, m, d) = (n(0..4), n(5..7), n(8..10));
    let leap = y % 4 == 0 && (y % 100 != 0 || y % 400 == 0);
    let last = match m {
        2 => 28 + u32::from(leap),
        4 | 6 | 9 | 11 => 30,
        1..=12 => 31,
        _ => 0,
    };
    (1..=last).contains(&d)
}
fn instant(s: &str) -> bool {
    shape(s, "0000-00-00T00:00:00.000Z")
        && day(&s[..10])
        && &s[11..13] < "24"
        && &s[14..16] < "60"
        && &s[17..19] < "60"
}
fn today() -> Result<String> {
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)?
        .as_secs();
    // Days to civil date, proleptic Gregorian calendar.
    let z = secs / 86_400 + 719_468;
    let (era, doe) = (z / 146_097, z % 146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = yoe + era * 400 + u64::from(month <= 2);
    Ok(format!(
        "{year:04}-{month:02}-{:02}",
        doy - (153 * mp + 2) / 5 + 1
    ))
}
fn canonical<T: Serialize + for<'a> Deserialize<'a>>(bytes: &[u8]) -> Result<T> {
    let v: T = serde_json::from_slice(bytes)?;
    ensure!(serde_json::to_vec(&v)? == bytes, "formato no canónico");
    Ok(v)
}
fn rule(bytes: &[u8]) -> Result<Rule> {
    let r: Rule = canonical(bytes)?;
    ensure!(
        r.format == "sello.rule.v1"
            && text(&r.scope, 120)
            && (1..=1_000_000).contains(&r.revision)
            && (r.until.is_empty() || day(&r.until))
            && (1..=200).contains(&r.members.len())
            && (1..=10).contains(&r.roles.len()),
        "regla incompatible"
    );
    let mut roles = HashSet::new();
    for x in &r.roles {
        let count = r.members.iter().filter(|m| m.role == x.name).count();
        ensure!(
            text(&x.name, 60) && roles.insert(same(&x.name)) && (1..=count).contains(&x.need),
            "rol inválido"
        );
    }
    let (mut people, mut keys) = (HashSet::new(), HashSet::new());
    for m in &r.members {
        ensure!(
            text(&m.name, 80)
                && matches!(m.alg.as_str(), "Ed25519" | "ML-DSA-65")
                && digest(&m.fp)
                && people.insert(same(&m.name))
                && keys.insert(&m.fp)
                && r.roles.iter().any(|x| x.name == m.role),
            "responsable inválido o repetido"
        );
    }
    Ok(r)
}
fn act(bytes: &[u8]) -> Result<(Act, String, String)> {
    let f: ActFile = canonical(bytes)?;
    let a: Act = canonical(f.act.as_bytes())?;
    ensure!(
        f.format == "sello.act.file.v1"
            && a.format == "sello.act.v1"
            && digest(&a.rule)
            && digest(&a.document.sha256)
            && a.document.size <= 9_007_199_254_740_991
            && text(&a.member, 80)
            && text(&a.role, 60)
            && matches!(a.decision.as_str(), "aprobado" | "rechazado")
            && (a.note.is_empty() || text(&a.note, 500))
            && (a.decision == "aprobado" || !a.note.is_empty())
            && instant(&a.at),
        "decisión incompatible"
    );
    Ok((a, f.act, f.jws))
}
fn signed(alg: Algorithm, jws: &str, bytes: &[u8], fp: &str) -> Result<bool> {
    ensure!(jws.len() <= 16_384, "evidencia demasiado grande para v1");
    let (h, m, valid) = inspect(alg, jws, false)?;
    Ok(valid
        && h.jwk.fingerprint()? == fp
        && m.sha256 == B64.encode(sha256(bytes))
        && m.bytes == bytes.len().to_string())
}

pub struct Authority<'a> {
    pub algorithm: Algorithm,
    pub fingerprint: &'a str,
    /// Oldest acceptable revision. This command keeps no state of its own.
    pub revision: u64,
}

/// Exit codes: 0 approved under a rule in force, 2 decisions missing or rule
/// expired, 3 refused. Without separate evidence the rule is a `.sello-regla` file.
/// An unauthenticated or older rule is an error.
pub fn review(
    authority: Authority,
    rule_path: &Path,
    evidence: Option<&Path>,
    document: &Path,
    folder: &Path,
) -> Result<(u8, Value)> {
    let (raw, jws) = match evidence {
        Some(path) => (files::bounded(rule_path, 262_144)?, files::evidence(path)?),
        None => {
            let f: RuleFile = canonical(&files::bounded(rule_path, 1_048_576)?)?;
            ensure!(
                f.format == "sello.rule.file.v1" && f.rule.len() <= 262_144,
                "regla incompatible"
            );
            (f.rule.into_bytes(), f.jws)
        }
    };
    ensure!(
        signed(authority.algorithm, &jws, &raw, authority.fingerprint)?,
        "la autoridad indicada no firmó esta regla"
    );
    let r = rule(&raw)?;
    ensure!(
        r.revision >= authority.revision,
        "la regla es anterior a la revisión exigida"
    );
    let id = B64.encode(sha256(&raw));
    let (size, sum) = files::digest(document)?;
    let sum = B64.encode(sum);
    let mut paths = Vec::new();
    for item in std::fs::read_dir(folder)? {
        let path = item?.path();
        if path.extension().is_some_and(|x| x == "sello-acto") {
            paths.push(path);
        }
    }
    ensure!(paths.len() <= 400, "más de 400 decisiones");
    paths.sort();
    let mut decided: HashMap<&str, bool> = HashMap::new();
    let mut acts = Vec::new();
    for path in &paths {
        let check = || -> Result<(&Member, Act)> {
            let (a, text, jws) = act(&files::bounded(path, 65_536)?)?;
            ensure!(a.rule == id, "corresponde a otra regla o revisión");
            ensure!(
                a.document.sha256 == sum && a.document.size == size,
                "corresponde a otro documento"
            );
            let m = r
                .members
                .iter()
                .find(|m| m.name == a.member && m.role == a.role)
                .context("el firmante no figura en la regla")?;
            ensure!(
                signed(Algorithm::parse(&m.alg)?, &jws, text.as_bytes(), &m.fp)?,
                "la firma no corresponde al responsable"
            );
            Ok((m, a))
        };
        let file = path
            .file_name()
            .map(|n| n.to_string_lossy().into_owned())
            .unwrap_or_default();
        acts.push(match check() {
            Ok((m, a)) => {
                // A refusal prevails over an approval by the same person.
                *decided.entry(&m.name).or_insert(true) &= a.decision == "aprobado";
                json!({"archivo":file,"valida":true,"responsable":a.member,"rol":a.role,
                    "decision":a.decision,"observacion":a.note,"hora_declarada":a.at})
            }
            Err(e) => json!({"archivo":file,"valida":false,"motivo":e.to_string()}),
        });
    }
    let mut complete = true;
    let roles: Vec<_> = r
        .roles
        .iter()
        .map(|x| {
            let of = |want: Option<bool>| -> Vec<&str> {
                r.members
                    .iter()
                    .filter(|m| m.role == x.name && decided.get(m.name.as_str()).copied() == want)
                    .map(|m| m.name.as_str())
                    .collect()
            };
            let approved = of(Some(true));
            complete &= approved.len() >= x.need;
            json!({"rol":x.name,"necesarias":x.need,"aprobaron":approved,
                "rechazaron":of(Some(false)),"pendientes":of(None)})
        })
        .collect();
    let refused = decided.values().any(|ok| !ok);
    let expired = !r.until.is_empty() && today()? > r.until;
    let (state, code) = if refused {
        ("rechazado", 3)
    } else if !complete {
        ("incompleto", 2)
    } else {
        ("aprobado", if expired { 2 } else { 0 })
    };
    Ok((
        code,
        json!({"estado":state,"dependencia":r.scope,"revision":r.revision,"regla":id,
        "autoridad":authority.fingerprint,"regla_vencida":expired,
        "documento":{"size":size,"sha256":sum},"roles":roles,"decisiones":acts,
        "identidad":"sin acreditar","tiempo":"declarado","codigo":code}),
    ))
}

#[cfg(test)]
mod tests {
    use super::*;
    fn doc() -> Value {
        serde_json::to_value(Rule {
            format: "sello.rule.v1".into(),
            scope: "Área".into(),
            revision: 1,
            until: "2028-02-29".into(),
            roles: vec![Role {
                name: "Firma".into(),
                need: 1,
            }],
            members: vec![Member {
                name: "Ana".into(),
                role: "Firma".into(),
                alg: "Ed25519".into(),
                fp: "A".repeat(43),
            }],
        })
        .unwrap()
    }
    fn wire(v: Value) -> Vec<u8> {
        serde_json::to_vec(&serde_json::from_value::<Rule>(v).unwrap()).unwrap()
    }
    #[test]
    fn strict_rule() {
        assert!(rule(&wire(doc())).is_ok());
        for (path, bad) in [
            ("/scope", json!(" x")),
            ("/scope", json!("a\u{202e}")),
            ("/revision", json!(0)),
            ("/until", json!("2027-02-29")),
            ("/until", json!("2027-13-01")),
            ("/roles/0/need", json!(2)),
            ("/roles/0/need", json!(0)),
            ("/roles/0/name", json!("Otro")),
            ("/members/0/fp", json!("A")),
            ("/members/0/alg", json!("RS256")),
        ] {
            let mut v = doc();
            *v.pointer_mut(path).unwrap() = bad;
            assert!(rule(&wire(v)).is_err(), "{path}");
        }
        // One person, one key: neither may appear twice.
        for (name, fp) in [("ANA", "B"), ("Luis", "A")] {
            let mut v = doc();
            let mut m = v["members"][0].clone();
            m["name"] = json!(name);
            m["fp"] = json!(fp.repeat(43));
            v["members"].as_array_mut().unwrap().push(m);
            assert!(rule(&wire(v)).is_err(), "{name}");
        }
        let mut spaced = wire(doc());
        spaced.push(b' ');
        assert!(rule(&spaced).is_err());
    }
    #[test]
    fn dates() {
        assert!(day(&today().unwrap()) && today().unwrap().as_str() > "2026-01-01");
        assert!(instant("2026-12-30T23:59:59.999Z"));
        for s in ["2026-12-30T24:00:00.000Z", "2026-12-30T23:59:59Z", "ñ"] {
            assert!(!instant(s), "{s}");
        }
    }
}
