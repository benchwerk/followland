import * as THREE from 'three'
import { extras } from './extras'
import { CLOTHES_COLOR, HAIR_COLOR, SKIN, toColor, type Look } from './look'
import { withDetail } from './shape'
import { ANKLE, ARM_X, HAND, HIP, HOLD, LEG_X, NECK, SHOULDER, body, clothes, faces, hair, items } from './parts'

/** Metres walked in one full cycle of both legs. It follows from leg length and swing, so feet do not slide. */
export const SWING = 0.52, STRIDE = 4 * HIP * Math.sin(SWING)

export const SUN = { value: new THREE.Vector3(-0.5, 0.62, 0.6).normalize() }

const f = (n: number) => n.toFixed(5)
/* Shared by the color and shadow materials, or the shadows would stand still. */
const POSE = /* glsl */ `
attribute vec3 info;
attribute vec4 act;   // phase, how much walking 0..1, how much waving 0..1, how the item is held
attribute float seed;
attribute float build; // 1 female, -1 male, 0 neutral
attribute vec2 slope; // how much the ground rises per metre: ahead, and to the left
uniform float time;
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
void bend(inout vec3 p,inout vec3 n,vec3 joint,float a,float soft){float w=smoothstep(joint.y+soft,joint.y-soft,p.y);mat3 m=rx(a*w);p=joint+m*(p-joint);n=m*n;}
// Leg swing from 1 (front) to -1 (back). Even speed while on the ground, or the foot slides.
float gait(float ph){float t=fract((ph-1.5707963)/6.2831853);return t<.5?1.-4.*t:-cos((t-.5)*6.2831853);}
void arm(inout vec3 p,inout vec3 n,float k,float ph,float walk){
  float right=step(k,0.),wave=right<.5?act.z:0.,h=right*act.w;
  float swing=k*sin(ph)*.62*walk+.03*sin(time*1.7+seed*9.);
  float up=swing,elbow=-.18-.32*walk-.18*walk*max(0.,-k*sin(ph)),out_=.13;
  if(h>.5){float s=swing*(h<1.5?.55:.16);up=s;elbow=-.15;if(h>1.5){up=s-.42;elbow=-1.05;}if(h>2.5){up=s-.55;elbow=-1.45;}}
  bend(p,n,vec3(k*${f(ARM_X)},.665,0.),mix(elbow,-.5,wave),.06);
  vec3 j=vec3(k*${f(ARM_X)},${f(SHOULDER)},0.);
  mat3 m=rz(k*mix(out_,2.45+.28*sin(time*9.+seed),wave))*rx(mix(up,0.,wave));
  p=j+m*(p-j);n=m*n;}
// The body sinks a little on a slope, so the lower foot still reaches the ground.
float lower(){return abs(slope.x)*(.03+.17*act.y)+abs(slope.y)*${f(LEG_X)};}
void leg(inout vec3 p,inout vec3 n,float k,float ph,float walk){
  float a=-gait(k>0.?ph:ph+3.1415927)*${f(SWING)}*walk,lift=max(0.,k*cos(ph));
  // Inverse kinematics: move the flat-ground foot position onto the slope, then solve hip and knee.
  // On flat ground the knee only bends while the leg swings forward, otherwise the standing foot would leave the ground.
  const float A=${f(HIP - 0.25)},B=${f(0.25 - ANKLE)};float b=lift*1.05*walk;
  vec2 d=-A*vec2(cos(a),sin(a))-B*vec2(cos(a+b),sin(a+b));d.x+=slope.x*d.y+slope.y*k*${f(LEG_X)}+lower();
  float D=min(length(d),A+B-.00001),K=acos(clamp((D*D-A*A-B*B)/(2.*A*B),-1.,1.));
  bend(p,n,vec3(k*${f(LEG_X)},.25,0.),K,.05);
  vec3 j=vec3(k*${f(LEG_X)},${f(HIP)},0.);mat3 m=rx(atan(-d.y,-d.x)-atan(B*sin(K),A+B*cos(K)));p=j+m*(p-j);n=m*n;}
void pose(inout vec3 p,inout vec3 n){
  float ph=act.x,walk=act.y,b=info.x,breath=sin(time*2.1+seed*20.);
  if(b<.5||b>9.5){float waist=smoothstep(.42,.6,p.y)*smoothstep(.8,.64,p.y),chest=smoothstep(.62,.82,p.y)*smoothstep(.96,.9,p.y),hips=smoothstep(.56,.42,p.y);
    float k=1.+max(build,0.)*(.10*hips-.21*waist-.10*chest)+max(-build,0.)*(.06*waist+.24*chest-.05*hips);p.x*=k;p.z*=mix(1.,k,.45);}
  float wide=max(-build,0.)*.036-max(build,0.)*.018;
  float down=1.-2.*fract((ph-1.5707963)/3.1415927),drop=${f(HIP)}*(cos(down*${f(SWING)}*walk)-1.)-lower();
  if(b>6.5&&b<8.5){float k=b<7.5?1.:-1.;vec3 q=vec3(k*${f(LEG_X)},${f(ANKLE)},0.),d=q,u=vec3(0.);leg(q,u,k,ph,walk);
    float a=-gait(k>0.?ph:ph+3.1415927)*${f(SWING)}*walk,lift=max(0.,k*cos(ph));
    float tilt=a*a*a*2.6+lift*.45*walk-atan(slope.x);mat3 m=rx(tilt);
    p=q+m*(p-d);n=m*n;p.y+=drop;p.y+=abs(sin(tilt+atan(slope.x)))*.07*(1.-lift);return;}
  if(b>3.5&&b<5.5){leg(p,n,b<4.5?1.:-1.,ph,walk);p.y+=drop;return;}
  if(b>5.5&&b<6.5){vec3 q=vec3(-${f(ARM_X)},${f(HAND)},.01),u=vec3(0.);arm(q,u,-1.,ph,walk);
    mat3 m=rx(.06*sin(ph*2.+1.)*walk)*rz(.05*sin(ph)*walk+.02*breath);p=q+m*p;n=m*n;p.x-=wide;}
  else if(b>1.5&&b<3.5){arm(p,n,b<2.5?1.:-1.,ph,walk);p.x+=b<2.5?wide:-wide;}
  else if((b>.5&&b<1.5)||b>8.5&&b<9.5){
    if(b>8.5){float t=fract(time*.27+seed*7.),shut=smoothstep(0.,.012,t)*smoothstep(.04,.026,t);p.y=mix(p.y,1.188,shut*.9);}
    vec3 j=vec3(0.,${f(NECK)},0.);float look=.22*sin(time*.5+seed*30.)*(1.-.5*walk);
    mat3 m=ry(look-.07*sin(ph)*walk)*rz(.035*sin(ph)*walk+.03*sin(time*.8+seed*11.)+act.z*-.08)*rx(.03*sin(ph*2.+.8)*walk);
    p=j+m*(p-j);n=m*n;
    // Loose hair follows the head with a delay.
    if(info.y>2.5){float w=smoothstep(1.15,.78,position.y);w*=w;p.z-=w*(.07*walk+.045*sin(ph*2.-1.1)*walk);p.x+=w*(.05*sin(ph-1.)*walk+.03*sin(time*2.3+seed*8.)-.12*cos(time*.5+seed*30.-1.)*.22);}}
  else if(b>9.5){float w=smoothstep(.6,.3,p.y),a=atan(p.x,p.z);
    p.z+=w*walk*.045*sin(ph-.5)*sin(a);p.x+=w*.012*sin(time*2.7+a*2.+seed*9.);p.x+=w*walk*.022*sin(ph-.9);
    float push=abs(sin(ph))*walk*w;p.z*=1.+.2*push;}
  vec3 c=vec3(0.,${f(HIP)},0.);float h=smoothstep(.4,.85,p.y);
  mat3 m=ry(.12*sin(ph)*walk*h)*rx(.055*walk)*rz(-.04*cos(ph)*walk);p=c+m*(p-c);n=m*n;
  p.xz*=1.+.008*breath*(1.-walk)*smoothstep(.5,.75,p.y)*smoothstep(1.,.85,p.y);
  p.y+=drop+.004*breath*(1.-walk);}
`
const SKIN_IN = POSE + `attribute vec3 skinC;attribute vec3 clothC;attribute vec3 hairC;varying float vGloss,vCloth;varying vec3 vRest;`

