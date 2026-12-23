/* The tower floor in 3D, written straight on WebGL so the game needs no library. Grown from Lanternguard's view.js:
   pixel people walk a block world of stone halls, lit by the lantern they carry. Only tiles the party has seen are built. */
(function () {
  const { sin, cos, sqrt, abs, min, max, floor, PI, hypot } = Math,
    PX = 1 / 30,
    TX = 16,
    H2 = 0.5,
    clamp = (v, a, b) => max(a, min(b, v)),
    mix = (a, b, t) => a + (b - a) * t;
  const hash = (a, b, c = 0) => {
    let n = (a * 374761 + b * 668265 + c * 69069) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  // column-major 4x4
  const M = {
    mul(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++)
        for (let r = 0; r < 4; r++) {
          let s = 0;
          for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
          o[c * 4 + r] = s;
        }
      return o;
    },
    persp(f, a, n, z) {
      const t = 1 / Math.tan(f / 2);
      return new Float32Array([
        t / a,
        0,
        0,
        0,
        0,
        t,
        0,
        0,
        0,
        0,
        (z + n) / (n - z),
        -1,
        0,
        0,
        (2 * z * n) / (n - z),
        0,
      ]);
    },
    ortho(s, n, z) {
      return new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (z - n), 0, 0, 0, -(z + n) / (z - n), 1]);
    },
    view(R, U, F, e) {
      const d = (a) => -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]);
      return new Float32Array([R[0], U[0], F[0], 0, R[1], U[1], F[1], 0, R[2], U[2], F[2], 0, d(R), d(U), d(F), 1]);
    },
  };
  const axes = (yaw, pitch) => {
    const F = [sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)],
      R = [cos(yaw), 0, -sin(yaw)],
      U = [-sin(yaw) * sin(pitch), cos(pitch), -cos(yaw) * sin(pitch)];
    return { F, R, U };
  };

  const LIGHT = `uniform vec4 uL[20];uniform vec3 uLC[20];uniform int uN;`;
  const NOISE = `float h1(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(vec3(i,1.)),h1(vec3(i+vec2(1,0),1.)),f.x),mix(h1(vec3(i+vec2(0,1),1.)),h1(vec3(i+vec2(1,1),1.)),f.x),f.y);}`;
  const SH = {
    mesh: [
      `#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in vec3 aK;uniform mat4 uVP,uSM;uniform float uT,uWind;out vec3 vP,vN,vC,vK;out vec4 vS;
void main(){vec3 p=aP;if(aK.x>3.5&&aK.x<4.5){float s=sin(uT*1.6+aP.x*2.+aP.z*1.4)*aK.y*(.5+uWind);p.x+=s;p.z+=s*.5;}vP=aP;vN=aN;vC=aC;vK=aK;vS=uSM*vec4(p+aN*.03,1.);gl_Position=uVP*vec4(p,1.);}`,
      `#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;in vec3 vP,vN,vC,vK;in vec4 vS;out vec4 o;uniform sampler2DShadow uSh;uniform vec3 uSun,uSunC,uSky,uGnd;uniform float uT,uNight,uWet;${LIGHT}${NOISE}
vec3 grass(float h){return h<.4?vec3(.36,.62,.30):h<.8?vec3(.47,.68,.31):h<1.3?vec3(.60,.72,.36):vec3(.76,.76,.50);}
float sh(vec3 c){float s=0.;vec2 t=vec2(1./2048.);for(int i=0;i<4;i++)s+=texture(uSh,vec3(c.xy+vec2(float(i&1)-.5,float(i>>1)-.5)*t*1.6,c.z-.0012));return s*.25;}
void main(){vec3 N=normalize(vN),q=floor(vP*16.+N*.02+.001),c=vC;float n=h1(q+7.),em=0.;int k=int(vK.x+.5);
 if(k==1){vec2 g=fract(vP.xz+.5);float e=min(min(g.x,1.-g.x),min(g.y,1.-g.y));c=vC;float b=vn(q.xz*.13);c*=.93+.13*b;c*=n>.93?1.13:n<.07?.88:1.;if(e<.045)c*=.93;c*=vK.y;}
 if(k==2){float d=vK.y-vP.y;float fr=(2.+floor(h1(vec3(q.x+q.z*3.,1.,vK.y*9.))*3.4))/16.;float str=vn(vec2(q.x+q.z,q.y*.7)*.22);c=mix(vec3(.60,.44,.33),vec3(.47,.33,.27),step(.5,fract(vP.y*2.2+str*.6)));if(vP.y<-.3)c=mix(c,vec3(.42,.38,.44),smoothstep(-.3,-1.1,vP.y+str*.5));c*=n>.9?1.16:n<.1?.84:1.;c*=1.-.25*smoothstep(.0,.6,d)*step(d,1.);if(d<fr&&vK.z>.5)c=grass(vK.y)*(n>.8?1.05:.86);}
 if(k==3){float w=vn(q.xz*.16+vec2(uT*.5,uT*.32)),w2=vn(q.xz*.3-vec2(uT*.4,0.));c=mix(vec3(.20,.45,.62),vec3(.32,.62,.76),w);if(w*w2>.38)c=vec3(.75,.93,.96);}
 if(k==0||k==4)c*=n>.88?1.1:n<.12?.9:1.;
 if(k==6){float hz=abs(N.x)>.5?vP.z:vP.x;float row=floor(vP.y*5.+.001);float bx=fract(hz*2.+mod(row,2.)*.5);float by=fract(vP.y*5.+.001);c=vC*(.84+.2*vn(q.xz*.19+q.y*.3));c*=n>.9?1.08:n<.1?.9:1.;if(N.y<.5&&(bx<.05||by<.08))c*=.66;if(N.y>.5)c*=1.12;}
 if(k==5){em=1.;}
 float nl=max(dot(N,uSun),0.),s=nl>0.?sh(vS.xyz/vS.w*.5+.5):0.;vec3 L=mix(uGnd,uSky,N.y*.5+.5)+uSunC*nl*s;vec3 p=(q+.5)/16.;
 for(int i=0;i<uN;i++){vec3 d=uL[i].xyz-p;float r=uL[i].w,h=length(d.xz),a=1.-smoothstep(r*.45,r+.6,h+max(0.,abs(d.y)-1.4)*.5);a=floor(a*7.+n*.9)/7.;float w=.42+.58*max(0.,dot(N,normalize(d)));L+=uLC[i]*a*w;}
 float m=max(L.r,max(L.g,L.b));if(m>.95)L*=(.95+(m-.95)*.16)/m;if(k==3)L*=1.1;c*=1.-uWet*.18*step(.5,N.y);o=vec4(mix(c*L,vC*1.25,em),1.);}`,
    ],
    depth: [
      `#version 300 es
layout(location=0)in vec3 aP;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aP,1.);}`,
      `#version 300 es
precision mediump float;void main(){}`,
    ],
    spr: [
      `#version 300 es
layout(location=0)in vec2 aQ;uniform mat4 uVP;uniform vec3 uFoot,uR,uU,uTo;uniform vec4 uSz;uniform int uMode;out vec2 vQ;
void main(){vQ=aQ;float u=(aQ.x-.5)*uSz.x,v=aQ.y*uSz.x-uSz.y;vec3 p=uFoot+uR*u+uU*v;gl_Position=uVP*vec4(p,1.);if(uMode==0||uMode==3){vec4 z=uVP*vec4(uFoot+uR*u+vec3(0,max(v,0.)*1.1,0)+uTo*(uMode==3?1.1:.42),1.);gl_Position.z=z.z/z.w*gl_Position.w;}}`,
      `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;in vec2 vQ;out vec4 o;uniform sampler2D uAt,uPal;uniform ivec4 uCell;uniform int uRow,uMode;uniform vec3 uAmb,uKey,uKeyC,uFlash;uniform float uFl,uA,uHero;
vec4 S(vec2 q){ivec2 t=ivec2(floor(vec2(q.x,1.-q.y)*float(uCell.z)));if(t.x<0||t.y<0||t.x>=uCell.z||t.y>=uCell.z)return vec4(0);vec4 d=texelFetch(uAt,ivec2(uCell.xy)+t,0);if(d.a<.1)return vec4(0);int id=int(d.r*255.+.5);vec2 n=(d.gb*255.-128.)/127.;float nz=sqrt(max(0.,1.-dot(n,n))),l=dot(vec3(n,nz),normalize(vec3(-.5,.68,.53)+uKey*1.1));float lo=(uHero>.5&&id==6)?-.25:.16;int s=d.a<.6?0:d.a<.86?1:l>.93?4:l>.66?3:l>lo?2:1;vec4 c=texelFetch(uPal,ivec2(s*32+id,uRow),0);vec3 L=uAmb+uKeyC*max(0.,dot(vec3(n,nz),uKey)*1.1+.42);if(s==0)L=uAmb*.7+uKeyC*.35;float m=max(L.r,max(L.g,L.b));if(m>1.)L*=(1.+(m-1.)*.18)/m;vec3 r=c.a>.9?c.rgb*1.2:c.rgb*L;return vec4(r,1.);}
void main(){vec2 f=fwidth(vQ)*.25;vec4 c=(S(vQ+f*vec2(1,.4))+S(vQ+f*vec2(-.4,1))+S(vQ+f*vec2(-1,-.4))+S(vQ+f*vec2(.4,-1)))*.25;if(c.a<.3)discard;if(uMode==1){o=vec4(1);return;}if(uMode==2){o=vec4(.02,.01,.08,1.)*c.a*uA;return;}if(uMode==3){o=vec4(uFlash,1.)*c.a*uA;return;}c.rgb=mix(c.rgb,uFlash*c.a,uFl);o=c*uA;}`,
    ],
    fx: [
      `#version 300 es
layout(location=0)in vec2 aQ;uniform mat4 uVP;uniform vec3 uC,uX,uY;out vec2 vQ;void main(){vQ=aQ*2.-1.;gl_Position=uVP*vec4(uC+uX*vQ.x+uY*vQ.y,1.);}`,
      `#version 300 es
precision highp float;precision highp int;in vec2 vQ;out vec4 o;uniform int uK;uniform vec4 uCol;uniform float uP,uG,uAdd;
void main(){vec2 q=(floor(vQ*uG)+.5)/uG;float r=length(q),a=0.,t=atan(q.y,q.x);vec2 g=vQ;
 if(uK==0){a=max(0.,1.-r);a=floor(a*a*6.+.5)/6.*.8;}
 if(uK==1){a=step(abs(r-uP*.94),.05+.05*(1.-uP))*(1.-uP);}
 if(uK==2){float e=uP*5.2-2.6;float s=smoothstep(e-2.,e,t)*step(t,e);a=s*step(.52+.3*(1.-s),r)*step(r,.96);}
 if(uK==3){a=max(0.,1.-abs(q.x)/(1.-uP*.85+.05))*(.55+.45*q.y*-1.)*(1.-uP);}
 if(uK==4){float w=step(abs(r-.92),.035)+step(abs(r-.7),.025);float k=abs(fract(t*6./6.2832+uP*.6)-.5);w+=step(.72,r)*step(r,.9)*step(k,.11);float s=abs(cos(t*3.+uP*2.5))*.68;w+=step(abs(r-s),.03)*step(r,.7);a=min(1.,w)*min(1.,uP*6.)*min(1.,(1.-uP)*4.);}
 if(uK==5){float e=min(1.-abs(g.x),1.-abs(g.y));a=e<.09?1.:(e<.16?.1:.36);}
 if(uK==6){float e=min(1.-abs(g.x),1.-abs(g.y));a=e<.09?.7:.32;}
 a*=uCol.a;if(a<.01)discard;o=vec4(uCol.rgb*a,a*(1.-uAdd));}`,
    ],
    pts: [
      `#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in float aS;layout(location=2)in vec4 aC;uniform mat4 uVP;uniform float uH;out vec4 vC;void main(){vC=aC;gl_Position=uVP*vec4(aP,1.);gl_PointSize=max(1.5,aS*uH/gl_Position.w);}`,
      `#version 300 es
precision mediump float;in vec4 vC;out vec4 o;void main(){o=vC;}`,
    ],
    sky: [
      `#version 300 es
layout(location=0)in vec2 aQ;out vec2 vQ;void main(){vQ=aQ;gl_Position=vec4(aQ*2.-1.,.9999,1.);}`,
      `#version 300 es
precision highp float;precision highp int;in vec2 vQ;out vec4 o;uniform float uT,uNight,uYaw,uAsp;uniform vec3 uA,uB;${NOISE}
void main(){vec2 q=floor(vQ*vec2(uAsp,1.)*130.);vec3 c=mix(uA,uB,floor(vQ.y*14.+h1(vec3(q,2.))*.8)/14.);vec2 p=q*.028+vec2(uT*.05+uYaw*2.4,0.);float n=vn(p*vec2(1.,2.1))*.6+vn(p*vec2(2.3,4.4)+4.)*.3+vn(p*vec2(5.,9.))*.1;float w=smoothstep(1.,.25,vQ.y);float k=n*w;vec3 cl=mix(vec3(1.),vec3(.25,.24,.46),uNight);c=mix(c,cl,k>.46?.62:k>.38?.36:k>.33?.16:0.);float s=h1(vec3(q+floor(vec2(uYaw*40.,0.)),5.));if(uNight>.3&&s>.9975&&k<.33)c+=vec3(.7,.75,.9)*(uNight-.3)*(.6+.4*sin(uT*2.+s*9000.));o=vec4(c,1.);}`,
    ],
    post: [
      `#version 300 es
layout(location=0)in vec2 aQ;out vec2 vQ;void main(){vQ=aQ;gl_Position=vec4(aQ*2.-1.,0.,1.);}`,
      `#version 300 es
precision highp float;precision highp int;in vec2 vQ;out vec4 o;uniform sampler2D uA,uB;uniform int uK;uniform vec2 uD;uniform float uNight,uGlow;
void main(){if(uK==0){vec3 c=vec3(0);for(int i=0;i<4;i++)c+=texture(uA,vQ+(vec2(float(i&1),float(i>>1))-.5)*uD*2.).rgb*.25;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.84,1.05,l),1.);return;}
 if(uK==1){vec3 c=texture(uA,vQ).rgb*.227;float w[4]=float[4](.194,.121,.054,.016);for(int i=0;i<4;i++){vec2 d=uD*float(i+1)*1.4;c+=(texture(uA,vQ+d).rgb+texture(uA,vQ-d).rgb)*w[i];}o=vec4(c,1.);return;}
 vec3 c=texture(uA,vQ).rgb+texture(uB,vQ).rgb*uGlow;vec2 v=vQ-.5;c*=1.-dot(v,v)*(.35+.45*uNight);c=mix(c,c*c*(3.-2.*c),.22);o=vec4(c,1.);}`,
    ],
  };

  let gl,
    cv,
    P = {},
    quad,
    vaoQ,
    W = 0,
    H = 0,
    dpr = 1,
    ground,
    builds,
    sheets = {},
    palTex,
    palRow = {},
    palN = 0,
    fbo = {},
    shTex,
    shFb,
    pts,
    map = null,
    VP,
    eye,
    AX,
    time = 0;
  const cam = { yaw: 0.7, pitch: 0.78, dist: 18, x: 0, y: 0.3, z: 0, gy: 0.7, gp: 0.78, gd: 16, gx: 0, gz: 0, spin: 0 },
    parts = [];
  function prog(name) {
    const [v, f] = SH[name],
      p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ]) {
      const h = gl.createShader(t);
      gl.shaderSource(h, s);
      gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(name + ': ' + gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ': ' + gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name.replace('[0]', '');
      u[n] = gl.getUniformLocation(p, n);
    }
    P[name] = { p, u };
  }
  function mesh() {
    return { a: [], vao: gl.createVertexArray(), b: gl.createBuffer(), n: 0 };
  }
  function upload(m) {
    const d = new Float32Array(m.a);
    m.n = d.length / 12;
    m.a = [];
    gl.bindVertexArray(m.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.b);
    gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12);
    }
    gl.bindVertexArray(null);
  }
  function face(m, p, n, c, k) {
    for (const i of [0, 1, 2, 0, 2, 3]) m.a.push(...p[i], ...n, ...c, ...(Array.isArray(k[0]) ? k[i] : k));
  }
  const FACES = [
    [
      [1, 0, 0],
      [
        [1, 0, 1],
        [1, 0, 0],
        [1, 1, 0],
        [1, 1, 1],
      ],
    ],
    [
      [-1, 0, 0],
      [
        [0, 0, 0],
        [0, 0, 1],
        [0, 1, 1],
        [0, 1, 0],
      ],
    ],
    [
      [0, 1, 0],
      [
        [0, 1, 1],
        [1, 1, 1],
        [1, 1, 0],
        [0, 1, 0],
      ],
    ],
    [
      [0, 0, 1],
      [
        [0, 0, 1],
        [1, 0, 1],
        [1, 1, 1],
        [0, 1, 1],
      ],
    ],
    [
      [0, 0, -1],
      [
        [1, 0, 0],
        [0, 0, 0],
        [0, 1, 0],
        [1, 1, 0],
      ],
    ],
  ];
  // small block models: fn(x, y, z) gives a colour, '*colour' for something that glows, or nothing
  function vox(m, X, Y, Z, w, h, d, fn, kind = 0, s = 1 / TX) {
    const g = new Map(),
      id = (x, y, z) => x + y * 64 + z * 4096;
    for (let y = 0; y < h; y++)
      for (let z = 0; z < d; z++)
        for (let x = 0; x < w; x++) {
          const c = fn(x, y, z);
          if (c) g.set(id(x, y, z), c);
        }
    g.forEach((c, i) => {
      const x = i % 64,
        y = floor(i / 64) % 64,
        z = floor(i / 4096),
        em = c[0] === '*',
        col = hex(em ? c.slice(1) : c);
      for (const [n, q] of FACES) {
        const e = g.get(id(x + n[0], y + n[1], z + n[2]));
        if (e && x + n[0] >= 0 && z + n[2] >= 0) continue;
        face(
          m,
          q.map(([a, b, r]) => [X + (x + a - w / 2) * s, Y + (y + b) * s, Z + (z + r - d / 2) * s]),
          n,
          col,
          [em ? 5 : kind, kind === 4 ? (y / h) * 0.035 : 0, 0],
        );
      }
    });
  }
  const pick2 = (a, n) => a[floor(n * a.length) % a.length];
  const PROP = {
    tree(m, X, Y, Z, r) {
      const pal =
          r < 0.22
            ? ['#e88fa8', '#f2a9ba', '#d9738f', '#f7c6cf']
            : r < 0.42
              ? ['#e0a03c', '#efbb55', '#c98330', '#f4cd74']
              : ['#4f9a57', '#66b066', '#3d8350', '#86c574'],
        tl = 9 + (floor(r * 40) % 5),
        R = 7.4 + ((r * 77) % 1) * 1.6;
      vox(m, X, Y, Z, 4, tl + 4, 4, (x, y, z) =>
        (x + z * 3) % 7 && (y > 1 || 1) && ((x > 0 && x < 3) || (z > 0 && z < 3))
          ? pick2(['#6f4c38', '#7d583f', '#5f4032'], hash(x, y, z))
          : 0,
      );
      vox(
        m,
        X,
        Y + (tl - 1) / TX,
        Z,
        20,
        18,
        20,
        (x, y, z) => {
          const a = x - 9.5,
            b = (y - 8) * 1.12,
            c = z - 9.5,
            n = hash(x >> 1, y >> 1, z >> 1),
            q = hypot(a, b, c) + n * 2.6;
          return q < R + 1 ? (y > 11 ? pal[n > 0.5 ? 3 : 1] : y > 7 ? pal[n > 0.55 ? 1 : 0] : pal[n > 0.4 ? 2 : 0]) : 0;
        },
        4,
      );
    },
    fir(m, X, Y, Z, r) {
      vox(m, X, Y, Z, 3, 7, 3, () => '#6a4836');
      vox(
        m,
        X,
        Y + 5 / TX,
        Z,
        17,
        27,
        17,
        (x, y, z) => {
          const t = y % 8,
            L = floor(y / 8),
            R = (8.4 - L * 2.1) * (1 - t / 11),
            q = hypot(x - 8, z - 8) + hash(x, y, z) * 1.1;
          return y < 25 && q < R
            ? pick2(t < 2 ? ['#2f6b52', '#2a5f4a'] : ['#3f8562', '#4c966c', '#377658'], hash(x, y, z + 5))
            : 0;
        },
        4,
      );
    },
    rock(m, X, Y, Z, r) {
      vox(m, X, Y, Z, 15, 12, 15, (x, y, z) => {
        const a = (x - 7) / 6.6,
          b = y / (6.5 + r * 5),
          c = (z - 7) / 6.2,
          n = hash(x >> 1, y >> 1, z >> 1);
        if (a * a + b * b + c * c + n * 0.28 > 1) return 0;
        return b > 0.72 && n > 0.3 ? '#79a552' : n > 0.7 ? '#aaa7b4' : n > 0.3 ? '#928f9e' : '#7c7889';
      });
      vox(m, X + 0.3, Y, Z + 0.24, 6, 4, 6, (x, y, z) => (hypot(x - 2.5, y * 1.3, z - 2.5) < 2.9 ? '#8a8796' : 0));
    },
    lantern(m, X, Y, Z, off) {
      vox(m, X, Y, Z, 26, 6, 26, (x, y, z) => {
        const q = max(abs(x - 12.5), abs(z - 12.5)),
          c = abs(x - 12.5) + abs(z - 12.5);
        return q < 13 - floor(y / 2) * 2 && c < 21 - floor(y / 2) * 3
          ? pick2(['#a5a0b2', '#b5b0c0', '#938ea3'], hash(x >> 2, y >> 1, z >> 2))
          : 0;
      });
      vox(m, X, Y + 6 / TX, Z, 18, 30, 18, (x, y, z) => {
        const a = abs(x - 8.5),
          c = abs(z - 8.5),
          q = max(a, c);
        if (y < 2) return q < 8 ? '#b98838' : 0;
        if (y < 17) {
          if (a > 5.5 && c > 5.5 && q < 7.6) return y % 5 === 4 ? '#f0cb6a' : '#c9993f';
          if (q < 4.6) {
            const f = hypot(x - 8.5, z - 8.5);
            return off
              ? y < 3 && f < 3.4
                ? '#4a4356'
                : 0
              : y < 4
                ? '*#ff9a3c'
                : f < 3.6 - (y - 4) * 0.16
                  ? '*#fff3c0'
                  : f < 4.8 - (y - 4) * 0.14
                    ? '*#ffc94f'
                    : 0;
          }
          return 0;
        }
        if (y < 19) return q < 9 ? '#dcae4c' : 0;
        if (y < 25) return q < 9 - (y - 18) * 1.15 ? (y & 1 ? '#c9993f' : '#b98838') : 0;
        if (y < 27) return q < 1.6 ? '#dcae4c' : 0;
        return hypot(a, y - 28, c) < 2.2 ? '#f0cb6a' : 0;
      });
    },
    lamp(m, X, Y, Z, on) {
      vox(m, X, Y, Z, 10, 30, 10, (x, y, z) => {
        const a = abs(x - 4.5),
          c = abs(z - 4.5),
          q = max(a, c);
        if (y < 2) return q < 3.6 - y ? '#6b6478' : 0;
        if (y < 17) return q < 1 ? (y === 9 ? '#c9993f' : '#5a5266') : 0;
        if (y < 19) return q < 3.6 ? '#4a4356' : 0;
        if (y < 25)
          return q < 2.6
            ? on
              ? q < 1.6 || y < 22
                ? '*#fff0b4'
                : '*#ffc94f'
              : '#3c394c'
            : a > 2.6 && c > 2.6 && q < 3.6
              ? '#4a4356'
              : 0;
        if (y < 27) return q < 4.6 - (y - 25) ? '#5f576e' : 0;
        return q < 2 - (y - 27) * 0.6 ? '#c9993f' : 0;
      });
    },
    wall(m, X, Y, Z, across, hurt) {
      const f = (x, y, z) => {
        const i = floor(x / 4),
          k = x % 4,
          t = 13 + [2, 4, 1, 3][i % 4] - (hurt && i % 2 ? 6 : 0),
          n = hash(i, y >> 2, z);
        if (k < 3 && z > 1 && z < 5 && y < t) {
          if (y > t - 4 && abs(k - 1) + abs(z - 3) > t - y - 0.6) return 0;
          return y > t - 2 ? '#d9ad78' : n > 0.6 ? '#a67548' : '#93643e';
        }
        if ((y === 4 || y === 5 || y === 9 || y === 10) && (z === 5 || z === 1))
          return x % 8 === 1 && z === 5 ? '#d2d6de' : '#74503a';
        if (z > 5 && z < 9 && x % 12 > 4 && x % 12 < 7 && abs(z + y - 9) < 1.4) return '#74503a';
        return 0;
      };
      if (across) vox(m, X, Y, Z, 9, 19, 16, (x, y, z) => f(z, y, x));
      else vox(m, X, Y, Z, 16, 19, 9, f);
    },
    spike(m, X, Y, Z, on) {
      vox(m, X, Y, Z, 14, 9, 14, (x, y, z) => {
        if (y < 2) return x === 0 || z === 0 || x === 13 || z === 13 ? '#5c4334' : z % 5 === 4 ? '#5c4334' : '#8a6446';
        if (!on) return y < 3 && x % 4 === 2 && z % 4 === 2 ? '#8d93a3' : 0;
        const a = x % 4,
          b = z % 4,
          L = 5 + hash(x >> 2, z >> 2) * 3;
        if (x > 12 || z > 12) return 0;
        return y - 2 < L && (y - 2 < L - 3 ? a > 0 && a < 3 && b > 0 && b < 3 : a === 1 && b === 1)
          ? y - 2 > L - 2
            ? '#f0f4f8'
            : '#a9b2c2'
          : 0;
      });
    },
    // the way up: stone steps climbing toward a warm light
    stairs(m, X, Y, Z, b) {
      const dir = b.dir || 0;
      vox(m, X, Y, Z, 16, 30, 16, (x0, y, z0) => {
        const [x, z] = dir === 1 ? [z0, 15 - x0] : dir === 2 ? [15 - x0, 15 - z0] : dir === 3 ? [15 - z0, x0] : [x0, z0];
        const st = Math.floor(z / 3),
          h = (st + 1) * 3;
        if (x < 2 || x > 13) return y < h + 2 && y < 18 ? (y === h + 1 ? '#b3abc2' : '#6b6478') : 0;
        if (y < h && y < 18) return y === h - 1 ? (hash(x, st, 3) > 0.5 ? '#c4bcd2' : '#b3abc2') : '#8d8597';
        if (z === 15 && y >= 18 && y < 29 && x > 2 && x < 13) {
          const e = Math.min(x - 3, 12 - x, 28 - y);
          return e < 1 ? '#5a5266' : e < 3 ? '*#ffcf70' : '*#fff3c0';
        }
        return 0;
      });
    },
    chest(m, X, Y, Z, b) {
      const band = b.rich ? '#e8b03a' : '#8d93a3',
        open = b.open;
      vox(m, X, Y, Z, 12, 12, 9, (x, y, z) => {
        if (y < 6) {
          if (open && y > 2 && x > 0 && x < 11 && z > 0 && z < 8) return y === 5 && !b.empty ? '*#ffd35c' : 0;
          if (x === 0 || x === 11 || x === 3 || x === 8) return band;
          if (y === 5 && (x === 5 || x === 6) && z === 8) return '#f0cb6a';
          return y === 0 ? '#5f3f2a' : hash(x, y, z) > 0.7 ? '#8c5a36' : '#7a4c2e';
        }
        if (open) return y < 11 && z === 0 && x > 0 && x < 11 ? (x === 3 || x === 8 ? band : '#8c5a36') : 0;
        if (y < 9) return x === 0 || x === 11 || x === 3 || x === 8 ? band : '#8c5a36';
        return 0;
      });
    },
    key(m, X, Y, Z) {
      vox(m, X, Y + 0.35, Z, 4, 10, 2, (x, y, z) => {
        if (y > 6) return (x === 0 || x === 3 || y === 7 || y === 9) && !(x > 0 && x < 3 && y === 8) ? '*#ffd35c' : 0;
        if (x === 1 || x === 2) return y > 0 ? '*#ffcf5a' : 0;
        return (y === 1 || y === 3) && x === 3 ? '*#ffcf5a' : 0;
      });
    },
    door(m, X, Y, Z, b) {
      const f = (x, y, z) => {
        if (y > 17 || z < 6 || z > 9) return 0;
        if (y === 9 && x > 9 && x < 12 && z === 9) return '#f0cb6a';
        if (y === 4 || y === 13) return '#5a5266';
        return x % 4 === 0 ? '#5f3f2a' : hash(x, y, 2) > 0.8 ? '#8c5a36' : '#7a4c2e';
      };
      if (b.across) vox(m, X, Y, Z, 16, 18, 16, (x, y, z) => f(z, y, x));
      else vox(m, X, Y, Z, 16, 18, 16, f);
    },
    oil(m, X, Y, Z) {
      vox(m, X, Y, Z, 15, 1, 15, (x, y, z) => {
        const q = hypot(x - 7, z - 7) + hash(x >> 1, z >> 1) * 2.4;
        return q < 7.4
          ? hash(x >> 1, z, 4) > 0.86 && q < 5.6
            ? '#8a6fb0'
            : hash(x, z >> 1, 4) > 0.8
              ? '#4a3862'
              : '#2a2038'
          : 0;
      });
      vox(m, X + 0.3, Y, Z - 0.28, 6, 8, 6, (x, y, z) => {
        const q = hypot(x - 2.5, z - 2.5);
        return q < 3 && !(q > 2.6 && y === 7) ? (y === 2 || y === 5 ? '#c9993f' : '#7a5238') : 0;
      });
    },
  };
  // tile kinds: 0 unknown or solid, 1 floor, 2 water, 3 wall, 4 stairs, 5 door
  const WALL_H = 1.05;
  let theme = { floor: ['#8d8597', '#7f788c', '#968fa0'], wall: '#6b6478', top: '#4d475a', water: 1 };
  const topY = (x, y) => {
    if (!map || x < 0 || y < 0 || x >= map.W || y >= map.H) return 0;
    const k = map.kind[y * map.W + x];
    return k === 3 ? WALL_H : k === 2 ? -0.12 : 0;
  };
  function groundY(x, y) {
    if (!map) return 0;
    const k = map.kind[Math.round(clamp(y, 0, map.H - 1)) * map.W + Math.round(clamp(x, 0, map.W - 1))];
    return k === 2 ? -0.12 : 0;
  }
  // build the floor from what the party knows. mp: { W, H, kind: Uint8Array, seed, theme }
  function setMap(mp) {
    map = mp;
    if (mp.theme) theme = mp.theme;
    const m = ground,
      W = mp.W,
      H = mp.H,
      S = mp.seed || 1,
      K = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : mp.kind[y * W + x]);
    m.a = [];
    const fc = theme.floor.map(hex),
      wc = hex(theme.wall),
      tc = hex(theme.top);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const k = K(x, y);
        if (!k) continue;
        const t = topY(x, y);
        if (k === 3) {
          // a wall block: its top, and each side that faces a known open tile
          const sh = hash(x, y, S) * 0.06;
          face(m, [[x - 0.5, t, y + 0.5], [x + 0.5, t, y + 0.5], [x + 0.5, t, y - 0.5], [x - 0.5, t, y - 0.5]], [0, 1, 0], tc.map((v) => v * (0.95 + sh)), [6, 0, 0]);
          for (const [a, c2, n, q] of [
            [1, 0, [1, 0, 0], [[0.5, 0.5], [0.5, -0.5]]],
            [-1, 0, [-1, 0, 0], [[-0.5, -0.5], [-0.5, 0.5]]],
            [0, 1, [0, 0, 1], [[-0.5, 0.5], [0.5, 0.5]]],
            [0, -1, [0, 0, -1], [[0.5, -0.5], [-0.5, -0.5]]],
          ]) {
            const o = K(x + a, y + c2);
            if (!o || o === 3) continue;
            const b0 = topY(x + a, y + c2);
            face(m, [[x + q[0][0], b0, y + q[0][1]], [x + q[1][0], b0, y + q[1][1]], [x + q[1][0], t, y + q[1][1]], [x + q[0][0], t, y + q[0][1]]], n, wc, [6, 0, 0]);
          }
          continue;
        }
        const hi = (a, c) => (K(a, c) === 3 ? 1 : 0),
          ao = (sx, sz) => 1 - 0.16 * min(2, hi(x + sx, y) + hi(x, y + sz) + hi(x + sx, y + sz));
        const c = k === 2 ? [0.2, 0.45, 0.62] : fc[floor(hash(x >> 1, y >> 1, S) * fc.length)].map((v) => v * (0.94 + hash(x, y, S + 3) * 0.1));
        face(
          m,
          [[x - 0.5, t, y + 0.5], [x + 0.5, t, y + 0.5], [x + 0.5, t, y - 0.5], [x - 0.5, t, y - 0.5]],
          [0, 1, 0],
          c,
          k === 2 ? [3, 1, 0] : [[1, ao(-1, 1), 0], [1, ao(1, 1), 0], [1, ao(1, -1), 0], [1, ao(-1, -1), 0]],
        );
        // a low step down into the water, and the edge of the floor next to the unknown
        if (k === 2)
          for (const [a, c2, n, q] of [
            [1, 0, [-1, 0, 0], [[0.5, -0.5], [0.5, 0.5]]],
            [-1, 0, [1, 0, 0], [[-0.5, 0.5], [-0.5, -0.5]]],
            [0, 1, [0, 0, -1], [[0.5, 0.5], [-0.5, 0.5]]],
            [0, -1, [0, 0, 1], [[-0.5, -0.5], [0.5, -0.5]]],
          ]) {
            const o = K(x + a, y + c2);
            if (o !== 1 && o !== 4 && o !== 5) continue;
            face(m, [[x + q[0][0], t, y + q[0][1]], [x + q[1][0], t, y + q[1][1]], [x + q[1][0], 0, y + q[1][1]], [x + q[0][0], 0, y + q[0][1]]], n, wc, [6, 0, 0]);
          }
        // a little rubble here and there, so the halls feel lived in
        if (k === 1 && hash(x, y, S + 9) > 0.93)
          vox(m, x + (hash(x, y, S) - 0.5) * 0.5, t, y + (hash(y, x, S) - 0.5) * 0.5, 6, 3, 6, (a, b, e) => (hash(a, b * 7 + e, S) > 0.45 && b < 1 + hash(a, e, 2) * 3 ? theme.wall : 0));
      }
    upload(m);
    bsig = '';
  }
  let bsig = '';
  // things on the floor: stairs, chests, the key, the locked door, spikes that were found
  function setProps(list) {
    const sig = list.map((b) => [b.type, b.x, b.y, b.open ? 1 : 0, b.rich ? 1 : 0].join(',')).join(';');
    if (sig === bsig) return;
    bsig = sig;
    const m = builds;
    m.a = [];
    list.forEach((b) => {
      const X = b.x,
        Z = b.y,
        Y = groundY(b.x, b.y);
      if (PROP[b.type]) PROP[b.type](m, X, Y, Z, b);
    });
    upload(m);
  }
  function sheet(type) {
    if (sheets[type]) return sheets[type];
    const s = Spr.sheet(type),
      t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, s.W, s.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, s.data);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
      [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    s.tex = t;
    s.data = null;
    return (sheets[type] = s);
  }
  function pal(key, type, swap) {
    let r = palRow[key];
    const sg = JSON.stringify(swap || 0);
    if (r && r.sg === sg) return r.i;
    if (!r) r = palRow[key] = { i: palN++ % 128 };
    r.sg = sg;
    gl.bindTexture(gl.TEXTURE_2D, palTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, r.i, 160, 1, gl.RGBA, gl.UNSIGNED_BYTE, Spr.palette(type, swap));
    return r.i;
  }
  function tex(w, h, filter, f = gl.RGBA8, a = gl.RGBA, ty = gl.UNSIGNED_BYTE) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, a, ty, null);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, filter],
      [gl.TEXTURE_MAG_FILTER, filter],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  const target = (t) => {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return f;
  };
  function init(canvas) {
    cv = canvas;
    gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    Object.keys(SH).forEach(prog);
    vaoQ = gl.createVertexArray();
    gl.bindVertexArray(vaoQ);
    quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    ground = mesh();
    builds = mesh();
    pts = { vao: gl.createVertexArray(), b: gl.createBuffer(), d: new Float32Array(2600 * 8) };
    gl.bindVertexArray(pts.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, pts.b);
    gl.bufferData(gl.ARRAY_BUFFER, pts.d.byteLength, gl.DYNAMIC_DRAW);
    [
      [0, 3, 0],
      [1, 1, 12],
      [2, 4, 16],
    ].forEach(([i, n, o]) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o);
    });
    gl.bindVertexArray(null);
    palTex = tex(160, 128, gl.NEAREST);
    shTex = tex(2048, 2048, gl.LINEAR, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    shFb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    return true;
  }
  function size(w, h) {
    dpr = min(devicePixelRatio || 1, 1.5);
    W = max(2, Math.round(w * dpr));
    H = max(2, Math.round(h * dpr));
    cv.width = W;
    cv.height = H;
    cv.style.width = w + 'px';
    cv.style.height = h + 'px';
    const f = fbo;
    ['a', 'b', 'c'].forEach((k) => f[k] && (gl.deleteTexture(f[k]), gl.deleteFramebuffer(f['f' + k])));
    if (f.ms) {
      gl.deleteFramebuffer(f.ms);
      gl.deleteRenderbuffer(f.r1);
      gl.deleteRenderbuffer(f.r2);
    }
    f.a = tex(W, H, gl.LINEAR);
    f.fa = target(f.a);
    f.w4 = max(1, W >> 2);
    f.h4 = max(1, H >> 2);
    f.b = tex(f.w4, f.h4, gl.LINEAR);
    f.fb = target(f.b);
    f.c = tex(f.w4, f.h4, gl.LINEAR);
    f.fc = target(f.c);
    f.ms = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.ms);
    const S = min(4, gl.getParameter(gl.MAX_SAMPLES));
    f.r1 = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, f.r1);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, S, gl.RGBA8, W, H);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, f.r1);
    f.r2 = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, f.r2);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, S, gl.DEPTH_COMPONENT24, W, H);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, f.r2);
  }
  const use = (n) => {
    gl.useProgram(P[n].p);
    return P[n].u;
  };
  function camera(dt) {
    const k = 1 - Math.exp(-dt * 7),
      k2 = 1 - Math.exp(-dt * 4.5);
    cam.yaw += (cam.gy - cam.yaw) * k;
    cam.pitch += (cam.gp - cam.pitch) * k;
    cam.dist += (cam.gd - cam.dist) * k2;
    cam.x += (cam.gx - cam.x) * k2;
    cam.z += (cam.gz - cam.z) * k2;
    const asp = W / H,
      d = cam.dist * max(1, 1.18 / asp);
    AX = axes(cam.yaw, cam.pitch);
    eye = [cam.x + AX.F[0] * d, cam.y + AX.F[1] * d, cam.z + AX.F[2] * d];
    VP = M.mul(M.persp(0.52, asp, 2, 90), M.view(AX.R, AX.U, AX.F, eye));
  }
  function project(X, Y, Z) {
    const v = VP,
      w = v[3] * X + v[7] * Y + v[11] * Z + v[15];
    return {
      x: ((((v[0] * X + v[4] * Y + v[8] * Z + v[12]) / w) * 0.5 + 0.5) * W) / dpr,
      y: ((0.5 - ((v[1] * X + v[5] * Y + v[9] * Z + v[13]) / w) * 0.5) * H) / dpr,
      s: (((1 / w) * H) / dpr) * 1.9,
    };
  }
  // particles: square pixels that move, fade and glow
  function puff(o) {
    if (parts.length < 2400)
      parts.push({ vx: 0, vy: 0, vz: 0, g: 0, l: 1, s: 0.07, c: [1, 1, 1], add: 0, drag: 0, a: 1, t: 0, ...o });
  }
  function burst(n, x, y, z, o) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        v = (o.v || 1) * (0.35 + Math.random() * 0.8),
        u = (o.up ?? 1) * (0.4 + Math.random());
      puff({
        x: x + cos(a) * (o.r || 0) * Math.random(),
        y: y + Math.random() * (o.h || 0),
        z: z + sin(a) * (o.r || 0) * Math.random(),
        vx: cos(a) * v,
        vz: sin(a) * v,
        vy: u,
        g: o.g ?? 4,
        l: (o.l || 0.6) * (0.6 + Math.random() * 0.7),
        s: (o.s || 0.07) * (0.7 + Math.random() * 0.7),
        c: Array.isArray(o.c[0]) ? o.c[floor(Math.random() * o.c.length)] : o.c,
        add: o.add || 0,
        drag: o.drag || 1.2,
        t: -(o.wait || 0) * Math.random(),
      });
    }
  }

  function frame(f, dt, real) {
    time += real;
    camera(real);
    const n = f.night,
      L = f.lights,
      mixc = (a, b) => a.map((v, i) => mix(v, b[i], n)),
      red = f.sky === 'red' ? 1 : 0,
      fog = f.sky === 'fog' ? 1 : 0;
    const sunA = f.sunA ?? 1,
      sunE = mix(1.02, 0.9, n),
      sx = cos(sunA) * cos(sunE),
      sz = sin(sunA) * cos(sunE),
      sun = [sx, sin(sunE), sz],
      sunC = mixc([0.66, 0.58, 0.42], red ? [0.42, 0.17, 0.2] : [0.25, 0.31, 0.55]),
      skyC = mixc([0.5, 0.54, 0.6], red ? [0.27, 0.17, 0.28] : [0.23, 0.25, 0.43]),
      gndC = mixc([0.4, 0.37, 0.38], [0.13, 0.13, 0.25]),
      dusk = f.dusk || 0;
    if (dusk) {
      sunC[0] += 0.25 * dusk;
      sunC[1] -= 0.16 * dusk;
      sunC[2] -= 0.3 * dusk;
      skyC[0] += 0.06 * dusk;
    }
    // shadow map from the sun or moon
    const sy = Math.atan2(sx, sz),
      sa = axes(sy, sunE),
      SM = M.mul(
        M.ortho(11.5, 1, 40),
        M.view(
          sa.R,
          sa.U,
          sa.F,
          [cam.x + sun[0] * 20, sun[1] * 20, cam.z + sun[2] * 20],
        ),
      );
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFb);
    gl.viewport(0, 0, 2048, 2048);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    let u = use('depth');
    gl.uniformMatrix4fv(u.uVP, false, SM);
    for (const m of [ground, builds])
      if (m.n) {
        gl.bindVertexArray(m.vao);
        gl.drawArrays(gl.TRIANGLES, 0, m.n);
      }
    const us = f.units;
    sprites(us, 1, SM, sy, { R: sa.R, U: [0, 1, 0] });
    // main picture
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.ms);
    gl.viewport(0, 0, W, H);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(vaoQ);
    if (f.indoor) {
      gl.clearColor(0.035, 0.03, 0.07, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    u = use('sky');
    gl.uniform1f(u.uT, time);
    gl.uniform1f(u.uNight, n);
    gl.uniform1f(u.uYaw, cam.yaw);
    gl.uniform1f(u.uAsp, W / H);
    gl.uniform3fv(
      u.uA,
      mixc(
        mixD([0.8, 0.91, 0.88], [0.98, 0.74, 0.56], dusk),
        red ? [0.22, 0.06, 0.13] : fog ? [0.2, 0.22, 0.33] : [0.09, 0.08, 0.22],
      ),
    );
    gl.uniform3fv(
      u.uB,
      mixc(mixD([0.45, 0.74, 0.86], [0.62, 0.56, 0.76], dusk), red ? [0.1, 0.03, 0.1] : [0.035, 0.045, 0.13]),
    );
    gl.depthMask(false);
    if (!f.indoor) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true);
    u = use('mesh');
    gl.uniformMatrix4fv(u.uVP, false, VP);
    gl.uniformMatrix4fv(u.uSM, false, SM);
    gl.uniform1f(u.uT, time);
    gl.uniform1f(u.uWind, f.sky === 'gale' && n > 0.4 ? 2.4 : 0.4);
    gl.uniform1f(u.uNight, n);
    gl.uniform1f(u.uWet, f.sky === 'rain' ? n : 0);
    gl.uniform3fv(u.uSun, sun);
    gl.uniform3fv(u.uSunC, sunC);
    gl.uniform3fv(u.uSky, skyC);
    gl.uniform3fv(u.uGnd, gndC);
    const A = new Float32Array(80),
      B = new Float32Array(60),
      nl = min(20, L.length);
    for (let i = 0; i < nl; i++) {
      const l = L[i];
      A.set([l.x, l.Y ?? groundY(l.x, l.y) + (l.h ?? 1.1), l.y, l.r], i * 4);
      B.set(
        l.c.map((v) => v * l.i),
        i * 3,
      );
    }
    gl.uniform4fv(u.uL, A);
    gl.uniform3fv(u.uLC, B);
    gl.uniform1i(u.uN, nl);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shTex);
    gl.uniform1i(u.uSh, 0);
    for (const m of [ground, builds])
      if (m.n) {
        gl.bindVertexArray(m.vao);
        gl.drawArrays(gl.TRIANGLES, 0, m.n);
      }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    f.tiles.forEach((t) => {
      const y = topY(t.x, t.y) + 0.025 + (t.up || 0);
      flat(t.k ?? 6, [t.x, y, t.y], 0.5, t.c, 0, 0, 1);
    });
    f.quads.forEach((q) => {
      if (q.flat) flat(q.k, q.p, q.r, q.c, q.t, 1, q.g || 24);
    });
    us.forEach((s) => {
      const sl = max(sunC[0], 0.001);
      s.L = lightAt(s, L, nl, sun, sunC, skyC, gndC);
    });
    if (n > 0.25) sprites(us, 2, VP, cam.yaw, null, n);
    sprites(us, 3, VP, cam.yaw, AX);
    gl.depthMask(true);
    sprites(
      us.slice().sort((a, b) => dep(b) - dep(a)),
      0,
      VP,
      cam.yaw,
      AX,
    );
    gl.depthMask(false);
    f.quads.forEach((q) => {
      if (q.flat) return;
      const a = q.up ? [0, 1, 0] : AX.U,
        r = q.rot ? turn(AX.R, AX.U, q.rot) : [AX.R, a];
      fxq(
        q.k,
        q.p,
        r[0].map((v) => v * q.r * (q.flip ? -1 : 1)),
        r[1].map((v) => v * (q.h || q.r)),
        q.c,
        q.t,
        q.add ?? 1,
        q.g || 24,
      );
    });
    points(dt);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    // soft glow around bright things
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbo.ms);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbo.fa);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(vaoQ);
    u = use('post');
    gl.uniform1i(u.uA, 0);
    gl.uniform1i(u.uB, 1);
    const pass = (fb, t, k, dx, dy, w, h) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.viewport(0, 0, w, h);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.uniform1i(u.uK, k);
        gl.uniform2f(u.uD, dx, dy);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
      w = fbo.w4,
      h = fbo.h4;
    pass(fbo.fb, fbo.a, 0, 1 / W, 1 / H, w, h);
    for (let i = 0; i < 2; i++) {
      pass(fbo.fc, fbo.b, 1, (1 + i) / w, 0, w, h);
      pass(fbo.fb, fbo.c, 1, 0, (1 + i) / h, w, h);
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, fbo.b);
    gl.uniform1f(u.uNight, n);
    gl.uniform1f(u.uGlow, mix(0.08, 0.6, n));
    pass(null, fbo.a, 2, 0, 0, W, H);
  }
  const mixD = (a, b, t) => a.map((v, i) => mix(v, b[i], t)),
    dep = (s) => -(AX.F[0] * s.x + AX.F[2] * s.y),
    turn = (R, U, a) => {
      const c = cos(a),
        s = sin(a);
      return [R.map((v, i) => v * c + U[i] * s), R.map((v, i) => U[i] * c - v * s)];
    };
  function lightAt(s, L, n, sun, sunC, sky, gnd) {
    const amb = sky.map((v, i) => (v * 0.72 + gnd[i] * 0.28) * 1.05 + sunC[i] * 0.5),
      X = s.x,
      Z = s.y,
      K = [0, 0, 0],
      D = [0, 0, 0];
    let lx = 0,
      lz = 0,
      best = 0;
    for (let i = 0; i < n; i++) {
      const l = L[i],
        dx = l.x - X,
        dz = l.y - Z,
        h = hypot(dx, dz),
        r = l.r,
        q = clamp((r + 0.6 - h) / (r * 0.55 + 0.6), 0, 1),
        a = q * q * (3 - 2 * q) * l.i;
      if (a <= 0) continue;
      for (let k = 0; k < 3; k++) K[k] += l.c[k] * a * 0.8;
      D[0] += (dx * a) / max(h, 0.5);
      D[1] += 0.5 * a;
      D[2] += (dz * a) / max(h, 0.5);
      if (a > best) {
        best = a;
        lx = dx;
        lz = dz;
      }
    }
    const m = hypot(...D) || 1,
      w = D.map((v) => v / m),
      view = [AX.R, AX.U, AX.F].map((A) => A[0] * w[0] + A[1] * w[1] + A[2] * w[2]);
    return {
      amb: amb.map((v, i) => v + K[i] * 0.3),
      key: best ? view.map((v) => v * min(1, best) * 0.55) : [0, 0, 0],
      col: K.map((v) => min(1.15, v)),
      lx,
      lz,
      best,
    };
  }
  function sprites(us, mode, vp, yaw, ax, n = 1) {
    if (!us.length) return;
    const u = use('spr');
    gl.bindVertexArray(vaoQ);
    gl.uniformMatrix4fv(u.uVP, false, vp);
    gl.uniform1i(u.uMode, mode);
    gl.uniform1i(u.uAt, 0);
    gl.uniform1i(u.uPal, 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, palTex);
    gl.activeTexture(gl.TEXTURE0);
    if (mode === 3) gl.depthFunc(gl.GREATER);
    for (const s of us) {
      const S = sheet(s.type),
        d = Spr.DEF[s.type],
        sc = PX * (s.scale || 1);
      let R,
        U,
        y = yaw,
        a = s.a ?? 1;
      if (mode === 2) {
        const q = s.L;
        if (!q.best || s.fly) continue;
        const h = hypot(q.lx, q.lz) || 1,
          dx = -q.lx / h,
          dz = -q.lz / h;
        if (h < 0.3) continue;
        y = Math.atan2(-dx, -dz);
        R = [cos(y), 0, -sin(y)];
        const len = clamp(0.35 + h * 0.28, 0.4, 1.15);
        U = [dx * len, 0, dz * len];
        a *= 0.55 * min(1, q.best) * n;
      } else ({ R, U } = ax);
      if (mode === 3) a *= 0.34;
      if (mode === 1 && a < 0.5) continue;
      const rel = ((((s.yaw - y) / (PI / 4)) % 8) + 8.5) % 8,
        dir = floor(rel),
        an = d.an[s.anim] ? s.anim : 'idle',
        cnt = d.an[an],
        fr = d.start[an] + clamp(floor(s.t * cnt), 0, cnt - 1),
        i = fr * 8 + dir;
      gl.bindTexture(gl.TEXTURE_2D, S.tex);
      gl.uniform4i(u.uCell, (i % 16) * S.cell, floor(i / 16) * S.cell, S.cell, 0);
      gl.uniform1i(u.uRow, s.pal);
      gl.uniform3f(u.uFoot, s.x, s.Y + (mode === 2 ? 0.03 : s.lift || 0), s.y);
      gl.uniform3fv(u.uR, R);
      gl.uniform3fv(u.uU, U);
      gl.uniform4f(u.uSz, S.cell * sc, S.foot * sc, 0, 0);
      gl.uniform1f(u.uA, a);
      gl.uniform1f(u.uHero, d.hero ? 1 : 0);
      if (mode === 0 || mode === 3) {
        gl.uniform3f(u.uTo, sin(yaw), 0, cos(yaw));
        gl.uniform3fv(u.uFlash, mode === 3 ? (d.hero ? [0.55, 0.8, 1] : [1, 0.42, 0.36]) : s.flashC || [1, 1, 1]);
        gl.uniform1f(u.uFl, s.flash || 0);
        gl.uniform3fv(u.uAmb, s.L.amb);
        gl.uniform3fv(u.uKey, s.L.key);
        gl.uniform3fv(u.uKeyC, s.L.col);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (mode === 3) gl.depthFunc(gl.LESS);
  }
  function fxq(k, p, x, y, c, t, add, g) {
    const u = use('fx');
    gl.bindVertexArray(vaoQ);
    gl.uniformMatrix4fv(u.uVP, false, VP);
    gl.uniform3fv(u.uC, p);
    gl.uniform3fv(u.uX, x);
    gl.uniform3fv(u.uY, y);
    gl.uniform1i(u.uK, k);
    gl.uniform4fv(u.uCol, c);
    gl.uniform1f(u.uP, t || 0);
    gl.uniform1f(u.uG, g);
    gl.uniform1f(u.uAdd, add);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const flat = (k, p, r, c, t, add, g) => fxq(k, p, [r, 0, 0], [0, 0, r], c, t, add, g);
  function points(dt) {
    const d = pts.d;
    let n = 0;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += dt;
      if (p.t < 0) continue;
      if (p.t >= p.l) {
        parts[i] = parts[parts.length - 1];
        parts.pop();
        continue;
      }
      p.vy -= p.g * dt;
      const k = 1 - p.drag * dt;
      p.vx *= k;
      p.vz *= k;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.floor !== undefined && p.y < p.floor) {
        p.y = p.floor;
        p.vy *= -0.3;
      }
      const q = p.t / p.l,
        a = p.a * (q > 0.6 ? (1 - q) / 0.4 : p.in ? min(1, q * 6) : 1),
        s = p.s * (p.grow ? 1 + q * p.grow : 1),
        o = n++ * 8;
      d[o] = p.x;
      d[o + 1] = p.y;
      d[o + 2] = p.z;
      d[o + 3] = s;
      d[o + 4] = p.c[0] * a;
      d[o + 5] = p.c[1] * a;
      d[o + 6] = p.c[2] * a;
      d[o + 7] = a * (1 - p.add);
    }
    if (!n) return;
    const u = use('pts');
    gl.uniformMatrix4fv(u.uVP, false, VP);
    gl.uniform1f(u.uH, H * 1.88);
    gl.bindVertexArray(pts.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, pts.b);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, n * 8);
    gl.drawArrays(gl.POINTS, 0, n);
  }
  window.View = {
    get map() {
      return map;
    },
    WALL_H,
    init,
    size,
    setMap,
    setProps,
    frame,
    project,
    puff,
    burst,
    parts,
    cam,
    pal,
    sheet,
    groundY,
    topY,
    hash,
    hex,
    PX,
    get right() {
      return AX && AX.R;
    },
    thing(k) {
      return k;
    },
  };
})();
