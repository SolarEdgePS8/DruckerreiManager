'use strict';

const V = (x=0,y=0,z=0) => [x,y,z];
const vsub = (a,b) => a.map((x,i)=>x-b[i]);
const vdot = (a,b) => a.reduce((total,x,i)=>total+x*b[i],0);
const vcross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit = a => { const n=Math.hypot(...a)||1; return a.map(x=>x/n); };
const translate = (x,y,z) => [1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1];
const scale = (x,y,z) => [x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];

function mul(a,b) {
  const result=new Float32Array(16);
  for(let col=0;col<4;col++) for(let row=0;row<4;row++) {
    result[col*4+row]=a[row]*b[col*4]+a[4+row]*b[col*4+1]+a[8+row]*b[col*4+2]+a[12+row]*b[col*4+3];
  }
  return result;
}
function rotateY(a) {
  const c=Math.cos(a),s=Math.sin(a);
  return [c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1];
}
function rotateX(a) {
  const c=Math.cos(a),s=Math.sin(a);
  return [1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1];
}
function aim(eye,target) {
  const z=unit(vsub(eye,target)),x=unit(vcross(V(0,1,0),z)),y=vcross(z,x);
  return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-vdot(x,eye),-vdot(y,eye),-vdot(z,eye),1];
}
function perspective(aspect,halfHeight,distance) {
  const near=1,far=110,vertical=distance/halfHeight;
  return [vertical/aspect,0,0,0,0,vertical,0,0,0,0,-(far+near)/(far-near),-1,0,0,-2*far*near/(far-near),0];
}

function buildBox() {
  const result=[];
  const faces=[
    [V(1,0,0),[V(.5,-.5,-.5),V(.5,-.5,.5),V(.5,.5,.5),V(.5,.5,-.5)]],
    [V(-1,0,0),[V(-.5,-.5,.5),V(-.5,-.5,-.5),V(-.5,.5,-.5),V(-.5,.5,.5)]],
    [V(0,1,0),[V(-.5,.5,-.5),V(.5,.5,-.5),V(.5,.5,.5),V(-.5,.5,.5)]],
    [V(0,-1,0),[V(-.5,-.5,.5),V(.5,-.5,.5),V(.5,-.5,-.5),V(-.5,-.5,-.5)]],
    [V(0,0,1),[V(-.5,-.5,.5),V(-.5,.5,.5),V(.5,.5,.5),V(.5,-.5,.5)]],
    [V(0,0,-1),[V(-.5,-.5,-.5),V(.5,-.5,-.5),V(.5,.5,-.5),V(-.5,.5,-.5)]]
  ];
  for(const [normal,points] of faces) for(const i of [0,1,2,0,2,3]) result.push(...points[i],...normal);
  return result;
}
function buildSphere(rows=8,cols=12) {
  const result=[];
  const point=(i,j)=>{
    const u=i*Math.PI/rows,v=j*Math.PI*2/cols;
    return [Math.sin(u)*Math.cos(v),Math.cos(u),Math.sin(u)*Math.sin(v)];
  };
  for(let i=0;i<rows;i++) for(let j=0;j<cols;j++) {
    const points=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)];
    for(const k of [0,1,2,0,2,3]) result.push(...points[k].map(x=>x*.5),...points[k]);
  }
  return result;
}
function buildCylinder(sections=16) {
  const result=[];
  for(let i=0;i<sections;i++) {
    const a=i*Math.PI*2/sections,b=(i+1)*Math.PI*2/sections;
    const p=[Math.cos(a),0,Math.sin(a)],q=[Math.cos(b),0,Math.sin(b)];
    const points=[[p,-.5],[p,.5],[q,.5],[q,-.5]];
    for(const j of [0,1,2,0,2,3]) {
      const [n,y]=points[j];
      result.push(n[0]*.5,y,n[2]*.5,...n);
    }
    for(const y of [-.5,.5]) for(const n of [V(),p,q]) result.push(n[0]*.5,y,n[2]*.5,0,Math.sign(y),0);
  }
  return result;
}

