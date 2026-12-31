"""python tools/anatomy27.py BODY_MODELS HRA_MODELS. Pinned sources and adaptations in ANATOMY26.md."""
from pathlib import Path
import sys,json,re,struct
import numpy as np
from functools import lru_cache
root=Path(__file__).resolve().parents[1]
paths=list(map(Path,sys.argv[1:]))
sources=[json.loads((p/name).read_text())['parts'] for p,name in zip(paths,['atlas.json','atlas-female.json'])]
@lru_cache(None)
def chunk(f,i):
    return (paths[f]/(('female' if f else 'body')+'-'+str(i)+'.bin')).read_bytes()
systems=['bones','muscle','heart','lung','gut','nerve','renal','hormone','lymph','sense']
catalog=[]
def add(system,key,label,ids,color='ecd3ab',f=0,shift=(0,0,0),note=None):
    if isinstance(ids,int):ids=[ids]
    catalog.append(dict(system=system,key=key,label=label,ids=list(ids),color=color,f=f,shift=shift,note=note or key))
# Side is always the subject's side. Use one identity for the three components of the adult sternum.
names="""Clavicle|Акырек|Ключица|clavicle
Calcaneus|Согончок сөөгү|Пяточная|heel
Capitate|Башчалуу сөөк|Головчатая|wrist
Cuboid bone|Куб сымал сөөк|Кубовидная|foot
Femur|Кашка жилик|Бедренная|femur
Fibula|Кичи балтыр сөөгү|Малоберцовая|fibula
Hamate|Илмектүү сөөк|Крючковидная|wrist
Humerus|Күң жилик|Плечевая|humerus
Inferior nasal concha|Мурундун төмөнкү калканы|Нижняя носовая раковина|nose
Intermediate cuneiform bone|Ортоңку шынаа сөөк|Промежуточная клиновидная|foot
Lacrimal bone|Жаш сөөгү|Слёзная|orbit
Lateral cuneiform bone|Латералдык шынаа сөөк|Латеральная клиновидная|foot
Lunate|Жарым ай сөөк|Полулунная|wrist
Maxilla|Үстүңкү жаак|Верхняя челюсть|maxilla
Medial cuneiform bone|Медиалдык шынаа сөөк|Медиальная клиновидная|foot
Nasal bone|Мурун сөөгү|Носовая|nose
Palatine bone|Таңдай сөөгү|Нёбная|palate
Parietal bone|Төбө сөөгү|Теменная|skull
Patella|Тизе капкагы|Надколенник|patella
Pisiform|Буурчак сөөк|Гороховидная|pisiform
Radius|Кар жилик|Лучевая|radius
Scaphoid|Кайык сөөк (кол)|Ладьевидная кисти|scaphoid
Scapula|Далы сөөгү|Лопатка|scapula
Talus|Чүкө сөөгү|Таранная|talus
Temporal bone|Чыкый сөөгү|Височная|temporal
Tibia|Чоң жото жилик|Большеберцовая|tibia
Trapezium|Чоң көп бурчтуу сөөк|Кость-трапеция|trapezium
Trapezoid|Кичи көп бурчтуу сөөк|Трапециевидная|wrist
Triquetral|Үч кырдуу сөөк|Трёхгранная|wrist
Ulna|Чыканак сөөгү|Локтевая|ulna
Zygomatic bone|Бет сөөгү|Скуловая|cheek
Hip bone|Жамбаш сөөгү|Тазовая|hip
Ethmoid|Тор сымал сөөк|Решётчатая|nose
Frontal bone|Маңдай сөөгү|Лобная|frontal
Hyoid bone|Тил алдындагы сөөк|Подъязычная|hyoid
Mandible|Астыңкы жаак|Нижняя челюсть|jaw
Occipital bone|Желке сөөгү|Затылочная|occipital
Sacrum|Куймулчак|Крестец|sacrum
Sphenoid bone|Шынаа сымал сөөк|Клиновидная черепа|skull
Vomer|Мурун тосмосунун сөөгү|Сошник|septum"""
terms={a.lower():(b+'|'+c,d) for a,b,c,d in (row.split('|') for row in names.splitlines())}
ordinals='first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split()
for i in range(1793,2035):
    name=sources[0][i]['name'].lower()
    if re.search('disk|cartilage|sesamoid',name) or i in [1794,1930]:continue
    side='сол|слева' if 'left' in name else 'оң|справа' if 'right' in name else ''
    n=re.sub('(left |right )','',name)
    num=next((j for j,x in enumerate(ordinals,1) if x in n),0)
    ids=i
    if n in terms:label,k=terms[n]
    elif i==1819:label,k,ids='Төш сөөгү|Грудина','sternum',[1930,1819,1794]
    elif i==1817:label,k='C1 Атлант|C1 Атлант','atlas'
    elif i==1818:label,k='C2 Октук омуртка|C2 Осевой позвонок','axis'
    elif 'vertebra' in n:
        region=n.split()[1]
        ab,ky,ru={'cervical':('C','Моюн','Шейный'),'thoracic':('T','Көкүрөк','Грудной'),'lumbar':('L','Бел','Поясничный')}[region]
        label,k=f'{ab}{num} {ky} омурткасы|{ab}{num} {ru} позвонок',region
    elif 'rib' in n:
        label,k=f'{num}-кабырга|Ребро {num}','rib' if num<8 else 'falseRib' if num<11 else 'floating'
    elif 'metacarpal' in n:label,k=f'{num}-алакан сөөгү|Пястная {num}','metaHand'
    elif 'metatarsal' in n:label,k=f'{num}-таман сөөгү|Плюсневая {num}','metaFoot'
    elif 'navicular' in n:label,k='Кайык сөөк (бут)|Ладьевидная стопы','foot'
    elif 'phalanx' in n:
        foot='toe' in n
        num=num if foot and num else {'little toe':5,'big toe':1,'thumb':1,'index finger':2,'middle finger':3,'ring finger':4,'little finger':5}[n.split(' of ')[1]]
        part=n.split()[0]
        a,b={'distal':('учку','дистальная'),'middle':('ортоңку','средняя'),'proximal':('түпкү','проксимальная')}[part]
        label=('Бут' if foot else 'Кол')+f' {num} · {a} фаланга|'+('Стопа' if foot else 'Кисть')+f' {num} · {b} фаланга'
        k=part
    else:raise ValueError(n)
    if side:label='|'.join(a+' · '+b for a,b in zip(label.split('|'),side.split('|')))
    add(0,'b'+str(i),label,ids,note=k)