function material(time: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 })
  m.onBeforeCompile = (s) => {
    s.uniforms.time = time; s.uniforms.sunDir = SUN
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SKIN_IN)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal,posed=position;pose(posed,objectNormal);')
      .replace('#include <begin_vertex>', 'vec3 transformed=posed;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb*=info.y<.5?vec3(1.):info.y<1.5?skinC:info.y<2.5?clothC:hairC;vGloss=info.z;vRest=position;vCloth=step(1.5,info.y)*step(info.y,2.5);')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vGloss,vCloth;varying vec3 vRest;uniform vec3 sunDir;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat brush=n3(vRest*9.)*.6+n3(vRest*vec3(60.,18.,60.))*.4;diffuseColor.rgb*=mix(vec3(.93,.95,1.),vec3(1.05,1.03,.98),brush);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.3,max(vGloss,0.));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=smoothstep(.85,1.,vGloss)*.75;')
      .replace('#include <emissivemap_fragment>', `if(vGloss<-1.5)totalEmissiveRadiance+=diffuseColor.rgb*.9;else if(vGloss<-.5)totalEmissiveRadiance+=vec3(1.,.55,.16)*.55;
if(vCloth>.5){vec3 q=vRest*vec3(9.,5.,9.)+vec3(0.,vRest.x*9.,0.);float e=.12,f0=n3(q);vec3 fo=vec3(n3(q+vec3(e,0,0))-f0,n3(q+vec3(0,e,0))-f0,n3(q+vec3(0,0,e))-f0)/e;normal=normalize(normal-(viewMatrix*vec4(fo,0.)).xyz*.2);diffuseColor.rgb*=.86+.24*f0;}
float rim=pow(1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),3.);vec3 sv=(viewMatrix*vec4(sunDir,0.)).xyz;totalEmissiveRadiance+=(diffuseColor.rgb+.12)*rim*vec3(1.,.82,.5)*(.25+2.2*smoothstep(-.1,.8,dot(normalize(vNormal),sv)));`)
  }
  return m
}
function shadow(time: { value: number }) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  m.onBeforeCompile = (s) => {
    s.uniforms.time = time
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + POSE)
      .replace('#include <begin_vertex>', 'vec3 transformed=position,unusedN=vec3(0.,1.,0.);pose(transformed,unusedN);')
  }
  return m
}

