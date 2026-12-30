"""Actualizador local de SELLO web. No importa claves privadas ni ejecuta el HTML."""
import argparse
import base64
from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path
import re
import sys

from instalar import read, replace, verify

PRODUCT = 'sello.web.stable.v1'
ROTATION = 'sello.web.rotation.v1'


def require(ok, message):
    if not ok:
        raise ValueError(message)


def wire(obj):
    return json.dumps(obj, separators=(',', ':'), ensure_ascii=True).encode()


def sha(data):
    return hashlib.sha256(data).digest()


def encode(data):
    return base64.urlsafe_b64encode(data).rstrip(b'=').decode()


def decode(value, size):
    require(isinstance(value, str) and re.fullmatch('[a-zA-Z0-9_-]+', value),
            'Base64url inválida.')
    raw = base64.urlsafe_b64decode(value + '=' * (-len(value) % 4))
    require(len(raw) == size and encode(raw) == value, 'Tamaño o codificación inválida.')
    return raw


def version(value):
    require(isinstance(value, str) and re.fullmatch(r'(0|[1-9][0-9]{0,5})(\.(0|[1-9][0-9]{0,5})){2}', value),
            'Indica una versión estable de tres números.')
    return tuple(map(int, value.split('.')))


def manifest(v, data):
    version(v)
    return wire(dict(product=PRODUCT, version=v, size=len(data), sha256=sha(data).hex()))


def rotation(old, new):
    decode(old, 32)
    decode(new, 32)
    require(old != new, 'La huella nueva debe ser distinta de la actual.')
    return wire({'product': ROTATION, 'from': old, 'to': new})


def authenticate(raw, evidence, pin):
    """Comprueba una evidencia SELLO v1 Ed25519 emitida por la huella indicada."""
    from cryptography.exceptions import InvalidSignature
    from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
    decode(pin, 32)
    require(len(raw) <= 1024 and len(evidence) <= 2048, 'Manifiesto o firma demasiado grande.')
    header, payload, signature = evidence.decode('ascii').split('.')
    parsed = json.loads(base64.urlsafe_b64decode(header + '=' * (-len(header) % 4)))
    x = parsed['jwk']['x']
    public = dict(crv='Ed25519', kty='OKP', x=x)
    key = Ed25519PublicKey.from_public_bytes(decode(x, 32))
    require(header == encode(wire(dict(alg='Ed25519', typ='sello+jws', jwk=public))),
            'Perfil de firma incompatible.')
    require(encode(sha(wire(public))) == pin, 'Emisor de actualización desconocido.')
    expected = dict(v=1, purpose='sello.document', bytes=str(len(raw)), sha256=encode(sha(raw)))
    require(payload == encode(wire(expected)), 'El manifiesto no coincide con la evidencia.')
    try:
        key.verify(decode(signature, 64), (header + '.' + payload).encode('ascii'))
    except InvalidSignature as error:
        raise ValueError('Firma del manifiesto inválida.') from error


def validate_rotation(raw, old_evidence, new_evidence, pin):
    # The current key authorizes the change. The new key proves possession.
    authenticate(raw, old_evidence, pin)
    target = json.loads(raw)['to']
    require(raw == rotation(pin, target), 'Rotación incompatible con la huella fijada.')
    authenticate(raw, new_evidence, target)
    return target


def validate(raw, evidence, data, pin):
    authenticate(raw, evidence, pin)
    v = json.loads(raw)['version']
    require(raw == manifest(v, data), 'Producto, versión, longitud o contenido incorrectos.')
    return v