add(0,'coccyx','Чычкакей|Копчик',798,f=1,shift=(.008,.023,.09))
for side in ['сол|слева','оң|справа']:
    for k,a,b in [('hammer','Балкача','Молоточек'),('anvil','Дөшүчө','Наковальня'),('stirrup','Үзөңгүчө','Стремечко')]:
        add(0,k+side[0],a+' · '+side.split('|')[0]+'|'+b+' · '+side.split('|')[1],[],note=k)
assert len(catalog)==206 and len({r['label'] for r in catalog})==206
def group(s,k,label,ids,rgb,f=0,offset=(0,0,0)):
    add(s,k,label,ids,rgb,f,offset)
for i,(k,label,ids) in enumerate([
 ('extOblique','Курсактын сырткы кыйгач булчуңу|Наружная косая живота',[259,260]),('serrat','Алдыңкы тиштүү булчуң|Передняя зубчатая',[270,271]),
 ('triceps','Үч баштуу булчуң|Трицепс плеча',[306,307,310,311,312,313]),('brachio','Ийин-билек булчуңу|Плечелучевая',[326,327]),
 ('extensor','Манжаларды жазуучу булчуң|Разгибатель пальцев',[336,337]),('flexor','Манжалардын үстүңкү бүккүчү|Поверхностный сгибатель пальцев',[302,303]),
 ('vastus','Сандын кең булчуңдары|Широкие мышцы бедра',range(239,245)),('hamstring','Сандын эки баштуу булчуңу|Двуглавая мышца бедра',[147,148,245,246]),
 ('tibiaFront','Балтырдын алдыңкы булчуңу|Передняя большеберцовая',[235,236]),('neck','Төш-акырек-үрп сымал булчуң|Грудино-ключично-сосцевидная',[470,492]),
 ('delt','Дельта сымал булчуң|Дельтовидная',[286,287,288,289,378,379]),('biceps','Эки баштуу булчуң|Бицепс плеча',[308,309,376,377]),
 ('chest','Чоң көкүрөк булчуңу|Большая грудная',[249,250,251,252,280,281]),('calf','Балтыр булчуңу|Икроножная',[145,146,151,152]),
 ('quad','Сандын түз булчуңу|Прямая мышца бедра',[223,224]),('glute','Чоң жамбаш булчуңу|Большая ягодичная',[193,194]),
 ('trap','Трапеция сымал булчуң|Трапециевидная',[390,391,392,393,450,451]),('dia','Диафрагма|Диафрагма',1772)]):
    group(1,k,label,ids,['b05146','963c39','c16b58'][i%3])
