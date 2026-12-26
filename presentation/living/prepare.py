"""Reconstruct the already-prepared living art from verified public parts."""
from pathlib import Path
import hashlib,json,zipfile,tempfile,shutil
here=Path(__file__).resolve().parent
def restore(root):
 spec=json.loads((root/'manifest.json').read_text())
 assert spec['schema']=='blackwater.living-art-pack.v1'
 sha=lambda f:hashlib.sha256(f).hexdigest()
 with tempfile.TemporaryDirectory(dir=here) as tmp:
  archive=Path(tmp)/'living-art.zip'
  h=hashlib.sha256();size=0
  with archive.open('wb') as out:
   for part in spec['parts']:
    assert part['name'].startswith('art-part-') and Path(part['name']).name==part['name']
    b=(root/'parts'/part['name']).read_bytes()
    if len(b)!=part['bytes'] or sha(b)!=part['sha256']:raise ValueError('Part checksum mismatch: '+part['name'])
    h.update(b);size+=len(b);out.write(b)
  if size!=spec['bytes'] or h.hexdigest()!=spec['sha256']:raise ValueError('Art archive checksum mismatch')
  with zipfile.ZipFile(archive) as z:
   expected={p['path']:p for p in spec['files']}
   if set(z.namelist())!=set(expected):raise ValueError('Unexpected art archive member')
   for name,e in expected.items():
    path=Path(name)
    if len(path.parts)!=2 or path.parts[0]!='art' or path.name in {'.','..'}:raise ValueError('Unexpected asset path')
    data=z.read(name)
    if len(data)!=e['bytes'] or sha(data)!=e['sha256']:raise ValueError('Asset checksum mismatch: '+name)
    p=Path(tmp)/name;p.parent.mkdir(exist_ok=True);p.write_bytes(data)
  # This directory is generated source art. Ordinary save files are unaffected.
  (here/'art').mkdir(exist_ok=True)
  for p in (Path(tmp)/'art').iterdir():shutil.copyfile(p,here/'art'/p.name)
 print("Verified and restored",len(spec["files"]),root.name,"source assets.")
restore(here/"asset-pack")
if (here/"asset-delta"/"manifest.json").exists():restore(here/"asset-delta")

# Native registered city assets, copied from exact versioned source registry.
import subprocess,sys
topo=here.parents[1]/"tools/topo-study"
if (topo/"metrics.json").is_file():
 for item in json.loads((topo/"metrics.json").read_text()):
  name=item["id"]+".glb"
  data=(topo/"models"/name).read_bytes()
  if hashlib.sha256(data).hexdigest()!=item["sha256"]:raise ValueError(name)
  (here/"art"/name).write_bytes(data)
 for name in ["anchors.json","metrics.json"]:
  (here/"art"/name).write_bytes((topo/name).read_bytes())
 subprocess.run([sys.executable,str(here/"prepare-registered-city.py")],check=True)