export type Person = { look: Look; x: number; y?: number; z: number; turn: number; size: number; phase: number; walk: number; wave: number; slope?: [number, number]; hop?: number }

/** Squash and stretch. p.hop goes from 0 to 1 over one jump. */
function stretch(p: Person, at: THREE.Vector3, size: THREE.Vector3) {
  const h = p.hop ?? 0; let tall = 1
  if (h > 0 && h < 1) {
    if (h < 0.2) tall = 1 - 0.13 * Math.sin((h / 0.2) * Math.PI * 0.5)
    else if (h < 0.62) { const t = (h - 0.2) / 0.42; at.y += 1.5 * t * (1 - t) * p.size; tall = 1 + 0.12 * Math.abs(1 - 2 * t) - 0.02 }
    else { const t = (h - 0.62) / 0.38; tall = 1 - 0.17 * Math.exp(-t * 4) * Math.cos(t * 11) * (1 - t) }
  }
  const wide = 1 / Math.sqrt(tall)
  return size.set(wide, tall, wide).multiplyScalar(p.size)
}

type Batch = { mesh: THREE.InstancedMesh; act: THREE.InstancedBufferAttribute; seed: THREE.InstancedBufferAttribute; build: THREE.InstancedBufferAttribute; slope: THREE.InstancedBufferAttribute; tints: THREE.InstancedBufferAttribute[]; who: number[]; far: boolean; last: string }

/** One draw call per hair style, outfit and item at each level of detail, however many people wear it. */
export class People {
  readonly group = new THREE.Group()
  readonly time = { value: 0 }
  /** Beyond this distance people get fewer triangles. In metres, for a 30 degree lens. */
  near = 13
  private batches: Batch[] = []
  private matrices: THREE.Matrix4[]
  private colors: THREE.Color[][]
  private isFar: boolean[]

