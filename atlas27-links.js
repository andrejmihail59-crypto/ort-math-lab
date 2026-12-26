// Selected adult articulations for the study view, not a clinical joint map.
// BodyParts3D right-side IDs identify paired structures. Resolve their left
// counterparts in the catalogue, never by assuming adjacent numeric IDs.
(()=>{
  const bones=globalThis.AG_ATLAS27.filter(r=>r.system===0);
  const links=new Map(bones.map(r=>[r.key,new Set()]));
  const mirror=new Map();
  const russian=r=>r.label.split('|')[1];
  for(const r of bones){
    if(!russian(r).endsWith(' · справа'))continue;
    const left=bones.find(row=>russian(row)===russian(r).replace(/справа$/,'слева'));
    mirror.set(r.key,left.key);
  }
  function join(a,b){
    if(a===b)throw Error('Self articulation');
    links.get(a).add(b);
    links.get(b).add(a);
  }
  function chain(...ids){
    const keys=ids.map(id=>typeof id==='number'?'b'+id:id);
    for(let i=1;i<keys.length;i++){
      const a=keys[i-1],b=keys[i];
      join(a,b);
      if(mirror.has(a)||mirror.has(b))join(mirror.get(a)||a,mirror.get(b)||b);
    }
  }
  // Occiput, atlas, axis, C3–7, T1–12, L1–5, sacrum and coccyx.
  const thoracic=[1799,1801,1804,1807,1810,1812,1814,1815,1816,1795,1796,1797];
  chain(1949,1817,1818,1802,1805,1808,1811,1813,...thoracic,1798,1800,1803,1806,1809,2032,'coccyx');
  [1974,1976,1978,1980,1982,1984,1986,1987,1988,1970,1971,1972].forEach((rib,i)=>{
    chain(rib,thoracic[i]);
    if(i>=1&&i<=8)chain(rib,thoracic[i-1]);
    if(i<7)chain(rib,1819); // via costal cartilage
  });
  // Pectoral girdle, arm and wrist.
  chain(1819,2002,2023,2007,2030,1989,2007);
  chain(2027,2022,1989,2013,2029,2021);
  chain(2022,2013,2001,2022,2028,2027,1990);
  chain(2029,2006,2001,2028,1992,2027);
  chain(1992,2001,1994,1992);
  chain(1994,1996,2001);
  chain(1996,2006,1998,1996);
  // Pelvic girdle, leg, tarsals and metatarsals.
  chain(2032,1793,2004,2026,2005,2024,2026);
  chain(2004,2020);
  chain(2024,2000,2003,2012,1948,2024);
  chain(1948,2016,2009,1948);
  chain(1991,2016,1993,2009,2012,1993);
  chain(1993,1995,2012);
  chain(1995,1997,2003,1999,1997);
  // The thumb and great toe have no middle phalanx.
  chain(1990,1967,1839);
  chain(1991,1950,1833);
  for(const digit of [[1992,1962,1943,1834],[1994,1965,1946,1837],[1996,1966,1932,1838],[1998,1963,1944,1835],
    [1993,1959,1940,1830],[1995,1960,1941,1831],[1997,1961,1942,1832],[1999,1964,1945,1836]])chain(...digit);
  // Major cranial sutures, jaw and middle ear.
  chain(1841,2019,1949,2025,2019,2033,1949);
  chain(1929,2025,2033,1841,2031,2025);
  chain(2033,2031,2014,1841,2017,2014,2010,1841);
  chain(2017,1840,2010,2008,2014,1840,1841);
  chain(2034,1840,2033,2034,2018,2014,2034);
  chain(2008,2018,1840,2008);
  chain(2018,2033);
  chain('hammerо','anvilо','stirrupо');
  for(const id of [1793,2014,2017,2018,2019]){
    const key='b'+id;join(key,mirror.get(key));
  }
  // Hyoid deliberately remains isolated. Muscles and ligaments suspend it.
  globalThis.AG_ATLAS27_LINKS=links;
})();
