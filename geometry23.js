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

  const geometry={models,project,slice,hingedFaces};
  if(typeof module==='object' && module.exports) module.exports=geometry;
  else global.AG_GEOMETRY=geometry;
})(globalThis);