  constructor(readonly list: Person[]) {
    this.matrices = list.map(() => new THREE.Matrix4())
    this.isFar = list.map(() => false)
    this.colors = list.map(({ look: l }) => [toColor(l.skin, SKIN), toColor(l.clothesColor, CLOTHES_COLOR), toColor(l.hairColor, HAIR_COLOR)].map((c) => new THREE.Color(c)))
    const mat = material(this.time), dep = shadow(this.time), all = list.map((_, i) => i)
    const wear = (key: 'hair' | 'clothes' | 'item' | 'body', v: string) => all.filter((i) => list[i].look[key] === v)
    const add = (make: (() => THREE.BufferGeometry) | null, who: number[]) => { if (make && who.length) for (const far of [false, true]) this.batch(withDetail(far ? 0.34 : 0.85, make), who, far, mat, dep) }
    add(body, all)
    for (const [k, make] of Object.entries(faces)) add(make, wear('body', k))
    for (const i of all) if (list[i].look.extras.length) add(() => extras(list[i].look.extras), [i])
    for (const [k, make] of Object.entries(hair)) add(make, wear('hair', k))
    for (const [k, make] of Object.entries(clothes)) add(make, wear('clothes', k))
    for (const [k, make] of Object.entries(items)) add(make, wear('item', k))
  }
  private batch(g: THREE.BufferGeometry, who: number[], far: boolean, mat: THREE.Material, dep: THREE.Material) {
    const n = who.length, attr = (name: string, size: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a }
    const act = attr('act', 4), seed = attr('seed', 1), build = attr('build', 1), slope = attr('slope', 2), tints = [attr('skinC', 3), attr('clothC', 3), attr('hairC', 3)]
    const mesh = new THREE.InstancedMesh(g, mat, n)
    mesh.customDepthMaterial = dep; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false
    this.group.add(mesh); this.batches.push({ mesh, act, seed, build, slope, tints, who, far, last: '' })
  }
  dispose() { for (const b of this.batches) { b.mesh.geometry.dispose(); b.mesh.dispose() } }
  update(time: number, camera: THREE.PerspectiveCamera) {
    this.time.value = time
    const turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), size = new THREE.Vector3()
    const limit = this.near * (Math.tan(Math.PI / 12) / Math.tan((camera.fov * Math.PI) / 360))
    this.list.forEach((p, i) => {
      this.matrices[i].compose(at.set(p.x, p.y ?? 0, p.z), turn.setFromAxisAngle(up, p.turn), stretch(p, at, size))
      // Two limits, or people near the distance would flicker between both versions.
      const d = at.distanceTo(camera.position); this.isFar[i] = d > limit * (this.isFar[i] ? 0.94 : 1.06)
    })
    for (const b of this.batches) {
      const show = b.who.filter((i) => this.isFar[i] === b.far), key = show.join()
      b.mesh.count = show.length; b.mesh.visible = show.length > 0
      show.forEach((i, k) => {
        const p = this.list[i], it = p.look.item
        b.mesh.setMatrixAt(k, this.matrices[i]); b.slope.setXY(k, ...(p.slope ?? [0, 0])); b.act.setXYZW(k, p.phase, p.walk, p.wave, it !== 'none' ? HOLD[it] : p.look.extras.some((e) => e.on === 'hand') ? 2 : 0)
        if (key !== b.last) { b.seed.setX(k, (i * 0.61803) % 1); b.build.setX(k, { female: 1, male: -1, neutral: 0 }[p.look.body]); b.tints.forEach((a, j) => { const c = this.colors[i][j]; a.setXYZ(k, c.r, c.g, c.b) }) }
      })
      if (key !== b.last) { b.seed.needsUpdate = b.build.needsUpdate = true; for (const a of b.tints) a.needsUpdate = true; b.last = key }
      b.mesh.instanceMatrix.needsUpdate = b.act.needsUpdate = b.slope.needsUpdate = true
    }
  }
}
