var e=1270,t=(e,t,n=742+t)=>[(e-836)/t,1-(n-742)/t,-1270/t],n=[{px:532,d:138,half:156,top:606},{px:708,d:77,half:60,top:768},{px:1152,d:37,half:54,top:676},{px:1510,d:18,half:30,top:690},{px:981,d:14,half:22,top:714}],r={hero:{eye:[0,1,0],zoom:1,look:null,dusk:0},projects:{eye:[2.2,1.12,-6.5],zoom:1.6,look:{at:t(1152,37,738),wide:[.58,.8],tall:[.6,.86]},dusk:.15},outside:{eye:[5.5,1.5,-10],zoom:1.5,look:{at:t(1480,16,700),wide:[.88,.74],tall:[.62,.8]},dusk:.8}},i=[`projects`,`outside`],a=e=>e.toFixed(3),o=`#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
const vec2 SIZE = vec2(${a(1672)}, ${a(941)}); const float F = ${a(e)}, CX = ${a(836)}, HY = ${a(742)};
uniform vec2 uRes, uCentre; uniform vec3 uEye; uniform mat3 uTurn; uniform float uScale, uZoom, uTime, uSea, uDepth;
uniform vec4 uRings[8];
float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p))) * uvec2(1597334673u, 3812015801u); uint n = (q.x ^ q.y) * 1597334673u; n ^= n >> 15; return float(n * 2246822519u >> 8) / 16777216.; }
float vnoise(vec2 p) { vec2 i = floor(p), k = fract(p); k = k * k * (3. - 2. * k); return mix(mix(hash(i), hash(i + vec2(1, 0)), k.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), k.x), k.y); }
float fold(float x, float lo, float hi) { float r = hi - lo; return lo + r - abs(mod(x - lo, 2. * r) - r); }
vec4 clip(vec3 world) {
  vec3 v = uTurn * (world - uEye);
  vec2 s = 2. * uScale / uRes; float w = -v.z;
  return vec4((F * uZoom * v.x + (CX - uCentre.x) * w) * s.x, (F * uZoom * v.y - (HY - uCentre.y) * w) * s.y, w * 1.0004 - .3, w);
}
// Height of the sea (x) and its slope (yz). Every boat rides this same function.
vec3 sea(vec2 p) {
  vec3 o = vec3(0.);
  const vec4 waves[5] = vec4[5](vec4(.35, .94, 1.5, .034), vec4(-.6, .8, 2.5, .02), vec4(.86, .5, 4.1, .012), vec4(-.2, .98, 6.9, .007), vec4(.7, -.71, 11., .0035));
  for (int i = 0; i < 5; i++) {
    vec4 w = waves[i]; float a = dot(p, w.xy) * w.z + uTime * sqrt(w.z) * .9 + float(i) * 1.7;
    o += w.w * vec3(sin(a), w.xy * w.z * cos(a));
  }
  o *= uSea;
  for (int i = 0; i < 8; i++) {
    vec4 r = uRings[i]; float age = uTime - r.z; if (r.w <= 0. || age < 0. || age > 5.) continue;
    vec2 q = p - r.xy; float d = length(q) + .001, front = d - age * .8, k = r.w * exp(-age * .9) * exp(-front * front * 7.) / (1. + d);
    o += k * vec3(sin(front * 13.), q / d * 13. * cos(front * 13.));
  }
  return o;
}
`,s=`
uniform sampler2D uBase, uLand, uBoats, uMap; uniform float uNight, uDusk, uReveal, uRelief, uShow; uniform vec2 uRake;
out vec4 color;
float lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
// The paint is thick, so it has its own small hills. Light raking across them follows the cursor.
float ridge(sampler2D t, vec2 uv) {
  vec2 e = 1.4 / SIZE;
  return dot(uRake, vec2(lum(texture(t, uv + vec2(e.x, 0.)).rgb) - lum(texture(t, uv - vec2(e.x, 0.)).rgb), lum(texture(t, uv + vec2(0., e.y)).rgb) - lum(texture(t, uv - vec2(0., e.y)).rgb))) * uRelief;
}
vec3 light(vec3 c, float glow, float warmth) {
  float y = 1. - gl_FragCoord.y / uRes.y;
  vec3 dusk = c * mix(vec3(.98, .87, .82), vec3(1.0, .88, .76), y) + vec3(.035, .012, .0);
  c = mix(c, dusk, uDusk * (1. - uNight));
  float l = lum(c);
  vec3 n = mix(vec3(l), c, .55) * vec3(.27, .35, .47);
  vec3 veil = mix(vec3(.027, .075, .157), vec3(.063, .145, .255), smoothstep(0., .4, y)); 
  float k = mix(mix(.8, .5, smoothstep(0., .42, y)), .16, smoothstep(.4, .76, y));
  n = mix(n, veil, k * warmth);
  float flicker = .9 + .1 * sin(uTime * 2.3 + gl_FragCoord.x * .02);
  n += vec3(1., .62, .27) * glow * flicker * (.55 + .8 * l);
  return mix(c, n, uNight);
}
// The opening: linen, then a pencil drawing, then paint, spreading from the moored boat.
vec3 open(vec3 c, float edge) {
  if (uReveal >= 1.) return c;
  vec2 p = gl_FragCoord.xy / uRes; float aspect = uRes.x / uRes.y;
  float stroke = vnoise(vec2(p.x * aspect * 5. + p.y * 4., p.y * 34.)) * .3 + vnoise(p * vec2(aspect, 1.) * 9.) * .22;
  float front = uReveal * 2.9 - length((p - vec2(.36, .2)) * vec2(aspect, 1.)) - stroke;
  vec3 linen = mix(vec3(.898, .882, .839), vec3(.063, .118, .196), uNight) * (.97 + .05 * hash(gl_FragCoord.xy * .5));
  vec3 pencil = mix(linen, mix(vec3(.2, .24, .22), vec3(.72, .74, .72), uNight), clamp(edge * 5., 0., .75) * smoothstep(0., .15, front));
  return mix(pencil, c, smoothstep(.62, .74, front));
}
float edges(sampler2D t, vec2 uv) { vec2 e = 2. / SIZE; float a = lum(texture(t, uv, 1.).rgb); return abs(a - lum(texture(t, uv + vec2(e.x, 0.), 1.).rgb)) + abs(a - lum(texture(t, uv + vec2(0., e.y), 1.).rgb)); }
// Under the hood: the geometry with the paint taken off.
vec3 bare(vec3 c, float d, vec2 cell) {
  if (uShow < .001) return c;
  vec2 w = fwidth(cell); vec2 g = abs(fract(cell - .5) - .5) / w; float line = 1. - smoothstep(.3, 1.2, min(g.x, g.y));
  float k = clamp(sqrt(d / 200.), 0., 1.);
  vec3 shade = mix(vec3(.07, .13, .2), vec3(.93, .72, .5), k);
  return mix(c, mix(shade, vec3(1., .97, .9), line * .55), uShow);
}
`,c=`#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 1., 1.); }`,l=`${o}${s}
void main() {
  vec2 s = gl_FragCoord.xy; s.y = uRes.y - s.y;
  vec2 q = ((s - .5 * uRes) / uScale + uCentre - vec2(CX, HY)) / (F * uZoom);
  vec3 r = vec3(q.x, -q.y, -1.) * uTurn;
  vec2 px = vec2(CX, HY) + F * vec2(r.x, -r.y) / max(-r.z, .05);
  // High cloud drifts, the hills on the horizon do not.
  float high = smoothstep(560., 260., px.y);
  vec2 at = px + vec2(sin(uTime * .05 + px.y * .006) * 5. + uTime * .0, 0.) * high;
  vec2 uv = vec2(fold(at.x, 1., SIZE.x - 1.), fold(at.y, 1., SIZE.y)) / SIZE;
  vec3 c = texture(uBase, uv).rgb; c *= 1. + ridge(uBase, uv);
  c = light(c, 0., 1.);
  vec2 cell = floor(px / 9.), in9 = fract(px / 9.) - .5; float h = hash(cell);
  vec2 o = vec2(hash(cell + 71.), hash(cell + 133.)) * .7 - .35;
  float star = step(.988, h) * exp(-dot(in9 - o, in9 - o) * mix(130., 40., step(.9975, h))) * smoothstep(640., 430., px.y);
  c += vec3(.95, .93, .85) * star * uNight * (.55 + .45 * sin(uTime * (.6 + hash(cell + 9.)) + h * 900.));
  c = bare(c, 2., px / 60.);
  color = vec4(open(c, edges(uBase, uv)), 1.);
}`,u=`${o}
layout(location = 0) in vec2 aGrid; uniform float uHeading;
out vec2 vAt; out vec2 vCell;
void main() {
  // A fan of vertices in front of the eye, packed closer together where they are nearer.
  float r = .25 * exp(aGrid.y * 7.6), a = uHeading + (aGrid.x - .5) * 2.3;
  vAt = uEye.xz + r * vec2(sin(a), -cos(a));
  vCell = vec2(vAt.x, vAt.y) * 2.;
  gl_Position = clip(vec3(vAt.x, sea(vAt).x * smoothstep(90., 25., r) * uDepth, vAt.y));
}`,d=`${o}${s}
in vec2 vAt; in vec2 vCell;
uniform sampler2D uWater; uniform vec4 uSpot[2]; uniform vec2 uOpen[2]; // where each stop stands and its zoom; its heading and its share of this view
const vec2 WATER = vec2(712., 198.);
// Away from the painter's spot the original strokes would be stretched, so every stop has open water painted for its own point of view.
vec3 open_water(int i, vec3 w) {
  vec4 s = uSpot[i]; float a = uOpen[i].x; vec2 v = vAt - s.xz;
  float k = F * s.w / max(dot(v, vec2(sin(a), -cos(a))), .2);
  vec2 p = vec2(dot(v, vec2(cos(a), sin(a))), s.y) * k, dx = dFdx(p) / WATER, dy = dFdy(p) / WATER;
  p += w.yz * vec2(30., 18.) * min(1., p.y / 70.);
  // Strokes double in size each time the water comes twice as near.
  float level = max(0., log2(max(p.y, 1.) / 92.)), low = floor(level);
  vec3 c[2];
  for (int j = 0; j < 2; j++) {
    float size = exp2(low + float(j)); vec2 q = p / size + vec2(float(i) * 171. + (low + float(j)) * 263., 0.);
    vec2 t = vec2(q.x, fold(q.y, 2., WATER.y - 2.)) / WATER;
    c[j] = textureGrad(uWater, t, dx / size, dy / size).rgb;
  }
  return mix(c[0], c[1], smoothstep(.45, .95, level - low));
}
void main() {
  float away = length(vAt - uEye.xz), calm = smoothstep(120., 12., away);
  vec3 w = sea(vAt);
  float d = F / max(-vAt.y, 3.5), painter = 1.;
  for (int i = 0; i < 2; i++) painter -= uOpen[i].y;
  painter = clamp(painter, 0., 1.);
  // Where this patch of water is in the painting, seen from the painter's eye.
  vec2 px = vec2(CX + vAt.x * d, HY + d) + w.yz * vec2(26., 14.) * calm * min(1., d / 60.);
  vec2 uv = vec2(fold(px.x, 1., SIZE.x - 1.), fold(px.y, HY + 5., SIZE.y - 1.)) / SIZE;
  vec3 c = vec3(0.);
  if (painter > .002) c = texture(uBase, uv).rgb * (1. + ridge(uBase, uv)) * painter;
  for (int i = 0; i < 2; i++) if (uOpen[i].y > .002) c += open_water(i, w) * uOpen[i].y;
  c /= max(painter + uOpen[0].y + uOpen[1].y, .01);
  c *= 1. + clamp(dot(w.yz, vec2(.35, 1.)) * 1.9, -.28, .4) * calm;
  float crest = smoothstep(.075, .16, w.z + w.y * .4) * calm;
  c += mix(vec3(.2, .19, .16), vec3(.3, .17, .07), uDusk) * crest * (.4 + lum(c)) * (1. - uNight * .75);
  vec2 lamp = uv + w.yz * vec2(.03, .02);
  c = light(c, texture(uMap, lamp).b * step(px.x, SIZE.x) * step(0., px.x) * mix(.45 * step(CX, px.x), 1., painter), 1.);
  c = bare(c, d, vCell);
  color = vec4(open(c, edges(uBase, uv)), 1.);
}`,f=`
vec3 raise(vec2 px, float d) { d = mix(30., d, uDepth); return vec3((px.x - CX) / d, 1. - (px.y - HY) / d, -F / d); }
float read(float v) { return v * v * 260.; }
`,p=`${o}${f}
layout(location = 0) in vec2 aGrid; uniform sampler2D uMap; out vec2 vPx; out float vD;
void main() {
  // The banks continue past the frame as a mirror image, so turning the head never finds an edge.
  vPx = vec2(mix(-.3, 1.4, aGrid.x) * SIZE.x, mix(SIZE.y, 235., aGrid.y));
  vD = max(read(textureLod(uMap, vec2(fold(vPx.x, 2., SIZE.x - 2.), vPx.y) / SIZE, 0.).r), 2.);
  gl_Position = clip(raise(vPx, vD));
}`,m=`${o}${s}
in vec2 vPx; in float vD; uniform float uAway;
void main() {
  vec2 uv = vec2(fold(vPx.x, 1., SIZE.x - 1.), vPx.y) / SIZE;
  vec4 t = texture(uLand, uv);
  // Between a near wall and a far one there is nothing to see: drop triangles stretched across the gap.
  vec2 e = fwidth(vPx) * uScale * uZoom; float a = t.a * smoothstep(.1, .2, max(e.x, e.y)) * smoothstep(.05, .14, min(e.x, e.y));
  a *= 1. - uAway * step(vPx.x, 884.); // alongside the town, its painted fronts would be seen edge-on
  if (a < .03) discard;
  vec3 c = t.rgb * (1. + ridge(uLand, uv));
  c = light(c, texture(uMap, uv).b, .55);
  c = bare(c, vD, vPx / 14.);
  color = vec4(open(c, edges(uLand, uv)), a);
}`,h=`${o}${f}
layout(location = 0) in vec2 aGrid; uniform sampler2D uMap; uniform float uRock[5], uMirror; out vec2 vPx; out float vD; flat out float vOwn;
const vec4 fleet[5] = vec4[5](${n.map(e=>`vec4(${a(e.px)}, ${a(e.d)}, ${a(e.half)}, ${a(e.top)})`).join(`, `)});
void main() {
  int own = gl_InstanceID; vec4 b = fleet[own]; vOwn = b.y;
  vPx = vec2(b.x + (aGrid.x * 2. - 1.) * b.z, mix(HY + b.y + 14., b.w, aGrid.y));
  float hull = smoothstep(HY + b.y * .42, HY + b.y * .62, vPx.y);
  vD = b.y + clamp(read(textureLod(uMap, vPx / SIZE, 2.).g) - b.y, -.05 * b.y, .05 * b.y) * hull;
  vec3 p = raise(vPx, vD), foot = raise(vec2(b.x + (own == 0 ? 28. : 0.), HY + b.y), b.y);
  vec3 s = sea(foot.xz); float loose = own == 0 ? smoothstep(384., 446., vPx.x) : 1.; // the mooring rope stays tied
  float roll = (s.y * .55 + sin(uTime * .8 + float(own) * 2.) * .012 * uSea + uRock[own]) * loose;
  vec3 q = p - foot; q.xy = mat2(cos(roll), -sin(roll), sin(roll), cos(roll)) * q.xy;
  p = foot + q; p.y += s.x * .8 * loose;
  if (uMirror > 0.) p.y = min(s.x * 1.6 - p.y, .03);
  gl_Position = clip(p);
}`,g=m.replaceAll(`uLand`,`uBoats`).replace(`uBase, uBoats, uBoats`,`uBase, uBoats`).replace(`in float vD; uniform float uAway;`,`in float vD; flat in float vOwn; uniform float uMirror;`).replace(`vec2 uv = vec2(fold(vPx.x, 1., SIZE.x - 1.), vPx.y) / SIZE;`,`float up = max(0., HY + vOwn - vPx.y) / vOwn, still = 1. - step(.001, uMirror);
  vec2 uv = (vPx + (1. - still) * vec2((sin(up * 34. + uTime * 1.9) + sin(up * 19. - uTime * 1.3)) * vOwn * .022 * min(1., up * 3.), 0.)) / SIZE;`).replace(`color = vec4(open(c, edges(uBoats, uv)), a);`,`if (uMirror > 0.) {
    float gaps = smoothstep(.2, .6, vnoise(vec2(vPx.x / vOwn * 2., up * 17. + uTime * .5)));
    a *= uMirror * mix(.62, .2, smoothstep(0., 2.4, up)) * mix(1., gaps, smoothstep(.05, .5, up));
    c = mix(c, c * vec3(.62, .74, .82), .8);
  }
  color = vec4(open(c, edges(uBoats, uv)), a);`).replace(/ {2}a \*= 1\. - uAway.*\n/,``).replace(`if (a < .03)`,`float mine = texture(uMap, uv).g; mine = mine * mine * 260.;
  if (a < .03 || abs(mine - vOwn) > vOwn * .3)`),_=`${o}
layout(location = 0) in vec3 aPos;
void main() { gl_Position = clip(aPos); }`,v=`#version 300 es
precision mediump float; uniform vec4 uInk; out vec4 color; void main() { color = uInk; }`,y={depth:1,sea:1,relief:1,show:0},b=[`base.webp`,`land.webp`,`boats.webp`,`depth.png`,`water.webp`],x=()=>new Promise(e=>{setTimeout(e)});async function S(e){return Promise.all(b.map(async t=>{let n=`/assets/coast/${t===`boats.webp`&&!e?`boats-large.webp`:t}`,r=await fetch(n);if(!r.ok)throw Error(`${n}: ${r.status}`);return createImageBitmap(await r.blob(),{premultiplyAlpha:`none`,colorSpaceConversion:`none`})}))}var C=class{stats;overrides={...y};canvas;gl;programs;meshes;buffers=[];textures=[];birdBuffer;birds=new Float32Array(1296);mooring=`hero`;underway=0;view=null;share=i.map(()=>0);pointer={x:0,y:0,tx:0,ty:0,inside:!1};rings=new Float32Array(32);ring=0;wake=[0,0];rock=n.map(()=>({angle:0,speed:0}));night;nightTo;calm;raf=0;last=0;clock=20;hidden=!1;opened;scale;frames=[];touched=0;detail;loaded=!1;gone=!1;observer;constructor(e,t){let n=e.getContext(`webgl2`,{antialias:!t.small,alpha:!1,powerPreference:`high-performance`});if(!n)throw Error(`WebGL2 unavailable`);this.gl=n,this.canvas=e,this.calm=t.calm,this.night=this.nightTo=+!!t.night,this.scale=Math.min(devicePixelRatio,t.small?1.5:1.75),this.opened=t.intro?performance.now():null,this.detail=t.small?.6:1,this.programs={sky:this.compile(c,l),sea:this.compile(u,d),land:this.compile(p,m),boats:this.compile(h,g),birds:this.compile(_,v)},this.birdBuffer=n.createBuffer();let r=n.createVertexArray();n.bindVertexArray(r),n.bindBuffer(n.ARRAY_BUFFER,this.birdBuffer),n.bufferData(n.ARRAY_BUFFER,this.birds,n.DYNAMIC_DRAW),n.enableVertexAttribArray(0),n.vertexAttribPointer(0,3,n.FLOAT,!1,0,0);let i=n.createVertexArray();this.meshes={sky:{vao:i,count:3},sea:{vao:i,count:0},land:{vao:i,count:0},boats:{vao:i,count:0},birds:{vao:r,count:this.birds.length/3}},n.bindVertexArray(null),n.depthFunc(n.LEQUAL),n.blendFunc(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA),this.stats={fps:0,frameMs:0,triangles:0,drawCalls:5,scale:this.scale,running:!1},this.observer=new ResizeObserver(()=>this.resize())}async load(e){let t=this.gl,r=this.detail,i=t.getExtension(`KHR_parallel_shader_compile`);for(let[n,r]of e.entries()){let e=t.createTexture();this.textures.push(e),t.activeTexture(t.TEXTURE0+n),t.bindTexture(t.TEXTURE_2D,e),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,t.RGBA,t.UNSIGNED_BYTE,r),t.generateMipmap(t.TEXTURE_2D),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE);let i=t.getExtension(`EXT_texture_filter_anisotropic`);i&&n!==3&&t.texParameterf(t.TEXTURE_2D,i.TEXTURE_MAX_ANISOTROPY_EXT,4),n===4&&t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.REPEAT),r.close(),await x()}this.meshes.sea=this.grid(Math.round(240*r),Math.round(260*r)),await x(),this.meshes.land=this.grid(Math.round(420*r),Math.round(180*r)),this.meshes.boats=this.grid(48,48),t.bindVertexArray(null);let{sea:a,land:o,boats:s}=this.meshes;this.stats.triangles=(a.count+o.count+s.count*n.length)/3;for(let{program:e}of Object.values(this.programs)){for(;i&&!t.isContextLost()&&!t.getProgramParameter(e,i.COMPLETION_STATUS_KHR);)await x();if(!t.getProgramParameter(e,t.LINK_STATUS))throw Error(`Shader failed: ${t.getAttachedShaders(e)?.map(e=>t.getShaderInfoLog(e)).join(` `)??``}`);await x()}this.gone||(this.opened!==null&&(this.opened=performance.now()),this.loaded=!0,this.observer.observe(this.canvas),this.resize())}compile(e,t){let n=this.gl,r=n.createProgram();for(let[i,a]of[[n.VERTEX_SHADER,e],[n.FRAGMENT_SHADER,t]]){let e=n.createShader(i);n.shaderSource(e,a),n.compileShader(e),n.attachShader(r,e),n.deleteShader(e)}n.linkProgram(r);let i=new Map;return{program:r,at:e=>(i.has(e)||i.set(e,n.getUniformLocation(r,e)),i.get(e))}}grid(e,t){let n=this.gl,r=new Float32Array(e*t*2),i=new Uint32Array((e-1)*(t-1)*6);for(let n=0,i=0;n<t;n++)for(let a=0;a<e;a++)r[i++]=a/(e-1),r[i++]=n/(t-1);for(let n=0,r=0;n<t-1;n++)for(let t=0;t<e-1;t++,r+=6){let a=n*e+t,o=a+e;i.set([a,o,a+1,a+1,o,o+1],r)}let a=n.createVertexArray(),o=n.createBuffer(),s=n.createBuffer();return this.buffers.push(o,s),n.bindVertexArray(a),n.bindBuffer(n.ARRAY_BUFFER,o),n.bufferData(n.ARRAY_BUFFER,r,n.STATIC_DRAW),n.enableVertexAttribArray(0),n.vertexAttribPointer(0,2,n.FLOAT,!1,0,0),n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,s),n.bufferData(n.ELEMENT_ARRAY_BUFFER,i,n.STATIC_DRAW),{vao:a,count:i.length}}sail(e){e!==this.mooring&&(this.underway=0),this.mooring=e,this.start()}setNight(e){this.nightTo=+!!e,this.start()}setCalm(e){this.calm=e,e&&(this.opened=null),this.start()}setHidden(e){this.hidden=e,e?this.stop():this.start()}skipIntro(){this.opened!==null&&(this.opened=Math.min(this.opened,performance.now()-1700)),this.start()}setPointer(e,t,n){if(this.pointer.inside=n,n){let{w:n,h:r}=this.frameOf();this.pointer.tx=e/n*2-1,this.pointer.ty=t/r*2-1;let i=this.onWater(e,t);i&&!this.calm&&Math.hypot(i[0]-this.wake[0],i[1]-this.wake[1])>.35&&(this.wake=i,this.ripple(i,.016))}this.start()}boatAt(t,r){let{place:i}=this.lens();return n.findIndex(n=>{let a=i([(n.px-836)/n.d,0,-e/n.d]);return a!==null&&Math.abs(a[0]-t)<a[2]*n.half&&r-a[1]<a[2]*12&&a[1]-r<a[2]*(742+n.d-n.top)})}tap(e,t){if(this.calm)return;let n=this.boatAt(e,t);n>=0&&this.push(n);let r=this.onWater(e,t);r&&this.ripple(r,.075),this.start()}push(t){let r=n[t];this.rock[t].speed+=.34,this.ripple([(r.px-836)/r.d,-e/r.d+.3],.07)}ripple(e,t){this.rings.set([e[0],e[1],this.clock,t],this.ring*4),this.ring=(this.ring+1)%8}start(){this.touched=performance.now(),!this.raf&&!this.hidden&&this.loaded&&(this.last=0,this.raf=requestAnimationFrame(this.frame))}stop(){cancelAnimationFrame(this.raf),this.raf=0,this.stats.running=!1,this.frames=[]}resize(){let{clientWidth:e,clientHeight:t}=this.canvas,n=Math.max(1,Math.round(e*this.scale)),r=Math.max(1,Math.round(t*this.scale));(this.canvas.width!==n||this.canvas.height!==r)&&(this.canvas.width=n,this.canvas.height=r),this.stats.scale=this.scale,this.start()}measure(e,t){if(this.frames.push(e),this.frames.length<45)return;let n=this.frames.sort((e,t)=>e-t)[22];this.stats.fps=Math.round(1e3/n),this.stats.frameMs=t,this.frames=[],n>22&&this.scale>.7&&(this.scale=Math.max(.7,this.scale*.82),this.resize())}frameOf(){let{clientWidth:e,clientHeight:t}=this.canvas,n=e<t*.8,r=Math.max(e/1672,t/941)*1.04;return{w:e,h:t,s:r,tall:n,cx:(e/2-(e-1672*r)*(n?.41:.5))/r,cy:(t/2-(t-941*r)*(n?.5:.66))/r}}aim(t){let{w:n,h:r,s:i,tall:a,cx:o,cy:s}=this.frameOf();if(!t.look)return{eye:t.eye,yaw:0,pitch:0,zoom:t.zoom,dusk:t.dusk};let{at:c,wide:l,tall:u}=t.look,[d,f]=a?u:l,p=e*t.zoom,m=c[0]-t.eye[0],h=c[1]-t.eye[1],g=t.eye[2]-c[2];return{eye:t.eye,zoom:t.zoom,dusk:t.dusk,yaw:Math.atan2(m,g)-Math.atan(((d-.5)*n/i-(836-o))/p),pitch:Math.atan2(h,Math.hypot(m,g))+Math.atan(((f-.5)*r/i-(742-s))/p)}}turn(e){let t=this.pointer,n=e.yaw+t.x*.012,r=e.pitch-t.y*.006,i=Math.cos(n),a=Math.sin(n),o=Math.cos(r),s=Math.sin(r);return{yaw:n,rows:[[i,0,a],[-a*s,o,i*s],[-a*o,-s,i*o]]}}eye(e){let t=this.pointer;return[e.eye[0]+t.x*.42,Math.max(.45,e.eye[1]-t.y*.16),e.eye[2]]}lens(){let t=this.view??this.aim(r.hero),n=this.frameOf(),i=this.eye(t),{rows:a}=this.turn(t),o=e*t.zoom;return{place:e=>{let t=e.map((e,t)=>e-i[t]),[r,s,c]=a.map(e=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2]);return c>-.3?null:[(o*r/-c+836-n.cx)*n.s+n.w/2,(o*s/c+742-n.cy)*n.s+n.h/2,o/-c*n.s/w(e)]},ray:(e,t)=>{let r=[((e-n.w/2)/n.s+n.cx-836)/o,-((t-n.h/2)/n.s+n.cy-742)/o,-1];return{e:i,d:[0,1,2].map(e=>a[0][e]*r[0]+a[1][e]*r[1]+a[2][e]*r[2])}}}}onWater(e,t){let{e:n,d:r}=this.lens().ray(e,t);if(r[1]>-.012)return null;let i=-n[1]/r[1];return[n[0]+r[0]*i,n[2]+r[2]*i]}frame=e=>{this.raf=0;let t=performance.now(),n=this.last?e-this.last:16.7;this.last=e;let a=Math.min(n,50)/1e3;this.calm||(this.clock+=a);let o=e=>this.calm?1:1-Math.exp(-a*e),s=this.aim(r[this.mooring]),c=this.view??=structuredClone(s),l=o(Math.min(2.8,(this.underway+=a)*3.4)),u=0,d=(e,t,n)=>(u=Math.max(u,Math.abs(t-e)),e+(t-e)*n);for(let e=0;e<3;e++)c.eye[e]=d(c.eye[e],s.eye[e],l);for(let e of[`yaw`,`pitch`,`zoom`,`dusk`])c[e]=d(c[e],s[e],l);i.forEach((e,t)=>{this.share[t]=d(this.share[t],+(this.mooring===e),l)});let f=this.pointer;this.calm?f.x=f.y=0:(f.x=d(f.x,f.tx,o(3)),f.y=d(f.y,f.ty,o(3))),this.night=d(this.night,this.nightTo,o(2.2)),Math.abs(this.night-this.nightTo)<.004&&(this.night=this.nightTo);for(let e of this.rock)e.speed+=(-e.angle*9-e.speed*.75)*a,e.angle+=e.speed*a;let p=1;if(this.opened!==null){let e=(performance.now()-this.opened)/1900;p=Math.min(1,e*(.55+.45*e)),e>=1&&(this.opened=null)}this.draw(c,p),this.measure(n,performance.now()-t),this.stats.running=!0,!this.calm||u>.001||performance.now()-this.touched<300?this.raf=requestAnimationFrame(this.frame):(this.stats.running=!1,this.frames=[])};draw(e,t){let a=this.gl,{width:o,height:s}=this.canvas,c=this.frameOf(),{yaw:l,rows:u}=this.turn(e),d=this.eye(e),f=this.overrides;t<1&&(d[2]+=.7*(1-t)**2);let p=[0,1,2].flatMap(e=>u.map(t=>t[e]));a.viewport(0,0,o,s),a.clear(a.DEPTH_BUFFER_BIT);let m=n=>{let{program:r,at:i}=this.programs[n];return a.useProgram(r),a.uniform2f(i(`uRes`),o,s),a.uniform2f(i(`uCentre`),c.cx,c.cy),a.uniform1f(i(`uScale`),c.s*o/c.w),a.uniform1f(i(`uZoom`),e.zoom),a.uniform3fv(i(`uEye`),d),a.uniformMatrix3fv(i(`uTurn`),!1,p),a.uniform1f(i(`uTime`),this.clock),a.uniform1f(i(`uSea`),f.sea),a.uniform1f(i(`uDepth`),f.depth),a.uniform4fv(i(`uRings`),this.rings),[`uBase`,`uLand`,`uBoats`,`uMap`].forEach((e,t)=>{let n=i(e);n&&a.uniform1i(n,t)}),a.uniform1f(i(`uNight`),this.night),a.uniform1f(i(`uDusk`),e.dusk),a.uniform1f(i(`uReveal`),t),a.uniform1f(i(`uRelief`),f.relief),a.uniform1f(i(`uShow`),f.show),a.uniform2f(i(`uRake`),this.pointer.x*.8,this.pointer.y*.8),i},h=e=>{let t=this.meshes[e];a.bindVertexArray(t.vao),a.drawElements(a.TRIANGLES,t.count,a.UNSIGNED_INT,0)};a.disable(a.DEPTH_TEST),a.disable(a.BLEND),m(`sky`),a.bindVertexArray(this.meshes.sky.vao),a.drawArrays(a.TRIANGLES,0,3);let g=m(`sea`),_=i.map(e=>this.aim(r[e])),v=Math.min(1,this.share.reduce((e,t)=>e+t,0));a.uniform1f(g(`uHeading`),l),a.uniform1i(g(`uWater`),4),a.uniform4fv(g(`uSpot`),_.flatMap(e=>[...e.eye,e.zoom])),a.uniform2fv(g(`uOpen`),_.flatMap((e,t)=>[e.yaw,this.share[t]])),h(`sea`),a.enable(a.BLEND);let y=e=>{let t=m(`boats`);a.uniform1fv(t(`uRock`),this.rock.map(e=>e.angle)),a.uniform1f(t(`uMirror`),e),a.bindVertexArray(this.meshes.boats.vao),a.drawElementsInstanced(a.TRIANGLES,this.meshes.boats.count,a.UNSIGNED_INT,0,n.length)};v>.01&&y(v),t>=1&&this.drawBirds(m(`birds`)),a.enable(a.DEPTH_TEST),a.uniform1f(m(`land`)(`uAway`),v),h(`land`),y(0),a.bindVertexArray(null)}drawBirds(e){let t=this.gl,n=this.clock,r=0;for(let e=0;e<9;e++){let t=-26-e%4*6,i=(e*9.7+n*(.55+e%3*.16))%56-28,a=8.6+e%4*2.1+Math.sin(n*.42+e*2.3)*.3,o=Math.sin(n*2.7+e*2.3),s=.24+e%3*.09,c=.018,l=e=>{let t=Math.abs(e);return[e*s,s*(t*(1-t)*(1.1+o*.9)*1.5+t*t*(.28+o*.3))]};for(let e=0;e<8;e++){let[n,o]=l(e/4-1),[s,u]=l((e+1)/4-1),d=i+n,f=i+s,p=a+o,m=a+u;this.birds.set([d,p-c,t,f,m-c,t,f,m+c,t,d,p-c,t,f,m+c,t,d,p+c,t],r),r+=18}}let i=1-this.night;t.uniform4f(e(`uInk`),.21+this.night*.4,.25+this.night*.38,.22+this.night*.36,.3+i*.38),t.bindVertexArray(this.meshes.birds.vao),t.bindBuffer(t.ARRAY_BUFFER,this.birdBuffer),t.bufferSubData(t.ARRAY_BUFFER,0,this.birds),t.drawArrays(t.TRIANGLES,0,this.meshes.birds.count)}dispose(){this.gone=this.hidden=!0,this.stop(),this.observer.disconnect();let e=this.gl;for(let{program:t}of Object.values(this.programs))e.deleteProgram(t);for(let t of[...this.buffers,this.birdBuffer])e.deleteBuffer(t);for(let{vao:t}of Object.values(this.meshes))e.deleteVertexArray(t);for(let t of this.textures)e.deleteTexture(t)}},w=t=>e/-t[2];export{C as Coast,S as loadPaint};