for k,l,ids,c in [
 ('ra','Оң дүлөйчө|Правое предсердие',[1142,1127],'647eb4'),('rv','Оң карынча|Правый желудочек',[1126,1122,1133,1140],'365796'),
 ('la','Сол дүлөйчө|Левое предсердие',[1141,1128],'c76565'),('lv','Сол карынча|Левый желудочек',[1125,1121,1132],'ad3c41'),
 ('wall','Карынчалардын дубалы|Стенка желудочков',1131,'94443b'),('valves','Жүрөк клапандары|Клапаны сердца',[1120,1123,1124,1129,1130,1134,1135,1136,1137,1138,1139],'f3bf8f'),
 ('aorta','Аорта|Аорта',[2044,2045,2055],'ca393a'),('pa','Өпкө артериялары|Лёгочные артерии',[1608,1566,1661],'466bb3'),
 ('pv','Өпкө веналары|Лёгочные вены',[1567,1586,1662,1682],'cd4b57'),('cava','Көңдөй веналар|Полые вены',[2067,2233],'33487f'),
 ('carotid','Жалпы күрөө тамырлар|Общие сонные артерии',[2103,2153],'bf3544'),('jugular','Ички моюн веналары|Внутренние яремные вены',[2105,2174],'4861a2')]:
    group(2,k,l,ids,c)
group(3,'trachea','Кекиртек|Трахея',1244,'c0ada0')
group(3,'bronchi','Башкы бронхтор|Главные бронхи',[1153,1242],'c39480')
for k,l,ids,c in [('lu','Сол өпкө · үстүңкү бөлүк|Левое лёгкое · верхняя доля',range(713,720),'dc8c82'),('ll','Сол өпкө · астыңкы бөлүк|Левое лёгкое · нижняя доля',range(720,726),'be7068'),('ru','Оң өпкө · үстүңкү бөлүк|Правое лёгкое · верхняя доля',range(735,740),'dc8c82'),('rm','Оң өпкө · ортоңку бөлүк|Правое лёгкое · средняя доля',range(732,735),'ce7e77'),('rl','Оң өпкө · астыңкы бөлүк|Правое лёгкое · нижняя доля',range(726,732),'be7068')]:
    group(3,k,l,ids,c,1,(.009,.048,.065))
for k,l,ids,c in [
 ('teeth','Тиштер|Зубы',range(2,30),'faf0d5'),('esophagus','Кызыл өңгөч|Пищевод',1264,'bb7164'),('stomach','Ашказан|Желудок',1265,'d58372'),
 ('duodenum','Он эки эли ичеги|Двенадцатиперстная кишка',1274,'d5a77a'),('jejunum','Ач ичеги|Тощая кишка',range(1307,1330),'da8869'),
 ('ileum','Ичке ичегинин акыркы бөлүгү|Подвздошная кишка',range(1275,1307),'eaa384'),('colon','Жоон ичеги|Ободочная кишка',[1267,1268,1273],'aa6459'),
 ('rectum','Түз ичеги|Прямая кишка',1272,'9f5649'),('liver','Боор|Печень',[1514,*range(1516,1523)],'804338'),
 ('gall','Өт баштыкчасы|Жёлчный пузырь',1515,'778b47'),('duct','Өт жолдору|Жёлчные протоки',[1721,1722],'a5ad53'),('pancreas','Уйку бези|Поджелудочная железа',771,'d39a62')]:
    group(4,k,l,ids,c)
for k,l,ids in [('cerebrum','Чоң мээ|Большие полушария',[663,664,705,706,711,712,718,719,752,753,651,652,715,716,754,755,760,761,665,666,701,702,703,704,707,708,756,757,758,759,709,710]),('cerebellum','Каракуш мээ|Мозжечок',[699,749]),('stem','Мээ сөңгөгү|Ствол мозга',[677,724,669,670,661])]:
    group(5,k,l,ids,'e3a38c' if k=='cerebrum' else 'bf786b')
