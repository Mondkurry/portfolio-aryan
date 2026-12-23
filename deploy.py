"""Deploy a built release while protecting unmanaged and host-modified files."""
import hashlib
import json
import os
import sys
import tempfile
from pathlib import Path
from zipfile import ZipFile
import fcntl
import nixihost

def digest(data):
    return hashlib.sha256(data).hexdigest()

def safe_path(root, name):
    parts = name.split("/")
    if not parts or any(not p or p in (".", "..") or p.startswith(".") for p in parts) or "\\" in name:
        raise ValueError(f"Unsafe release path: {name!r}")
    path = root
    for part in parts:
        path = path / part
        if path.is_symlink():
            raise ValueError(f"Symlink in deployment path: {path}")
    return path

def atomic_write(path, data, mode):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temp_name = tempfile.mkstemp(prefix=".deploy-", dir=path.parent)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        os.chmod(temp_name, mode)
        os.replace(temp_name, path)
    finally:
        if os.path.exists(temp_name):
            os.unlink(temp_name)

def deploy(archive, root, state):
    root = Path(root).resolve()
    state = Path(state).resolve()
    if not root.is_dir() or state == root or root in state.parents:
        raise ValueError("Target must exist and state must be outside it")
    state.parent.mkdir(parents=True, exist_ok=True)
    with open(str(state) + ".lock", "a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        old = json.loads(state.read_text()) if state.exists() else {}
        if not isinstance(old, dict) or any(not isinstance(k, str) or not isinstance(v, str) or len(v) != 64 for k, v in old.items()):
            raise ValueError("Invalid deployment manifest")
        with ZipFile(archive) as z:
            names = z.namelist()
            if len(names) != len(set(names)) or "index.html" not in names:
                raise ValueError("Invalid release archive")
            new = {name: z.read(name) for name in names}
        hashes = {name: digest(data) for name, data in new.items()}
        paths = {name: safe_path(root, name) for name in set(old) | set(new)}
        for name, path in paths.items():
            if path.exists():
                if not path.is_file():
                    raise ValueError(f"Not a regular file: {path}")
                current = digest(path.read_bytes())
                if current not in (old.get(name), hashes.get(name)):
                    raise ValueError(f"Host file changed; refusing to overwrite: {path}")
        for name, data in new.items():
            path = paths[name]
            if not path.exists() or digest(path.read_bytes()) != hashes[name]:
                atomic_write(path, data, 0o644)
        for name in set(old) - set(new):
            path = paths[name]
            if path.exists():
                path.unlink()
        atomic_write(state, json.dumps(hashes, sort_keys=True, indent=2).encode(), 0o600)
        print(f"Deployed {len(new)} files; removed {len(set(old) - set(new))} managed paths")

def approved_stage(archive, root, state, approved):
    # Future builds stay in staging until the reviewed manifest hash is updated.
    home = Path.home()
    stage = home / "portfolio-pipeline-test"
    manifest = home / "portfolio-pipeline-test-manifest.json"
    if (root != home / "public_html" or state != home / "portfolio-live-manifest.json"
            or any(p.is_symlink() for p in (root, state, stage, manifest))):
        raise ValueError("Unexpected deployment path")
    raw = manifest.read_bytes()
    if digest(raw) != approved:
        print("Staged only. This release has no matching approval.")
        return False
    staged = json.loads(raw)
    with ZipFile(archive) as z:
        if {name: digest(z.read(name)) for name in z.namelist()} != staged:
            raise ValueError("Current build differs from approved staging")
    for name, expected in staged.items():
        if digest(safe_path(stage, name).read_bytes()) != expected:
            raise ValueError(f"Staged file changed: {name}")
    if set(json.loads(state.read_text())) != set(staged):
        raise ValueError("Review added or removed live paths before publishing")
    return True

def main():
    if len(sys.argv) != 3 and not (len(sys.argv) == 5 and sys.argv[3] == "--approved-stage"):
        raise SystemExit("Usage: deploy.py TARGET MANIFEST [--approved-stage SHA256]")
    root, state = map(Path, sys.argv[1:3])
    with tempfile.TemporaryDirectory() as temp:
        archive = Path(temp) / "release.zip"
        nixihost.build(archive)
        if len(sys.argv) == 3 or approved_stage(archive, root, state, sys.argv[4]):
            deploy(archive, root, state)

if __name__ == "__main__":
    main()

