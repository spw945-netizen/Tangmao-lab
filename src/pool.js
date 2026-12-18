import * as T from 'three'
import { group, mesh, box, ball, cyl, stick, batch, TAU } from './shapes.js'

const ivory=0xfff5da, cream=0xffdf95, gold=0xffbc17, mango=0xff821b
const coral=0xff5548, pink=0xff7d83, red=0xda3543, mint=0x36d8b8
const turquoise=0x11bcb9, aqua=0x74dfe5, teal=0x11799a, ink=0x392736
const bamboo=0xc57439, honey=0xf5b656, steel=0xc3e4ed
const {sin,cos,PI}=Math
const halfX=5.8,halfZ=4.25,cornerRadius=1.78
const straightX=halfX-cornerRadius,straightZ=halfZ-cornerRadius

// Parameterised surfaces: v cross u faces up for u going right and v going forward.
function surface(parent,color,nu,nv,sample,reverse=false){
  const positions=[],faces=[]
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    positions.push(...sample(i/nu,j/nv,i,j))
    if(i&&j){
      const a=(j-1)*(nu+1)+i-1,b=a+1,c=b+nu,d=c+1
      if(reverse)faces.push(a,d,c,a,b,d)
      else faces.push(a,c,d,a,d,b)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return mesh(parent,geometry,color)
}

function pipe(parent,color,points,r=.05,segments=12){
  const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
  return mesh(parent,new T.TubeGeometry(path,segments,r,7),color)
}

// The pool has an 11.6 by 8.5 footprint and 1.78-radius corners. Offsets
// preserve the corner centres, so the grout follows the bend of each tile.
function edge(t,inset,y){
  const quarter=(t*4)%4, corner=Math.floor(quarter), a=quarter*PI/2
  const sx=corner===0||corner===3?1:-1, sz=corner<2?1:-1
  const r=cornerRadius-inset
  return [sx*straightX+r*cos(a),y,sz*straightZ+r*sin(a)]
}
function outline(parent,material,inset,y){
  const points=[0,y,0],triangles=[]
  for(let k=0;k<4;k++)for(let i=0;i<=12;i++){
    const t=(k+Math.min(i/12,.999999))/4
    points.push(...edge(t,inset,y))
  }
  for(let k=0;k<52;k++)triangles.push(0,(k+1)%52+1,k+1)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(triangles)
  geo.computeVertexNormals()
  return mesh(parent,geo,material)
}

function poolRim(root){
  outline(root,0xe5b77c,-.82,.006)
  outline(root,0xffdfa9,-.759,.009)
  outline(root,0xe9c084,-.66,.012)
  // Straight and curved sections share the same rolled profile.
  const lip=[[0,.012],[0,.16],[.026,.208],[.068,.228],[.33,.228],[.38,.192],[.38,.078]]
  function section(sample,n){
    const strip=(color,count,start,end,profile,joint=0)=>{
      surface(root,color,count,profile.length-1,(u,v,i,j)=>{
        const [inset,y]=profile[j]
        return sample(start+(end-start)*u,inset,y-joint)
      })
    }
    strip(0x539faa,n*3,0,1,lip.map(([inset,y])=>[.008+inset*.96,y]),.027)
    strip(0xafe9e5,n*3,0,1,[[.375,.16],[.414,.13],[.414,.08]])
    for(let k=0;k<n;k++){
      strip([ivory,0xffebc6,0xfff2dd,0xfff7df][k%4],3,(k+.019)/n,(k+.981)/n,lip)
      strip(k%2?0xffedc5:0xffdfaa,3,(k+.018)/n,(k+.982)/n,[[-.66,.015],[-.015,.015]])
      strip(k%2?0x81ddd6:0x45c0c8,3,(k+.043)/n,(k+.957)/n,[[.324,.229],[.378,.196],[.381,.12]])
      if(k%2===0)strip(k%4===0?0x9cdece:0xf4be61,2,(k+.3)/n,(k+.7)/n,[[-.445,.017],[-.235,.017]])
    }
  }
  for(let k=0;k<4;k++){
    const end=(k+.999999)/4
    section((u,inset,y)=>edge((k+.999999*u)/4,inset,y),5)
    section((u,inset,y)=>{
      const a=edge(end,inset,y),b=edge((k+1)/4,inset,y)
      return [a[0]+(b[0]-a[0])*u,y,a[2]+(b[2]-a[2])*u]
    },k%2?10:16)
  }
  // Stainless rails and yellow foot grips at the shallow end.
  for(const side of [-1,1]){
    const x=side*.48
    pipe(root,steel,[[x,.16,halfZ-.04],[x,.7,halfZ-.04],[x,.82,halfZ-.28],[x,.7,halfZ-.54],[x,.08,halfZ-.54]],.062)
    cyl(root,teal,x,.24,halfZ-.07,.116,.124,.06)
    cyl(root,ivory,x,.28,halfZ-.07,.095,.116,.05)
  }
  for(let j=0;j<2;j++){
    box(root,steel,0,.167+j*.145,halfZ-.59+j*.06,.96,.077,.146,.037)
    box(root,gold,0,.205+j*.145,halfZ-.59+j*.06,.82,.022,.104)
  }
}

function water(){
  // Everything here is evaluated in pool-local coordinates. The same uniform
  // drives the inflatable's contact shadow and its trailing circular wave.
  return new T.ShaderMaterial({
    uniforms:{
      time:{value:0},night:{value:0},unoccupied:{value:true},
      inner:{value:new T.Vector2(straightX,straightZ)},radius:{value:cornerRadius-.4},
      duck:{value:new T.Vector2()},ring:{value:new T.Vector2()},
      beach:{value:new T.Vector2()},bird:{value:new T.Vector2()}
    },
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float time,radius,night;
      uniform bool unoccupied;
      uniform vec2 inner,duck,ring,beach,bird;
      float hash(vec2 v){return fract(sin(dot(v,vec2(21.11,78.233)))*43758.54);}
      float wake(vec2 center,float size){
        float d=length(p-center)/size;
        float ripple=abs(d-1.1-.18*sin(3.*time+d*3.));
        return .28*(1.-smoothstep(.012,.066,ripple))-.45*(1.-smoothstep(.35,1.12,d));
      }
      void main(){
        vec2 d=abs(p)-inner;
        float depth=radius-length(max(d,vec2(0.)))-min(0.,max(d.x,d.y));
        vec2 q=p+.034*sin(4.6*p.yx+time)+.022*cos(7.*p+2.*time);
        vec2 tile=abs(fract(q*2.55)-.5);
        float lines=smoothstep(.45,.49,max(tile.x,tile.y));
        float wave=sin(q.x*5.+2.*sin(q.y*3.+time*.7))
                  +sin(q.y*6.+1.2*cos(q.x*4.-time))
                  +cos(dot(q,vec2(3.6,5.8))+time*1.2);
        vec3 c=mix(vec3(.07,.843,.87),vec3(.018,.50,.855),smoothstep(.18,3.3,depth+.12*wave));
        float detail=unoccupied?1.:.52;
        c+=detail*vec3(.026,.07,.064)*(lines+.6*wave);
        c+=detail*vec3(.14,.12,.08)*smoothstep(1.95,2.7,wave);
        c+=vec3(.32,.28,.22)*(1.-smoothstep(.0,.045,abs(depth-.108-.021*wave)));
        c*=.67+.33*smoothstep(0.,.113,depth);
        if(unoccupied){
          float fx=wake(duck,1.04)+wake(ring,.88)+wake(beach,.47)+wake(bird,.97);
          c*=1.+fx;
        }
        // The opaque surface cannot receive the default shadow map.
        // Shade the water just under the ramp and add two tiny wakes.
        vec2 slide=p-vec2(-4.2,-1.16);
        float shade=length(slide-vec2(.05,1.)*clamp(slide.y,-2.8,0.));
        c*=.73+.27*smoothstep(.38,.74,shade);
        vec2 foam=p-vec2(-4.3,-.81);
        float pulse=fract(.84*time);
        float crest=abs(length(foam*vec2(.92,1.))-.21-.42*pulse);
        c+=vec3(.72,.78,.8)*(1.-smoothstep(.0,.041,crest))*(1.-pulse);
        vec2 cell=vec2(q.x*1.75,q.y*2.3);
        float rnd=hash(floor(cell));
        vec2 g=fract(cell)-.5;
        float flash=pow(max(0.,sin(1.95*time+rnd*62.)),4.);
        float glint=abs(g.x*g.y)*29.+length(g);
        c+=vec3(1.)*detail*flash*(1.-smoothstep(.038,.29,glint))*step(.72,rnd);
        gl_FragColor=vec4(mix(c,c*vec3(.36,.55,.78)+vec3(.006,.033,.065),night),1.);
        #include <colorspace_fragment>
      }`
  })
}
function slide(root){
  const g=group(root,-5,0,-4.09)
  g.rotation.y=.21
  const deck=1.83
  const bend=v=>deck-1.43*(.5-.5*cos(PI*v))
  // The slide bed and two rolled sides form a continuous, shallow chute.
  const cross=[[-.61,.17],[-.61,-.03],[-.54,-.11],[.54,-.11],[.61,-.03],[.61,.17],[.47,.17],[.425,.04],[0,0],[-.425,.04],[-.47,.17],[-.61,.17]]
  surface(g,gold,11,20,(u,v,i)=>[cross[i][0],bend(v)+cross[i][1],v*3.03],true)
  for(const mark of [.21,.32]){
    surface(g,0xffec9c,8,2,(u,v)=>{
      const x=(u-.5)*.568,t=mark+v*.034-.06*Math.abs(x)/.284
      return [x,bend(t)+Math.abs(x)*.094+.007,t*3.03]
    })
  }
  box(g,mango,0,.385,3.015,1.21,.158,.15,.075)
  surface(g,0x82edf7,8,6,(u,v)=>{
    const x=(u-.5)*.62
    return [x,.484-.413*v*v+.013*cos(22*x),3.03+v*(.351-.53*x*x)]
  })
  for(let j=0;j<9;j++){
    const x=(j-4)*.096
    ball(g,j%3?0xe7ffff:0xb6f6fc,x,.14+.036*cos(35*x),3.35-.54*x*x,.113,.12,.111,7)
  }
  box(g,cream,0,deck-.09,-.25,1.29,.17,.56,.075)
  for(const s of [-1,1]){
    const x=.56*s
    stick(g,turquoise,[x,0,-.1],[x,deck,-.12],.084,.07)
    stick(g,turquoise,[x,0,-1.48],[x,deck,-.48],.082,.08)
    pipe(g,coral,Array.from({length:12},(_,j)=>[x,bend(j/11)+.165,3.03*j/11]),.104,20)
    ball(g,coral,x,.565,3.03,.106,.106,.106,7)
    pipe(g,ivory,[[x,.25,-1.54],[x,deck+.37,-.54],[x,deck+.51,-.24],[x,deck+.4,.05],[x,deck+.094,.28]],.06)
    for(const z of [-.12,-1.48])cyl(g,teal,x,.06,z,.133,.158,.12,8)
    ball(g,turquoise,x,deck+.49,-.28,.123,.122,.112,8)
  }
  for(let i=1;i<=6;i++){
    const y=i*deck/7,z=-1.48+i/7
    box(g,i%2?mint:turquoise,0,y,z,1.06,.109,.286,.05)
    box(g,gold,0,y+.06,z-.082,.88,.022,.052)
  }
}

function buoy(parent,radius,tube,c=coral){
  for(let i=0;i<8;i++){
    const seg=mesh(parent,new T.TorusGeometry(radius,tube,8,5,PI/4),i%2?ivory:c)
    seg.rotation.z=i*PI/4
  }
}
function lookout(root){
  const g=group(root,4.67,0,-4.98)
  g.rotation.y=-.31
  for(const s of [-1,1]){
    for(const dir of [-1,1]){
      const a=[.62*s,.04,.64*dir],b=[.48*s,1.86,.4*dir]
      stick(g,ivory,a,b,.078,.062)
      cyl(g,turquoise,a[0],.07,a[2],.101,.124,.138,8)
    }
    stick(g,honey,[s*.48,1.81,-.44],[s*.48,2.75,-.56],.072)
    stick(g,ivory,[s*.48,1.8,.37],[s*.48,2.255,.37],.056)
    box(g,coral,s*.48,2.26,-.047,.14,.11,1,.05)
    stick(g,honey,[s*.6,.28,-.6],[s*.49,1.67,.41],.048)
  }
  for(let i=0;i<5;i++){
    const y=.315*(i+1)
    box(g,i%2?ivory:mint,0,y,.64-.13*y,1.14,.093,.182,.042)
  }
  box(g,turquoise,0,1.79,0,1.3,.14,1.19,.06)
  box(g,ivory,0,1.923,.04,1.04,.157,.82,.065)
  box(g,coral,0,2.4,-.455,1.099,.724,.144,.066).rotation.x=-.13
  box(g,ivory,0,2.459,-.367,.137,.445,.055,.027)
  box(g,ivory,0,2.46,-.357,.447,.137,.055,.027)
  stick(g,bamboo,[.51,2.69,-.54],[.51,3.42,-.54],.035)
  ball(g,gold,.51,3.44,-.54,.071,.071,.071,7)
  cyl(g,coral,.872,3.211,-.54,.015,.19,.718,3).rotation.z=-PI/2
  const ring=group(g,-.596,1.46,.654)
  ring.rotation.x=-.22
  buoy(ring,.341,.101)
}

export function parasol(parent,x,z,rise,radius,color){
  const g=group(parent,x,0,z)
  cyl(g,honey,0,rise*.5,0,.041,.065,rise)
  cyl(g,ivory,0,.056,0,.283,.328,.11,12)
  cyl(g,turquoise,0,.142,0,.086,.14,.103)
  const edge=rise-.576
  for(let j=0;j<10;j++){
    const sample=(u,v)=>{
      const a=(j+u)*TAU/10,l=radius*v
      const bulge=sin(PI*u)
      const y=rise-.576*v**1.39+.067*v*bulge
      return [l*cos(a),y,l*sin(a)]
    }
    surface(g,j%2?ivory:color,5,4,sample,true)
    surface(g,j%2?ivory:color,5,2,(u,v)=>{
      const a=(j+u)*TAU/10,l=radius+.025*sin(v*PI)
      return [l*cos(a),sample(u,1)[1]-v*(.082+.168*sin(PI*u)),l*sin(a)]
    },true)
    const end=sample(0,1)
    ball(g,cream,end[0],edge-.05,end[2],.049,.069,.049,6)
    if(j%2)stick(g,honey,[0,rise-.114,0],end,.019,.023,5)
  }
  cyl(g,cream,0,rise,0,.095,.165,.124)
  ball(g,gold,0,rise+.095,0,.114)
}

function lounger(parent,x,z,a,color){
  const g=group(parent,x,0,z)
  g.rotation.y=a
  const head=group(g,0,.389,-.23)
  head.rotation.x=.74
  for(const side of [-1,1]){
    const u=side*.52
    stick(g,bamboo,[u,.047,-.68],[u,.401,.423],.058)
    stick(g,honey,[u,.047,.84],[u,.401,-.28],.061)
    stick(g,honey,[u,.39,-.3],[u,.39,1.095],.059)
    stick(head,honey,[u,0,.03],[u,0,-1.15],.064)
    cyl(g,ivory,u,.249,.01,.078,.078,.117).rotation.z=PI/2
  }
  for(let i=0;i<7;i++){
    const c=i%2?ivory:color,u=.139*(i-3)
    box(g,c,u,.39,.413,.14,.063,1.326)
    box(head,c,u,0,-.555,.14,.066,1.135)
  }
  box(head,ivory,0,.092,-.916,.81,.174,.31,.086)
  stick(g,bamboo,[-.53,.388,1.087],[.53,.388,1.087],.045)
}
function drinks(root){
  const g=group(root,7.54,0,1.42)
  cyl(g,bamboo,0,.278,0,.078,.089,.53)
  cyl(g,honey,0,.062,0,.25,.314,.109)
  cyl(g,honey,0,.568,0,.413,.381,.106,18)
  cyl(g,ivory,0,.639,0,.389,.391,.042,18)
  cyl(g,mango,0,.853,.01,.147,.092,.391)
  cyl(g,ivory,0,1.05,.01,.159,.161,.053)
  stick(g,red,[0,1.052,0],[.06,1.291,0],.022)
  stick(g,red,[.06,1.291,0],[.17,1.329,0],.023)
  const slice=group(g,-.135,1.08,.04)
  slice.rotation.x=-.42
  cyl(slice,gold,0,0,0,.123,.123,.041).rotation.x=PI/2
  cyl(slice,cream,0,0,.026,.089,.089,.02).rotation.x=PI/2
}
export function palm(root,x,z,size,lean){
  const g=group(null,x,0,z)
  g.scale.setScalar(size)
  const trunk=t=>[lean*t*t,2.647*t,.238*t]
  for(let j=0;j<10;j++){
    const r=.29-j*.013
    stick(g,j%2?honey:0xe5a259,trunk(j/10),trunk((j+1)/10),r,r+.012,8)
    stick(g,bamboo,trunk(j/10),trunk((j+.19)/10),r+.018,r+.013,8)
  }
  const crown=group(g,...trunk(1))
  crown.rotation.y=lean<0?.53:0
  const greens=[0x54ba45,0x8fd737,0x2aa961,0x57bd32,0x31aa4e]
  for(let j=0;j<11;j++){
    const palmLeaf=group(crown)
    palmLeaf.rotation.y=j*2.4
    const length=j<6?1.85:1.4
    const cut=[0,.74,.92,.98,.49,1,.94,.43,.83,.56,.01]
    const loft=j<6?.47:1.07
    const arc=v=>loft*sin(2.19*v)-.98*v**3+(j%3)*.096
    const sample=(u,v,i,k)=>{
      const width=.385*cut[k]
      return [(u-.5)*2*width,arc(v)-.46*width*Math.abs(2*u-1),length*v]
    }
    surface(palmLeaf,greens[j%greens.length],4,10,sample)
    surface(palmLeaf,0x269c43,4,10,sample,true)
    surface(palmLeaf,j%2?0xb4e552:0x79ce39,1,10,(u,v)=>{
      return [(u-.5)*.064*(1-v),arc(v)+.009,length*v]
    })
  }
  for(const [u,y,v] of [[-.18,-.096,.278],[.156,-.184,.294],[.08,.063,-.038]]){
    ball(crown,0xb86021,u,y,v,.201,.229,.19,8)
    ball(crown,0xde8721,u-.038,y+.021,v+.046,.191,.209,.16,8)
  }
  // Broad, low leaves at the foot of the trunk.
  for(let j=0;j<9;j++){
    const a=j*2.4
    const leaf=ball(g,greens[j%5],.39*sin(a),.279,.4*cos(a),.173,.097,.49,7)
    leaf.rotation.order='YXZ'
    leaf.rotation.set(-.5-.12*(j%3),a,0)
  }
  for(let j=0;j<3;j++){
    const bloom=group(g,.5*(j-1),.479,.436+.231*(j%2))
    bloom.rotation.x=-.72
    for(let i=0;i<5;i++){
      const a=i*TAU/5
      ball(bloom,j===1?ivory:pink,.128*sin(a),.128*cos(a),0,.076,.13,.054,6).rotation.z=-a
    }
    ball(bloom,gold,0,0,.058,.087,.087,.055,7)
  }
  const model=batch(g)
  model.userData.tree=true
  root.add(model)
  return model
}

function duck(){
  const g=group()
  const yellow=0xffda16
  ball(g,gold,0,.012,0,.694,.431,.798,16)
  ball(g,yellow,0,.113,0,.69,.43,.77,16)
  ball(g,yellow,0,.689,.235,.562,.533,.539,18)
  ball(g,mango,0,.626,.74,.317,.138,.275,12)
  ball(g,0xff6414,0,.55,.811,.269,.069,.169,10)
  ball(g,yellow,0,.27,-.606,.312,.227,.317,10).rotation.x=.58
  for(const side of [-1,1]){
    ball(g,gold,side*.62,.102,0,.165,.237,.387,11).rotation.x=.235
    ball(g,0xffec4a,side*.652,.155,.021,.137,.188,.307,10).rotation.x=.235
    ball(g,ink,side*.223,.81,.706,.071,.093,.049,10)
    ball(g,ivory,side*.22-.023,.845,.746,.025,.029,.02,7)
    ball(g,0xff8963,side*.341,.653,.656,.089,.055,.045,8)
  }
  const cap=group(g,.079,1.131,.231)
  cap.rotation.z=-.184
  cyl(cap,ivory,0,.101,0,.273,.281,.171,14)
  cyl(cap,teal,0,.046,0,.285,.297,.077,14)
  ball(cap,ivory,0,.192,0,.334,.107,.325,12)
  ball(cap,gold,0,.307,0,.065,.055,.065,8)
  ball(cap,gold,0,.12,.272,.055,.055,.025,8)
  return batch(g)
}

function floatingBall(){
  const g=group()
  const colors=[coral,ivory,turquoise,gold,ivory,0x42aeff,coral,gold]
  colors.forEach((c,i)=>mesh(g,new T.SphereGeometry(.406,4,11,PI*i/4,PI/4),c))
  cyl(g,ivory,0,.392,0,.098,.122,.037)
  return batch(g)
}

function flamingo(){
  const g=group(),rose=0xff5281,shell=0xff96a6
  mesh(g,new T.TorusGeometry(.654,.235,10,30),rose).rotation.x=PI/2
  pipe(g,pink,[[0,.055,.653],[0,.379,.765],[0,.718,.544],[0,1.086,.556],[0,1.206,.779]],.166,19)
  ball(g,pink,0,1.208,.777,.296,.294,.329,14)
  ball(g,ivory,0,1.153,1.021,.205,.159,.253,12)
  ball(g,ink,0,1.031,1.208,.151,.113,.193,12).rotation.x=.639
  for(const side of [-1,1]){
    ball(g,ink,side*.193,1.274,.983,.061,.073,.047,9)
    ball(g,ivory,side*.184,1.305,1.017,.019,.024,.02,7)
    ball(g,0xff395d,side*.234,1.18,.942,.044,.035,.067,7)
    ball(g,shell,side*.714,.143,-.079,.206,.184,.432,10).rotation.x=.292
    ball(g,0xffbba6,side*.743,.226,-.054,.157,.108,.295,10).rotation.x=.208
    ball(g,pink,side*.086,.193,-.678,.137,.117,.322,9).rotation.x=.787
  }
  return batch(g)
}

// Colourful pennants on the rear deck leave the whole playing surface open.
function bunting(root){
  const z=-4.45
  for(const x of [-3.23,3.23]){
    cyl(root,honey,x,.91,z,.043,.052,1.82,8)
    cyl(root,turquoise,x,.112,z,.109,.132,.201,8)
    ball(root,gold,x,1.865,z,.105,.105,.105,8)
  }
  const line=u=>[6.46*(u-.5),1.814-1.58*u*(1-u),z]
  const palette=[coral,gold,mint,ivory,pink,aqua]
  for(let i=0;i<12;i++){
    const start=line(i/12),end=line((i+1)/12)
    stick(root,bamboo,start,end,.021,.021,6)
    const [x,y]=line((i+.5)/12)
    const pennant=cyl(root,palette[i%6],x,y-.181,z,.235,.018,.383,3)
    pennant.rotation.set(-.1,.066,Math.atan2(end[1]-start[1],end[0]-start[0]))
  }
}

export function buildPool(scene){
  const area=group(scene,10,0,-20.9)
  const decorations=group()
  poolRim(decorations)
  const palms=[palm(area,-6.46,-4.31,.827,.045),palm(area,6.75,-4.14,.917,-.19)]
  slide(decorations)
  lookout(decorations)
  bunting(decorations)
  parasol(decorations,-6.795,-1.37,2.538,1.134,mint)
  lounger(decorations,-6.83,.209,.32,turquoise)
  parasol(decorations,6.95,-1.28,2.547,1.237,coral)
  lounger(decorations,6.93,.02,-.385,pink)
  lounger(decorations,6.91,2.95,-.345,coral)
  drinks(decorations)
  const edgeModel=batch(decorations)
  area.add(edgeModel)

  const mat=water()
  const surface=outline(area,mat,.36,.119)
  const toy=duck(),beach=floatingBall(),bird=flamingo(),tube=group()
  buoy(tube,.562,.199)
  const ring=batch(tube)
  area.add(toy,ring,beach,bird)
  toy.scale.setScalar(1.134)
  ring.scale.setScalar(1.068)
  beach.scale.setScalar(1.168)

  const bob=(o,key,t,x,y,z)=>{
    o.position.set(x,y+.027*sin(2.88*t+x),z)
    mat.uniforms[key].value.set(x,z)
  }
  function updatePool(t,playing=false,night=0){
    mat.uniforms.night.value=night
    mat.uniforms.time.value=t
    mat.uniforms.unoccupied.value=!playing
    toy.visible=ring.visible=beach.visible=bird.visible=!playing
    if(playing)return
    bob(toy,'duck',t,-1.836+.464*sin(t*.67),.23,1.363+.261*cos(t*.73))
    toy.rotation.set(.048*sin(t*1.8),.51+.31*sin(t*.59),.067*cos(t*1.72))
    bob(ring,'ring',t,3.584+.288*cos(t*.59),.188,1.326+.393*sin(t*.62))
    ring.rotation.set(-PI/2+.047*cos(t*1.804),.025*sin(t*1.95),.18*t)
    bob(beach,'beach',t,-.745+.404*sin(t*.73),.437,-1.723+.218*cos(t*.912))
    beach.rotation.set(.91+.171*cos(t*1.87),-.41*t,.415*sin(t*.78))
    bob(bird,'bird',t,2.302+.308*cos(t*.493),.208,-1.124+.239*sin(t*.848))
    bird.rotation.set(.064*sin(t*1.66),-.863+.265*cos(t*.617),.046*cos(t*1.827))
  }
  updatePool(0)
  const poolTargets=[surface,edgeModel,...palms]
  updatePool.hit=ray=>ray.intersectObjects(poolTargets,false)[0]?.object===surface
  // 游泳模式专属：直接控制水上的鸭子 / 泳圈 / 球 / 火烈鸟，并检测拾取。
  const toys={duck:toy,ring,ball:beach,bird}
  updatePool.toys=toys
  updatePool.area=area
  updatePool.bounds={halfX,halfZ,cornerRadius,ox:10,oz:-20.9}
  updatePool.hitToy=ray=>{
    // 游泳模式会隐藏鸭子/普通泳圈/火烈鸟，隐藏的玩具不应抢走射线命中。
    const hit=ray.intersectObjects([toy,ring,beach,bird].filter(o=>o.visible),true)[0]
    if(!hit)return null
    for(const [name,obj] of Object.entries(toys)){
      let o=hit.object
      while(o){if(o===obj)return name;o=o.parent}
    }
    return null
  }
  return updatePool
}
