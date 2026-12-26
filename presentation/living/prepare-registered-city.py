"""Install approved exact exterior assets into Living's existing art directory."""
import json,hashlib
from pathlib import Path
here=Path(__file__).resolve().parent
source=here/'registered-city-art'
art=here/'art'
art.mkdir(exist_ok=True)
for row in json.loads((source/'manifest.json').read_text()):
 data=(source/row['file']).read_bytes()
 if len(data)!=row['bytes'] or hashlib.sha256(data).hexdigest()!=row['sha256']:raise ValueError(row['file'])
 (art/('registered-city-'+row['file'])).write_bytes(data)
# Topo warehouse is already provisioned by the existing native ledger prepare step.
expected='50267ebd6fd9f9db6729d15ddf948a13030919523639ccef55d590efb22ba635'
if hashlib.sha256((art/'warehouse.glb').read_bytes()).hexdigest()!=expected:raise ValueError('warehouse.glb')