@contextmanager
def exclusive(directory):
    lock = directory / 'update.lock'
    require(not lock.is_symlink(), 'Ruta de bloqueo no admitida.')
    with lock.open('a+b') as handle:
        if os.name == 'nt':
            import msvcrt
            handle.seek(0)
            msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(handle.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        yield


def run(folder, command, arg=None):
    active = folder / 'SELLO.html'
    directory = folder / '.sello-updates'
    require(folder.is_dir() and not folder.is_symlink() and not directory.is_symlink(),
            'Instala primero SELLO en una carpeta local.')
    directory.mkdir(exist_ok=True, mode=0o700)
    state = directory / 'state.json'
    require(not state.is_symlink(), 'Estado local inválido.')
    with exclusive(directory):
        current = read(active)
        digest = sha(current).hex()
        if command == 'confiar':
            require(not state.exists(), 'Ya hay una huella fijada. No se reemplazará.')
            base = verify(current)
            version(base)
            decode(arg, 32)
            replace(state, wire(dict(pin=arg, highest=base, current=[base, digest])))
            return 'Huella fijada · ' + arg
        require(state.is_file(), 'Primero registra una huella confirmada por otro canal.')
        info = json.loads(read(state))
        if 'pending' in info:
            # Reconcile a process exit between the two atomic renames.
            pending = info.pop('pending')
            if digest == pending['current'][1]:
                info = pending
            else:
                require(digest == info['current'][1], 'Estado interrumpido incoherente.')
            replace(state, wire(info))
        require(digest == info['current'][1], 'El archivo activo cambió fuera del actualizador.')
        if command == 'estado':
            return 'Activa {} · Máxima {} · Huella {}'.format(info['current'][0], info['highest'], info['pin'])
        if command == 'rotar':
            target = validate_rotation(read(arg / 'rotation.json'), read(arg / 'rotation.actual.jws'),
                                       read(arg / 'rotation.nueva.jws'), info['pin'])
            retired = info.get('retired', [])
            require(target not in retired, 'La huella nueva ya fue retirada en este equipo.')
            # One atomic rename. Version, backup and rollback limits do not change.
            replace(state, wire(dict(info, pin=target, retired=retired + [info['pin']])))
            return 'Huella sustituida · ' + target
        if command == 'volver':
            require('previous' in info, 'No hay copia anterior.')
            target = info['previous']
            require(re.fullmatch('[a-f0-9]{64}', target[1]), 'Huella de respaldo inválida.')
            data = read(directory / (target[1] + '.html'))
            require(sha(data).hex() == target[1], 'Respaldo dañado.')
            updated = dict(info, current=target)
            del updated['previous']
        else:
            require(command in ('comprobar', 'aplicar'), 'Operación no admitida.')
            data = read(arg / 'SELLO.html')
            v = validate(read(arg / 'release.json'), read(arg / 'release.json.sello.jws'),
                         data, info['pin'])
            require(version(v) > version(info['highest']), 'Versión ya instalada o anterior.')
            require(sha(data).hex() != digest, 'El contenido ya está activo.')
            if command == 'comprobar':
                return 'Firma y contenido verificados · ' + v
            backup = directory / (digest + '.html')
            if backup.exists() or backup.is_symlink():
                require(read(backup) == current, 'Respaldo anterior incompatible.')
            else:
                replace(backup, current)
            updated = dict(info, highest=v, current=[v, sha(data).hex()],
                           previous=info['current'])
        replace(state, wire(dict(info, pending=updated)))
        try:
            replace(active, data)
            require(read(active) == data, 'La comprobación posterior falló.')
        except (OSError, ValueError):
            if not active.is_symlink() and (not active.exists() or read(active) != current):
                replace(active, current)
            raise
        replace(state, wire(updated))
        return 'Versión activa · ' + updated['current'][0]


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--carpeta', type=Path, default=Path.home() / 'SELLO-Piloto')
    commands = parser.add_subparsers(dest='command', required=True)
    commands.add_parser('estado')
    commands.add_parser('volver')
    commands.add_parser('confiar').add_argument('huella', type=str.strip)
    sub = commands.add_parser('preparar-rotacion')
    sub.add_argument('paquete', type=Path)
    sub.add_argument('actual', type=str.strip)
    sub.add_argument('nueva', type=str.strip)
    for command in ('comprobar', 'aplicar', 'rotar', 'preparar'):
        sub = commands.add_parser(command)
        sub.add_argument('paquete', type=Path)
        if command == 'preparar':
            sub.add_argument('version')
    # A base64url fingerprint may start with a dash. The space keeps it positional.
    args = parser.parse_args([' ' + a if re.fullmatch('-[a-zA-Z0-9_-]{42}', a) else a
                              for a in (sys.argv[1:] if argv is None else argv)])
    try:
        if args.command == 'preparar':
            raw = manifest(args.version, read(args.paquete / 'SELLO.html'))
            with (args.paquete / 'release.json').open('xb') as out:
                out.write(raw)
            print('Firma release.json desde SELLO con la identidad de distribución.')
        elif args.command == 'preparar-rotacion':
            raw = rotation(args.actual, args.nueva)
            with (args.paquete / 'rotation.json').open('xb') as out:
                out.write(raw)
            print('Firma rotation.json desde SELLO con la identidad actual y con la nueva.')
        else:
            print(run(args.carpeta, args.command, getattr(args, 'paquete', getattr(args, 'huella', None))))
    except ImportError:
        parser.error('Se requiere cryptography para comprobar las firmas.')
    except (OSError, ValueError, TypeError, KeyError, IndexError, RecursionError) as exc:
        parser.error(str(exc)[:240])


if __name__ == '__main__':
    main()
