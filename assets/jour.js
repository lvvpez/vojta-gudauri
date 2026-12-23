/* La lumière d'une journée à Gudauri : une scène, une heure, et tout suit. Aucune librairie.
   Sans ce fichier, sans WebGL ou en « animations réduites », la page reste complète. */
(function () {
  var R = document.documentElement; if (!R.classList.contains('pret')) return;
  var $ = function (s, c) { return (c || document).querySelector(s); }, $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var lim = function (v, a, b) { return v < a ? a : v > b ? b : v; }, mix = function (a, b, t) { return a + (b - a) * t; };
  var pas = function (a, b, v) { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  var base = $('script[src*="jour.js"]').getAttribute('src').replace(/assets\/jour\.js.*$/, 'img/');
  var lisse = matchMedia('(max-width:760px)');

  /* ---------- la palette de chaque heure ----------
     h, ciel haut, milieu, horizon, nuages, halo, lumière sur la neige, ombre sur la neige, brume, nom haut, nom bas,
     [ligne d'ombre qui monte, étoiles, ciel de sa photo, rasance, soleil], gain Vojta, contour Vojta */
  var K = [
    [8,    '#5f9fe0', '#a9cdf0', '#fbe3d6', '#fff6f0', '#ffe2c4', '#fffaf6', '#c3d0ee', '#eef0fa', '#ffffff', '#fff1e8', [-1, 0, 0, .75, .9], [1.42, 1.50, 1.34], '#fff0dc'],
    [10,   '#1f6fce', '#6fb0ec', '#d6ebf9', '#ffffff', '#fff3d6', '#fffdf8', '#7f9ed6', '#dbe9f7', '#ffffff', '#e8f3ff', [-1, 0, 0, 1.05, 1], [1.45, 1.58, 1.42], '#fff6e4'],
    [13,   '#1a62c2', '#5c9fe4', '#c6e1f6', '#ffffff', '#fff8e4', '#ffffff', '#8dabdc', '#d6e6f6', '#ffffff', '#eaf4ff', [-1, 0, 0, .55, 1], [1.5, 1.64, 1.5], '#ffffff'],
    [15.5, '#2f6fc8', '#94b9ea', '#ffe2cc', '#fff4ec', '#ffd6a6', '#fff3e6', '#94a0dc', '#eedfe6', '#ffffff', '#fff0de', [-1, 0, 0, 1.0, 1], [1.48, 1.48, 1.32], '#ffe9cc'],
    [17,   '#6a78cc', '#e2a8c0', '#ffb58c', '#ffd2bc', '#ffa46a', '#ffd2b4', '#9a86ca', '#efb3b0', '#fffaf4', '#ffddb8', [-.3, 0, .30, 1.15, 1], [1.34, 1.20, 1.12], '#ffc79c'],
    [17.75, '#a48bd0', '#e9a3cf', '#ff9fae', '#f7b0cf', '#ff8d6a', '#ffb6ae', '#b796cb', '#e79fc0', '#fff7f2', '#ffdccf', [.12, 0, 1, 1, 1], [1.12, 1.07, 1.08], '#ffb39c'],
    [18.4, '#4a3488', '#a255a0', '#ff7f6e', '#d56a9c', '#ff6a4c', '#ff9a90', '#7f63ad', '#b0609a', '#ffe9d2', '#ff9a66', [.55, .08, .35, .9, .9], [.78, .70, .86], '#ff8f7a'],
    [19.2, '#1d1850', '#4a2f86', '#b2528c', '#5c3a90', '#ff5a4c', '#c9789f', '#46377f', '#6a3f86', '#ffb27c', '#e8583c', [1.05, .45, 0, .7, .4], [.46, .42, .68], '#b06aa8'],
    [21,   '#060922', '#10154a', '#2c2c70', '#2a2a6e', '#000000', '#7f92dc', '#1b2256', '#272c66', '#000000', '#000000', [1.3, 1, 0, .85, 0], [.26, .30, .56], '#7d90e0'],
    [28.6, '#060922', '#10154a', '#33306f', '#2a2a6e', '#000000', '#7f92dc', '#1b2256', '#2b2e68', '#000000', '#000000', [1.3, 1, 0, .85, 0], [.26, .30, .56], '#7d90e0'],
    [30,   '#22347c', '#7a68ac', '#ffa58c', '#c987a8', '#ff8a66', '#ffab98', '#5a5f9e', '#a57fa8', '#000000', '#000000', [.62, .12, 0, 1, .7], [.72, .68, .86], '#ffa88e'],
    [31,   '#4c86d4', '#a4bfe8', '#ffd3b4', '#ffe0cc', '#ffc08c', '#ffe0c8', '#a3b0de', '#e6d3da', '#000000', '#000000', [-.1, 0, 0, 1.1, .9], [1.2, 1.18, 1.14], '#ffd9b8'],
    [32,   '#5f9fe0', '#a9cdf0', '#fbe3d6', '#fff6f0', '#ffe2c4', '#fffaf6', '#c3d0ee', '#eef0fa', '#000000', '#000000', [-1, 0, 0, .75, .9], [1.42, 1.50, 1.34], '#fff0dc']
  ].map(function (l) { return l.map(function (c) { return typeof c === 'string' ? [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16) / 255; }) : c; }); });
  function heure(h) {
    var i = 0; while (i < K.length - 2 && h > K[i + 1][0]) i++;
    var a = K[i], b = K[i + 1], t = lim((h - a[0]) / (b[0] - a[0]), 0, 1), o = [h]; t = mix(t, t * t * (3 - 2 * t), .5);
    for (var j = 1; j < a.length; j++) o.push(a[j].map(function (v, k) { return mix(v, b[j][k], t); })); return o;
  }

  /* ---------- le peintre : WebGL, une passe ---------- */
  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}';
  var TETE = 'precision highp float;uniform vec2 R;uniform float D,t;' +
    'float hz(vec2 p){p=fract(p*vec2(.1031,.1973));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}' +
    'float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}';
  function peintre(cv, fs, fichiers, fini) {
    var g = cv.getContext('webgl', { antialias: false, alpha: true, powerPreference: 'high-performance' }); if (!g) return null;
    var inf = g.getExtension('WEBGL_debug_renderer_info'), lent = /swiftshader|llvmpipe|software|basic render/i.test(inf ? g.getParameter(inf.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER));
    var P = g.createProgram(); [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, TETE + fs]].forEach(function (s) { var o = g.createShader(s[0]); g.shaderSource(o, s[1]); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.warn(g.getShaderInfoLog(o)); g.attachShader(P, o); });
    g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return null; g.useProgram(P);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); var a = g.getAttribLocation(P, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    cv.addEventListener('webglcontextlost', function () { cv.remove(); R.classList.remove('pret'); });
    var U = {}, u = function (n) { return n in U ? U[n] : (U[n] = g.getUniformLocation(P, n)); }, nt = 0, sig = '', avant = 'x', un = new Uint8Array(4);
    function matiere(nom, src, alpha) {
      var k = nt++; g.activeTexture(g.TEXTURE0 + k); var x = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x);
      [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(function (q) { g.texParameteri(g.TEXTURE_2D, q[0], q[1]); });
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!alpha); var f = alpha ? g.RGBA : g.RGB; g.texImage2D(g.TEXTURE_2D, 0, f, f, g.UNSIGNED_BYTE, src); g.uniform1i(u(nom), k); return k;
    }
    var o = {
      g: g, lent: lent, matiere: matiere,
      remplace: function (k, src) { g.activeTexture(g.TEXTURE0 + k); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, src); },
      neuf: function () { avant = 'x'; },
      allege: function () { if (lent || o.k < .6) return; o.k *= .78; o.taille(o.w, o.h); }, k: 1,
      /* sans carte graphique : esquisse pendant le mouvement, image nette une fois posée, puis plus rien à calculer */
      f: function (n, v) { if (lent && n !== 't') sig += (typeof v === 'number' ? [v] : v).map(function (q) { return q.toFixed(2); }) + ';'; typeof v === 'number' ? g.uniform1f(u(n), v) : g['uniform' + v.length + 'fv'](u(n), v); },
      taille: function (w, h, e) { o.w = w; o.h = h; var d = lent ? e || .5 : Math.min(devicePixelRatio || 1, 1.5) * o.k; cv.width = Math.round(w * d); cv.height = Math.round(h * d); g.viewport(0, 0, cv.width, cv.height); g.uniform2f(u('R'), cv.width, cv.height); g.uniform1f(u('D'), d); o.d = d; },
      peint: function () {
        if (lent) { var pareil = sig === avant; avant = sig; sig = ''; if (pareil && o.d === 1) return; var d = pareil ? 1 : .5; if (o.d !== d) o.taille(o.w, o.h, d); }
        g.drawArrays(g.TRIANGLES, 0, 3); if (lent) g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, un);
      }
    };
    Promise.all(fichiers.map(function (f) { return new Promise(function (ok, ko) { var i = new Image(); i.onload = function () { (i.decode ? i.decode().catch(function () {}) : Promise.resolve()).then(function () { ok(i); }); }; i.onerror = ko; i.src = f[1]; }); }))
      .then(function (l) { l.forEach(function (i, k) { matiere(fichiers[k][0], i, fichiers[k][2]); }); fini(); }).catch(function () { R.classList.remove('pret'); });
    return o;
  }

  /* ---------- arrivées discrètes des sections claires ---------- */
  var arr = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('la'); arr.unobserve(e.target); } }); }, { rootMargin: '0px 0px -7% 0px' });
  $$('.duo img,.duo .at,.duo .bt,.pente h2,.pistes li,.prix h2,.prix .dit,dl.pratique div,.niveaux img,.niveaux h2,.ligne,.traces h2,.envoi .w>div,.deux .w>div,.enfants .t>*,.tarifs h2,.tarif,.tarifs .bas>*').forEach(function (e) {
    if (e.getBoundingClientRect().top < innerHeight) return;
    if (/^(LI|DIV)$/.test(e.tagName)) e.style.setProperty('--d', Math.min([].indexOf.call(e.parentElement.children, e), 4) * .08 + 's'); e.classList.add('av'); arr.observe(e);
  });
  /* la trace de ski se dessine sur la pente */
  var trace = $('.trace'), pente = $('.pente');
  if (trace) { var suit = function () { var r = pente.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; trace.style.setProperty('--n', (1 - lim((innerHeight * .95 - r.top) / (r.height * .95), 0, 1)).toFixed(4)); }; addEventListener('scroll', suit, { passive: true }); suit(); }

  var tx = 0, ty = 0, mx = 0, my = 0;
  addEventListener('pointermove', function (e) { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  if ($('.journee')) accueil(); $$('[data-jour]').forEach(photo);

  /* ================= accueil ================= */
  function accueil() {
    var FS = 'uniform sampler2D tM,tN,tS,tC,tV,tT,tD;uniform vec4 uP,uM,uC,uV,uT,sol,k1,k2,k3,k4,dm;uniform vec3 s0,s1,s2,cl,gl,li,om,br,nh,nb,ne,vg,vl;' +
      'float et(vec2 p,float s,float n){vec2 g=floor(p/s),f=fract(p/s)-.5;float h=hz(g+.5),i=hz(g+17.);if(i<.42)return 0.;vec2 o=(vec2(hz(g+7.),hz(g+29.))-.5)*.8;float d=length(f-o)*s,b=.55+h*h*1.25;return ss(h*.86,h*.86+.12,n)*ss(b+.9,b*.35,d)*(.45+.55*h)*(.72+.28*sin(t*(.7+h*1.9)+h*40.));}' +
      'vec3 neige(vec2 u,vec2 p,float force,float alt,float r){vec3 m=texture2D(tS,u).rgb;vec2 n=(m.gb-.5)*2.,l=sol.xy-p;l/=length(l)+1.;float e=dot(n,l)*.62*r+(m.r-.5)*.95;float fr=1.-ss(-.16,.05,k1.x-alt);vec3 c=mix(om,li,clamp(.55+e*force,0.,1.)*fr);c*=1.+(1.-fr)*e*.34*force;' +
      // éclats de neige
      'vec2 q=floor(p/2.);float z=hz(q);c+=step(.9972,z)*fr*.5*(.5+.5*sin(t*2.2+z*9000.))*k3.w;return c;}' +
      'void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/D;float W=R.x/D;' +
      // ciel : dégradé de l'heure, nuages et couleurs de sa photo
      'float v=clamp((p.y-uC.y)/uC.w,0.,1.);float ha=mix(.42,1.,k3.x)*(1.+k4.z);vec3 c=v<.55?mix(s0,s1,ss(0.,1.,v/.55)):mix(s1,s2,ss(0.,1.,(v-.55)/.45));' +
      'vec2 q=(p-uC.xy)/uC.zw;vec3 k=texture2D(tC,vec2(clamp(q.x,.004,.996),clamp(q.y,.01,.99))).rgb;float dn=ss(.02,.24,k.r-k.b+.10)*.55+ss(.55,.80,k.g+.06)*.35;' +
      'c=mix(c,cl,dn*(1.-k1.z)*mix(.42,.55,v));c=mix(c,k*mix(vec3(1.),s1/vec3(.914,.64,.812),.35)*1.03,k1.z*.92);' +
      // étoiles
      'if(k1.y>.01){float h=(1.-ss(.55,1.,v))*mix(0.,1.,ss(0.,70.,length(max(abs(p-uP.xy-uP.zw*.5)-uP.zw*.5,0.))));c+=vec3(.86,.90,1.)*(et(p,38.,k1.y)*.75+et(p+91.,83.,k1.y)*1.15)*(.35*min(1.,h*4.)+.65*h);}' +
      // soleil : halo large, puis disque
      'float ds=distance(p,sol.xy),r=sol.z,on=sol.w;float po=k3.x*k3.y,rh=r*mix(1.,.76,po);c+=gl*on*(exp(-ds/(rh*9.))*.34+exp(-ds/(rh*2.6))*.55+exp(-ds*ds/(rh*rh*2.2))*.45*k3.x)*(1.-k1.z*.25)*ha*mix(1.,.40,po);' +
      'float an=atan(p.y-sol.y,p.x-sol.x);c+=gl*on*ha*exp(-ds/(r*7.))*.14*(.5+.5*sin(an*19.+sin(an*7.+t*.15)*2.));' +
      'c=mix(c,mix(vec3(1.,.985,.93),mix(vec3(1.,.995,.95),vec3(1.,.93,.72),ss(.35,1.05,ds/r)),k3.x)*mix(vec3(1.),vec3(1.,.74,.50),ss(.97,.55,on)),ss(.02,.22,on)*ss(r+1.2,r-1.2,ds));' +
      // le prénom : devant le soleil, derrière la crête
      'vec2 n=(p-uT.xy)/uT.zw;if(k3.y>.002&&n.x>0.&&n.x<1.&&n.y>0.&&n.y<1.){vec3 m=texture2D(tT,n).rgb;c*=1.-m.g*(1.-m.r)*mix(.20,.26,k3.x)*k3.y*ss(r*.96,r*1.12,ds);float y=ss(.18,.86,n.y),ch=exp(-max(ds-r*.8,0.)/(r*.85))*on;vec3 d=mix(nh,nb,y);d=mix(d,mix(vec3(1.,.985,.94),mix(vec3(1.,.90,.66),gl,.16),k3.x),ch*.85*ha);d*=.93+.07*ss(.2,.9,m.b);c=mix(c,d,m.r*k3.y);}' +
      // la montagne, relue par le soleil
      'vec2 u=(p-uM.xy)/uM.zw;if(u.y>0.&&u.y<1.){vec4 m=texture2D(tM,u);if(m.b>.004){vec3 z=texture2D(tN,u).rgb;vec2 w=(z.rg-.5)*2.,l=sol.xy-p;l/=length(l)+1.;float a=1.-(u.y-.05)/.80,s=ss(-W*.32,W*.32,(uM.x+uM.z*.72)-sol.x);' +
      'float e=mix(1.-m.r*.72,m.r,.40+.60*s)*.70+.18+dot(w,l)*.55*k1.w;float fr=ss(-.09,.09,a+(m.r-.5)*.10+w.x*.03-k1.x);vec3 b=mix(om*(.58+.52*m.r),li*(.90+.13*m.r),clamp(e,0.,1.)*fr);b*=mix(.62,1.,ss(.30,.66,m.g));b=mix(b,br,ss(.34,.98,u.y)*.62+.05);' +
      'b+=gl*on*ha*exp(-ds/(r*4.5))*.24;c=mix(c,b,m.b);}}' +
      // la piste
      'float x=p.x/W,e1=k2.x+W*(.013*sin(x*5.3+.6)+.006*sin(x*13.7+2.)-.030*(x-.5))*k2.z;' +
      'if(p.y>e1-1.){float y=p.y-e1;vec3 b=neige(vec2(clamp((p.x-W*.5)/(4.1*k4.x)+.5,0.,1.),clamp(y/k4.x,0.,1.)*.96+.02),p,.92,-.02,1.*k1.w);b+=li*exp(-y/5.)*.10*(1.-k1.y*.8);b=mix(b,br,exp(-y/(26.*k2.z))*.42);b=mix(b,ne,k2.w*ss(0.,k4.x*.55,y));' +
      // la dameuse : deux phares, un faisceau, une bande damée derrière elle
      'if(dm.w>.01){vec2 g=p-dm.xy;float f=g.x*dm.z,h=(g.y-k3.z*.5)*2.7,l=k3.z*9.;float o=exp(-pow(h/(f*.24+k3.z*.7),2.))*ss(k3.z*1.2,k3.z*2.5,f)*exp(-f/l);b+=vec3(1.,.90,.66)*o*1.15*dm.w*(.55+.7*texture2D(tS,vec2((p.x-W*.5)/(4.1*k4.x)+.5,y/k4.x)).r);b+=vec3(1.,.55,.15)*exp(-length(g*vec2(1.,1.9))/(k3.z*1.8))*dm.w*(.10+.32*pow(.5+.5*sin(t*4.4),6.));}' +
      'c=mix(c,b,ss(-.8,.8,y));}' +
      'if(dm.w>.01){vec2 g=(p-dm.xy)/k3.z;g.x*=dm.z;vec2 h=vec2(g.x/5.2+.5,(g.y-.6)/2.275+1.);if(h.x>0.&&h.x<1.&&h.y>0.&&h.y<1.){vec3 m=texture2D(tD,h).rgb;c=mix(c,mix(vec3(.022,.026,.075),vec3(.13,.15,.32),m.b),m.r*dm.w);c+=vec3(1.,.80,.44)*m.g*dm.w*.85;}' +
      'float q1=length(g-vec2(.53,-1.43)),q2=length(g-vec2(1.58,-.46));c+=vec3(1.,.93,.75)*dm.w*(exp(-q1*q1*26.)+exp(-q2*q2*26.)+.24*exp(-min(q1,q2)*1.9));}' +
      'float e2=k2.y+W*(.010*sin(x*4.1+2.2)+.004*sin(x*11.+.4)+.0021*sin(x*43.+1.3)+.0012*sin(x*89.))*k2.z;' +
      // lui
      'vec2 h=(p-uV.xy)/uV.zw;if(h.x>0.&&h.x<1.&&h.y>0.&&h.y<1.){vec4 m=texture2D(tV,h);if(m.a>.004){vec3 b=m.rgb/m.a;b=pow(b,vec3(mix(.86,1.,k1.z)))*vg;vec2 l=sol.xy-p;l/=length(l)+1.;vec2 z=l*vec2(1.,uV.z/uV.w);float o=1.-texture2D(tV,h+z*.006).a*.34-texture2D(tV,h+z*.013).a*.33-texture2D(tV,h+z*.022).a*.33;b+=vl*o*on*(.30+.32*k3.x);b+=om*ss(.62,1.,h.y)*.08;b*=1.-.42*ss(34.,0.,e2-p.y);c=mix(c,b,m.a);}}' +
      // la congère de devant
      'if(p.y>e2-1.){float y=p.y-e2;vec3 b=neige(vec2(clamp(p.x/(4.1*k4.y)+.12,0.,1.),clamp(y/k4.y,0.,1.)*.9+.05),p,.46,-.02,.8*k1.w);b*=1.-.10*ss(0.,1.,y/(R.y/D*.3));b+=li*exp(-y/7.)*.12*(1.-k1.y*.8);b=mix(b,vec3(.115,.070,.215),dmix(y));b=mix(b,ne,k2.w*ss(24.,260.,y));c=mix(c,b,ss(-.8,.8,y));}' +
      'c+=(hz(gl_FragCoord.xy+fract(t)*61.)-.5)*.014;gl_FragColor=vec4(c,1);}';
    FS = FS.replace('void main(){', 'uniform float ft;float dmix(float y){return ft*(.62+.38*ss(0.,160.,y));}void main(){');

    var journee = $('.journee'), ciel = $('.ciel'), txt = $('.ciel .w'), nom = $('.nom'), parole = $('.parole'), cadran = $('.cadran'), dial = $('.cadran .w'), pied = $('footer'), menu = $('.tete');
    var cv = document.createElement('canvas'); cv.className = 'scene'; cv.setAttribute('aria-hidden', 'true');
    var pret = false, tN = -1, p = peintre(cv, FS, [['tM', base + 'montagne.webp'], ['tN', base + 'montagne_n.webp'], ['tS', base + 'neige.webp'], ['tC', base + 'ciel.webp'], ['tV', base + 'vojta-seul.webp', 1]], function () { pret = true; dameuse(); prenom(); part(); });
    if (!p) { R.classList.remove('pret'); return; }
    document.body.insertBefore(cv, document.body.firstChild);

    /* le prénom, lettre par lettre : la place du soleil est le creux de son « O » */
    var MOT = nom.textContent.trim(), CYR = /[А-Я]/.test(MOT), AV = CYR ? [.895, .97, .995, .829, .977] : [.951, .97, .815, .829, .977], CR = CYR ? [-.05, -.05, -.05, -.17] : [-.075, -.05, -.05, -.15], X = [0], larg = 0;
    AV.forEach(function (a, i) { larg = X[i] + a; X.push(larg + (CR[i] || 0)); });
    var HAUT = CYR ? 1.0 : .78, MG = .16, tw = larg + 2 * MG, th = HAUT + 2 * MG, encre = document.createElement('canvas');
    function prenom() {
      var l = Math.min(2048, Math.round(L.fs * tw * (p.lent ? 1 : Math.min(devicePixelRatio || 1, 1.5)))), k = l / tw; if (encre.width === l && encre.fait) return;
      encre.width = l; encre.height = Math.ceil(k * th); var x = encre.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, l, encre.height); x.font = '800 ' + k + 'px Unbounded'; x.textBaseline = 'alphabetic';
      var lettres = function (dx) { MOT.split('').forEach(function (c, i) { x.fillText(c, (MG + X[i]) * k + (dx || 0), (MG + HAUT - .02) * k); }); };
      x.globalCompositeOperation = 'lighter'; x.shadowColor = '#0f0'; x.shadowBlur = k * .16; x.shadowOffsetX = l * 2; x.fillStyle = '#0f0'; lettres(-l * 2);
      x.shadowColor = '#00f'; x.shadowBlur = k * .05; x.fillStyle = '#00f'; lettres(-l * 2); x.shadowColor = 'transparent'; x.shadowOffsetX = 0; x.fillStyle = '#f00'; lettres(); encre.fait = document.fonts.check('800 40px Unbounded', MOT);
      if (tN < 0) tN = p.matiere('tT', encre); else p.remplace(tN, encre);
    }
    var police = document.fonts && document.fonts.load ? document.fonts.load('800 60px Unbounded', MOT) : Promise.resolve();
    police.then(function () { encre.fait = false; if (pret) prenom(); });

    /* ---------- où se pose chaque plan ---------- */
    var PR = [0.3,0.324,0.323,0.289,0.279,0.264,0.253,0.25,0.274,0.272,0.254,0.257,0.244,0.224,0.21,0.209,0.227,0.222,0.183,0.151,0.119,0.122,0.146,0.17,0.164,0.178,0.155,0.146,0.15,0.107,0.061,0.031,0.047,0.085,0.111,0.127,0.13,0.126,0.143,0.122,0.109,0.126,0.113,0.104,0.104,0.098,0.108,0.143];
    var W, H, C, L, A, B, large, etoiles = $$('.onze circle'), ligne = $('.onze path');
    function pose(texte, h0, devant) {   /* texte : haut du bloc de texte, h0 : place du prénom, devant : la congère porte le texte */
      var o = {}; o.fs = Math.min((large ? Math.min(W * .885, 1560) : W - 30) / larg, H * (large ? .335 : .3) / .75); o.r = o.fs * .180;
      o.nx = (W - larg * o.fs) / 2; o.base = h0 + (HAUT - .02) * o.fs;                                   /* ligne de pied des lettres */
      o.mw = Math.max(W * 1.10, large ? H * 1.55 : H * .98); o.mh = o.mw * 460 / 1600; o.mx = large ? (W - o.mw) * .5 : -o.mw * .40;
      var haut = 1; PR.forEach(function (y, i) { var x = o.mx + o.mw * i / 47; if (x > o.nx && x < W - o.nx) haut = Math.min(haut, y); });
      o.my = o.base - .055 * o.fs - haut * o.mh;                                                          /* la plus haute cime touche à peine les lettres */
      o.d1 = large ? Math.min(o.my + o.mh * .84, Math.max(H * .60, Math.min(texte - 34, H * .74))) : o.my + o.mh * .70;
      o.d2 = devant ? texte - 24 : H - 30;
      var bas = o.d2 + (devant ? 40 : 30), cime = o.base + o.fs * (large ? -.04 : .10), hv = lim(bas - cime, large ? 480 : 330, large ? 604 : 640);
      o.s1 = Math.max(W * .27, (C - o.d1) * 1.04); o.s2 = Math.max(W * .27, (C - o.d2) * 1.04); o.vh = hv; o.vw = hv * 584 / 993; o.vy = Math.max(cime, bas - hv); o.vx = (large ? W * .705 : W * .53) - o.vw * .47; return o;
    }
    function dameuse() {   /* cabine, chenille, lame et fraise : rouge = silhouette, vert = lumières, bleu = reflets */
      var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 192; c.height = 84; x.fillStyle = '#000'; x.fillRect(0, 0, 192, 84); x.scale(.75, .75); x.lineJoin = 'round'; x.lineCap = 'round';
      var poly = function (l, f) { x.fillStyle = f; x.beginPath(); l.forEach(function (q, i) { x[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); x.closePath(); x.fill(); }, trait = function (l, e, f) { x.strokeStyle = f; x.lineWidth = e; x.beginPath(); l.forEach(function (q, i) { x[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); x.stroke(); };
      trait([[58, 92], [186, 92]], 30, '#f00'); trait([[60, 80], [186, 80]], 3, '#f0f'); for (var i = 0; i < 6; i++) { x.fillStyle = '#f05'; x.beginPath(); x.arc(64 + i * 24, 93, 7, 0, 7); x.fill(); }
      poly([[50, 76], [52, 54], [94, 50], [100, 15], [150, 13], [172, 48], [202, 56], [204, 76]], '#f00'); trait([[54, 55], [94, 51]], 3, '#f0f'); trait([[101, 15], [150, 13]], 4, '#f0f'); trait([[174, 49], [201, 56]], 3, '#f0f');
      poly([[108, 23], [122, 22], [122, 47], [106, 47]], '#f60'); poly([[127, 22], [145, 21], [162, 46], [127, 47]], '#f80');
      trait([[196, 88], [222, 84]], 6, '#f00'); poly([[216, 58], [226, 56], [232, 72], [230, 96], [238, 108], [222, 108], [218, 90]], '#f00'); trait([[226, 58], [231, 72], [229, 95]], 2.5, '#f0f');
      trait([[50, 80], [26, 86]], 6, '#f00'); poly([[10, 86], [34, 82], [38, 104], [6, 108]], '#f00'); [[154, 12], [206, 60]].forEach(function (q) { x.fillStyle = '#ff0'; x.beginPath(); x.arc(q[0], q[1], 5, 0, 7); x.fill(); });
      p.matiere('tD', c);
    }
    function mesure() {
      W = innerWidth; H = ciel.clientHeight; C = Math.max(H, cv.clientHeight); large = W / H > 1.02 && W > 760;
      var t = txt.firstElementChild ? $('.role').getBoundingClientRect().top - ciel.getBoundingClientRect().top - decal : H * .7, hm = menu.offsetHeight;
      A = pose(t, hm + (large ? 14 : 6), !large); var rd = dial.getBoundingClientRect(), rc = $('.colle', cadran).getBoundingClientRect(); B = pose(rd.top - rc.top, hm + (large ? 14 : 48), !large);
      /* l'arc du cadran */
      B.cx = W / 2; B.rx = large ? W * .415 : W * .5 - 34; var cret = function (x) { return B.my + B.mh * PR[Math.round(lim((x - B.mx) / B.mw, 0, 1) * 47)]; }; B.cy = Math.min(cret(B.cx - B.rx), cret(B.cx + B.rx), cret(B.cx - B.rx * .97), cret(B.cx + B.rx * .97)) - (large ? 30 : 22); B.ry = B.cy - (large ? 78 : 78);
      F = pose(Math.max(H * .34, H - (pied.getBoundingClientRect().bottom - $('.h', pied).getBoundingClientRect().top)), large ? 34 : 24, true);
      var r0 = parole.parentNode.getBoundingClientRect().top, r1 = gros.getBoundingClientRect(), r2 = suite.getBoundingClientRect(); MP = [r1.left - 14, r1.top - r0 - 6, Math.max(r1.width, r2.width) + 28, r2.bottom - r1.top + 40];
      L = A; p.taille(W, C); if (pret) prenom(); arc(); slalom();
    }
    var F, MP = [0, 0, 1, 1], decal = 0;

    /* onze étoiles, onze ans : une trace de slalom dans le ciel, debout à droite ou couchée sous le texte */
    var N11 = [[.93, .04], [.62, .11], [.85, .21], [.51, .30], [.77, .40], [.39, .48], [.67, .59], [.25, .67], [.54, .77], [.12, .86], [.40, .97]], onze = $('.onze');
    function slalom() {
      var w = onze.clientWidth, h = onze.clientHeight, d = '', l = N11.map(function (q) { return large ? [q[0] * w, q[1] * h] : [q[1] * w, (1 - q[0]) * h]; }); onze.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      l.forEach(function (q, i) {
        etoiles[i].setAttribute('cx', q[0]); etoiles[i].setAttribute('cy', q[1]); if (!i) { d = 'M' + q; return; }
        var o = l[i - 1], k = large ? 0 : 1, e = (q[k] > o[k] ? -1 : 1) * (large ? w : h) * .15, v = large ? h * .035 : w * .03;
        d += 'C' + (large ? [o[0] + e, o[1] + v, q[0] - e, q[1] - v] : [o[0] + v, o[1] + e, q[0] - v, q[1] - e]).concat(q).map(function (z) { return z.toFixed(1); });
      });
      ligne.setAttribute('d', d);
    }

    /* ---------- le cadran ---------- */
    var chif = [], hd = 10, hc = 14, tenu = false, joue = 0, touche = false, svg = $('.arc', cadran), poig = $('.poignee', cadran), rg = $('input[type=range]', cadran), qst = $('.rdv', cadran), lien = $('.btn', cadran), mode = lien.href;
    function pt(h) { var a = Math.PI * (1 - (h - 10) / 7); return [B.cx + Math.cos(a) * B.rx, B.cy - Math.sin(a) * B.ry]; }
    function dit(h) { h = Math.round(h * 2) / 2; return Math.floor(h) + ':' + (h % 1 ? '30' : '00'); }
    function arc() {
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); var d = '', g = ''; for (var i = 0; i <= 56; i++) { var q = pt(10 + i / 8); d += (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }
      for (i = 10; i <= 17; i++) { q = pt(i); var n = [q[0] - B.cx, (q[1] - B.cy) * B.rx / B.ry], m = Math.hypot(n[0], n[1]), e = large ? 30 : 23; var bas = (q[1] - 78) / B.ry > .42 ? ' class="bas"' : ''; g += '<circle' + bas + ' cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3.5"/><text' + bas + ' x="' + lim(q[0] + n[0] / m * e, 12, W - 12).toFixed(1) + '" y="' + (q[1] + n[1] / m * e + 5).toFixed(1) + '">' + i + '</text>'; }
      svg.innerHTML = '<path d="' + d + '"/>' + g; chif = $$('text', svg);
    }
    function ecrit() {
      var s = dit(hc); if (qst.dataset.s === s) return; qst.dataset.s = s; $('b', qst).textContent = s; if ($('i', qst)) $('i', qst).textContent = /^1[234]/.test(s) ? 've' : 'v'; $('b', poig).textContent = s; rg.value = Math.round(hc * 2) / 2; rg.setAttribute('aria-valuetext', s);
      var parts = mode.split('?text='), m = decodeURIComponent(parts[1]).split('\n'); if (touche) m.splice(1, 0, cadran.dataset.heure + ': ' + s); lien.href = touche ? parts[0] + '?text=' + encodeURIComponent(m.join('\n')) : mode;
      var j = heure(hc)[6], c = [251, 245, 250].map(function (v, i) { return Math.round(mix(v, j[i] * 255, .42)); }); R.style.setProperty('--neige', 'rgb(' + c + ')');
    }
    function vise(e) { var r = $('.colle', cadran).getBoundingClientRect(), x = lim((B.cx - (e.clientX - r.left)) / B.rx, -1, 1); hc = lim(10 + 7 * Math.acos(x) / Math.PI, 10, 17); touche = true; ecrit(); }
    var zone = $('.zone', cadran);
    zone.addEventListener('pointerdown', function (e) { tenu = true; joue = -1; cadran.classList.add('tenu'); cadran.classList.remove('dit'); try { zone.setPointerCapture(e.pointerId); } catch (x) {} vise(e); lance(); });
    zone.addEventListener('pointermove', function (e) { if (tenu) vise(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { zone.addEventListener(n, function () { if (!tenu) return; tenu = false; hc = Math.round(hc * 2) / 2; cadran.classList.remove('tenu'); cadran.classList.add('dit', 'touche'); ecrit(); }); });
    rg.addEventListener('input', function () { hc = +rg.value; touche = true; joue = -1; ecrit(); cadran.classList.add('dit', 'touche'); lance(); });

    /* ---------- les mots de la nuit ---------- */
    var gros = $('big', parole), mots; gros.innerHTML = gros.textContent.trim().split(/\s+/).map(function (m) { return '<span>' + m + '</span>'; }).join(' '); mots = $$('span', gros); var suite = $('.suite', parole);

    /* ---------- l'horloge ---------- */
    var vu1 = false, t0 = 0, T0 = 0, lourd = 0, ps = 0, marche = false, der = 0, vus = new Set();
    function part() { mesure(); if (!t0) { t0 = performance.now(); der = t0; } lance(); }
    function bez(t) { return t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3); }
    function va(o, z, k, x, y) { return [W / 2 + (o[0] - W / 2) * (1 + z * k) + (x || 0), H * .40 + (o[1] - H * .40) * (1 + z * k) + (y || 0), o[2] * (1 + z * k), o[3] * (1 + z * k)]; }
    /* l'ouverture s'arrête en plein jour (ordre de Loïc, 22/12) ; le soir ne passe qu'au défilement */
    var JOUR = 15.6, ARRET = .874;
    function boucle(now) {
      if (!vus.size || document.hidden || !pret) { marche = false; return; } requestAnimationFrame(boucle);
      if (p.lent && now - der < 160) return; var dt = Math.min(.17, (now - der) / 1000); der = now;
      T0 += Math.min(p.lent ? .17 : .05, dt); lourd = lim(lourd + (dt > .026 ? 1 : -1), 0, 40); if (lourd > 32) { lourd = 0; p.allege(); } var t = T0, am = 1 - Math.pow(.05, dt * 1.6); mx += (tx - mx) * am; my += (ty - my) * am;
      var rj = journee.getBoundingClientRect(), rc = cadran.getBoundingClientRect(), rp = pied.getBoundingClientRect(), nuit = rj.bottom > 0, o, h, s, nd, tilt = 0, zoom = 0, nomV = 1, dam = [0, 0, 1, 0], blanc = 0, foot = 0, q;
      if (nuit) {
        /* —— l'ouverture, puis la nuit qui passe —— */
        var c = lim(-rj.top / Math.max(1, rj.height - H), 0, 1); ps += (c - ps) * (Math.abs(c - ps) > .5 ? 1 : 1 - Math.pow(.02, dt * 2.2)); if (Math.abs(c - ps) < .0002) ps = c; q = ps < .218 ? ps * 1.3761 : ps < .413 ? .30 + (ps - .218) * 1.0256 : ps < .631 ? .50 + (ps - .413) * .7110 : .655 + (ps - .631) * .9350;
        o = A; var ou = lim(t / 3.3, 0, 1), eo = 1 - Math.pow(1 - ou, 2.1), leve = 1 - Math.pow(1 - lim((t - .25) / 1.55, 0, 1), 3.2);
        h = 10.6 + (JOUR - 10.6) * mix(ou * ou * (3 - 2 * ou), eo, .55); zoom = .11 * Math.pow(1 - lim(t / 3.6, 0, 1), 3); nd = (1 - leve) * (o.fs * 1.25);
        if (q > .012) { var e = [[.012, JOUR], [.075, 16.9], [.15, 18.3], [.22, 19.1], [.33, 21], [.655, 28.6], [.765, 30], [.87, 31], [1, 32]], i = 0; while (i < e.length - 2 && q > e[i + 1][0]) i++; h = Math.min(h, JOUR) + (mix(e[i][1], e[i + 1][1], lim((q - e[i][0]) / (e[i + 1][0] - e[i][0]), 0, 1)) - JOUR); }
        tilt = pas(.10, .36, q) * (1 - (large ? 1 : 1 - lim((H - 46 - o.d2) / (H * .46), 0, .7)) * pas(.655, .88, q));
        var couche = pas(.03, .30, q); nd += couche * (o.fs * 1.05 + o.mh * .34); nomV = 1 - pas(.285, .32, q);
        /* le soleil : de la droite du ciel jusqu'au creux du O */
        var dock = [o.nx + (X[1] + .485) * o.fs, o.base - .375 * o.fs + nd], a = bez((t - .1) / 2.9) * mix(ARRET, 1, pas(.012, .09, q)), de = [W * (large ? .90 : .92), large ? H * .30 : o.base - o.fs * .35], cs = [W * .62, 2 * (menu.offsetHeight + o.fs * .165 + 8) - .5 * (de[1] + dock[1] - nd)];
        s = [(1 - a) * (1 - a) * de[0] + 2 * a * (1 - a) * cs[0] + a * a * dock[0], (1 - a) * (1 - a) * de[1] + 2 * a * (1 - a) * cs[1] + a * a * dock[1]];
        if (q > .66) { var au = pas(.72, .95, q); s = [W * (.16 + .06 * au), mix(o.my + o.mh * .75, H * .16, au)]; } else if (q > .34) s = [W * .30, -H * .2];
        var dam_x, der2 = lim((q - .27) / .47, 0, 1); dam = [mix(-.06, large ? 1.04 : .50, der2) * W, 0, 1, pas(.27, .33, q) * (1 - pas(.70, .76, q)) * (large ? 1 : 1 - pas(.30, .46, dam_x = mix(-.06, .50, der2)))];
        blanc = .55 * pas(.92, 1, q);
        /* les textes */
        var f = 1 - pas(.02, .085, q); txt.style.opacity = f.toFixed(3); decal = -(1 - f) * 46; txt.style.transform = 'translate3d(0,' + decal.toFixed(1) + 'px,0)'; txt.style.visibility = f < .02 ? 'hidden' : '';
        var fin = 1 - pas(.645, .70, q), av = lim((q - .305) / .19, 0, 1) * (mots.length + 5); parole.style.visibility = q > .29 && fin > .01 ? 'visible' : 'hidden'; parole.style.opacity = fin.toFixed(3); parole.style.transform = 'translate3d(0,' + ((1 - fin) * -30 + (1 - pas(.29, .5, q)) * 26).toFixed(1) + 'px,0)';
        mots.forEach(function (m, k) { var w = lim((av - k) / 5, 0, 1); m.style.opacity = (.0 + w).toFixed(3); }); suite.style.opacity = pas(.425, .48, q).toFixed(3);
        var n11 = lim((q - .33) / .20, 0, 1) * 12; etoiles.forEach(function (m, k) { var w = lim(n11 - k, 0, 1); m.style.opacity = (w * fin).toFixed(3); m.style.transform = 'scale(' + (w < 1 ? .4 + w * .6 : 1 + .14 * Math.sin(t * 1.7 + k * 1.3)).toFixed(3) + ')'; }); ligne.style.strokeDashoffset = (1 - lim(n11 / 11, 0, 1)).toFixed(4); ligne.style.opacity = (.55 * fin).toFixed(3);
      } else {
        /* —— le cadran, puis le soir du pied de page —— */
        var ff = lim((innerHeight - rp.top) / Math.max(1, Math.min(rp.height, H)), 0, 1), k = pas(.05, 1, ff); o = {}; for (var z in B) o[z] = typeof F[z] === 'number' ? mix(B[z], F[z], pas(.1, .9, ff)) : B[z];
        if (!joue && !touche && rc.top < H * .45) joue = now;
        if (joue > 0) { var j = lim((now - joue) / 1900, 0, 1); hc = 10 + 4 * (1 - Math.pow(1 - j, 2.4)); if (j >= 1) { hc = 14; joue = -1; } ecrit(); }
        hd += (hc - hd) * (1 - Math.pow(.02, dt * 2.6)); h = mix(hd, 18.02, k); foot = pas(.25, .85, ff);
        var lv = bez((ff - .22) / .7); nd = (1 - lv) * (o.fs * 1.05 + o.mh * .34); nomV = ff > .12 ? 1 : 0;
        var P = pt(hd), dk = [o.nx + (X[1] + .485) * o.fs, o.base - .375 * o.fs + nd], g = pas(.05, .80, ff); s = [mix(P[0], dk[0], g), mix(P[1], dk[1], g) - Math.sin(g * Math.PI) * H * .05];
        chif.forEach(function (c, i) { c.style.opacity = pas(.35, .75, Math.abs(i + 10 - hd)); }); poig.style.transform = 'translate3d(' + P[0].toFixed(1) + 'px,' + (P[1] - Math.max(0, rc.top)).toFixed(1) + 'px,0)'; poig.style.setProperty('--dx', (lim(P[0], 58, W - 58) - P[0]).toFixed(1) + 'px'); var co = $('.colle', cadran), ex = 1 - pas(.02, .20, ff); co.style.setProperty('--a', ex.toFixed(3)); co.style.setProperty('--o', (1 - pas(.36, .58, ff)).toFixed(3)); svg.style.transform = 'translate3d(0,' + Math.max(0, rc.top) * -1 + 'px,0)';
      }
      var E = heure(h), v = E[11], r = o.fs * (nuit ? (q > .5 ? .18 : mix(.165, .232, pas(.78, 1, a))) : mix(large ? .112 : .189, .232, foot)), TH = H * tilt, T = [o.nx - MG * o.fs, o.base - (HAUT - .02 + MG) * o.fs + nd, tw * o.fs, th * o.fs], respire = p.lent ? 1 : 1 + .025 * Math.sin(t * 1.3);
      var hz = o.my + o.mh * .30 + TH * (large ? .22 : .38), zp = large ? 1 : .22, m = va([o.mx, o.my, o.mw, o.mh], zoom, .55, -mx * 9, TH * (large ? .24 : .40) - my * 4), n = va(T, zoom, .4, -mx * 5, -my * 3), V = va([o.vx, o.vy, o.vw, o.vh], zoom, 1.5 * zp, -mx * 20, TH * (large ? .26 : .50) - my * 6 + (nuit ? 0 : o.vh * 1.06 * pas(.04, .62, rc.top / H)));
      if (nuit || foot > .5) { s[0] += -mx * 5; s[1] += -my * 3; }
      var d1 = o.d1 + TH * (large ? .20 : .34) + zoom * H * .3 * zp, d2 = o.d2 + TH * (large ? .30 : .46) + zoom * H * .6 * zp, gt = lisse.matches ? 13 : Math.max(14, W * .0125); if (dam[3]) { var X1 = dam[0] / W; dam[1] = d1 + W * (.013 * Math.sin(X1 * 5.3 + .6) + .006 * Math.sin(X1 * 13.7 + 2) - .03 * (X1 - .5)) * (large ? 1 : 1.7) + gt * 1.5 + (large ? W * .012 : H * .115); }
      p.f('t', t % 1000); p.f('uM', m); p.f('uT', n); p.f('uV', V); var cw = Math.max(W, hz * 2.5); p.f('uC', [(W - cw) * .30 - mx * 3, -4, cw, hz]);
      p.f('sol', [s[0], s[1], r * respire, v[4]]); p.f('k1', [v[0], v[1], v[2], v[3]]); p.f('k2', [d1, d2, large ? 1 : 1.7, blanc]); p.f('k3', [h < 25 ? pas(16.2, 18, h) : 1 - pas(30.1, 31.2, h), nomV * (!nuit || nd < o.fs * 1.24 || couche > 0 ? 1 : 0), gt, h > 18.2 && h < 30.8 ? 0 : 1]); p.f('k4', [o.s1, o.s2, nuit && q < .03 ? .75 * Math.exp(-Math.pow((t - 2.75) / .42, 2)) : 0, 0]); p.f('dm', dam); p.f('ft', foot); p.f('uP', MP);
      ['s0', 's1', 's2', 'cl', 'gl', 'li', 'om', 'br', 'nh', 'nb'].forEach(function (nm, i) { p.f(nm, E[i + 1]); }); p.f('vg', E[12]); p.f('vl', E[13]); p.f('ne', [251 / 255, 245 / 255, 250 / 255]); p.peint(); if (!vu1) { vu1 = true; requestAnimationFrame(function () { R.classList.add('jour'); }); }
    }
    function lance() { if (!marche && pret) { marche = true; requestAnimationFrame(boucle); } }
    var oeil = new IntersectionObserver(function (l) { l.forEach(function (e) { e.isIntersecting ? vus.add(e.target) : vus.delete(e.target); }); if (!marche) p.neuf(); lance(); }, { rootMargin: '260px 0px' }); [journee, cadran, pied].forEach(function (e) { oeil.observe(e); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) lance(); });
    var lw = 0; addEventListener('resize', function () { if (innerWidth === lw && lisse.matches && Math.abs(ciel.clientHeight - H) < 2) return; lw = innerWidth; mesure(); }); mesure(); lw = innerWidth;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(mesure);
    window.__scene = { heure: function (h) { hc = h; touche = true; ecrit(); lance(); } };
  }

  /* ================= une photo, une heure =================
     data-jour = « matin » (le soleil se lève sur la crête), « aprem » (l'ombre monte sur la piste), « soir » (l'heure suit le défilement) */
  function photo(el) {
    var FS = 'uniform sampler2D tP;uniform vec4 uP,sol;uniform vec3 s0,s1,s2,gl,li,om;uniform vec4 k1,k2,k3;' +
      'float lu(vec2 q){return dot(texture2D(tP,q).rgb,vec3(.30,.59,.11));}' +
      'void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/D,q=(p-uP.xy)/uP.zw;vec3 a=texture2D(tP,q).rgb;float l=min(1.,dot(a,vec3(.30,.59,.11))*(1.+k2.z));' +
      'vec2 e=vec2(2.6)/uP.zw,n=vec2(lu(q-vec2(e.x,0.))-lu(q+vec2(e.x,0.)),lu(q-vec2(0.,e.y))-lu(q+vec2(0.,e.y))),d=sol.xy-p;float ds=length(d);d/=ds+1.;' +
      'float r=dot(n,d)*k1.w,al=1.-p.y/(R.y/D)+(p.x/(R.x/D)-.5)*k1.z,f=ss(-k3.z,k3.z,(al-.5)*k3.y+.5+(l-.55)*k3.x+r*.5-k1.x);' +
      'vec3 o=om*(.30+.86*l)*(1.+r*.8),j=li*(.16+.92*l)*(1.+r*1.3),g=mix(o,j,f);g=mix(g,a*(1.+r*.5)*mix(vec3(1.),li,k2.y)*1.03,(1.-k1.y)*f);g+=vec3(1.,.42,.30)*f*(1.-f)*.55*l*k1.y;if(k3.w>.001)g=a*mix(vec3(1.),mix(om/max(om.r,max(om.g,om.b))*.94,li/max(li.r,.01)*1.02,f),k3.w);' +
      'float v=clamp(q.y/max(k2.x,.001),0.,1.),m=ss(k2.x+.035,k2.x-.045,q.y)*step(.01,k2.x);vec3 c=v<.55?mix(s0,s1,v/.55):mix(s1,s2,(v-.55)/.45);c=mix(a,c*(.62+.52*l),clamp(k1.y*1.15,0.,1.));' +
      'c=mix(g,c,m);c+=gl*sol.w*(exp(-ds/(sol.z*7.))*.42+exp(-ds*ds/(sol.z*sol.z*1.6))*.75)*mix(.30,1.,m);' +
      'c+=(hz(gl_FragCoord.xy+fract(t)*61.)-.5)*.014;gl_FragColor=vec4(c,1);}';
    var im = $('img', el), mode = el.dataset.jour, hor = +el.dataset.horizon, cv = document.createElement('canvas'), pret = false, vu = false, marche = false, der = 0, T = 0, hs = 0, W, H, X = 0; cv.className = 'lumiere'; cv.setAttribute('aria-hidden', 'true');
    var p = peintre(cv, FS, [['tP', im.currentSrc || im.src]], function () { pret = true; taille(); im.after(cv); requestAnimationFrame(function () { requestAnimationFrame(function () { cv.classList.add('la-lumiere'); }); }); lance(); }); if (!p) return;
    function taille() { W = im.clientWidth; H = im.clientHeight; p.taille(W, H); }
    function boucle(now) {
      if (!vu || document.hidden) { marche = false; return; } requestAnimationFrame(boucle); if (p.lent && now - der < 160) return;
      var dt = Math.min(p.lent ? .17 : .05, (now - der) / 1000); der = now; T += dt; X += (tx - X) * (1 - Math.pow(.04, dt * 1.6));
      var o = lim(T / 2.6, 0, 1), e = 1 - Math.pow(1 - o, 2.4), h, f, w, s, ri = p.lent ? 0 : Math.sin(T * .5) * .012;
      if (mode === 'matin') { h = 29.3 + 2.15 * e; f = mix(1.25, -.35, e); w = mix(1, .30, pas(.35, 1, e)); s = [W * (.66 + .10 * e + X * .05 + ri), H * mix(.34, .10, e)]; }
      else if (mode === 'aprem') { var ba = el.getBoundingClientRect(), ca = lim(-(ba.top - 80) / (ba.height * .8), 0, 1); hs += (ca - hs) * (1 - Math.pow(.02, dt * 2)); if (Math.abs(ca - hs) < .001) hs = ca; h = 12.4 + 3.9 * e + 1.35 * hs; f = mix(-.4, .36, e) + .26 * hs + X * .03 + ri; w = (.62 + .25 * hs) * pas(.1, .9, e); s = [W * (.80 - .62 * e + X * .06), H * mix(-.10, .10, e)]; }
      else { var b = el.getBoundingClientRect(), c = lim((innerHeight * .75 - b.top) / (b.height * .95), 0, 1); hs += (c - hs) * (1 - Math.pow(.02, dt * 2)); if (Math.abs(c - hs) < .001) hs = c; h = 13.5 + 4.3 * hs; f = mix(-.4, .34, hs); w = pas(.02, .50, hs); s = [W * (.16 + .20 * hs + X * .02), H * mix(.08, .40, hs)]; }
      var E = heure(h), k = Math.max(W / im.naturalWidth, H / im.naturalHeight), pw = im.naturalWidth * k, ph = im.naturalHeight * k, pos = getComputedStyle(im).objectPosition.split(' ').map(function (v) { return parseFloat(v) / 100; });
      p.f('t', T % 1000); p.f('uP', [(W - pw) * pos[0], (H - ph) * pos[1], pw, ph]); p.f('sol', [s[0], s[1], Math.max(26, W * .032), mode === 'matin' ? pas(.15, .8, e) * .8 : mode === 'aprem' ? .35 * e : .75 * (.35 + .65 * hs)]);
      p.f('k1', [f, w, mode === 'aprem' ? -.34 : 0, mode === 'aprem' ? .10 : .7]); p.f('k3', mode === 'aprem' ? [.70, .55, .26, .001 + (.36 + .22 * hs) * pas(.1, .9, e)] : [.20, 1, .13, 0]); p.f('k2', [hor, mode === 'aprem' ? .30 : .62, mode === 'soir' ? .42 : 0, 0]); ['s0', 's1', 's2'].forEach(function (n, i) { p.f(n, E[i + 1]); }); p.f('gl', E[5]); p.f('li', E[6]); p.f('om', E[7]); p.peint();
    }
    function lance() { if (!marche && pret && vu) { marche = true; der = performance.now(); requestAnimationFrame(boucle); } }
    new IntersectionObserver(function (l) { vu = l[0].isIntersecting; lance(); }).observe(el); document.addEventListener('visibilitychange', lance); addEventListener('resize', function () { if (pret) taille(); });
  }
})();
