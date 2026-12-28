"""Write a reproducible tar.gz of the served files in the given directories."""

import gzip
import hashlib
import io
import json
import sys
import tarfile
from pathlib import Path


def pack(out, folders):
    files = {}
    with (
        out.open('wb') as stream,
        gzip.GzipFile(filename='', mode='wb', fileobj=stream, mtime=0, compresslevel=6) as gz,
    ):
        with tarfile.open(fileobj=gz, mode='w|', format=tarfile.USTAR_FORMAT) as archive:
            for folder in sorted(folders):
                if not folder.is_dir():
                    raise FileNotFoundError(folder)
                for path in sorted(folder.rglob('*')):
                    if any(part.startswith('.') for part in path.parts):
                        continue
                    if path.is_symlink():
                        raise ValueError(path)
                    if path.is_dir():
                        continue
                    entry = tarfile.TarInfo(path.as_posix())
                    data = path.read_bytes()
                    entry.size = len(data)
                    archive.addfile(entry, io.BytesIO(data))
                    files[entry.name] = dict(size=entry.size, sha256=hashlib.sha256(data).hexdigest())
    with out.open('rb') as f:
        digest = hashlib.file_digest(f, 'sha256').hexdigest()
    manifest = dict(size=out.stat().st_size, sha256=digest, files=files)
    out.with_name('manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    print(digest, len(files), 'files')


if __name__ == '__main__':
    pack(Path(sys.argv[1]), map(Path, sys.argv[2:]))