function createFactoryView(canvas,overlay,getView,onMove) {
  const gl=canvas.getContext('webgl',{ alpha:false, antialias:true, preserveDrawingBuffer:false });
  if(!gl) return createFallback(canvas,overlay,getView);
  const vertex= 'attribute vec3 aPos; attribute vec3 aNormal; uniform mat4 uModel; uniform mat4 uVP; varying vec3 n; varying vec3 p; void main(){ vec3 a=uModel[0].xyz; vec3 b=uModel[1].xyz; vec3 c=uModel[2].xyz; n=normalize(a*aNormal.x/dot(a,a)+b*aNormal.y/dot(b,b)+c*aNormal.z/dot(c,c)); vec4 world=uModel*vec4(aPos,1.0); p=world.xyz; gl_Position=uVP*world; }';
  const fragment='precision mediump float; varying vec3 n; varying vec3 p; uniform vec3 uColor; uniform float uLight; uniform float uConcrete; void main(){ vec3 nn=normalize(n); float d=max(0.0,dot(nn,normalize(vec3(-0.52,0.85,0.63)))); float bounce=max(0.0,dot(nn,normalize(vec3(.62,.17,-.70)))); float ambient=mix(.82,1.0,smoothstep(-.16,1.1,p.y)); vec2 cell=floor(p.xz*90.0); float grain=fract(sin(dot(cell,vec2(12.9898,78.233)))*4375.85); float wear=sin(p.x*.7+p.z*.4)*sin(p.z*1.4-p.x*.31); float surface=1.0+uConcrete*(.072*(grain-.5)+.06*wear); gl_FragColor=vec4(uColor*(uLight+0.42*d+0.12*bounce)*ambient*surface,1.0); }';
  function shader(type,source) {
    const ref=gl.createShader(type); gl.shaderSource(ref,source); gl.compileShader(ref);
    if(!gl.getShaderParameter(ref,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(ref));
    return ref;
  }
  const program=gl.createProgram();
  try {
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return createFallback(canvas,overlay,getView);
  } catch {
    return createFallback(canvas,overlay,getView);
  }
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const aPos=gl.getAttribLocation(program,'aPos'),aNormal=gl.getAttribLocation(program,'aNormal');
  const uModel=gl.getUniformLocation(program,'uModel'),uVP=gl.getUniformLocation(program,'uVP');
  const uColor=gl.getUniformLocation(program,'uColor'),uLight=gl.getUniformLocation(program,'uLight'),uConcrete=gl.getUniformLocation(program,'uConcrete');
  gl.enableVertexAttribArray(aPos); gl.enableVertexAttribArray(aNormal);
  function mesh(data) {
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    return { buffer, size:data.length/6 };
  }
  const meshes={ box:mesh(buildBox()), ball:mesh(buildSphere()), cylinder:mesh(buildCylinder()) };
  const colors=new Map();
  const bodies=new Map();
  const badges=new Map();
  const personPins=new Map();
  let destinations=new WeakMap();
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const anchors={
    buy:[-7,1.25], print:[-3,.45], finish:[1.2,.5], warehouse:[5.2,-.9], ship:[6.3,2.7],
    sales:[-5.5,4.0], prepress:[-6.4,3.2], quality:[4.5,.6], office:[-6.5,3.4], break:[-.3,4.4], lockers:[2.9,-4.4], yard:[6.9,4.8], bench:[-1.2,3.8]
  };
  const palette=['#738cab','#cb7861','#6ba98a','#bf9863','#9574b4','#567eab','#b78078'];
  const workwear={maintenance:'#396b82',quality:'#857aa8',ship:'#64887a',supervisor:'#88648a'};
  const skins=['#efb68b','#cc946e','#a67153','#f2c29c','#945e48'];
  const hair=['#43362d','#76432f','#332f32','#b47c48','#564743'];
  let currentMesh, camera=.48, zoom=1, vp, previous=0, siteId=null, grab=null, motionTime=0, showRoutes=false;
  let closeView=false;
  let pointerStart=null;
  let fixtureTransform=null;
  const roomRoutes=new WeakMap();
  let suspended=false;
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();suspended=true;overlay.classList.add('hall-unavailable');});
  canvas.addEventListener('webglcontextrestored',()=>window.location.reload());
  const bubble=overlay.querySelector('.bubble');
  const reply=overlay.querySelector('.reply');
  const crowd=overlay.querySelector('.crowd');
  const reducedShift=()=>reduced.matches;
  function rgb(hex) {
    if(!colors.has(hex)) colors.set(hex,[1,3,5].map(index=>parseInt(hex.slice(index,index+2),16)/255));
    return colors.get(hex);
  }
  function part(type,color,x,y,z,w,h,d,parent=null,angle=0) {
    const geometry=meshes[type];
    let model=translate(x,y,z);
    if(angle) model=mul(model,rotateX(angle));
    model=mul(model,scale(w,h,d));
    if(parent) model=mul(parent,model);
    if(fixtureTransform)model=mul(fixtureTransform,model);
    if(currentMesh!==geometry) {
      currentMesh=geometry;
      gl.bindBuffer(gl.ARRAY_BUFFER,geometry.buffer);
      gl.vertexAttribPointer(aPos,3,gl.FLOAT,false,24,0);
      gl.vertexAttribPointer(aNormal,3,gl.FLOAT,false,24,12);
    }
    gl.uniformMatrix4fv(uModel,false,model);
    gl.uniform3fv(uColor,rgb(color));
    gl.drawArrays(gl.TRIANGLES,0,geometry.size);
  }
  const box=(color,x,y,z,w,h,d,parent=null,angle=0)=>part('box',color,x,y,z,w,h,d,parent,angle);
  const ball=(color,x,y,z,w,h,d,parent=null)=>part('ball',color,x,y,z,w,h,d,parent);
  const cylinder=(color,x,y,z,w,h,d,parent=null,angle=0)=>part('cylinder',color,x,y,z,w,h,d,parent,angle);

  function shelves(x,z,amount,color) {
    box('#474f55',x,.074,z,2.26,.13,.81);
    for(const side of [-1,1])for(const edge of [-1,1])box('#566777',x+side*1.08,.92,z+edge*.35,.084,1.80,.08);
    for(const y of [.20,.81,1.42]) {
      box('#a08e6b',x,y,z,2.14,.064,.71);
      box('#a9774d',x,y-.013,z+.373,2.19,.082,.052);
      box('#a8b5af',x,y+.05,z+.37,2.10,.024,.020);
    }
    for(let i=0;i<Math.min(9,amount);i++) {
      const row=Math.floor(i/3),col=i%3;
      box(color,x-.66+col*.65,.38+row*.61,z,.53,.29,.59);
      box('#e1d8ba',x-.66+col*.65,.38+row*.61,z+.30,.17,.09,.018);
      box('#b69460',x-.66+col*.65,.39+row*.61,z+.312,.024,.25,.013);
    }
  }

  function printMesh(model,x,z,active,phase) {
    const color=PRESSES[model].color;
    if(['offset','flexo','inkjet'].includes(model)) {
      const ink=['#3187a6','#ad4774','#ccaa39','#30383b'];
      if(model==='inkjet') {
        for(const end of [-1,1]) {
          box('#414951',x+end*1.40,.42,z,.21,.84,.68);
          box('#474e54',x+end*1.40,.075,z,.44,.15,.83);
        }
        box('#dddeda',x,1.00,z,3.24,.31,.77);
        box('#35434a',x,.89,z+.39,2.73,.12,.032);
        box('#f2eee0',x,.68,z+.37,2.32,.035,.37,null,.25);
        box('#202b32',x+1.32,1.18,z+.10,.24,.061,.24);
        part('cylinder','#bdab8e',0,0,0,.34,2.52,.34,mul(translate(x,.44,z+.34),mul(rotateY(Math.PI/2),rotateX(Math.PI/2))));
        for(const [i,c] of ink.entries())box(c,x+1.00+i*.13,1.04,z+.398,.098,.039,.024);
        return;
      }
      const offset=model==='offset';
      const units=PRESS_TECH[model].units;
      const pitch=offset?.66:.34;
      box('#41484d',x,.14,z,3.65,.28,1.43);
      for(let i=0;i<units;i++) {
        const dx=(i-(units-1)/2)*pitch;
        box('#edf0eb',x+dx,offset?.72:.59,z,pitch-.035,offset?1.18:.89,1.16);
        box(color,x+dx,offset?.64:.51,z+.59,pitch-.07,.38,.045);
        box('#343d43',x+dx,offset?1.04:.83,z+.61,pitch-.09,.15,.018);
        box(ink[i]??'#a1a5a1',x+dx,offset?1.335:1.065,z,pitch-.15,.045,.49);
      }
      for(const edge of [-1,1]) {
        box('#647278',x+edge*1.58,.43,z,.39,.64,1.23);
        for(let i=0;i<4;i++)box('#dfd5bc',x+edge*1.59,.77+i*.032,z,.37,.025,.72);
      }
      box('#49555c',x+1.39,1.15,z+.35,.26,.39,.20);
      box(active?'#a8d7b3':'#526766',x+1.39,1.27,z+.47,.22,.15,.035);
      if(!offset) {
        cylinder('#d3ba8c',x-1.64,.62,z,.43,1.02,.43,null,Math.PI/2);
        cylinder('#d3ba8c',x+1.64,.62,z,.43,1.02,.43,null,Math.PI/2);
      }
      if(active)box('#fff0d7',x+1.56,.917,z+Math.sin(phase)*.18,.33,.024,.62);
      return;
    }
    const wide=model==='tonerPro'?2.32:1.96;
    box('#46575e',x,.16,z,wide,.30,1.10);
    box(color,x,.58,z,wide,.67,1.05);
    box('#d4ded1',x-.18,.94,z-.035,wide*.66,.17,.98);
    box('#506169',x+.53,.88,z+.31,.19,.27,.27);
    box(active?'#c7ef83':'#818d79',x+.53,1.035,z+.35,.11,.035,.12);
    box('#354a50',x-.2,.62,z+.55,wide*.62,.13,.07);
    for(const step of [.27,.37,.47])box('#303f43',x-.10,step,z+.56,wide*.68,.025,.028);
    box('#304951',x+.53,1.061,z+.35,.12,.016,.10);
    box('#9dccbb',x+.53,1.073,z+.35,.069,.009,.061);
    for(const [i,ink] of ['#46a7c6','#ce5883','#d9bb45','#303e41'].entries()) {
      box(ink,x-wide*.26+i*.09,.82,z+.535,.044,.046,.019);
    }
    if(model==='offset') {
      for(let module=0;module<3;module++) {
        box('#67947f',x-.59+module*.43,1.09,z-.22,.37,.28,.47);
        box(['#a2bbba','#bc7c81','#d3b46e'][module],x-.59+module*.43,1.25,z-.22,.26,.06,.34);
      }
    } else if(model==='flexo') {
      for(let roll=0;roll<3;roll++) cylinder('#d7c39b',x-.58+roll*.42,1.08,z-.11,.26,.42,.26,null,Math.PI/2);
    } else if(model==='inkjet') {
      box('#d3c6a0',x,.93,z+.40,1.32,.06,.37);
      cylinder('#e6cea1',x-.29,.48,z-.56,.41,.63,.41,null,Math.PI/2);
    } else if(model==='tonerPro') {
      box('#58777f',x-.12,.38,z+.54,.90,.12,.06);
    }
    if(active) {
      const s=(Math.sin(phase)*.5+.5)*.23;
      box('#f4e3ad',x-.26,.61,z+.48+s*.28,.66,.028,.15);
      box(color,x-.27,.629,z+.48+s*.28,.33,.01,.088);
    }
  }
  function finishMesh(op,active,t) {
    const paper='#e9e2ce',metal='#a4afb0',base='#475b61',dark='#2e4047';
    const travel=active?(t*.0017)%1:0.2;
    if(op==='cut') {
      box(base,0,.34,-.09,1.04,.61,.76);
      box(metal,0,.68,.06,1.95,.09,.80);
      box(dark,0,.82,-.23,1.18,.26,.13);
      for(const side of [-1,1])box('#756a59',side*.55,.89,-.24,.14,.36,.36);
      box('#c39261',0,1.07,-.22,1.26,.15,.38);
      box('#959ea2',0,.96-(active?Math.sin(t*.008)**2*.15:0),-.10,.88,.04,.055);
      box(paper,(travel-.5)*.42,.762,.16,.51,.074,.35);
      box('#545f63',.49,1.175,-.20,.26,.066,.24);
      box('#acc7a0',.49,1.213,-.176,.18,.018,.11);
      return;
    }
    if(op==='fold') {
      for(const x of [-.53,.53])box(base,x,.32,0,.24,.63,.78);
      box('#6c9281',0,.72,0,1.55,.24,.83);
      box(metal,0,.85,0,2.03,.064,.62);
      box(dark,-.02,.96,0,.58,.20,.64);
      for(const x of [-.72,-.54,.49,.66,.83]) {
        const roller=mul(translate(x,.898,0),rotateX(Math.PI*.5));
        cylinder('#acb5b7',0,0,0,.057,.55,.057,roller);
      }
      box(paper,active?travel*1.59-.80:-.60,.95,.06,.28,.022,.35);
      box('#a7c9ab',.04,1.072,.08,.21,.025,.18);
      return;
    }
    box(base,0,.18,0,1.66,.34,1.23);
    for(const side of [-1,1])box('#626b80',side*.68,.82,-.07,.23,1.36,1.02);
    box('#9a849f',0,1.43,-.06,1.59,.36,1.02);
    box(metal,0,.57,.14,1.16,.12,.92);
    box(dark,0,1.06-(active?Math.sin(t*.006)**2*.23:0),.04,1.04,.12,.64);
    box(paper,0,.66,active?.22-.22*travel:.23,.78,.04,.63);
    box('#d4aa5b',.49,1.47,.475,.23,.12,.025);
  }

  function withFixture(site,id,draw) {
    const position=fixtureWorld(site,id);
    if(!position)return;
    const [x,z]=position.anchor;
    const prev=fixtureTransform;
    fixtureTransform=mul(translate(x,0,z),rotateY(position.r?Math.PI/2:0));
    try {draw();} finally {fixtureTransform=prev;}
  }

  function city(site,time,night) {
    const floor=FLOOR_SPECS[site.id], edge=floor.height*1.27/2, side=floor.width*1.32/2;
    const lane=edge+2.35;
    box('#aeb3a6',0,-.61,0,85,.22,75);
    box('#5b646b',0,-.46,-lane,72,.10,2.94);
    box('#687075',0,-.46,lane,72,.10,2.55);
    for(const z of [-lane-1.72,-lane+1.72,lane-1.51,lane+1.51]) {
      box('#b7b9ae',0,-.40,z,67,.18,.52);
      box('#d1d2c3',0,-.32,z,67,.023,.06);
    }
    for(let x=-35;x<35;x+=2.15)for(const z of [-lane,lane])box('#c9c5a7',x,-.398,z,.85,.017,.052);
    for(const sign of [-1,1]) {
      box('#777f7e',sign*(side+1.25),-.46,1.20,2.08,.10,floor.height*1.27+2.42);
      for(let i=0;i<4;i++) {
        const z=(i-1.5)*2.6;
        const x=sign*(side+3.05);
        cylinder('#716c54',x,.38,z,.12,1.48,.12);
        ball(i%2?'#728763':'#839474',x,1.39,z,1.11,1.32,1.08);
      }
    }
    const central=site.id==='mitte';
    const dockland=site.id==='hafen'||site.id==='nord';
    const walls=central?['#cdb69a','#bd9d90','#b8b4a2']:['#a89079','#9cadab','#c2bdad'];
    for(let i=-4;i<=4;i++) {
      const x=i*5.3,z=-lane-3.25-(Math.abs(i)%2)*.65;
      const commercial=i%3===0;
      const height=(central?4.1:2.55)+(Math.abs(i*23)%4)*.63;
      const width=4.25+(Math.abs(i*13)%3)*.25;
      const depth=i%2?2.75:3.2;
      const facade=z+depth/2;
      box(walls[(i+6)%3],x,height/2-.35,z,width,height,depth);
      box(central?'#6f635d':'#56666a',x,height-.31,z,width+.17,.17,depth+.20);
      box('#3f5055',x-.75,height-.12,z+.31,.6,.35,.62);
      box('#647477',x+.94,height-.13,z-.23,.88,.25,.71);
      if(i%2!==0)box('#877b6b',x-.22,height+.08,z-.22,.19,.53,.21);
      for(const side of [-1,1])box('#786f61',x+side*(width/2-.04),height/2-.37,facade+.014,.13,height-.15,.063);
      for(let y=.55;y<height-.34;y+=.76)for(const dx of [-1.43,-.47,.47,1.43]) {
        if(commercial&&y<1.10)continue;
        const lit=night&&(Math.round(y*10)+i+Math.round(dx*10))%3===0;
        box('#7f7e71',x+dx,y-.15,facade+.021,.59,.46,.046);
        box(lit?'#d9b981':'#657f88',x+dx,y-.15,facade+.05,.51,.37,.017);
        box('#c3cec9',x+dx,y-.26,facade+.070,.57,.033,.047);
        box('#a2a3a0',x+dx,y-.15,facade+.075,.021,.37,.019);
        if(central&&i%2===0&&Math.abs(dx)<1) {
          box('#827d6a',x+dx,y-.35,facade+.20,.69,.07,.29);
          box('#546259',x+dx,y-.23,facade+.32,.68,.17,.025);
        }
      }
      box('#58676c',x,.21,facade+.035,.69,1.09,.054);
      if(commercial) {
        for(const dx of [-1.22,1.22]) {
          box(night?'#b9a171':'#59777f',x+dx,.25,facade+.044,1.23,.76,.06);
          for(const div of [-.22,.22])box('#a8aba2',x+dx+div,.25,facade+.08,.028,.76,.025);
        }
        box(dockland?'#82675b':'#536e6c',x,.88,facade+.23,3.98,.14,.56,null,.17);
        box('#d1c5a5',x,.86,facade+.52,3.92,.075,.05);
        box('#90948a',x,-.28,facade+.26,1.64,.11,.49);
      }
      for(const side of [-1,1])box('#879b79',x+side*2.37,-.31,facade+.27,.37,.18,.41);
    }
    for(const x of [-11,-3.8,3.8,11])for(const sign of [-1,1]) {
      const z=sign*(lane+1.72);
      cylinder('#485358',x,.47,z,.074,1.73,.074);
      box('#515d61',x,1.32,z-sign*.11,.07,.065,.29);
      box(night?'#e7c58a':'#b6c1bd',x,1.27,z-sign*.22,.17,.064,.24);
    }
    for(const z of [-lane,lane])for(let stripe=0;stripe<5;stripe++)box('#d0cdbf',side+1.18+stripe*.32,-.392,z,.15,.022,2.14);
    for(const dx of [-13,-7,-1,5,11]) {
      const parkingZ=lane+.94;
      box('#8d9594',dx,-.397,parkingZ,.021,.018,.89);
      box('#858d8c',dx+1.18,-.399,parkingZ+.45,2.39,.015,.029);
      if(dx%3===2)box('#8d8c76',dx,-.24,lane+1.52,.25,.19,.25);
    }
    for(const side of [-1,1]) {
      const x=side*(floor.width*.66+1.10);
      const y=-.28,z=lane-1.42;
      box('#6d7772',x,y,z,1.12,.096,.41);
      box('#9c8260',x,y+.14,z-.19,1.13,.19,.07);
      for(const dx of [-.40,.40])box('#4c5d5e',x+dx,y-.05,z,.08,.20,.37);
      cylinder('#605d4b',x+side*.9,-.08,z,.27,.39,.27);
    }
    for(let i=0;i<3;i++) {
      const direction=i%2?-1:1;
      const x=direction*(((time*(.00085+i*.00013)+i*14)%48)-24),z=i%2?lane-.51:-lane+.55;
      const paint=['#687f8b','#a16a5e','#d2c9b2'][i];
      box(paint,x,-.10,z,1.23,.30,.60);
      box(night?'#f0d79f':'#d2cbb0',x+direction*.62,-.08,z,.024,.062,.38);
      box('#a65d50',x-direction*.622,-.08,z,.027,.049,.35);
      box('#465c65',x-.04,.125,z,.63,.16,.48);
      box(paint,x-.04,.208,z,.53,.036,.43);
      box('#9aa8a6',x+direction*.585,-.224,z,.120,.045,.58);
      for(const dx of [-.39,.39])for(const dz of [-.28,.28])cylinder('#343a3b',x+dx,-.227,z+dz,.21,.085,.21,null,Math.PI/2);
    }
    for(let i=0;i<4;i++) {
      const x=((time*.00042+i*5.4)%32)-16,z=i%2?-lane+1.72:lane-1.51;
      const pace=Math.sin(time*.009+i)*.07;
      box('#4b575e',x+pace,-.07,z,.08,.32,.14);
      box(['#516c7b','#9c7062','#777794','#637a61'][i],x,.17,z,.18,.27,.19);
      ball('#bd9b79',x,.385,z,.16,.17,.15);
    }
    const dogX=((time*.00058+16)%32)-16;
    const dogZ=lane-1.42;
    const stride=Math.sin(time*.018)*.065;
    const tail=Math.sin(time*.014)*.07;
    ball('#b38760',dogX,-.11,dogZ,.55,.25,.24);
    ball('#ccb087',dogX+.29,-.032,dogZ,.26,.25,.22);
    ball('#59473d',dogX+.39,-.06,dogZ,.105,.087,.13);
    for(const side of [-1,1]) {
      ball('#805d47',dogX+.23,.005,dogZ+side*.11,.11,.17,.075);
      box('#96704f',dogX-side*.18+stride*side,-.242,dogZ+side*.076,.067,.16,.057);
      box('#96704f',dogX-side*.18-stride*side,-.242,dogZ-side*.076,.067,.16,.057);
    }
    ball('#926949',dogX-.29,-.035,dogZ+tail,.23,.09,.09);
  }
  function dockTruck(site,gate,visit) {
    if(!visit)return;
    const plan=FLOOR_SPECS[site.id],sign=gate==='loading'?-1:1;
    const [edge,stop]=worldFloor(site,...plan[gate]);
    const street=plan.height*1.27/2+2.25;
    const progress=visit.progress;
    const approach=Math.min(1,progress/.29);
    const leaving=Math.max(0,(progress-.73)/.27);
    const parked=approach===1&&leaving===0;
    const ease=value=>value*value*(3-2*value);
    const z=stop+(street-stop)*ease(approach<1?1-approach:leaving);
    const x=edge+sign*1.91;
    const van=visit.kind==='pickup';
    const color=gate==='loading'?'#a98153':'#467981';
    const previous=fixtureTransform;
    fixtureTransform=mul(translate(x,-.39,z),mul(rotateY(leaving?0:Math.PI),scale(van?.81:1,van?.78:1,van?.78:1)));
    try {
      box('#343e44',0,.26,0,.94,.18,2.61);
      for(const axle of [-.83,.67,.99])for(const side of [-1,1]) {
        cylinder('#242a2d',side*.47,.23,axle,.42,.17,.42,rotateY(Math.PI/2),Math.PI/2);
        cylinder('#8c9495',side*.56,.23,axle,.22,.019,.22,rotateY(Math.PI/2),Math.PI/2);
      }
      box(color,0,.70,1.00,.95,.82,.71);
      box('#405861',0,.94,1.366,.77,.27,.034);
      for(const side of [-1,1])box('#68828a',side*.48,.93,1.02,.026,.27,.36);
      box('#dfded1',0,.88,-.38,.99,1.06,1.90);
      box(color,0,1.12,-.38,1.01,.13,1.74);
      box('#4c5759',0,.31,1.405,.99,.09,.13);
      for(const side of [-1,1]) {
        box('#e8dcab',side*.32,.44,1.366,.16,.09,.046);
        box('#aa5d50',side*.34,.35,-1.354,.15,.077,.039);
      }
      if(parked)box('#d5b785',0,.39,-1.45,.41,.17,.34);
    } finally {
      fixtureTransform=previous;
    }
  }
  function breakroomMesh(streak) {
    box('#758482',0,.053,0,2.49,.055,1.16);
    box('#7a624e',0,.61,-.05,1.08,.083,.69);
    for(const x of [-.4,.4])box('#475558',x,.31,-.05,.075,.57,.52);
    for(const side of [-1,1]) {
      box('#647d68',side*.87,.31,-.06,.40,.088,.47);
      box('#647d68',side*1.03,.52,-.06,.084,.42,.44);
      box('#405458',side*.87,.145,-.06,.18,.27,.21);
    }
    cylinder('#c5c9b9',-.21,.695,-.045,.10,.11,.10);
    cylinder('#d4bd9b',.18,.695,-.15,.11,.11,.11);
    box('#afa18a',.0,.662,.17,.25,.015,.16);
    if(streak>=3) {
      box('#a08160',.25,.693,.13,.19,.085,.15);
      cylinder('#aa8a67',.25,.798,.13,.065,.19,.065);
      box('#c1a17a',.25,.89,.13,.19,.12,.17);
      box('#e2c99e',.25,.90,.22,.11,.052,.018);
      for(const side of [-1,1])ball('#b68f65',.25+side*.109,.897,.13,.098,.067,.052);
    }
  }
  function officeRoom() {
    box('#77746a',0,.051,0,2.54,.063,2.43);
    box('#65737d',0,1.22,-1.15,2.48,2.35,.12);
    for(const x of [-1.18,1.18]) {
      box('#c3ced1',x,.68,0,.099,1.28,2.28);
      box('#54636b',x,1.86,0,.080,.086,2.29);
      for(const z of [-1.04,.02,1.04])box('#485961',x,1.45,z,.071,.80,.061);
    }
    box('#a58765',0,.65,-.66,1.42,.096,.61);
    for(const x of [-.61,.61])box('#435359',x,.34,-.66,.115,.63,.48);
    box('#303c45',-.30,.89,-.78,.49,.30,.081);
    box('#9cb0b5',-.30,.91,-.738,.45,.25,.018);
    box('#ddd6c1',.46,.708,-.59,.35,.018,.22);
    box('#b2b9aa',.81,.40,-.90,.37,.73,.34);
    box('#697b71',0,.42,-.18,.40,.07,.37);
    cylinder('#303c43',0,.23,-.18,.085,.42,.085);
    box('#697b71',0,.55,-.01,.39,.27,.063);
  }
  function room(g,site,animated,time,action,pressTasks,finishTasks,finishWork) {
    const plan=FLOOR_SPECS[site.id];
    const wide=plan.width*1.32,deep=plan.height*1.27;
    const dark=document.documentElement.dataset.theme!=='light';
    const district={
      hafen:['#9a7464','#c3ccc1','#756b66'],mitte:['#c4baaa','#dce2d3','#90938a'],
      west:['#7c9293','#d8dfd2','#687d81'],nord:['#8293a0','#c0cecb','#607582'],
      sued:['#ae8d7a','#c6d7d1','#6a7978']
    }[site.id];
    box('#2d3339',0,-.30,0,wide+.82,.43,deep+.77);
    gl.uniform1f(uConcrete,1);
    box(dark?'#94999a':'#aeb5b3',0,-.073,0,wide,.15,deep);
    gl.uniform1f(uConcrete,0);
    for(const side of [-1,1]) {
      box('#bec2ba',side*(wide/2-.37),.009,0,.042,.007,deep-.78);
      for(const x of [-wide/2+1.2,wide/2-1.2])box('#b8baae',x,.011,side*(deep/2-.40),1.59,.008,.034);
    }
    for(let col=3;col<plan.width;col+=3) {
      const x=(col-plan.width/2)*1.32;
      box(dark?'#747e7c':'#a7b3ac',x,.012,0,.018,.013,deep);
    }
    for(let row=3;row<plan.height;row+=3) {
      const z=(row-plan.height/2)*1.27;
      box(dark?'#747e7c':'#a7b3ac',0,.014,z,wide,.013,.018);
    }

    const back=-deep/2-.08;
    box(district[0],0,1.76,back,wide+.18,3.52,.25);
    if(site.id==='hafen') {
      for(let row=0;row<6;row++) {
        const y=2.50+row*.14;
        box('#86675d',0,y,back+.129,wide,.012,.015);
        for(let x=-wide/2+(row%2?.24:.02);x<wide/2;x+=.45)box('#86675d',x,y+.063,back+.13,.011,.124,.015);
      }
    } else if(['west','nord','sued'].includes(site.id)) {
      for(let x=-wide/2+.19;x<wide/2;x+=.36)box('#7b8589',x,2.94,back+.138,.038,1.05,.036);
    }
    box('#555e62',0,.37,back+.14,wide+.03,.74,.08);
    box('#9f8d6b',0,.78,back+.15,wide,.056,.064);
    for(const height of [1.05,3.14]) {
      box('#3b4850',0,height,back+.19,wide,.06,.087);
      box('#a6aca7',0,height+.075,back+.22,wide,.046,.062);
    }
    for(let x=-wide/2+1.6;x<wide/2-1;x+=3.25) {
      box('#60686a',x-1.55,1.75,back+.17,.12,3.44,.13);
      box(district[2],x,1.71,back+.15,2.64,1.26,.098);
      box('#adbfc9',x,1.72,back+.215,2.43,1.04,.04);
      box('#cbd6d8',x,2.07,back+.238,2.41,.23,.025);
      box('#4d585c',x,1.14,back+.27,2.72,.088,.19);
      box(district[2],x,1.72,back+.247,.059,1.03,.035);
      box(district[2],x,1.72,back+.247,2.45,.042,.035);
    }
    box('#424e55',0,3.43,back+.23,wide,.17,.21);
    for(let x=-wide/2+2.6;x<wide/2-1;x+=4.1) {
      box('#515d62',x,3.24,back+.63,.15,.36,.94);
      box('#e1e7dd',x,3.04,back+.82,.36,.06,1.47);
    }
    for(const sign of [-1,1]) {
      const gate=worldFloor(site,...(sign<0?plan.loading:plan.delivery))[1];
      const edge=sign*(wide/2+.11);
      for(const direction of [-1,1])box('#546066',edge,1.25,gate+direction*.76,.14,2.50,.10);
      box('#7c878c',edge,2.48,gate,.24,.20,1.66);
      for(let slat=0;slat<5;slat++)box('#525e66',edge,2.32+slat*.037,gate,.17,.022,1.49);
      for(const [edgeStart,edgeEnd] of [[-deep/2,gate-.75],[gate+.75,deep/2]]) {
        const span=edgeEnd-edgeStart;
        if(span<=0)continue;
        box(district[2],sign*(wide/2+.04),.51,(edgeStart+edgeEnd)/2,.16,1.01,span);
        box('#d4ad64',sign*(wide/2+.11),.20,(edgeStart+edgeEnd)/2,.04,.10,span);
      }
    }
    for(const [col,row] of plan.columns) {
      const [x,z]=worldFloor(site,col,row);
      box('#535c5f',x,1.20,z,.24,2.40,.24);
      box('#3a454a',x,.07,z,.43,.112,.42);
      box('#bb9752',x,.31,z,.39,.31,.40);
      for(let stripe=0;stripe<3;stripe++)box('#4d4941',x,.212+stripe*.094,z+.208,.35,.028,.02);
    }
    for(const [key,color] of [['loading','#e6b95e'],['delivery','#75bdb1']]) {
      const [x,z]=worldFloor(site,...plan[key]);
      const lead=x<0?-1:1;
      box('#414e53',x+lead*.73,.04,z,1.3,.09,1.43);
      box(color,x,.043,z,1.26,.038,1.18);
      for(let stripe=0;stripe<6;stripe++)box(stripe%2?'#d4a958':'#45514b',x,.070,z-.51+stripe*.20,1.22,.012,.079);
      box('#344c4c',x+lead*.64,.036,z,1.05,.042,.08);
      for(const dz of [-.43,.43])cylinder('#415353',x+lead*.88,.21,z+dz,.13,.42,.13);
    }
    const selected=g.shop.selected[site.id];
    const ticket=site.shop.jobs.find(job=>job.id===selected);
    const key=ticket?.spec??'cafe';
    const marker=roomRoutes.get(site);
    if(!marker||marker.revision!==site.layout.revision||marker.key!==key) {
      roomRoutes.set(site,{revision:site.layout.revision,key,flow:flowPreview(site,key)});
    }
    const value=roomRoutes.get(site).flow;
    if(showRoutes)for(const [coords,frequency] of value.overlaps) {
      const [col,row]=coords.split(',').map(Number);
      const [x,z]=worldFloor(site,col,row);
      for(const offset of [-.28,.20]) box(frequency>2?'#e5b86b':'#a8d2b6',x+offset,.031,z,.27,.018,.068);
    }
    const staged=site.shop.jobs.filter(job=>!['paid','invoice','preflight','approval','proof','correction'].includes(job.phase));
    const varied=fixtures(site);
    for(const fixture of varied) {
      if(!site.layout.places[fixture.id])continue;
      withFixture(site,fixture.id,()=>{
        const [a,b]=fixture.size;
        box('#5d6567',0,.018,.022,a*1.25,.014,b*1.16);
        box('#a5aaab',0,.035,0,a*1.20,.017,b*1.12);
        for(const side of [-1,1])box('#c5a34f',0,.045,side*b*.545,a*1.18,.012,.033);
        if(fixture.type==='press') {
          const press=site.presses.find(item=>item.id===fixture.ref);
          const job=pressTasks.get(press.id);
          const making=job?.task.key==='print'&&!orderTaskBlock(g,site,job);
          const manuallyPrinting=!job&&action?.key==='print'&&action.press===press.id;
          const fromStock=site.stockProduction!==false&&printCapacity(g,site,press)&&press.prog>0;
          const running=site.active&&!press.fault&&!press.service&&press.on&&(making||manuallyPrinting||fromStock);
          printMesh(press.model,0,0,animated&&running,time*.008+press.id);
          const lamp=press.fault&&!press.service?'#e68d76':press.service||job&&!running&&job.task.key==='print'?'#e9b45e':running?'#88c8a0':'#73807d';
          cylinder('#485053',.71,1.15,.34,.11,.28,.11);
          cylinder(lamp,.71,1.36,.34,.15,.14,.15);
        } else if(fixture.type==='finish') {
          finishMesh(fixture.ref,animated&&finishWork.has(fixture.id),time);
          const firstFixture=fixture.id===placedForFinish(site,fixture.ref,'store');
          const countHere=(firstFixture?count(site.queue[fixture.ref]):0)+(finishTasks.get(fixture.id)||0);
          for(let i=0;i<Math.min(3,countHere);i++) box('#ded1ab',-.64,.11+i*.055,.26,.38,.055,.33);
        } else if(fixture.id==='breakroom') {
          breakroomMesh(site.shop.deliveryStreak??0);
        } else if(fixture.id==='office') {
          officeRoom();
        } else if(['raw','store'].includes(fixture.id)) {
          const amount=fixture.id==='raw'?count(site.raw)+Object.values(site.shop.stock).reduce((total,entry)=>total+entry.qty/61,0):count(site.goods)+staged.filter(job=>['qa','dispatch'].includes(job.phase)).length;
          shelves(0,0,Math.ceil(amount/2),'#c1a57f');
        } else if(fixture.id==='prepress'||fixture.id==='qa') {
          box('#c5b18e',0,.58,0,1.96,.12,.67);
          for(const x of [-.88,.88])box('#4a6567',x,.29,0,.11,.56,.56);
          if(fixture.id==='prepress') {
            box('#445c69',-.34,.81,-.12,.71,.41,.12);
            box('#a6c0b9',-.34,.82,-.04,.61,.30,.04);
            box('#cbd3bd',-.32,.65,.18,.57,.045,.19);
            for(const ink of ['#558da2','#c2789e','#d3b66e'])box(ink,.49,.65+['#558da2','#c2789e','#d3b66e'].indexOf(ink)*.017,.08,.37,.014,.29);
          } else {
            box('#f2ecce',-.42,.658,.08,.51,.038,.46);
            box('#6f8b85',.43,.79,-.05,.21,.30,.21);
            for(const [i,ink] of ['#49a0b4','#cf83a6','#dfc865','#515757'].entries())box(ink,-.57+i*.084,.685,.24,.054,.010,.07);
            box('#86a69d',.44,.98,.08,.37,.095,.25);
          }
        } else {
          box('#a08d6b',0,.35,0,1.78,.63,.70);
          box('#d3b690',0,.72,0,1.91,.12,.78);
          box('#b1996e',-.50,.92,0,.48,.28,.45);
          box('#dcd2a7',-.5,1.063,0,.052,.012,.45);
          box('#e1cf9e',.44,.81,.10,.38,.05,.30);
        }
      });
    }

    const z=deep/2+.19;
    box('#8e7d64',-wide*.30,.28,z,1.10,.55,.55);
    box('#bca984',-wide*.30,.60,z,1.23,.10,.65);
    cylinder('#d5ddc8',-wide*.30,.73,z,.15,.17,.15);
    box('#547b70',-wide*.19,.18,z+.13,1.12,.36,.36);
  }

  function limb(from,to,size,color,parent) {
    const y=unit(vsub(to,from)),x=unit(vcross(y,Math.abs(y[2])>.9?V(1,0,0):V(0,0,1))),z=vcross(x,y);
    const mid=from.map((v,i)=>(v+to[i])*.5);
    const local=[...x,0,...y,0,...z,0,...mid,1];
    cylinder(color,0,0,0,size,Math.hypot(...vsub(to,from))+.025,size,mul(parent,local));
  }

  function actor(person,body,times,g,work,running,speaking) {
    const seed=person.seed??0;
    const uniform=person.founder?'#a57c42':workwear[person.role]??palette[seed%palette.length];
    const skin=skins[seed%skins.length],head=hair[seed%hair.length];
    const habit=activeHabit(g,person);
    const animate=running&&!reducedShift();
    const talking=animate&&speaking&&!body.walk;
    const gesture=talking?Math.sin(times*.009+seed):0;
    const walk=animate&&body.walk?Math.sin(times*.012+seed):0;
    const stroke=animate&&work&&!body.walk&&!habit?Math.sin(times*(work==='print'?.006:.008)+seed)*.07:0;
    const handling=work&&['buy','finish','quality','ship'].includes(work)&&!body.walk&&!habit;
    const stature=.94+(seed%5)*.026;
    const parent=mul(mul(translate(body.x,Math.abs(walk)*.025,body.z),rotateY(body.dir)),scale(stature,stature,stature));
    cylinder('#697873',body.x+.08,.028,body.z+.12,.57,.012,.40);
    if(person.founder)cylinder('#d39e4d',body.x+.08,.038,body.z+.12,.46,.012,.34);
    for(const side of [-1,1]) {
      const stride=walk*side;
      const hip=V(side*.092,.57,0);
      const knee=V(side*.10,.325+Math.max(0,stride)*.045,stride*.11+.038);
      const foot=V(side*.105,.08+Math.max(0,stride)*.068,stride*.22);
      limb(hip,knee,.129,'#3d4a53',parent);
      limb(knee,foot,.106,'#4a5964',parent);
      ball('#30383d',foot[0],foot[1]-.016,foot[2]+.06,.14,.103,.215,parent);
      box('#273235',foot[0],foot[1]-.05,foot[2]+.06,.115,.025,.17,parent);
      const greeting=side===1&&talking&&!handling&&!work;
      const forward=greeting?.22:handling?.30:work&&!body.walk?.17:-stride*.12;
      const shoulder=V(side*.204,.873,0);
      const elbow=V(side*.248,.68+stroke,forward*.31+.01);
      const wrist=V(side*(greeting?.32:handling?.17:.23),greeting?.79+gesture*.065:.56+(work?.09:0)+stroke,forward+.036);
      limb(shoulder,elbow,.119,uniform,parent);
      limb(elbow,wrist,.087,skin,parent);
      ball(skin,...wrist,.080,.09,.087,parent);
    }
    ball('#374854',0,.57,0,.35,.22,.253,parent);
    ball(uniform,0,.756,0,.404,.468,.275,parent);
    box('#53636a',0,.58,.109,.276,.05,.064,parent);
    if(work==='ship'||work==='buy') {
      box('#aeb765',0,.783,.143,.288,.242,.035,parent);
      for(const side of [-1,1])box('#d0d2b5',side*.096,.787,.164,.028,.224,.013,parent);
      box('#dce0c7',0,.719,.166,.272,.026,.012,parent);
    } else {
      box('#d5dfd5',.095,.811,.138,.069,.051,.017,parent);
      box('#4b5d61',-.08,.76,.139,.074,.051,.009,parent);
    }
    cylinder(skin,0,.981,0,.109,.119,.109,parent);
    const face=mul(parent,mul(translate(0,1.015,0),mul(rotateX(gesture*.095),mul(scale(1.34,1.18,1.22),translate(0,-1.015,0)))));
    ball(skin,0,1.116,.008,.277,.341,.251,face);
    for(const side of [-1,1])ball(skin,side*.135,1.108,.002,.061,.095,.075,face);
    ball(head,0,1.239,-.038,.278,.173,.249,face);
    ball(skin,0,1.098,.131,.055,.075,.075,face);
    const cap=(seed%4===0)||person.founder;
    if(cap) {
      ball(person.founder?'#725743':'#3e505d',0,1.262,-.025,.30,.128,.280,face);
      ball(person.founder?'#a67a52':'#4e626a',0,1.231,.104,.238,.040,.19,face);
    } else if(seed%3===1) {
      ball(head,0,1.157,-.114,.274,.279,.130,face);
      ball(head,.08,1.248,-.102,.14,.12,.13,face);
    }
    const blink=animate&&(times+seed*137)%3300<130;
    for(const side of [-1,1]) {
      const x=side*.056;
      if(person.role==='maintenance')ball('#dca746',side*.138,1.127,.003,.071,.126,.112,face);
      ball('#f8ece0',x,1.146,.116,.061,blink?.009:.054,.027,face);
      if(!blink)ball('#324448',x+.006,1.146,.132,.027,.036,.012,face);
      if(seed%5===2||person.role==='quality') {
        box('#47656e',x,1.176,.137,.067,.010,.018,face);
        box('#47656e',x,1.117,.137,.063,.010,.018,face);
      }
    }
    const mood=staffMood(g,person);
    if(['proud','relieved','playful'].includes(mood)) {
      ball('#805a51',0,1.057,.126,.074,talking?.021+Math.abs(gesture)*.027:.018,.022,face);
      for(const x of [-.035,.035])box('#805a51',x,1.071,.127,.015,.012,.016,face);
    } else if(['worried','embarrassed','annoyed'].includes(mood)) {
      ball('#805a51',0,1.065,.128,.049,talking?.020+Math.abs(gesture)*.022:.013,.020,face);
      for(const x of [-.053,.053])box(head,x,1.182+(mood==='worried'?.011:0),.126,.049,.015,.017,face);
    } else ball('#8c5751',0,1.057,.126,.053,talking?.014+Math.abs(gesture)*.027:.011,.016,face);
    if(handling) {
      const z=.36;
      if(work==='buy'||work==='ship') {
        box('#b2905e',0,.625+stroke,z,.338,.231,.259,parent);
        box('#e0c494',0,.743+stroke,z,.042,.011,.26,parent);
      } else {
        box('#e4dfc0',0,.676+stroke,z,.298,.019,.205,parent);
        box('#688d91',0,.687+stroke,z+.022,.169,.007,.074,parent);
      }
    }
    if(habit&&person.habit===5&&person.flagged)cylinder('#667e55',.23,.69,.12,.083,.24,.083,parent);
    if(habit&&[0,2].includes(person.habit))cylinder(person.habit===2?'#d8cba6':'#e5dbbd',.24,.63,.11,.06,person.habit===2?.115:.028,.06,parent);
  }

  function freight(site,trip,ratio) {
    if(!trip?.segments?.length)return;
    const tracks=trip.segments;
    const lengths=tracks.map(track=>Math.max(track.length-1,1));
    let travel=ratio*lengths.reduce((a,b)=>a+b,0);
    let index=0;
    while(index<lengths.length-1&&travel>=lengths[index])travel-=lengths[index++];
    const track=tracks[index];
    const start=Math.min(track.length-1,Math.floor(travel));
    const a=worldFloor(site,...track[start]),b=worldFloor(site,...(track[start+1]??track[start]));
    const fraction=travel%1;
    const x=a[0]+(b[0]-a[0])*fraction,z=a[1]+(b[1]-a[1])*fraction;
    const parent=mul(translate(x,0,z),rotateY(Math.atan2(b[0]-a[0],b[1]-a[1])));
    box('#526e70',0,.13,0,.57,.09,.65,parent);
    for(const px of [-.21,.21])for(const pz of [-.26,.26])ball('#36464b',px,.077,pz,.106,.124,.108,parent);
    box('#b89365',0,.254,0,.48,.175,.49,parent);
    box('#e6dfbd',0,.36,0,.44,.045,.43,parent);
    box('#658188',0,.26,-.31,.51,.035,.035,parent);
    for(const side of [-1,1])box('#658188',side*.235,.20,-.31,.034,.21,.036,parent);
  }


  function screen(pos) {
    const [x,y,z]=pos;
    const depth=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];
    if(depth<=0)return [-100,-100];
    const nx=vp[0]*x+vp[4]*y+vp[8]*z+vp[12];
    const ny=vp[1]*x+vp[5]*y+vp[9]*z+vp[13];
    return [(nx/depth+1)*50,(1-ny/depth)*50];
  }
  function position(element,pos) {
    const [x,y]=screen(pos);
    element.style.left=x+'%';
    element.style.top=y+'%';
    element.hidden=x<3||x>97||y<8||y>96;
  }
  function mark(key,text,pos) {
    if(!badges.has(key)) {
      const badge=document.createElement('button');
      badge.type='button';
      badge.className='floor-label';
      badge.textContent=text;
      badge.dataset.act='hall-station';
      badge.dataset.key=key;
      overlay.prepend(badge);
      badges.set(key,badge);
    }
    const badge=badges.get(key);
    if(badge.textContent!==text)badge.textContent=text;
    position(badge,pos);
  }
  function workPoint(site,role,action,person,assignment,blocked) {
    const fixed={buy:'raw',prepress:'prepress',quality:'qa',break:'breakroom',warehouse:'store',ship:'dispatch',sales:'prepress',supervisor:'prepress',office:'office'};
    let fixture=fixed[role];
    if(role==='maintenance') {
      const press=site.presses.find(item=>item.service&&item.technician===person.id);
      if(press)fixture='p'+press.id;
    }
    if(role==='print') {
      const active=assignment;
      const press=site.presses.find(item=>(action?.press??active?.press)===item.id&&pressPlaced(site,item))??site.presses.find(item=>pressPlaced(site,item));
      if(press)fixture='p'+press.id;
    }
    if(role==='finish') {
      const job=assignment;
      const op=job?.operation??Object.keys(FINISH).find(key=>installedFinish(site,key));
      fixture=job?.finishFixture??action?.fixture??(op?placedForFinish(site,op,'dispatch'):undefined);
    }
    if(role==='exit')return {fixture:null,point:worldFloor(site,...FLOOR_SPECS[site.id].delivery)};
    if(!fixture) return {fixture:null,point:anchors[role]??anchors.office};
    const links=walkOptions(site,fixture,blocked);
    const service=role==='break'&&links.length?links[(person.seed??0)%links.length]:links.find(cell=>cell[1]>=FLOOR_SPECS[site.id].height/2)??links[0];
    return {fixture,point:service?worldFloor(site,...service):anchors[role]??anchors.office};
  }
  function bubbleAt(node,people,id,text,mood) {
    const person=people.get(id);
    if(person&&text) {
      node.textContent=text;node.dataset.mood=mood??'calm';
      position(node,[person.x,2.1,person.z]);
    }
    else node.hidden=true;
  }
  function markPerson(g,person,body,selected) {
    let pin=personPins.get(person.id);
    if(!pin) {
      pin=document.createElement('button');
      pin.type='button';pin.className='person-pin';pin.dataset.act='hall-person';pin.dataset.key=String(person.id);
      overlay.append(pin);personPins.set(person.id,pin);
    }
    const name=person.founder?'Chef':person.name;
    pin.textContent=name.split(' ')[0];
    const unavailable=personalControlBlock(g,person);
    pin.setAttribute('aria-label',unavailable?name+' · '+unavailable:name+' auswählen');
    pin.setAttribute('aria-disabled',String(Boolean(unavailable)));
    pin.title=unavailable||name;
    pin.setAttribute('aria-pressed',String(selected));
    position(pin,[body.x,1.54,body.z]);
  }
  function clickedFloor(site,x,y) {
    const floor=FLOOR_SPECS[site.id];
    for(let row=0;row<floor.height;row++)for(let col=0;col<floor.width;col++) {
      const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([dx,dz])=>{
        const [px,pz]=worldFloor(site,col+dx,row+dz);
        return screen([px,0,pz]);
      });
      const sides=corners.map(([ax,ay],i)=>{
        const [bx,by]=corners[(i+1)%4];
        return (bx-ax)*(y-ay)-(by-ay)*(x-ax);
      });
      if(sides.every(sign=>sign>=0)||sides.every(sign=>sign<=0))return [col,row];
    }
    return null;
  }

  function draw(time) {
    requestAnimationFrame(draw);
    const quality=document.documentElement.dataset.graphics||'auto',eco=quality==='eco'||quality==='auto'&&matchMedia('(pointer:coarse)').matches;
    if(suspended||document.hidden||!canvas.offsetParent||time-previous<(eco?65:30)) return;
    const view=getView(),g=view.g,site=view.site;
    if(!site) return;
    const dt=Math.min(.075,(time-(previous||time))/1000);
    previous=time;
    if(siteId!==site.id) { bodies.clear();siteId=site.id; }
    const ratio=eco?1:Math.min(quality==='high'?2:1.5,window.devicePixelRatio||1);
    const w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio));
    if(canvas.width!==w||canvas.height!==h) { canvas.width=w;canvas.height=h; }
    gl.viewport(0,0,w,h);
    const dark=document.documentElement.dataset.theme!=='light';
    const daytime=((g.t/HOUR+8)%24);
    const night=daytime>=20||daytime<6;
    const dusk=daytime>=17&&daytime<20;
    const background=night?[.22,.29,.37]:dusk?[.57,.50,.47]:dark?[.43,.54,.61]:[.68,.77,.79];
    gl.clearColor(...background,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const layout=FLOOR_SPECS[site.id];
    const extent=Math.max(5.15+(layout.width-12)*.26,(10.55+(layout.width-12)*.58)/(w/h))/zoom;
    const radius=closeView?19:31,height=closeView?8.2:19.5;
    const center=V(0,.79,0);
    const eye=V(Math.sin(camera)*radius,height,Math.cos(camera)*radius);
    vp=mul(perspective(w/h,extent*(closeView?.76:1.04),Math.hypot(...vsub(eye,center))),aim(eye,center));
    gl.uniformMatrix4fv(uVP,false,vp);
    gl.uniform1f(uLight,night?.48:dusk?.58:dark?.63:.72);
    const running=view.speed>0;
    if(running)motionTime+=dt*1000;
    city(site,reducedShift()?0:motionTime,night);
    const arrivals=dockVisit(site,'loading',g.t), departures=dockVisit(site,'delivery',g.t);
    dockTruck(site,'loading',arrivals);
    dockTruck(site,'delivery',departures);
    const pressTasks=new Map(),finishTasks=new Map(),finishWork=new Set();
    for(const job of site.shop.jobs) {
      if(['print','makeready'].includes(job.task?.key))pressTasks.set(job.press,job);
      if(job.task?.key==='finish'&&job.finishFixture&&!orderTaskBlock(g,site,job))finishWork.add(job.finishFixture);
      if(job.phase==='finish'&&!job.task) {
        const operation=BY_ORDER[job.spec].route[job.parts];
        const target=operation&&placedForFinish(site,operation,job.where);
        if(target)finishTasks.set(target,(finishTasks.get(target)||0)+1);
      }
    }
    room(g,site,running&&!reducedShift(),motionTime,view.action,pressTasks,finishTasks,finishWork);
    if(!reducedShift()) {
      const live=site.shop.jobs.filter(job=>job.task?.trip?.meters&&job.phase!== 'plan');
      for(const job of live.slice(0,4)) {
        const run=job.task,transport=run.trip.minutes*HOUR/60;
        const ratio=transport?(g.t-run.start)/transport:1;
        if(ratio<1)freight(site,run.trip,Math.max(0,ratio));
      }
      if(running&&view.action?.trip&&!live.some(job=>job.task.trip===view.action.trip)) {
        freight(site,view.action.trip,Math.max(0,Math.min(.999,(Date.now()-view.action.started)/4700)));
      }
    }
    const max=32;
    const present=site.people.filter(person=>onShift(person,g.t));
    const assignedJobs=new Map(site.shop.jobs.filter(job=>job.task?.worker&&!orderTaskBlock(g,site,job)).map(job=>[job.task.worker,job]));
    const stockWorkers=new Map();
    const freePrinters=present.filter(person=>person.role==='print'&&!assignedJobs.has(person.id)&&available(g,person)>.45);
    for(const press of site.presses.filter(press=>!g.playerDispatch&&site.stockProduction!==false&&press.prog>0&&printCapacity(g,site,press))) {
      const worker=freePrinters.shift();
      if(worker)stockWorkers.set(worker.id,{press:press.id});
    }
    const activeTechs=new Set(site.presses.filter(press=>press.service&&press.technician&&!repairWaiting(g,site,press)).map(press=>press.technician));
    const engaged=person=>assignedJobs.has(person.id)||stockWorkers.has(person.id)||activeTechs.has(person.id);
    const crew=present.sort((a,b)=>Number(engaged(b))-Number(engaged(a))).slice(0,max);
    const speakers=view.voice&&[view.voice.id,view.voice.reply?.id].filter(Boolean);
    for(const id of speakers||[]) if(!crew.some(person=>person.id===id)) {
      const visible=present.find(person=>person.id===id);
      if(visible) crew.push(visible);
    }
    const hours=founderHours(g);
    const leaving=!hours.here&&bodies.has(0)&&!equalCell(floorCell(site,bodies.get(0).x,bodies.get(0).z),layout.delivery);
    const founderJob=hours.here&&site.shop.jobs.find(job=>job.task&&jobWorkRole(job,job.task.key)&&!job.task.worker&&(job.task.founderCover||!job.staffManaged)&&!orderTaskBlock(g,site,job));
    const founderAction=view.action?.worker?null:view.action;
    const founderRole=hours.here?(founderAction?.role??(founderJob?jobWorkRole(founderJob,founderJob.task.key):null)??'office'):'exit';
    const people=hours.here||leaving?[{id:0,role:founderRole,founder:true,seed:0},...crew]:crew;
    const displayed=new Set(people.map(person=>person.id));
    for(const id of bodies.keys()) if(!displayed.has(id)) bodies.delete(id);
    const points=new Map();
    const blocked=blockedFloor(site);
    const orders=destinations.get(site);
    for(const person of people) {
      const habit=activeHabit(g,person);
      const assignment=person.founder?founderJob:assignedJobs.get(person.id)??stockWorkers.get(person.id);
      const action=person.founder?founderAction:view.action?.worker===person.id?view.action:null;
      const social=person.social?.until>g.t?person.social:null;
      if(assignment||action||engaged(person))orders?.delete(person.id);
      const destination=g.playerDispatch&&orders?.get(person.id);
      const moving=destination&&!blocked.has(cellKey(...destination))&&!(person.breakUntil>g.t)&&!habit&&!social&&person.role!=='exit';
      const staying=g.playerDispatch&&!moving&&!assignment&&!action&&!engaged(person)&&
        !habit&&!social&&!(person.breakUntil>g.t)&&person.role!=='exit';
      const key=person.breakUntil>g.t?'break':habit?.[2]??social?.target??action?.role??assignment?.task?.automatic??person.role;
      const pointKey=(assignment?.id??assignment?.press??'')+':'+key+(action?':'+person.id:['maintenance','break'].includes(key)?':'+person.id:'');
      if(!points.has(pointKey))points.set(pointKey,workPoint(site,key,action,person,assignment,blocked));
      const {fixture,point:loc}=moving?{fixture:null,point:worldFloor(site,...destination)}:points.get(pointKey);
      const goal=key+'@'+(moving?destination.join(','):fixture??'')+'@'+site.layout.revision;
      const door=fixture==='office'?officeDoor(site,blocked):null;
      const start=door?.[1]??floorCell(site,...loc);
      if(!bodies.has(person.id)) {
        const cell=personRoute(site,start,key==='break'?null:fixture,loc,blocked).at(-1)??layout.loading;
        const [x,z]=worldFloor(site,...cell);
        bodies.set(person.id,{x,z,dir:.45,walk:false,key:goal,route:[]});
      }
      const body=bodies.get(person.id);
      if(staying) {
        body.route=[];
        body.key=null;
      } else if(running&&body.key!==goal) {
        const current=floorCell(site,body.x,body.z);
        const route=personRoute(site,current,key==='break'?null:fixture,loc,blocked);
        if(route.length&&!equalCell(current,route[0]))[body.x,body.z]=worldFloor(site,...route[0]);
        body.route=route.map(cell=>worldFloor(site,...cell));
        if(reducedShift()&&body.route.length)body.route=body.route.slice(-1);
        body.key=goal;
      }
      const [targetX,targetZ]=body.route[0]??[body.x,body.z];
      const dx=targetX-body.x,dz=targetZ-body.z,d=Math.hypot(dx,dz);
      const factor=running?(reducedShift()?1:Math.min(1,dt*3.4/Math.max(.001,d))):0;
      body.x+=dx*factor;body.z+=dz*factor;body.walk=running&&d>.19;
      if(factor===1&&body.route.length)body.route.shift();
      if(body.walk) body.dir=Math.atan2(dx,dz);
      else if(running&&fixture) {
        const center=fixtureWorld(site,fixture)?.anchor;
        if(center)body.dir=Math.atan2(center[0]-body.x,center[1]-body.z);
      }
      const active=person.founder?Boolean(founderAction||founderJob):
        running&&(action||engaged(person)||!g.playerDispatch&&
          ({buy:site.buyProgress>0,ship:site.shipProgress>0,maintenance:site.presses.some(press=>press.technician===person.id&&press.service)})[person.role]);
      const speaker=view.voice?.reply&&g.t>=view.voice.reply.at?view.voice.reply.id:view.voice?.id;
      actor(person,body,motionTime,g,running&&active&&!habit&&!social?key:null,running,speaker===person.id);
      if(g.playerDispatch)markPerson(g,person,body,view.operator===person.id);
    }
    for(const [id,pin] of personPins)if(!displayed.has(id)||!g.playerDispatch)pin.hidden=true;
    const shown=new Set(['in','out']);
    const labels=[];
    for(const item of fixtures(site).filter(item=>site.layout.places[item.id])) {
      const pos=fixtureWorld(site,item.id);
      const press=item.type==='press'?site.presses.find(machine=>machine.id===item.ref):null;
      const job=press&&pressTasks.get(press.id);
      const waiting=item.type==='finish'?(item.id===placedForFinish(site,item.ref,'store')?count(site.queue[item.ref]):0)+(finishTasks.get(item.id)||0):0;
      const blocked=job&&orderTaskBlock(g,site,job);
      const fromStock=!g.playerDispatch&&site.stockProduction!==false&&press&&printCapacity(g,site,press)&&press.prog>0;
      const finishing=finishWork.has(item.id);
      const status=press?.service?(repairWaiting(g,site,press)?'Wartet auf Technik':press.fault?'Reparatur':'Wartung'):
        press?.fault?'Stillstand':blocked?(site.active?'Wartet auf Personal':'Pausiert'):plannedMaintenanceDue(g,press)&&!job?'Wartungsfenster':
        job?(job.task.key==='print'?'Druck':'Rüsten'):fromStock?'Lagerdruck':finishing?({cut:'Schneidet',fold:'Falzt',die:'Stanzt'})[item.ref]+(waiting?' · '+waiting+' warten':''):waiting?waiting+' warten':'';
      const priority=press?.fault||press?.service?3:status?2:0;
      const tone=press?.fault&&!press.service?'stop':press?.service||blocked||waiting&&!finishing?'wait':status?'work':'';
      mark(item.id,status?item.name+' · '+status:item.type==='core'?item.name.toUpperCase():item.name,[pos.anchor[0],item.type==='press'?1.55:1.26,pos.anchor[1]]);
      labels.push({node:badges.get(item.id),priority,tone});
      shown.add(item.id);
    }
    const inGate=worldFloor(site,...layout.loading),outGate=worldFloor(site,...layout.delivery);
    mark('in',arrivals?'ANLIEFERUNG · Lkw':'ANLIEFERUNG',[inGate[0],.10,inGate[1]]);
    mark('out',departures?(departures.kind==='pickup'?'VERSAND · Abholung':'VERSAND · Lkw'):'VERSAND',[outGate[0],.10,outGate[1]]);
    labels.push({node:badges.get('in'),priority:arrivals?2:0},{node:badges.get('out'),priority:departures?2:0});
    const used=[];
    for(const {node,priority,tone} of labels.sort((a,b)=>b.priority-a.priority)) {
      if(node.hidden)continue;
      const x=parseFloat(node.style.left)*w/100,y=parseFloat(node.style.top)*h/100;
      const half=Math.min(94,Math.max(23,node.textContent.length*3.1));
      const collides=used.some(other=>Math.abs(other.y-y)<21&&Math.abs(other.x-x)<other.half+half+6);
      node.classList.toggle('floor-marker',collides);
      node.classList.toggle('floor-priority',priority>0);
      node.dataset.tone=tone??'';
      node.setAttribute('aria-label',node.textContent);
      if(!collides)used.push({x,y,half});
    }
    for(const [id,label] of badges)if(!shown.has(id))label.hidden=true;
    if(view.voice) {
      bubbleAt(bubble,bodies,view.voice.id,view.voice.text,view.voice.mood);
      const response=view.voice.reply;
      bubbleAt(reply,bodies,response?.id,response&&g.t>=response.at?response.text:'',response?.mood);
    } else bubble.hidden=reply.hidden=true;
    crowd.hidden=present.length<=crew.length;
    if(!crowd.hidden) crowd.textContent=crew.length+' von '+present.length+' Beschäftigten im Dienst in der Ansicht';
  }

  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    pointerStart=[event.clientX,event.clientY];
    grab=event.clientX; canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if(grab===null)return;
    camera=Math.max(-1.08,Math.min(1.25,camera+(event.clientX-grab)*.008));grab=event.clientX;
  });
  canvas.addEventListener('pointerup',event=>{
    const start=pointerStart;pointerStart=null;
    if(!start||Math.hypot(event.clientX-start[0],event.clientY-start[1])>5||!vp)return;
    const {g,site,operator}=getView();
    if(!g?.playerDispatch||!site)return;
    const rect=canvas.getBoundingClientRect();
    const x=100*(event.clientX-rect.left)/rect.width,y=100*(event.clientY-rect.top)/rect.height;
    let hit=null,best=15;
    for(const [id,body] of bodies) {
      const [px,py]=screen([body.x,1.05,body.z]);
      const distance=Math.hypot((px-x)*rect.width/100,(py-y)*rect.height/100);
      if(distance<best){hit=id;best=distance;}
    }
    if(hit!==null){personPins.get(hit)?.click();return;}
    if(operator==null||!bodies.has(operator))return;
    const cell=clickedFloor(site,x,y);
    if(!cell)return;
    if(blockedFloor(site).has(cellKey(...cell))){onMove(site,operator,null);return;}
    if(!onMove(site,operator,cell))return;
    if(!destinations.has(site))destinations.set(site,new Map());
    destinations.get(site).set(operator,cell);
  });
  canvas.addEventListener('lostpointercapture',()=>{grab=null;pointerStart=null;});
  requestAnimationFrame(draw);
  return { clearMoves:()=>{destinations=new WeakMap();}, routes:()=>showRoutes=!showRoutes, perspective:()=>closeView=!closeView, occupied:(site,x,y)=>siteId===site.id&&[...bodies.values()].some(body=>equalCell(floorCell(site,body.x,body.z),[x,y])), rotate: amount=>{camera=Math.max(-1.08,Math.min(1.25,camera+amount));},
    zoom:amount=>{zoom=Math.max(.8,Math.min(1.65,zoom+amount));},reset:()=>{camera=.48;zoom=1;} };
}

function createFallback(canvas,overlay,getView) {
  overlay.classList.add('hall-unavailable');
  const ctx=canvas.getContext('2d');
  if(ctx) {
    const show=()=>{
      requestAnimationFrame(show);
      if(!canvas.offsetParent||document.hidden)return;
      const site=getView().site;
      if(!site)return;
      const width=canvas.width=720,height=canvas.height=320;
      ctx.fillStyle='#253938';ctx.fillRect(0,0,width,height);
      ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillStyle='#b7d4b1';
      ['EINKAUF','DRUCK','WEITERVERARBEITUNG','LAGER','VERSAND'].forEach((label,i)=>{
        const x=83+i*137;
        ctx.fillStyle='#405653';ctx.fillRect(x-61,105,122,112);
        ctx.fillStyle='#c6d4c4';ctx.fillText(label,x,152,115);
        ctx.fillText(String([count(site.raw),site.presses.length,count(site.machines),occupied(site,'goods'),site.shipped][i]),x,182);
      });
    };
    requestAnimationFrame(show);
  }
  return { routes(){return false;},perspective(){return false;},rotate(){},zoom(){},reset(){} };
}

