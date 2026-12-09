// ============================================================
// Catálogo REAL — espejo de migrations/seed.sql (backend CoffeeProyect)
// Mismos campos que internal/domain/coffee.go y src/lib/types/coffee.ts
// Precios en price_cents (COP), como los entrega GET /api/coffees
// ============================================================
const CATALOG = [
  {
    id: "c1a2b3c4-0001-0001-0001-000000000001",
    name: "El Paraíso 92",
    process: "anaerobic",
    roast: "light",
    notes: ["maracuyá", "uva", "chocolate negro"],
    description: "Fermentación anaeróbica controlada de 48h que potencia sus notas afrutadas y una acidez vibrante.",
    farm: "El Paraíso", region: "Cauca",
    producer: "Diego Samuel Bermúdez",
    grams: 250, price_cents: 8500000, stock: 12,
  },
  {
    id: "c1a2b3c4-0002-0002-0002-000000000002",
    name: "Finca La Esperanza Wush Wush",
    process: "washed",
    roast: "light",
    notes: ["jazmín", "durazno", "té negro"],
    description: "Variedad Wush Wush de origen etíope cultivada en el Valle del Cauca. Acidez floral delicada y cuerpo sedoso.",
    farm: "La Esperanza", region: "Valle del Cauca",
    producer: "Camilo Merizalde",
    grams: 250, price_cents: 9200000, stock: 8,
  },
  {
    id: "c1a2b3c4-0003-0003-0003-000000000003",
    name: "Huila Natural Caturra",
    process: "natural",
    roast: "medium",
    notes: ["panela", "cereza", "almendra"],
    description: "Secado en camas africanas durante 25 días. Dulzura prominente, cuerpo redondo y final largo a frutos rojos.",
    farm: "Finca El Oasis", region: "Huila",
    producer: "Familia Muñoz",
    grams: 340, price_cents: 5500000, stock: 25,
  },
  {
    id: "c1a2b3c4-0004-0004-0004-000000000004",
    name: "Nariño Honey Gesha",
    process: "honey",
    roast: "light",
    notes: ["bergamota", "mango", "miel de caña"],
    description: "Gesha honey de los altiplanos de Nariño a 2.100 msnm. Mucílago retenido al 50% para una dulzura equilibrada.",
    farm: "Alto de la Cruz", region: "Nariño",
    producer: "Asociación Cafeteros de Nariño",
    grams: 250, price_cents: 11000000, stock: 6,
  },
  {
    id: "c1a2b3c4-0005-0005-0005-000000000005",
    name: "Antioquia Dark Roast Blend",
    process: "washed",
    roast: "dark",
    notes: ["chocolate amargo", "caramelo", "nuez"],
    description: "Blend del suroeste antioqueño con tueste oscuro. Diseñado para espresso: cuerpo denso, dulzura de caramelo.",
    farm: "Varias fincas", region: "Antioquia",
    producer: "Cooperativa Andes",
    grams: 500, price_cents: 4800000, stock: 0,
  },
];

// Espejo de src/lib/format.ts (roastLabel / processLabel)
const ROAST_ES = { light: "Tostado claro", medium: "Tostado medio", dark: "Tostado oscuro" };
const PROCESS_ES = { washed: "Lavado", natural: "Natural", honey: "Honey", anaerobic: "Anaeróbico" };

// Espejo de src/lib/format.ts formatPrice: Intl es-CO sobre price_cents/100
function fmtCOP(priceCents) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency", currency: "COP", maximumFractionDigits: 0,
  }).format(priceCents / 100);
}

const roastEs = r => ROAST_ES[r] ?? r;
const processEs = p => PROCESS_ES[p] ?? p;
const inStock = c => c.available !== false && c.stock > 0;

