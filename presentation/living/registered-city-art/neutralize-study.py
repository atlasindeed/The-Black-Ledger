"""Remove only the confirmed text primitive triangles, preserving all other authored geometry."""
import json,struct,hashlib
from pathlib import Path
root=Path(__file__).resolve().parent.parent
p=root/'models/topo/commercial_corner.glb'; b=p.read_bytes(); n=struct.unpack_from('<I',b,12)[0]; j=json.loads(b[20:20+n]);data=bytearray(b[28+n:]);m=j['meshes'][0]['primitives'][10];assert j['materials'][m['material']]['name']=='cream'
a=j['accessors'][m['attributes']['POSITION']];v=j['bufferViews'][a['bufferView']];off=v.get('byteOffset',0)+a.get('byteOffset',0);pts=[struct.unpack_from('<fff',data,off+i*v['byteStride'])for i in range(a['count'])]; eligible={i for i,(x,y,z) in enumerate(pts) if -2.62<x<2.62 and 2.36<y<2.58 and 4.030<z<4.061};assert len(eligible)==1572,len(eligible)
ia=j['accessors'][m['indices']];iv=j['bufferViews'][ia['bufferView']];assert ia['componentType'] in (5123,5125);ch='H' if ia['componentType']==5123 else 'I';step=struct.calcsize(ch);io=iv.get('byteOffset',0)+ia.get('byteOffset',0);idx=struct.unpack_from('<'+ch*ia['count'],data,io)
keep=[];removed=0
for i in range(0,len(idx),3):
 t=idx[i:i+3];count=sum(k in eligible for k in t)
 assert count in (0,3),t
 if count: removed+=1
 else: keep.extend(t)
assert removed>0
# Retain buffer lengths; cut count only, overwrite unused tail with zeros.
data[io:io+ia['count']*step]=struct.pack('<'+ch*len(keep),*keep)+bytes((ia['count']-len(keep))*step)
ia['count']=len(keep);ia['min']=[min(keep)];ia['max']=[max(keep)]
j['asset']['extras']={'presentationChange':'Omitted decorative invented draper lettering triangles; other primitives and anchors unchanged','sourceSha256':hashlib.sha256(b).hexdigest()}
out=json.dumps(j,separators=(',',':')).encode();out+=b' '*((-len(out))%4);header=b'glTF'+struct.pack('<II',2,12+8+len(out)+8+len(data));result=header+struct.pack('<I4s',len(out),b'JSON')+out+struct.pack('<I4s',len(data),b'BIN\0')+data
(root/'models/topo/commercial_corner_neutral.glb').write_bytes(result);print('removed',removed,'text triangles from cream material, retained',len(keep)//3,'non-lettering cream triangles')
