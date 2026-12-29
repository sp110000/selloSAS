use anyhow::{Result, ensure};
use openssl::sha::Sha256;
#[cfg(unix)]
use std::os::unix::fs::{MetadataExt, OpenOptionsExt};
#[cfg(windows)]
use std::os::windows::fs::{MetadataExt, OpenOptionsExt};
use std::{
    fs::{self, File, Metadata, OpenOptions},
    io::{Read, Write},
    path::Path,
};
fn regular(path: &Path) -> Result<File> {
    let mut options = OpenOptions::new();
    options.read(true);
    #[cfg(unix)]
    options.custom_flags(libc::O_NOFOLLOW | libc::O_NONBLOCK);
    #[cfg(windows)]
    options.custom_flags(0x00200000).share_mode(1);
    let f = options.open(path)?;
    #[cfg(windows)]
    ensure!(
        f.metadata()?.file_attributes() & 0x400 == 0,
        "punto de reanálisis"
    );
    ensure!(f.metadata()?.is_file(), "se requiere archivo regular");
    Ok(f)
}
#[cfg(windows)]
fn stamp(m: Metadata) -> (u64, u64, u64) {
    (m.creation_time(), m.last_write_time(), m.len())
}
#[cfg(unix)]
fn stamp(m: Metadata) -> (u64, u64, u64, i64, i64, i64, i64) {
    (
        m.dev(),
        m.ino(),
        m.len(),
        m.mtime(),
        m.mtime_nsec(),
        m.ctime(),
        m.ctime_nsec(),
    )
}
pub fn digest(path: &Path) -> Result<(u64, [u8; 32])> {
    let mut f = regular(path)?;
    let initial = stamp(f.metadata()?);
    let mut sha = Sha256::new();
    let mut buf = vec![0; 1024 * 1024];
    let mut len = 0u64;
    loop {
        let n = f.read(&mut buf)?;
        if n == 0 {
            break;
        }
        len += n as u64;
        ensure!(len <= initial.2, "archivo en crecimiento");
        sha.update(&buf[..n]);
    }
    ensure!(
        len == initial.2
            && initial == stamp(f.metadata()?)
            && initial == stamp(fs::symlink_metadata(path)?),
        "archivo cambió durante la lectura"
    );
    Ok((len, sha.finish()))
}
pub fn evidence(path: &Path) -> Result<String> {
    let mut buf = String::new();
    regular(path)?.take(16385).read_to_string(&mut buf)?;
    ensure!(buf.len() <= 16384, "evidencia demasiado grande para v1");
    Ok(buf)
}
pub fn publish(path: &Path, data: &[u8]) -> Result<()> {
    let dir = path
        .parent()
        .filter(|p| !p.as_os_str().is_empty())
        .unwrap_or(Path::new("."));
    let mut f = tempfile::NamedTempFile::new_in(dir)?;
    f.write_all(data)?;
    f.as_file().sync_all()?;
    f.persist_noclobber(path)?;
    #[cfg(unix)]
    File::open(dir)?.sync_all()?;
    Ok(())
}
pub fn bounded(path: &Path, limit: u64) -> Result<Vec<u8>> {
    let mut buf = Vec::new();
    regular(path)?.take(limit + 1).read_to_end(&mut buf)?;
    ensure!(buf.len() as u64 <= limit, "objeto demasiado grande");
    Ok(buf)
}