// Helper WebGL compacto reutilizable (espejo del shader de 11-liquido)
function makeCremaShader(canvas, opts = {}) {
  const gl = canvas.getContext("webgl");
  if (!gl) return null;
  const vs = `attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
  const fs = `
precision highp float;
uniform vec2 u_res; uniform float u_time; uniform vec2 u_mouse; uniform float u_phase;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453123); }
float noise(vec2 p){
  vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x), mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x), f.y);
}
float fbm(vec2 p){ float v=0.; float a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / u_res.xy;
  vec2 p = uv; p.x *= u_res.x/u_res.y;
  vec2 m = u_mouse; m.x *= u_res.x/u_res.y;
  float d = distance(p, m);
  vec2 q = vec2(fbm(p*2.2 + u_time*.09), fbm(p*2.2 + 4.3 - u_time*.06));
  float warp = smoothstep(1.1, 0.0, d);
  vec2 r = p + q*.95 + warp*vec2(.4,-.3)*sin(u_time*.5 + d*3.);
  float f = fbm(r*1.7 + u_time*.05);
  // paleta: verde crudo (0) → dorado (0.5) → tostado oscuro (1), interpolada por u_phase
  vec3 green  = vec3(.45,.48,.30);
  vec3 gold   = vec3(.83,.56,.25);
  vec3 roast  = vec3(.16,.09,.05);
  vec3 dark   = vec3(.07,.045,.03);
  vec3 cA = mix(green, gold, smoothstep(0.,.5,u_phase));
  vec3 cB = mix(gold, roast, smoothstep(.5,1.,u_phase));
  vec3 col = mix(dark, cA, smoothstep(.2,.62,f));
  col = mix(col, cB, smoothstep(.58,.95,f)*.9);
  col += cB * warp * .28;
  col *= 1. - .35*length(uv-.5);
  gl_FragColor = vec4(col,1.);
}`;
  function sh(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, "u_res");
  const uTime = gl.getUniformLocation(prog, "u_time");
  const uMouse = gl.getUniformLocation(prog, "u_mouse");
  const uPhase = gl.getUniformLocation(prog, "u_phase");
  let mouse = [0.5, 0.5], target = [0.5, 0.5], phase = opts.phase ?? 0.5;
  addEventListener("pointermove", e => {
    const r = canvas.getBoundingClientRect();
    target = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
  });
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  addEventListener("resize", resize); resize();
  const t0 = performance.now();
  (function frame(now) {
    mouse[0] += (target[0]-mouse[0])*.06;
    mouse[1] += (target[1]-mouse[1])*.06;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, (now - t0)/1000);
    gl.uniform2f(uMouse, mouse[0], mouse[1]);
    gl.uniform1f(uPhase, phase);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(frame);
  })(t0);
  return { setPhase: v => { phase = v; } };
}

// Helper canvas de granos (espejo de 15-granos, reutilizable)
function makeBeanField(canvas, count = 220) {
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(devicePixelRatio || 1, 2);
  let W, H;
  const mouse = { x: -9999, y: -9999 };
  const beans = [];
  const rand = (a, b) => a + Math.random() * (b - a);
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener("resize", () => { resize(); place(); });
  resize();
  canvas.parentElement.addEventListener?.("pointermove", e => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  function place() {
    beans.length = 0;
    for (let i = 0; i < count; i++) beans.push({
      x: rand(0, W), y: rand(0, H),
      vx: rand(-.12, .12), vy: rand(-.1, .1),
      rot: rand(0, Math.PI * 2), vr: rand(-.004, .004),
      size: rand(5, 11), tone: Math.random(),
    });
  }
  place();
  let roast = 0.5; // 0 = verde, 1 = oscuro
  function frame() {
    ctx.clearRect(0, 0, W, H);
    for (const b of beans) {
      b.x += b.vx; b.y += b.vy; b.rot += b.vr;
      const dx = b.x - mouse.x, dy = b.y - mouse.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 130 * 130) {
        const d = Math.sqrt(d2) || 1;
        const f = (130 - d) / 130 * 1.6;
        b.x += (dx / d) * f; b.y += (dy / d) * f;
        b.vr += (dx > 0 ? 1 : -1) * .002;
      }
      if (b.x < -20) b.x = W + 20; if (b.x > W + 20) b.x = -20;
      if (b.y < -20) b.y = H + 20; if (b.y > H + 20) b.y = -20;
      ctx.save();
      ctx.translate(b.x, b.y); ctx.rotate(b.rot);
      const t = b.tone * (0.35 + roast * 0.65);
      ctx.fillStyle = `rgba(${Math.round(70 + t * 90)},${Math.round(48 + t * 55)},${Math.round(26 + t * 22)},${0.5 + t * 0.4})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, b.size, b.size * .68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(14,11,8,.8)"; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-b.size * .72, 0);
      ctx.quadraticCurveTo(0, b.size * .28, b.size * .72, 0);
      ctx.stroke();
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }
  frame();
  return { setRoast: v => { roast = v; }, place };
}