group(5,'cord','Жүлүн|Спинной мозг',range(350,379),'f8d39f',1,(.008,.052,.034))
group(5,'optic','Көрүү нервдери|Зрительные нервы',[59,106],'ecd690')
group(6,'kidney','Бөйрөктөр|Почки',[1786,1788],'a34e43')
# Register HRA pyramids to the reference renal bounds, preserving laterality.
group(6,'pyramids','Бөйрөк пирамидалары|Почечные пирамиды',[*range(515,526),*range(542,552)],'e3a17b',1)
group(6,'ureter','Заара түтүктөрү|Мочеточники',[1785,1787],'ecb898')
group(6,'bladder','Табарсык|Мочевой пузырь',1790,'ce8269')
group(7,'pituitary','Гипофиз|Гипофиз',714,'d27961')
group(7,'adrenal','Бөйрөк үстүндөгү бездер|Надпочечники',[1770,1771],'d89f44')
group(7,'thyroid','Калкан без|Щитовидная железа',[],'ac535d')
group(8,'spleen','Көк боор|Селезёнка',1262,'8e425d')
group(8,'thymus','Айры без|Тимус',[1791,1792],'dc9b80')
for k,l,ids,c in [('cornea','Көздүн тунук кабыгы|Роговица',[37,84],'b5e7f2'),('iris','Түстүү чел|Радужка',[45,92],'4c9996'),('lens','Көз чечекейи|Хрусталик',[52,99],'bcdac8'),('retina','Торчо|Сетчатка',[61,108],'c67c52'),('sclera','Ак чел|Склера',[62,109],'f9ecd8'),('ear','Кулак калканы|Ушная раковина',1509,'c58972'),('skin','Тери катмарлары|Слои кожи',[],'eab992')]:
    group(9,k,l,ids,c)

# Independent nodes share anatomical world coordinates in metres. No hidden skin shell.
for system,slug in enumerate(systems):
    buf=bytearray()
    doc=dict(asset=dict(version='2.0',copyright='BodyParts3D 4.0 © DBCLS + HRA HuBMAP Female v1.5 K.Browne H.Schlehlein · CC BY 4.0 · AGARTUU adaptation'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],bufferViews=[],accessors=[])
    def acc(arr,vector):
        view=len(doc['bufferViews'])
        buf.extend(b'\0'*(-len(buf)%4))
        doc['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=arr.nbytes))
        buf.extend(arr.tobytes())
        a=dict(bufferView=view,componentType=5126 if vector else 5123,count=len(arr),type='VEC3' if vector else 'SCALAR')
        if vector:a.update(min=arr.min(axis=0).tolist(),max=arr.max(axis=0).tolist())
        doc['accessors'].append(a)
        return view
    for row in catalog:
        if row['system']!=system:continue
        for i in row['ids']:
            f=row['f']
            p=sources[f][i]
            b=chunk(f,p['chunk'])
            def read(k,t,n):return np.frombuffer(b,t,n,p[k])
            n=p['vertexCount']
            v=read('positions','<f4',3*n).reshape(-1,3)+row['shift']
            if row['key']=='pyramids':
                left=i<528
                ref=np.array(sources[1][527 if left else 530]['bounds'])
                dest=np.array(sources[0][1786 if left else 1788]['bounds'])
                scale=(dest[1]-dest[0])/(ref[1]-ref[0])
                v=(v-ref[0])*scale+dest[0]
            normal=read('normals','<i2',3*n).reshape(-1,3)/32767
            if row['key']=='pyramids':
                normal/=scale
                normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-9)
            faces=read('indices','<u4',p['indexCount'])
            assert faces.max()<min(65536,n)
            j=len(doc['nodes'])
            doc['scenes'][0]['nodes'].append(j)
            doc['nodes'].append(dict(mesh=j,name=p['name'],extras=dict(key=row['key'],source=p['id'])))
            rgb=int(row['color'],16)
            color=[((rgb>>k&255)/255)**2.2 for k in (16,8,0)]+[1]
            doc['materials'].append(dict(pbrMetallicRoughness=dict(baseColorFactor=color,roughnessFactor=.6,metallicFactor=0)))
            doc['meshes'].append(dict(primitives=[dict(material=j,attributes=dict(POSITION=acc(v.astype('<f4'),True),NORMAL=acc(normal.astype('<f4'),True)),indices=acc(faces.astype('<u2'),False))]))
    buf.extend(b'\0'*(-len(buf)%4))
    doc['buffers']=[dict(byteLength=len(buf))]
    js=json.dumps(doc,separators=(',',':')).encode()
    js+=b' '*(-len(js)%4)
    (root/f'artwork/atlas27-{slug}.glb').write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(js)+len(buf),len(js),0x4e4f534a)+js+struct.pack('<II',len(buf),0x004e4942)+buf)
    print(slug,len(doc['nodes']),len(buf))
data=[dict(key=row['key'],system=row['system'],label=row['label'],note=row['note'],source='study' if not row['ids'] else 'HRA' if row['f'] else 'BodyParts3D') for row in catalog]
(root/'atlas27-catalog.js').write_text('/* Generated by tools/anatomy27.py · CC BY 4.0 · ANATOMY26.md */\nglobalThis.AG_ATLAS27='+json.dumps(data,ensure_ascii=False,indent=1)+';\n')
