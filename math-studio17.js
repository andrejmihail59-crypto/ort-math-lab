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

  function mount(main, t) {
    const form = main.querySelector('form'), canvas = main.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    const { shape, yaw, tilt, zoom, width, depth, height, grid, axes, cut, level } = form.elements;
    const stamp = main.querySelector('output');
    let model = [], previous, drag = null;
    function paint() {
      const selection = shape.value;
      if (selection !== previous) { model = models[selection](); previous = selection; }
      const dims = [Number(width.value), Number(depth.value), Number(height.value)];
      const sizes = point => point.map((component, i) => component * dims[i]);
      const center = [canvas.width / 2, canvas.height / 2];
      const coords = point => project(point, yaw.value * tau / 360, tilt.value * tau / 360, center, zoom.value * 55);
      const dark = document.body.classList.contains('dark');
      const trace = (points, color, fill, lineWidth = 1) => {
        ctx.beginPath();
        points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      };
      ctx.fillStyle = dark ? '#132238' : '#f5f8fc';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (grid.checked) for (let n = -3; n <= 3; n++) {
        trace([[n,-3,0],[n,3,0]].map(coords), dark ? '#334c69' : '#d1deeb');
        trace([[-3,n,0],[3,n,0]].map(coords), dark ? '#334c69' : '#d1deeb');
      }
      const colored = dark ? '#9cc8f4' : '#2b6091';
      if (axes.checked) [[3.4,0,0,'x'],[0,3.4,0,'y'],[0,0,3.3,'z']].forEach(([x,y,z,label]) => {
        const end = coords([x,y,z]), start=coords([0,0,0]);
        trace([start,end], colored, null, 1.6);
        ctx.fillStyle = colored;
        ctx.font = '16px sans-serif';
        ctx.fillText(label,end[0]+4,end[1]-5);
      });
      const faces = model.map(face => {
        const points = face.map(sizes), screen = points.map(coords);
        const depth = screen.reduce((sum, point) => sum + point[2], 0) / screen.length;
        return { points, screen, depth };
      }).sort((left,right)=>right.depth-left.depth);
      for (const face of faces) trace(face.screen, colored, dark ? '#4174a03a' : '#8bafd54a', .85);
      if (cut.checked) {
        const z = Number(level.value);
        trace([[-2,-2,z],[2,-2,z],[2,2,z],[-2,2,z]].map(coords), '#b48027', '#d4af6727', 1.5);
        for (const {points} of faces) {
          const segment = slice(points,z);
          if(segment)trace(segment.map(coords), '#b58026', null, 3);
        }
      }
      if(selection==='vector'){
        const end=coords(dims), start=coords([0,0,0]);
        trace([start,end],colored,null,3);
        ctx.beginPath();ctx.arc(end[0],end[1],4,0,tau);ctx.fillStyle=colored;ctx.fill();
      }
      stamp.textContent = selection==='vector' ? 'v = ('+dims.join('; ')+') · |v| = '+Math.hypot(...dims).toFixed(2) :
        shape.selectedOptions[0].textContent+' · '+dims.join(' × ');
    }
    function adjust(dx, dy) {
      yaw.value = (Number(yaw.value)+dx+360)%360;
      tilt.value = Math.max(-85,Math.min(85,Number(tilt.value)+dy));
      paint();
    }
    form.addEventListener('input',paint);
    canvas.addEventListener('pointerdown',event=>{
      drag=[event.clientX,event.clientY];
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove',event=>{
      if(!drag)return;
      adjust((event.clientX-drag[0])*1.2,(drag[1]-event.clientY)*.8);
      drag=[event.clientX,event.clientY];
    });
    canvas.addEventListener('lostpointercapture',()=>{drag=null;});
    canvas.addEventListener('keydown',event=>{
      const movement={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,8],ArrowDown:[0,-8]}[event.key];
      if(movement){event.preventDefault();adjust(...movement);}
    });
    main.querySelector('[data-reset]').addEventListener('click',()=>{form.reset();paint();});
    document.getElementById('ag16Theme')?.addEventListener('click',paint);
    stamp.setAttribute('aria-label',t('Моделдин өлчөмдөрү','Размеры модели'));
    paint();
    return true;
  }

  if (typeof module === 'object' && module.exports) module.exports = { models, project, slice };
  else global.AGARTUU_MATH_STUDIO = { mount, models, project, slice };
})(globalThis);
