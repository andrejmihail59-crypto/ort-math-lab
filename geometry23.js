((global) => {
  'use strict';

  const tau = 2 * Math.PI;
  const ring = (count, z, radius = 1, phase = 0) => Array.from({ length: count }, (_, i) => {
    const angle = phase + i * tau / count;
    return [radius * Math.cos(angle), radius * Math.sin(angle), z];
  });
  function solid(lower, upper) {
    return [lower.slice().reverse(), upper, ...lower.map((point, i) => {
      const next = (i + 1) % lower.length;
      return [point, lower[next], upper[next], upper[i]];
    })];
  }
  function sphere() {
    const levels = Array.from({ length: 13 }, (_, i) => {
      const angle = -Math.PI / 2 + i * Math.PI / 12;
      return ring(24, Math.sin(angle), Math.cos(angle));
    });
    return levels.slice(1).flatMap((side, j) => side.map((point, i) =>
      [levels[j][i], levels[j][(i + 1) % 24], side[(i + 1) % 24], point]));
  }
  function surface(fn) {
    const point = (i, j) => [i / 7, j / 7, fn(i / 7, j / 7)];
    return Array.from({ length: 14 }, (_, i) => i - 7).flatMap(i =>
      Array.from({ length: 14 }, (_, index) => {
        const j = index - 7;
        return [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)];
      }));
  }

  const models = {
    cube: () => solid(ring(4, -1, Math.SQRT2, Math.PI / 4), ring(4, 1, Math.SQRT2, Math.PI / 4)),
    prism: () => solid(ring(3, -1), ring(3, 1)),
    pyramid: () => solid(ring(4, -1, Math.SQRT2, Math.PI / 4), ring(4, 1, 0)),
    cone: () => solid(ring(24, -1), ring(24, 1, 0)),
    cylinder: () => solid(ring(24, -1), ring(24, 1)),
    sphere,
    paraboloid: () => surface((x, y) => x * x + y * y - 0.75),
    wave: () => surface((x, y) => Math.sin(x * Math.PI) * Math.cos(y * Math.PI)),
    vector: () => []
  };

  function project(point, yaw, tilt, center, scale) {
    const [x, y, z] = point;
    const across = x * Math.cos(yaw) - y * Math.sin(yaw);
    const away = x * Math.sin(yaw) + y * Math.cos(yaw);
    const height = z * Math.cos(tilt) - away * Math.sin(tilt);
    const depth = z * Math.sin(tilt) + away * Math.cos(tilt);
    const ratio = 8 / Math.max(2, 8 + depth);
    return [center[0] + scale * ratio * across, center[1] - scale * ratio * height, depth];
  }
  function slice(face, plane) {
    const intersections = [];
    for (let i = 0; i < face.length; i++) {
      const a = face[i], b = face[(i + 1) % face.length];
      if ((a[2] > plane) === (b[2] > plane)) continue;
      const ratio = (plane - a[2]) / (b[2] - a[2]);
      intersections.push([a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio, plane]);
    }
    return intersections.length >= 2 ? intersections.slice(0, 2) : null;
  }

  // Coordinates are in lesson units, Z points up. The first edge of each
  // moving face is the physical hinge. A rigid rotation preserves its area.
  function hingedFaces(id,a,h) {
    const b=a/2,z=h/2;
    if (id==='pyramid') {
      const base=[[-b,-b,-z],[b,-b,-z],[b,b,-z],[-b,b,-z]];
      const turn=Math.PI-Math.atan2(h,b);
      return [{points:base,turn:0}, ...base.map((v,i)=>({
        points:[v,base[(i+1)%4],[0,0,z]],turn
      }))];
    }
    if (id!=='prism') throw new RangeError('Unknown hinged solid');
    const y=-a/Math.sqrt(12);
    const [l,r,t]=[[-b,y,-z],[b,y,-z],[0,-2*y,-z]];
    const [L,R,T]=[l,r,t].map(([x,y])=>[x,y,z]);
    return [
      {points:[l,r,R,L],turn:0},
      {points:[l,L,T,t],turn:tau/3},
      {points:[r,R,T,t],turn:-tau/3},
      {points:[l,r,t],turn:-Math.PI/2},
      {points:[L,R,T],turn:Math.PI/2}
    ];
  }

  // Mesh coordinates (X right, Y up, Z towards viewer), in lesson units.
  // Intersect the convex faces with x cos θ + y sin θ = d. Pyramids
  // from a point on the cut to the clipped faces partition the lower part.
  function sectionData(id,values,degrees,offset,equal=false,azimuth=0){
    // Change the basis of the cutting plane, not the body's dimensions.
    if(azimuth){
      const phi=azimuth*Math.PI/180,c=Math.cos(phi),s=Math.sin(phi);
      const measured=measureInFrame(id,values,degrees,offset,equal,([x,y,z])=>[c*x+s*z,y,c*z-s*x]);
      if(measured)measured.cap=measured.cap.map(([x,y,z])=>[c*x-s*z,y,c*z+s*x]);
      return measured;
    }
    return measureInFrame(id,values,degrees,offset,equal);
  }
  function measureInFrame(id,values,degrees,offset,equal,project){
    const [a,b,c]=values,theta=degrees*Math.PI/180,u=Math.cos(theta),v=Math.sin(theta);
    const dot=([x,y])=>u*x+v*y;
    const sub=(p,q)=>p.map((x,i)=>x-q[i]);
    const cross=([x,y,z],[X,Y,Z])=>[y*Z-z*Y,z*X-x*Z,x*Y-y*X];
    let faces,total,round=false;
    if(id==='section'||id==='sphere'){
      const d=equal?0:a*offset,r=Math.sqrt(Math.max(0,a*a-d*d));
      total=4*Math.PI*a**3/3;
      const h=a+d;
      const left=Math.PI*h*h*(a-h/3);
      const cap=ring(128,0,r).map(([x,z])=>[u*d-v*x,v*d+u*x,z]);
      return {d,cap,radius:r,total,left,right:total-left,area:Math.PI*r*r};
    }
    if(['cube','cubeSum','box'].includes(id)){
      const x=(id==='cubeSum'?a+b:a)/2,y=id==='box'?c/2:x,z=id==='box'?b/2:x;
      const side=k=>[[-x,k,-z],[x,k,-z],[x,k,z],[-x,k,z]];
      faces=solid(side(-y),side(y));total=8*x*y*z;
    }else if(id==='pyramid'||id==='prism'){
      faces=hingedFaces(id,a,b).map(f=>f.points.map(([x,y,z])=>[x,z,-y]));
      total=id==='pyramid'?a*a*b/3:Math.sqrt(3)*a*a*b/4;
    }else if(['cone','cylinder','frustum'].includes(id)){
      const h=id==='frustum'?c:b,r=id==='frustum'?b:id==='cone'?0:a;
      const circle=(radius,y)=>ring(256,y,radius).map(([x,z,y])=>[x,y,z]);
      faces=solid(circle(a,-h/2),circle(r,h/2));
      total=Math.PI*h*(a*a+a*r+r*r)/3;round=true;
    }else return null;
    if(project)faces=faces.map(face=>face.map(project));
    const projections=faces.flat().map(dot);
    const lo=Math.min(...projections),hi=Math.max(...projections);
    function measure(d){
      const cuts=new Map(),clipped=[];
      let volume=0;
      for(const face of faces){
        const poly=[];
        for(let i=0;i<face.length;i++){
          const p=face[i],q=face[(i+1)%face.length];
          const f=dot(p)-d,g=dot(q)-d;
          if(f<=0)poly.push(p);
          if((f<=0)!==(g<=0)){
            const pt=p.map((x,j)=>x+(q[j]-x)*f/(f-g));
            poly.push(pt);
            cuts.set(pt.map(x=>Math.round(x*1e8)).join(','),pt);
          }
        }
        if(poly.length>=3)clipped.push(poly);
      }
      const cap=[...cuts.values()];
      const angle=([x,y,z])=>Math.atan2(z,u*y-v*x);
      const center=cap.reduce((sum,p)=>sum.map((x,i)=>x+p[i]/cap.length),[0,0,0]);
      // The normal foot on the plane can be outside a narrow body. The
      // centroid of the cut polygon is always inside these convex solids.
      for(const poly of clipped){
        const fromCenter=sub(poly[0],center);
        for(let i=2;i<poly.length;i++){
          const n=cross(sub(poly[i-1],poly[0]),sub(poly[i],poly[0]));
          volume+=Math.abs(fromCenter.reduce((sum,x,k)=>sum+x*n[k],0))/6;
        }
      }
      cap.sort((p,q)=>angle(sub(p,center))-angle(sub(q,center)));
      let area=0;
      for(let i=2;i<cap.length;i++)
        area+=Math.hypot(...cross(sub(cap[i-1],cap[0]),sub(cap[i],cap[0])))/2;
      // Correct the volume scale of the inscribed regular polygon. Horizontal
      // sections of the circular solids use an exact circle.
      const k=round?(tau/256)/Math.sin(tau/256):1;
      const left=Math.min(total,Math.max(0,k*volume));
      if(round&&Math.abs(u)<1e-10)area*=k;
      return {d,cap,total,area,left,right:total-left};
    }
    if(!equal)return measure(lo+(hi-lo)*(offset+1)/2);
    let low=lo,high=hi;
    for(let i=0;i<29;i++){
      const mid=(low+high)/2;
      if(measure(mid).left<total/2)low=mid;else high=mid;
    }
    return measure((low+high)/2);
  }

  // Intersect a convex face with the interior planes of a unit lattice.
  // Coordinates follow the renderer (width, height, depth). On a diagonal
  // two different lattice planes can make exactly the same segment.
  function unitGrid(polygon,dimensions){
    const segments=new Map(),eps=1e-8;
    for(const [axis,size] of dimensions.entries()){
      for(let step=1;step<size-eps;step++){
        const level=step-size/2;
        const d=polygon.map(p=>p[axis]-level);
        if(Math.min(...d)>=-eps||Math.max(...d)<=eps)continue;
        const hits=[];
        for(const [i,p] of polygon.entries()){
          const j=(i+1)%polygon.length,q=polygon[j];
          if(Math.abs(d[i])<=eps)hits.push(p);
          else if(Math.abs(d[j])>eps&&d[i]*d[j]<0)
            hits.push(p.map((x,k)=>x+(q[k]-x)*d[i]/(d[i]-d[j])));
        }
        if(hits.length!==2)continue;
        const key=hits.map(p=>p.map(x=>Math.round(x/eps)).join(',')).sort().join('/');
        segments.set(key,hits);
      }
    }
    return [...segments.values()];
  }
  // Planar patterns in the same units as the solid. Disk radii and sector
  // angles are exact, including at the steepest supported frustum.
  function development(id,[a,b,h]){
    if(id==='frustum'){
      const l=Math.hypot(h,a-b),outer=a*l/(a-b),inner=b*l/(a-b);
      return {outer,inner,sweep:tau*(a-b)/l,disks:[[0,outer+a,a],[0,inner-b,b]]};
    }
    if(id==='cube')b=h=a;
    if(id!=='box'&&id!=='cube')return null;
    return {panels:[[0,0,a,h],[a,0,b,h],[a+b,0,a,h],[2*a+b,0,b,h],[0,-b,a,b],[0,h,a,b]]};
  }
  // Clip a convex cap against the three interfaces in (a+b)^3. In Three
  // coordinates the depth axis runs from front to back with reversed sign.
  function sumRegions(cap,a,b){
    let regions=[{polygon:cap,degree:0}];
    for(const axis of [0,1,2]){
      const d=p=>(axis===2?-1:1)*p[axis]-(a-b)/2;
      const next=[];
      for(const {polygon,degree} of regions){
        const side=polygon.map(d);
        if(Math.max(...side)<1e-9){next.push({polygon,degree});continue}
        if(Math.min(...side)>-1e-9){next.push({polygon,degree:degree+1});continue}
        for(const sign of [-1,1]){
          const part=[];
          polygon.forEach((p,i)=>{
            const j=(i+1)%polygon.length,x=sign*side[i],y=sign*side[j];
            if(x>=-1e-9)part.push(p);
            if(x*y<0&&Math.min(Math.abs(x),Math.abs(y))>1e-9)
              part.push(p.map((v,k)=>v+(polygon[j][k]-v)*x/(x-y)));
          });
          if(part.length>=3)next.push({polygon:part,degree:degree+(sign>0?1:0)});
        }
      }
      regions=next;
    }
    return regions;
  }
  const geometry={sumRegions,development,unitGrid,sectionData,models,project,slice,hingedFaces};
  if(typeof module==='object' && module.exports) module.exports=geometry;
  else global.AG_GEOMETRY=geometry;
})(globalThis);
