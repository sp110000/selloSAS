//! Linux user keys on the caller's session keyring. No disk fallback.
use anyhow::{Result, ensure};
use std::{ffi::CString, io, os::raw::c_long};
use zeroize::Zeroizing;

const SESSION: c_long = -3;
const REVOKE: c_long = 3;
const SETPERM: c_long = 5;
const SEARCH: c_long = 10;
const READ: c_long = 11;
const TIMEOUT: c_long = 15;
const POSSESSOR_ONLY: c_long = 0x3f000000;

fn checked(n: c_long) -> Result<c_long> {
    if n < 0 {
        return Err(io::Error::last_os_error().into());
    }
    Ok(n)
}
fn ctl(op: c_long, id: c_long, a: c_long, b: c_long) -> Result<c_long> {
    // Linux keyctl(2): only synchronous operations. Pointer arguments below
    // reference buffers which live until the syscall has returned.
    checked(unsafe { libc::syscall(libc::SYS_keyctl, op, id, a, b, 0 as c_long) })
}
fn name(fp: &str) -> Result<CString> {
    ensure!(
        fp.len() == 43
            && fp
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_'),
        "huella no válida"
    );
    Ok(CString::new(format!("sello:v1:{fp}"))?)
}
fn find(fp: &str) -> Result<c_long> {
    let label = name(fp)?;
    ctl(
        SEARCH,
        SESSION,
        c"user".as_ptr() as c_long,
        label.as_ptr() as c_long,
    )
}
pub fn save(fp: &str, seed: &[u8; 32]) -> Result<()> {
    let label = name(fp)?;
    // add_key copies exactly the 32 bytes synchronously into kernel memory.
    let id = checked(unsafe {
        libc::syscall(
            libc::SYS_add_key,
            c"user".as_ptr(),
            label.as_ptr(),
            seed.as_ptr(),
            seed.len(),
            SESSION,
        )
    })?;
    if let Err(e) = ctl(SETPERM, id, POSSESSOR_ONLY, 0).and_then(|_| ctl(TIMEOUT, id, 3600, 0)) {
        let _ = ctl(REVOKE, id, 0, 0);
        return Err(e);
    }
    Ok(())
}
pub fn load(fp: &str) -> Result<Zeroizing<[u8; 32]>> {
    let mut bytes = Zeroizing::new([0u8; 32]);
    let n = ctl(READ, find(fp)?, bytes.as_mut_ptr() as c_long, 32)?;
    ensure!(n == 32, "clave no válida");
    Ok(bytes)
}
pub fn forget(fp: &str) -> Result<()> {
    ctl(REVOKE, find(fp)?, 0, 0)?;
    Ok(())
}
