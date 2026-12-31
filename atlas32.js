// Terminologia Anatomica, 2nd ed., chapter 2 (Ossa). Side markers are
// abbreviations, not inflected endings. Region + digit distinguish phalanges.
(()=>{
 const names={
  'Тазовая':'Os coxae','Грудина':'Sternum','Решётчатая':'Os ethmoidale','Лобная':'Os frontale',
  'Подъязычная':'Os hyoideum','Нижняя челюсть':'Mandibula','Ладьевидная стопы':'Os naviculare',
  'Затылочная':'Os occipitale','Лучевая':'Radius','Пяточная':'Calcaneus','Головчатая':'Os capitatum',
  'Ключица':'Clavicula','Кубовидная':'Os cuboideum','Бедренная':'Femur','Малоберцовая':'Fibula',
  'Крючковидная':'Os hamatum','Плечевая':'Humerus','Нижняя носовая раковина':'Concha nasalis inferior',
  'Промежуточная клиновидная':'Os cuneiforme intermedium','Слёзная':'Os lacrimale',
  'Латеральная клиновидная':'Os cuneiforme laterale','Полулунная':'Os lunatum','Верхняя челюсть':'Maxilla',
  'Медиальная клиновидная':'Os cuneiforme mediale','Носовая':'Os nasale','Нёбная':'Os palatinum',
  'Теменная':'Os parietale','Надколенник':'Patella','Гороховидная':'Os pisiforme',
  'Ладьевидная кисти':'Os scaphoideum','Лопатка':'Scapula','Таранная':'Talus','Височная':'Os temporale',
  'Большеберцовая':'Tibia','Кость-трапеция':'Os trapezium','Трапециевидная':'Os trapezoideum',
  'Трёхгранная':'Os triquetrum','Локтевая':'Ulna','Скуловая':'Os zygomaticum','Крестец':'Os sacrum',
  'Клиновидная черепа':'Os sphenoidale','Сошник':'Vomer','Копчик':'Os coccygis',
  'Молоточек':'Malleus','Наковальня':'Incus','Стремечко':'Stapes','C1 Атлант':'Atlas (C1)','C2 Осевой позвонок':'Axis (C2)'
 };
 const roman=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
 function latin({label,note,system}){
   if(system!==0)return '';
   const ru=label.split('|')[1],first=ru.split(' · ')[0],num=Number(first.match(/\d+/)?.[0]);
   let term=names[first];
   const region={thoracic:'thoracica',lumbar:'lumbalis',cervical:'cervicalis'}[note];
   if(region)term='Vertebra '+region+' '+roman[num];
   if(/^(rib|falseRib|floating)$/.test(note))term='Costa '+roman[num];
   if(note==='metaHand'||note==='metaFoot')term=(note==='metaHand'?'Os metacarpi ':'Os metatarsi ')+roman[num];
   const phalanx={proximal:'proximalis',middle:'media',distal:'distalis'}[note];
   if(phalanx)term='Phalanx '+phalanx+' digiti '+roman[num]+(ru.startsWith('Кисть')?' manus':' pedis');
   return term?term+(/справа$/.test(ru)?' · dext.':/слева$/.test(ru)?' · sin.':''):'';
 }
 const scenes={
   pituitary:'microThyroidAxis',thyroid:'microThyroidAxis',adrenal:'microAdrenal',
   spleen:'microSpleen',thymus:'microThymus',bladder:'microBladder',
   ra:'heart',rv:'heart',la:'heart',lv:'heart',wall:'heart',valves:'microValve',aorta:'circulation',pa:'circulation',pv:'circulation',cava:'circulation',carotid:'circulation',jugular:'circulation',
   trachea:'lungs',bronchi:'microAlveoli',lu:'lungs',ll:'lungs',ru:'lungs',rm:'lungs',rl:'lungs',dia:'microBreath',
   kidney:'microKidney',pyramids:'microNephron',ureter:'microKidney',cerebrum:'microBrain',cerebellum:'brain',stem:'brain',cord:'microImpulse',optic:'visualPath',
   cornea:'microEye',iris:'microEye',lens:'microEye',retina:'microEye',sclera:'microEye',skin:'microSkin',ear:'microEar',teeth:'microTooth',
   stomach:'microStomach',esophagus:'digestion',duodenum:'microGut',jejunum:'microGut',ileum:'microGut',colon:'digestion',rectum:'digestion',pancreas:'digestion',liver:'microLiver',gall:'digestion',duct:'digestion'
 };
 function route(r){
   if(scenes[r.key])return scenes[r.key];
   if(r.system===1)return 'microImpulse';
   if(r.system!==0)return '';
   if(/^(Os frontale|Os parietale|Os occipitale)/.test(latin(r)))return 'microDiploe';
   if(['hammer','anvil','stirrup'].includes(r.note))return 'microEar';
   if(['femur','tibia','patella','fibula'].includes(r.note))return 'microKnee';
   if(['ulna','radius'].includes(r.note))return 'microElbow';
   if(['scapula','humerus','clavicle'].includes(r.note))return 'microShoulder';
   if(['thoracic','cervical','lumbar','axis','atlas'].includes(r.note))return 'microSpine';
   return 'skeleton';
 }
 globalThis.AG32_ATLAS={latin,route};
})();
