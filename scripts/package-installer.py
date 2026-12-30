"""Package a verified CatPower release using the Unicode NSIS compiler on Windows."""
from pathlib import Path
import argparse, hashlib, json, re, subprocess, tempfile, zipfile

def sha256(data):
    return hashlib.sha256(data).hexdigest()

parser = argparse.ArgumentParser()
parser.add_argument("archive", type=Path)
parser.add_argument("expected_sha256")
parser.add_argument("makensis", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
if sha256(args.archive.read_bytes()) != args.expected_sha256.lower():
    raise ValueError("Unexpected release ZIP hash")
template = Path(__file__).with_name("installer.nsi").read_text(encoding="utf-8-sig")
with zipfile.ZipFile(args.archive) as z, tempfile.TemporaryDirectory(prefix="catpower-build-") as temp:
    stage = Path(temp)
    manifest = json.loads(z.read("manifest.json").decode("utf-8-sig"))
    v = manifest["version"]
    if not re.fullmatch(r"\d+\.\d+\.\d+", v) or manifest["channel"] != "preview":
        raise ValueError("Expected a beta release")
    target = args.output.resolve() / f"CatPower-v{v}-Setup.exe"
    if target.exists():
        raise FileExistsError(target)
    exe = f"CatPower-v{v}.exe"
    seen, dirs, remove, size = set(), set(), [], 0
    for item in manifest["files"]:
        name = item["path"]
        if name != exe and not name.startswith("assets/"):
            raise ValueError(name)
        if not re.fullmatch(r"[\w./-]+", name) or any(p in ("", ".", "..") for p in name.split("/")) or name.lower() in seen:
            raise ValueError(name)
        seen.add(name.lower())
        data = z.read(name)
        if sha256(data) != item["sha256"]:
            raise ValueError(name)
        dest = stage / "payload" / name
        dest.parent.mkdir(exist_ok=True, parents=True)
        dest.write_bytes(data)
        size += len(data)
        if name != exe:
            remove.append(f'Delete "$INSTDIR\\{Path(name)}"')
            dirs.update(p for p in Path(name).parents if p != Path("."))
    if exe.lower() not in seen or "assets/cat.ico" not in seen:
        raise ValueError("Incomplete release")
    for folder in sorted(dirs, key=lambda d: (-len(d.parts), str(d))):
        remove.append(f'RMDir "$INSTDIR\\{folder}"')
    (stage / "remove-assets.nsh").write_text("\n".join(remove), encoding="utf-8-sig")
    (stage / "installer.nsi").write_text(template.replace("@VERSION@", v).replace("@KIB@", str((size+1023)//1024)), encoding="utf-8-sig")
    subprocess.run([str(args.makensis.resolve()), "/V2", "installer.nsi"], cwd=stage, check=True)
    result = (stage / target.name).read_bytes()
    target.parent.mkdir(exist_ok=True, parents=True)
    with target.open("xb") as out:
        out.write(result)
    print(json.dumps(dict(name=target.name, bytes=len(result), sha256=sha256(result), files=len(seen))))
