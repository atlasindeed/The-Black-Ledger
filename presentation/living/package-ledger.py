"""Assemble an offline source kit from a prepared trusted checkout."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import subprocess,sys,re
here=Path(__file__).resolve().parent
root=here.parents[1]
rev=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
living='presentation/living/'
target='Black-Ledger/'
assert (here/'art/staged-town.glb').is_file()
paths=set()
for pattern in ['LICENSE.md','reboot/*.json','reboot/vendor/*','reboot/names/*',
                'tools/topo-study/INTEGRATION.md',
                'tools/topo-study/licenses/*']+[living+s for s in [
                  '*.gd','*.gdshader','*.tscn','project.godot','*.json','art/*','provenance/*.md',
                  'bridge.mjs','ledger*.mjs','launch.mjs','city-map.mjs','encode.sh','prepare*.py']]:
 for p in root.glob(pattern):
  if p.is_file() and not p.name.endswith(('.import','.uid','.test.mjs','.save')) and not p.name.startswith('verify_'):
   paths.add(p)
# Follow the client imports so experiments and alternative launchers stay out.
pending=[p for p in paths if p.suffix=='.mjs']
while pending:
 src=pending.pop()
 for spec in re.findall(r'''["'](\.{1,2}/[^"'\s]+\.mjs)["']''',src.read_text()):
  dep=(src.parent/spec).resolve()
  if dep not in paths:
   paths.add(dep)
   pending.append(dep)
with ZipFile(sys.argv[1],'x',compression=ZIP_DEFLATED,compresslevel=5) as z:
 for p in sorted(paths):
  z.write(p,target+str(p.relative_to(root)))
 z.write(here/'PROTOTYPE.md',target+'README.md')
 z.writestr(target+living+'portable.txt',rev+'\n')
