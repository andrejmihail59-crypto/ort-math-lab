"""Build only the lesson meshes from local, pinned CC BY 4.0 atlas data.
See ANATOMY26.md. Usage: python tools/atlas26.py /path/to/public/models
"""
import json, struct, sys, re
from pathlib import Path
from functools import lru_cache
import numpy as np
base=Path(sys.argv[1])
output=Path(__file__).resolve().parents[1]/'artwork'
male=json.loads((base/'atlas.json').read_text())['parts']
female=json.loads((base/'atlas-female.json').read_text())['parts']
@lru_cache(None)
def data(prefix,k):
    return (base/f'{prefix}-{k}.bin').read_bytes()
def export(name,groups):
    lung=name=='lungs'
    parts=female if lung else male
    src='HRA Female v1.5 · K. Browne and H. Schlehlein, Human Reference Atlas / HuBMAP' if lung else 'BodyParts3D 4.0 © The Database Center for Life Science'
    if name=='circulation':
        src+=' + lung lobes HRA Female v1.5 · K. Browne and H. Schlehlein, HuBMAP'
        # Approximate registration at the tracheal bifurcation in metres.
        parts=male+[dict(item,bounds=(np.array(item['bounds'])+[.009,.048,.065]).tolist()) for item in female]
    buf=bytearray()
    doc=dict(asset=dict(version='2.0',copyright=src+' · CC BY 4.0 · human-atlas / AGARTUU adaptation'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],bufferViews=[],accessors=[])
    def add(arr,vector):
        view=len(doc['bufferViews'])
        buf.extend(b'\0'*(-len(buf)%4))
        doc['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=arr.nbytes))
        buf.extend(arr.tobytes())
        acc=dict(bufferView=view,componentType=5126 if vector else 5123,count=len(arr),type='VEC3' if vector else 'SCALAR')
        if vector:acc.update(min=arr.min(axis=0).tolist(),max=arr.max(axis=0).tolist())
        doc['accessors'].append(acc)
        return view
    bounds=np.array([parts[i]['bounds'] for _,_,ids in groups for i in ids])
    lo=bounds[:,0].min(0);hi=bounds[:,1].max(0)
    center=(lo+hi)*.5;scale=2/max(hi-lo)
    if name=='circulation':
        doc['extras']=dict(center=center.tolist(),scale=scale)
        print('circulation coordinates',center,scale)
    used=set()
    for group,rgb,ids in groups:
        pos=[];normal=[];index=[];offset=0
        for i in ids:
            assert i not in used
            used.add(i)
            lobe=name=='circulation' and i>=len(male)
            p=parts[i];b=data('female' if lung or lobe else 'body',p['chunk'])
            def read(k,t,n):return np.frombuffer(b,t,n,p[k])
            n=p['vertexCount']
            v=read('positions','<f4',3*n).reshape(-1,3)
            norm=read('normals','<i2',3*n).reshape(-1,3)/32767
            faces=read('indices','<u4',p['indexCount'])
            assert faces.max()<n
            if lobe:v=v+[.009,.048,.065]
            pos.append((v-center)*scale)
            normal.append(norm/np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-7))
            index.append(faces+offset)
            offset+=n
        assert offset<65536,(name,group,offset)
        i=len(doc['nodes'])
        doc['scenes'][0]['nodes'].append(i)
        doc['nodes'].append(dict(mesh=i,extras=dict(section=group,sources=[parts[j]['id'] for j in ids])))
        color=[((rgb>>k&255)/255)**2.2 for k in (16,8,0)]+[1]
        doc['materials'].append(dict(pbrMetallicRoughness=dict(baseColorFactor=color,roughnessFactor=.58,metallicFactor=0)))
        doc['meshes'].append(dict(primitives=[dict(material=i,attributes=dict(POSITION=add(np.vstack(pos).astype('<f4'),True),NORMAL=add(np.vstack(normal).astype('<f4'),True)),indices=add(np.concatenate(index).astype('<u2'),False))]))
    buf.extend(b'\0'*(-len(buf)%4))
    doc['buffers']=[dict(byteLength=len(buf))]
    js=json.dumps(doc,separators=(',',':')).encode()
    js+=b' '*(-len(js)%4)
    (output/f'{name}26.glb').write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(js)+len(buf),len(js),0x4e4f534a)+js+struct.pack('<II',len(buf),0x004e4942)+buf)
    print(name,len(used),len(buf),sum(parts[i]['indexCount'] for i in used)//3)
heart=[
 (0,0x825063,[1142]),(0,0x324d91,[1127]),(1,0x526ba5,[1126]),(1,0xa64e45,[1122,1133,1140]),
 (2,0xb54f51,[1141]),(2,0xb12838,[1128]),(3,0xc83239,[1125]),(3,0xb25744,[1121,1132]),
 (4,0xaa4035,[1131]),(5,0xf9d8b4,[1124,1136,1139]),(6,0xffe3bb,[1123,1135]),
 (7,0xefc595,[1129,1134,1138]),(8,0xf7d6b7,[1120,1130,1137]),
 (9,0xc44239,[2045,2044]),(10,0x51679b,[1608,1566,1661]),(11,0xb94b3a,[1567,1586,1662,1682]),
 (12,0x43598b,[2219]),(13,0xe34e30,[i for i in range(1332,1436) if male[i]['system']=='arterial']),
 (13,0x63416a,[i for i in range(1332,1436) if male[i]['system']=='venous'])]
export('heart',heart)
export('lungs',[(0,0xb2796b,[747,749]),(0,0xedcfb2,[748]),(1,0xbf8172,[750,752,*range(756,768),*range(770,783)]),
 (1,0xecc3a1,[751,753,754,755,768,769]),(2,0xbe655f,[736,737,738,739]),(3,0xdb8c79,[732,733,734,735]),
 (4,0xb4595e,[726,*range(727,732)]),(5,0xd78478,[713,714,*range(715,720)]),(6,0xb96160,[*range(720,726)])])
export('brain',[
 (0,0xd28b7f,[663,664,705,706,711,712,718,719,752,753]),
 (1,0xb8654c,[699,749]),(2,0xe4b78b,[687,688,692,693,736,740,741,750]),
 (3,0xd89a76,[651,652,715,716,754,755,760,761]),(4,0xba726d,[665,666,701,702,703,704,707,708,756,757,758,759]),
 (5,0xc58284,[709,710]),(6,0xf1d8bc,[677,724,669,670,661]),(7,0xd69885,[658,659,667,668,672,673,675,676,678,679,694,700,720,722,723,725,726,742,746])])
bones=[[] for _ in range(9)]
for i,a in enumerate(male):
    if a['system']!='skeletal' or not (1793<=i<=2034 or i<32 and 'tooth' in a['name']):continue
    n=a['name'].lower()
    k=1 if re.search('vertebra|atlas|axis|disk|sacrum',n) else 2 if re.search('sternum|rib|costal cartilage|manubrium|xiphoid',n) else 3 if 'hip bone' in n else 4 if re.search('clavicle|scapula',n) else 5 if re.search('humerus|radius|ulna',n) else 6 if re.search('finger|thumb|carpal|capitate|hamate|lunate|pisiform|scaphoid|trapez|triquetral',n) else 7 if re.search('femur|patella|tibia|fibula',n) else 8 if re.search('toe|foot|talus|calcaneus|cuboid|metatarsal|cuneiform|navicular',n) else 0
    bones[k].append(i)
export('skeleton',[(i,0xeacda4 if i%2 else 0xf6e0be,a[j:j+6]) for i,a in enumerate(bones) for j in range(0,len(a),6)])

# The male atlas supplies the full heart, major vessels and bronchial tree.
# Transparent reference lobes come from the same HRA meshes as lungs26.
pulmonary_bed=range(1523,1713)
arterial=0xde3039
venous=0x2f75ce
export('circulation',[(i,arterial if i in (9,11) else venous if i in (10,12) else color,ids)
    for i,color,ids in heart]+[
    (9,arterial,[2055]),(14,venous,[2067,2233]),
    (15,arterial,[2049,2103,2153,2099,2168]),
    (16,venous,[2102,2172,2105,2174,2106,2176]),
    (17,0xc48278,[1244,1153,1242]),
    (18,0xd96c68,[len(male)+i for i in range(726,740)]),
    (19,0xe68078,[len(male)+i for i in range(713,726)]),
    (20,venous,[i for i in pulmonary_bed if 'artery' in male[i]['name'] and i not in (1566,1661)]),
    (20,arterial,[i for i in pulmonary_bed if 'vein' in male[i]['name'] and i not in (1567,1586,1662,1682)])])
export('digestion',[
    (0,0xbc7963,[1264]),(1,0xda8270,[1265]),(2,0xd7a47b,[1274]),
    (3,0xea9e7a,list(range(1307,1330))),(4,0xd8846e,list(range(1275,1307))),
    (5,0xaa6553,[1267,1268,1273]),(6,0xb0736a,[1272]),(7,0xcc7058,[1266]),
    (8,0xe8bd80,[771,772]),(9,0x8f3c37,[1514,*range(1516,1523)]),(10,0x7b9146,[1515,1721,1722])])
export('visualPath',[
    (0,0xcb7769,[61,108]),(1,0xf2dc94,[59,106,690,738]),(2,0xf4b74c,[689,737]),
    (3,0xebd7a8,[691,739]),(4,0xc98678,[684,731]),(5,0xdd9175,[709,710]),
    (6,0xc69282,[677,724])])
