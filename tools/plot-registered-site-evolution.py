"""Render only the actual archive frame statuses as a schematic, not 3D art.
Usage: python tools/plot-registered-site-evolution.py sequence.json output.svg
"""
import sys,json,html
from pathlib import Path
p=json.loads(Path(sys.argv[1]).read_text())
fs=p['frames'];W=1440;H=970
colors={'operating-registered':'#26715d','vacant-retained-title':'#ac7448','vacant-prior-firm-no-current-title':'#b64d61','vacant-no-prior-firm':'#d7cfb6'}
escape=lambda x:html.escape(str(x))
out=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><rect width="100%" height="100%" fill="#f6f0df"/>']
def txt(x,y,value,size=13,bold=False,color='#202f2d'):
 out.append(f'<text x="{x}" y="{y}" font-family="sans-serif" font-size="{size}" font-weight="{"700" if bold else "400"}" fill="{color}">{escape(value)}</text>')
txt(32,38,'BLACKWATER  /  REGISTERED COMMERCIAL SHELLS',26,True)
txt(32,62,'Twelve actual saved observations · seed 1853 · no interpolation · same 64 registered shells',15)
for i,(key,name) in enumerate(zip(colors,['Operating','Vacant, title retained','Vacant, prior firm but no current title','Vacant, no prior firm'])):
 x=[32,190,400,790][i];out.append(f'<rect x="{x}" y="79" width="16" height="13" rx="2" fill="{colors[key]}" stroke="#786a55" stroke-width=".6"/>');txt(x+22,90,name,13)
for i,f in enumerate(fs):
 x=32+(i%4)*350;y=112+(i//4)*264
 out.append(f'<rect x="{x}" y="{y}" width="326" height="248" rx="5" fill="#faf6e9" stroke="#cabda3"/>')
 txt(x+13,y+25,f['label'].upper(),16,True)
 counts=f['statusCounts'];txt(x+13,y+45,f"{counts['operating-registered']} operating  /  {counts['vacant-retained-title']} retained",12)
 # actual saved authored candidate plan bounds; schematic axis projection only
 sx=.88;sy=.70;offx=x+163;offy=y+168
 banks=f.get("candidateRiverBanks")
 if banks:
  polygon=[(offx+bx*sx,offy-(by+half)*sy) for bx,by,half in banks]+[(offx+bx*sx,offy-(by-half)*sy) for bx,by,half in reversed(banks)]
  points=" ".join(f"{a:.2f},{b:.2f}" for a,b in polygon)
  out.append(f'<polygon points="{points}" fill="#91b3bd" opacity=".55"/>')
 for r in f['sites']:
  g=r['geometry']
  if g['status']!='authored-candidate-linked':continue
  b=g['bounds'];left=offx+b['minX']*sx;top=offy-b['maxY']*sy;w=(b['maxX']-b['minX'])*sx;h=(b['maxY']-b['minY'])*sy
  out.append(f'<rect x="{left:.2f}" y="{top:.2f}" width="{w:.2f}" height="{h:.2f}" rx=".5" fill="{colors[r["status"]]}" stroke="#615941" stroke-width=".45"><title>{escape(r["siteId"]+" / "+r["status"])}</title></rect>')
 txt(x+13,y+234,f"{len(f['sites'])} shells · revisions {sum(r['revision'] for r in f['sites'])}",11,False,'#635744')
txt(32,923,'Candidate plot outlines only; no physical construction or demolition established. Vacant does not mean destroyed.',15,True)
txt(32,945,'The same fixed schematic viewport is used throughout. Records are observations, not exact dates of all intervening changes.',13)
out.append('</svg>');Path(sys.argv[2]).write_text('\n'.join(out))
