/* GUX Hanukkah 5787. A small, dependency-free, projected product scene.
 * All geometry shares a fixed orthographic camera. The SVG is transparent so
 * the page owns the room, brand mark and interface. Units are SVG pixels.
 */
(function (scope) {
  'use strict';
  var W = 1200, H = 620;
  var YAW = -0.174533, PITCH = 0.25;
  var CY = Math.cos(YAW), SY = Math.sin(YAW);
  var CP = Math.cos(PITCH), SP = Math.sin(PITCH);
  var ORIGIN = { x: 600, y: 445 };
  var POSITIONS = [-402, -302, -202, -102, 0, 102, 202, 302, 402];
  var REGULAR = [0, 1, 2, 3, 5, 6, 7, 8];
  var serial = 0;
  function bounded(n, a, b, fallback) {
    n = Number(n); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : fallback;
  }
  function n(v) { return Number(v.toFixed(2)); }
  // One run of molten wax: a strip from (x,y) down `len` that swells into a
  // heavy bead, with a wet highlight so it reads as liquid, not paint.
  function waxDrip(x, y, len, w, fill, edge, gloss) {
    var b=w*1.42, e=y+len-b;
    var d='M'+n(x-w)+','+n(y)+' C'+n(x-w*.62)+','+n(y+len*.38)+' '+n(x-b)+','+n(e-w*1.9)+' '+n(x-b)+','+n(e)+
      ' A'+n(b)+','+n(b*1.08)+' 0 0 0 '+n(x+b)+','+n(e)+
      ' C'+n(x+b)+','+n(e-w*1.9)+' '+n(x+w*.62)+','+n(y+len*.38)+' '+n(x+w)+','+n(y)+
      ' A'+n(w)+','+n(w*.85)+' 0 0 0 '+n(x-w)+','+n(y)+'Z';
    return '<path d="'+d+'" fill="'+fill+'" stroke="'+edge+'" stroke-width=".3" stroke-opacity=".45"/>'+
      (len>7?'<path d="M'+n(x-w*.3)+','+n(y+1.6)+' L'+n(x-w*.36)+','+n(e-b*.9)+'" stroke="#fffef6" stroke-width="'+n(w*.36)+'" stroke-linecap="round" opacity="'+n(gloss*.8)+'"/>':'')+
      '<ellipse cx="'+n(x-b*.34)+'" cy="'+n(e-b*.12)+'" rx="'+n(b*.3)+'" ry="'+n(b*.38)+'" fill="#ffffff" opacity="'+gloss+'"/>';
  }
  // Old wax from earlier nights (Liad, 2026-12-05): cooled, matte, with body. Wide where it
  // left the rim, a slight wobble, a heavier bead, shaded round, a small shadow under it.
  function crustDrip(x, y, len, w, fill, shade, wob) {
    var b=w*1.22, e=y+len-b;
    var d='M'+n(x-w*1.45)+','+n(y)+' C'+n(x-w*.7+wob)+','+n(y+len*.32)+' '+n(x-b+wob*.5)+','+n(e-len*.22)+' '+n(x-b)+','+n(e)+
      ' A'+n(b)+','+n(b*1.12)+' 0 0 0 '+n(x+b)+','+n(e)+
      ' C'+n(x+b+wob*.4)+','+n(e-len*.3)+' '+n(x+w*.55+wob)+','+n(y+len*.36)+' '+n(x+w*1.45)+','+n(y)+'Z';
    return '<path d="'+d+'" transform="translate(.55 .7)" fill="#120c08" opacity=".38"/>'+
      '<path d="'+d+'" fill="'+fill+'"/><path d="'+d+'" fill="'+shade+'"/>';
  }
  // Colour helpers for the muted candle box (Liad, 2026-12-04).
  function hx(c){ c=c.replace('#',''); return [0,2,4].map(function(i){ return parseInt(c.substr(i,2),16); }); }
  function mix(a,b,t){ var A=hx(a),B=hx(b); return '#'+A.map(function(v,i){ var x=Math.round(v+(B[i]-v)*t); return (x<16?'0':'')+x.toString(16); }).join(''); }
  // A real box of Hanukkah candles, muted to sit with the gold: blue, rose, honey, orange, ivory.
  // Index = position on the bar (4 is the shamash). Lean in degrees, thickness and height vary per candle.
  var TONES=['#9fb2c6','#cfa29c','#dcbd82','#e0a27a','#efe6d4','#a7bacd','#e8dcc4','#cc9aa2','#d8b071'];
  var LEAN=[-1.6,1.1,-.6,1.8,0,-1.2,.7,-1.9,1.3];
  var THICK=[.94,1.05,.98,1.08,1,.96,1.03,.92,1.01];
  var TALL=[6,-9,4,-5,0,10,-7,3,-3];
  // No two candles melt alike: own speed, own stub, own moment to go out, one side lower.
  var RATE=[1.18,.86,1.05,.92,.8,1.24,.97,1.1,.88];
  var STUB=[28,38,31,24,40,35,26,33,30];
  // When each stub starts to go, as a share of the last hour. Each takes 18 minutes to burn away,
  // so the first is out 18 minutes in and the shamash, last, 24 minutes before the next lighting.
  var BOFF=[.07,.25,.0,.18,.3,.1,.22,.03,.15];
  var SLANT=[1,-1,1,1,-1,-1,1,-1,1];
  // Each candle drips in its own way (Liad, 2026-12-05): some run all over, some stay clean,
  // some send one heavy gutter down the low side. runs: [x on the top edge, length, width, starts at melt];
  // pool: how far the puddle spreads; spills: over the cup rim [x, starts at melt, reach, width]; tilt: how lopsided.
  var WAX=[
    {runs:[[-.85,30,1.1,0],[-.4,18,1.3,.12],[.3,10,1,.35],[-.65,40,1.5,.5],[.75,14,.9,.62]],pool:.9,spills:[[-.6,.45,1.6,1.5],[-.2,.7,1.1,1.2]],tilt:1},
    {runs:[[.7,46,2.1,0],[.2,8,.9,.4]],pool:.7,spills:[[.55,.5,1.9,2]],tilt:.55},
    {runs:[[-.3,9,1,0],[.5,10,.9,.55]],pool:.45,spills:[],tilt:1.05},
    {runs:[[-.6,16,1.2,0],[.45,24,1.4,.2],[-.1,12,1,.45]],pool:.8,spills:[[-.75,.6,1.4,1.4]],tilt:.8},
    {runs:[[.55,22,1.3,0],[-.5,14,1.1,.25],[.85,34,1.4,.5]],pool:.6,spills:[[.6,.7,1.2,1.3]],tilt:.6},
    {runs:[[.8,26,1.1,0],[.3,40,1.5,.12],[-.55,16,1,.35],[.62,50,1.8,.55]],pool:1.05,spills:[[.4,.42,1.8,1.7],[.85,.55,1.4,1.4],[-.3,.75,1,1.1]],tilt:1.1},
    {runs:[[.15,7,.9,0]],pool:.4,spills:[],tilt:.4},
    {runs:[[.35,40,1.8,0],[.8,12,1,.3],[-.6,9,.9,.6]],pool:.75,spills:[[.3,.55,1.7,1.8]],tilt:1.1},
    {runs:[[-.7,20,1.2,0],[.2,14,1,.18],[-.3,30,1.4,.4]],pool:.85,spills:[[-.5,.5,1.5,1.5],[.6,.8,1,1.1]],tilt:.9}
  ];
  function p(x, y, z) {
    return { x: ORIGIN.x + x * CY + z * SY,
      y: ORIGIN.y - y * CP + (-x * SY + z * CY) * SP };
  }
  function pt(a) { return n(a.x) + ',' + n(a.y); }
  function path(a, close) {
    return a.map(function (v, i) { return (i ? 'L' : 'M') + pt(v); }).join(' ') + (close ? 'Z' : '');
  }
  function outline(width, depth, radius, height) {
    var points = [], hw = width / 2, hd = depth / 2;
    [[hw-radius,-hd+radius,-90],[hw-radius,hd-radius,0],
     [-hw+radius,hd-radius,90],[-hw+radius,-hd+radius,180]].forEach(function (c) {
      for (var i=0;i<=16;i++) {
        var a=(c[2]+90*i/16)*Math.PI/180;
        points.push(p(c[0]+radius*Math.cos(a),height,c[1]+radius*Math.sin(a)));
      }
    });
    return points;
  }
  function visibleOutline(width, depth, radius, height) {
    var q=[], hw=width/2,hd=depth/2;
    for(var i=0;i<=4;i++){
      var a=(-10+10*i/4)*Math.PI/180;
      q.push(p(hw-radius+radius*Math.cos(a),height,-hd+radius+radius*Math.sin(a)));
    }
    for(var j=0;j<=20;j++){
      var b=(90*j/20)*Math.PI/180;
      q.push(p(hw-radius+radius*Math.cos(b),height,hd-radius+radius*Math.sin(b)));
    }
    for(var k=0;k<=18;k++){
      var c=(90+80*k/18)*Math.PI/180;
      q.push(p(-hw+radius+radius*Math.cos(c),height,hd-radius+radius*Math.sin(c)));
    }
    return q;
  }
  function cylinder(cx, top, bottom, r, ry, fill) {
    // The lower rim is the FRONT HALF of an ellipse, never a concave cutout.
    return '<path d="M'+n(cx-r)+','+n(top)+' L'+n(cx-r)+','+n(bottom)+
      ' A'+n(r)+','+n(ry)+' 0 0 0 '+n(cx+r)+','+n(bottom)+
      ' L'+n(cx+r)+','+n(top)+'Z" fill="'+fill+'"/>';
  }
  function gradient(id, stops, extra) {
    return '<linearGradient id="'+id+'" '+(extra||'x1="0" y1="0" x2="1" y2="0"')+'>'+stops.map(function(s){
      return '<stop offset="'+s[0]+'" stop-color="'+s[1]+'"'+(s[2]===undefined?'':' stop-opacity="'+s[2]+'"')+'/>';
    }).join('')+'</linearGradient>';
  }

  function render(options) {
    options=options||{};
    var night=Math.round(bounded(options.night,0,8,4));
    var burning=Math.round(bounded(options.burning,0,night,night));
    var progress=bounded(options.progress,0,1,0);
    var burnout=bounded(options.burnout,0,1,0);
    var flameClock=typeof options.t==='number'&&isFinite(options.t)?options.t%600:0;
    var light=options.theme==='light';
    var shamashLit=options.shamashLit===undefined?night>0:!!options.shamashLit;
    // Colours a visitor chose for the next lighting (Liad, 2026-12-06): nine hex tones by position, 4 is the shamash.
    var tones=Array.isArray(options.tones)&&options.tones.length===9&&options.tones.every(function(t){return /^#[0-9a-f]{6}$/i.test(t);})?options.tones:TONES;
    var uid='hscene'+(++serial)+'-';
    function id(s){return uid+s;}
    function url(s){return 'url(#'+id(s)+')';}
    var colors=light?{
      sideHi:'#e4d5c1',sideMid:'#d4c3ad',sideLow:'#b7a28a',
      topLeft:'#f6efe4',topHi:'#fffefa',topRight:'#e9ddca',
      corner:'#ab9378',inset:'#a89477',insetHi:'#d5b98f',
      shadow:'#68533f',engrave:'#836548',goldDark:'#795138',
      wax0:'#c7bda8',wax1:'#e6dfd0',wax2:'#fffdf3',wax3:'#e6d9c0',wax4:'#c2b39a'
    }:{
      sideHi:'#353332',sideMid:'#1e1e20',sideLow:'#0e0e11',
      topLeft:'#28272a',topHi:'#43403a',topRight:'#211f20',
      corner:'#111014',inset:'#252321',insetHi:'#715c42',
      shadow:'#000000',engrave:'#b09978',goldDark:'#4c3528',
      wax0:'#706354',wax1:'#c7b697',wax2:'#f2e9d3',wax3:'#d9c5a3',wax4:'#8d775c'
    };
    var def=[];
    def.push(gradient(id('body'),[[0,colors.sideHi],[.18,colors.sideMid],[.76,colors.sideLow],[1,light?'#c1ac93':'#1d1917']], 'x1="0" y1="0" x2=".06" y2="1"'));
    def.push(gradient(id('top'),[[0,colors.topLeft],[.54,colors.topHi],[.9,colors.topRight],[1,light?'#e7d7bf':'#302a25']], 'x1="0" y1="0" x2="1" y2=".2"'));
    def.push(gradient(id('bevel'),[[0,light?'#dfcdb3':'#4d4437'],[.22,light?'#fffdf4':'#7c6b54'],[.51,light?'#fffdf4':'#a78b64'],[.76,light?'#e0c49e':'#5f4c37'],[1,light?'#bca286':'#28211b']]));
    def.push(gradient(id('edge'),[[0,'#b98053',.16],[.24,'#b98053',.52],[.62,'#f7e3c0',.85],[.84,'#efc67c',.64],[1,'#b98053',.18]]));
    def.push(gradient(id('bronze'),[[0,colors.goldDark],[.13,'#92704f'],[.27,'#b98053'],[.43,'#dbb888'],[.53,'#f4deba'],[.59,'#d6b084'],[.78,'#a67954'],[.94,'#61422e'],[1,'#926d4b']]));
    def.push(gradient(id('bronzeRim'),[[0,'#8a6344'],[.30,'#c7a479'],[.60,'#f7e3c0'],[.9,'#b98053'],[1,'#715037']]));
    def.push(gradient(id('cupTop'),[[0,light?'#b9a285':'#8c7659'],[.36,'#d7bd96'],[.68,'#f0d5ae'],[1,'#ab8259']], 'x1="0" y1="0" x2="0" y2="1"'));
    def.push(gradient(id('cupInset'),[[0,colors.inset],[.62,colors.inset],[1,colors.insetHi]], 'x1="0" y1="0" x2="0" y2="1"'));
    def.push(gradient(id('wax'),[[0,colors.wax0],[.12,colors.wax1],[.42,colors.wax2],[.60,colors.wax2],[.87,colors.wax3],[1,colors.wax4]]));
    def.push(gradient(id('waxDepth'),[[0,'#fff5d8',.05],[.16,'#ffefd0',.05],[.7,'#392619',light?.02:.08],[1,'#322219',light?.16:.36]], 'x1="0" y1="0" x2="0" y2="1"'));
    def.push(gradient(id('waxUnlit'),[[0,light?'#cfc8bc':'#8a8071'],[.3,light?'#f6f1e7':'#c7bcaa'],[.54,light?'#fffbf4':'#d8ceba'],[1,light?'#cfc1aa':'#8c7e68']]));
    def.push(gradient(id('waxTop'),[[0,light?'#f4ead8':'#d7bfa0'],[.5,'#fff5df'],[1,light?'#e8dbc4':'#bba181']], 'x1="0" y1="0" x2="0" y2="1"'));
    def.push(gradient(id('waxWet'),[[0,light?'#ffffff':'#fff6de',.96],[.55,light?'#fbf3e2':'#f3e2bd',.93],[1,light?'#efe2c8':'#e2c996',.95]], 'x1="0" y1="0" x2="0" y2="1"'));
    def.push('<radialGradient id="'+id('molten')+'" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#fffbe6"/><stop offset=".45" stop-color="#ffe7ad" stop-opacity=".95"/><stop offset="1" stop-color="'+(light?'#f3dfb4':'#e8c88c')+'" stop-opacity=".55"/></radialGradient>');
    def.push(gradient(id('flameOuter'),[[0,'#b98053',0],[.12,'#d49961',.9],[.36,'#efc67c',.95],[.75,'#ffe8b9',.95],[1,'#fff3d5',.25]], 'x1="0" y1="1" x2="0" y2="0"'));
    def.push(gradient(id('flameCore'),[[0,'#fff1cc',.7],[.26,'#fffff3',1],[.72,'#fff9e3',.93],[1,'#fff0ca',0]], 'x1="0" y1="1" x2="0" y2="0"'));
    def.push(gradient(id('reflect'),[[0,'#efc67c',.30],[.28,'#b98053',.10],[.8,'#b98053',0]], 'x1="0" y1="0" x2="0" y2="1"'));
    def.push(gradient(id('fade'),[[0,'#ffffff',.4],[.45,'#ffffff',.1],[1,'#ffffff',0]], 'x1="0" y1="0" x2="0" y2="1"'));
    def.push('<radialGradient id="'+id('halo')+'"><stop offset="0" stop-color="#fff0cc" stop-opacity="'+(light?.15:.25)+'"/><stop offset=".12" stop-color="#efc67c" stop-opacity="'+(light?.09:.13)+'"/><stop offset=".40" stop-color="#b98053" stop-opacity="'+(light?.025:.045)+'"/><stop offset="1" stop-color="#b98053" stop-opacity="0"/></radialGradient>');
    def.push('<radialGradient id="'+id('spill')+'"><stop offset="0" stop-color="#efc67c" stop-opacity="'+(light?.12:.20)+'"/><stop offset=".40" stop-color="#b98053" stop-opacity="'+(light?.05:.08)+'"/><stop offset="1" stop-color="#b98053" stop-opacity="0"/></radialGradient>');
    def.push('<radialGradient id="'+id('floorLight')+'"><stop offset="0" stop-color="#efc67c" stop-opacity="'+(light?.15:.13)+'"/><stop offset="1" stop-color="#b98053" stop-opacity="0"/></radialGradient>');
    [['cast',14],['soft',6],['contact',2.2],['reflection',3.5],['flameSoft',.50]].forEach(function(a){
      def.push('<filter id="'+id(a[0])+'" x="-35%" y="-100%" width="170%" height="300%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="'+a[1]+'"/></filter>');
    });
    tones.forEach(function(t,i){
      var dk=light?'#8a7a66':'#2a2119';
      def.push(gradient(id('wax'+i),[[0,mix(t,dk,.55)],[.14,mix(t,dk,.18)],[.42,mix(t,'#fffaf0',.32)],[.58,mix(t,'#fffaf0',.2)],[.86,mix(t,dk,.16)],[1,mix(t,dk,.5)]]));
      def.push(gradient(id('waxUnlit'+i),[[0,mix(t,dk,.66)],[.3,mix(t,dk,.32)],[.52,mix(t,dk,.18)],[1,mix(t,dk,.6)]]));
      def.push(gradient(id('waxTop'+i),[[0,mix(t,dk,.22)],[.5,mix(t,'#fff8e6',.4)],[1,mix(t,dk,.3)]], 'x1="0" y1="0" x2="0" y2="1"'));
      def.push(gradient(id('waxWet'+i),[[0,mix(t,'#fffaf0',.4),.96],[.55,mix(t,'#fff3dc',.18),.94],[1,mix(t,dk,.12),.96]], 'x1="0" y1="0" x2="0" y2="1"'));
    });
    def.push(gradient(id('fadeUp'),[[0,'#ffffff',0],[.55,'#ffffff',1],[1,'#ffffff',1]], 'x1="0" y1="0" x2="0" y2="1"'));
    def.push('<mask id="'+id('skirtFade')+'" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="'+url('fadeUp')+'"/></mask>');
    def.push(gradient(id('crustShade'),[[0,'#fff6e4',.2],[.3,'#fff6e4',.04],[.62,'#140d08',0],[1,'#140d08',.42]]));
    def.push('<radialGradient id="'+id('crustLump')+'" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff6e4" stop-opacity=".22"/><stop offset=".5" stop-color="#fff6e4" stop-opacity="0"/><stop offset="1" stop-color="#140d08" stop-opacity=".4"/></radialGradient>');
    // light through the wax: the top of a burning candle glows from inside
    def.push(gradient(id('innerGlow'),[[0,'#ffcf86',.95],[.18,'#ffb062',.72],[.45,'#f59a4c',.34],[.75,'#e88a40',.1],[1,'#e88a40',0]], 'x1="0" y1="0" x2="0" y2="1"'));
    def.push('<radialGradient id="'+id('ember')+'"><stop offset="0" stop-color="#ffb35c"/><stop offset=".5" stop-color="#ff7a2a" stop-opacity=".7"/><stop offset="1" stop-color="#ff7a2a" stop-opacity="0"/></radialGradient>');
    var topOutline=outline(934,98,22,55);
    var outerOutline=outline(944,108,24,51);
    var wallTop=visibleOutline(944,108,24,51);
    var wallBottom=visibleOutline(938,102,22,5);
    var baseFoot=outline(938,102,22,0);
    def.push('<clipPath id="'+id('topClip')+'"><path d="'+path(topOutline,true)+'"/></clipPath>');

    var regularStart=8-night, burnStart=8-burning;
    var candles=[],holders=[],halos=[],reflections=[],spills=[],targets={shamash:null,newest:null,candles:{}};
    var topWorld=55;
    POSITIONS.forEach(function(x,i){
      var sham=i===4, ordinal=REGULAR.indexOf(i);
      var present=sham || (ordinal>=regularStart && night>0);
      var lit=sham?shamashLit:(present&&ordinal>=burnStart);
      var holderHeight=sham?68:21;
      var r=sham?19:17.5;
      var base=p(x,topWorld,0),cap=p(x,topWorld+holderHeight,0),foot=p(x,0,0);
      var ry=r*SP;
      var cup='';
      cup+='<ellipse cx="'+n(base.x+2)+'" cy="'+n(base.y+1.2)+'" rx="'+n(r+9)+'" ry="'+n(ry+3)+'" fill="'+colors.shadow+'" opacity="'+(light?.21:.67)+'" filter="'+url('contact')+'"/>';
      cup+='<ellipse cx="'+n(base.x)+'" cy="'+n(base.y)+'" rx="'+n(r+1.8)+'" ry="'+n(ry+1.2)+'" fill="'+url('bronzeRim')+'"/>';
      cup+=cylinder(base.x,cap.y,base.y-1,r,ry,url('bronze'));
      cup+='<path d="M'+n(base.x-r+.5)+','+n(base.y-2.7)+' A'+n(r-.5)+','+n(ry)+' 0 0 0 '+n(base.x+r-.5)+','+n(base.y-2.7)+'" fill="none" stroke="'+(light?'#e9cfa8':'#b58e64')+'" stroke-width=".65" opacity=".46"/>';
      cup+='<ellipse cx="'+n(cap.x)+'" cy="'+n(cap.y)+'" rx="'+n(r)+'" ry="'+n(ry)+'" fill="'+url('cupTop')+'" stroke="'+(light?'#e1c79f':'#9a7c56')+'" stroke-width=".6"/>';
      cup+='<ellipse cx="'+n(cap.x)+'" cy="'+n(cap.y+.25)+'" rx="'+n(r-4.8)+'" ry="'+n(ry-1.1)+'" fill="'+url('cupInset')+'"/>';
      cup+='<path d="M'+n(cap.x-r+5)+','+n(cap.y+.7)+' Q'+n(cap.x)+','+n(cap.y+ry-.5)+' '+n(cap.x+r-5)+','+n(cap.y+.7)+'" fill="none" stroke="#efc67c" stroke-width=".65" opacity="'+(light?.45:.32)+'"/>';
      // Wax that remembers: cups used on earlier nights keep matte, cooled drips
      // from those candles, in their colours. More nights, more crust.
      var uses=sham?night-1:(ordinal>=0?Math.max(0,night-8+ordinal):0);
      if(uses>0 && present){
        var dk=light?'#d9cdb7':'#3a2e24', dm=light?.2:.25;
        var crust=function(k){ return mix(tones[(i+k*3+night)%9],dk,dm); };
        // a matte layer of old wax inside the cup, under the new candle
        cup+='<ellipse cx="'+n(cap.x)+'" cy="'+n(cap.y+.2)+'" rx="'+n(r-3.2)+'" ry="'+n(ry-.9)+'" fill="'+crust(0)+'"/>'+
          '<ellipse cx="'+n(cap.x)+'" cy="'+n(cap.y+.2)+'" rx="'+n(r-3.2)+'" ry="'+n(ry-.9)+'" fill="'+url('crustLump')+'"/>';
        // a band of cooled wax along the front of the rim, broken where it thins out
        var a0=(.04+(i%3)*.05)*Math.PI, a1=(.96-((i+1)%3)*.06)*Math.PI, bw=Math.min(3.4,1.9+.3*uses);
        var rx=function(t){return n(cap.x+r*Math.cos(t)*.985);}, rf=function(t){return n(cap.y+ry*Math.sin(t)*.95);};
        var band='M'+rx(a0)+','+rf(a0)+' A'+n(r*.985)+','+n(ry*.95)+' 0 0 1 '+rx(a1)+','+rf(a1);
        cup+='<path d="'+band+'" transform="translate(.3 .8)" fill="none" stroke="#120c08" stroke-width="'+n(bw)+'" stroke-linecap="round" opacity=".35"/>'+
          '<path d="'+band+'" fill="none" stroke="'+crust(0)+'" stroke-width="'+n(bw)+'" stroke-linecap="round"/>'+
          '<path d="'+band+'" transform="translate(0 -.5)" fill="none" stroke="#fff6e4" stroke-width=".6" stroke-linecap="round" opacity=".14"/>';
        // runs down the metal, each from a different night's candle, with a lump where each left the rim
        var DR=[[-.72,.9,1.15,.8],[.5,1.15,.95,-.6],[-.12,.62,1.3,.5],[.84,.5,1,-.4],[.2,.8,.85,.7]];
        var lumpsOut='';
        DR.slice(0,Math.min(5,uses+1)).forEach(function(c,k){
          var j=(k+i)%DR.length, off=DR[j][0]+((i*5+k)%3-1)*.06;
          var oy=cap.y+ry*Math.sqrt(Math.max(0,1-off*off))-.3;
          var len=(base.y-cap.y)*Math.min(.92,(.26+.13*uses)*DR[j][1]);
          cup+=crustDrip(cap.x+r*off,oy,len,DR[j][2],crust(k),url('crustShade'),DR[j][3]);
          var lw=DR[j][2]*2.1, lh=DR[j][2]*1.15;
          lumpsOut+='<ellipse cx="'+n(cap.x+r*off)+'" cy="'+n(oy+.3)+'" rx="'+n(lw)+'" ry="'+n(lh)+'" fill="'+crust(k)+'"/>'+
            '<ellipse cx="'+n(cap.x+r*off)+'" cy="'+n(oy+.3)+'" rx="'+n(lw)+'" ry="'+n(lh)+'" fill="'+url('crustLump')+'"/>';
        });
        cup+=lumpsOut;
      }
      holders.push(cup);
      if(!present)return;
      var initial=sham?192:181+TALL[i];
      var m=lit?Math.min(1,progress*RATE[i]):0;
      var bo=lit?Math.max(0,Math.min(1,(burnout-BOFF[i])/.3)):0;
      var out=bo>=.999, burning=lit&&!out, newest=!sham&&ordinal===regularStart;
      var height=(STUB[i]+(initial-STUB[i])*(1-m))*(1-bo);
      var waxBase=topWorld+holderHeight;
      var tip=p(x,waxBase+height,0);
      var rad=(sham?10.2:9.6)*THICK[i], radTop=rad*.9, lean=LEAN[i];
      var body='', under='', over='';
      var top=tip.y,bottom=cap.y+.1,cx=tip.x;
      // Melted leftovers (Liad, 2026-12-03): wax runs down the candle, pools on
      // the cup and, near the end, spills over its rim. All driven by `melt`.
      var melt=lit?Math.max(m,bo):0;
      var wx=WAX[i], tilt=SLANT[i]*wx.tilt*(1.2+3.4*m);  // one side burns lower, some candles much more
      var ease=melt*melt*(3-2*melt);
      var waxFill=light?'#fffaf0':'#eadbbb', waxEdge=light?'#cdbfa6':'#9c8767';
      var poolRx=Math.min(r-.8,rad+1.2+(r-2.2-rad)*ease*wx.pool), poolRy=poolRx*(ry/r);
      if(melt>.04) under+='<ellipse cx="'+n(cap.x)+'" cy="'+n(cap.y+.3)+'" rx="'+n(poolRx)+'" ry="'+n(poolRy)+'" fill="'+url('waxTop'+i)+'" stroke="'+waxEdge+'" stroke-width=".45" stroke-opacity=".55"/>';
      // a slightly tapered, hand-dipped body: the top a little narrower, the top edge uneven
      if(!out){
      var bodyD='M'+n(cx-radTop)+','+n(top+1+tilt)+' Q'+n(cx-radTop+.6)+','+n(top-1+tilt*.8)+' '+n(cx-radTop+3)+','+n(top-.4+tilt*.6)+
        ' Q'+n(cx-1)+','+n(top+1.2+tilt*.1)+' '+n(cx+3)+','+n(top-.3-tilt*.3)+
        ' Q'+n(cx+radTop-1)+','+n(top-1.7-tilt*.8)+' '+n(cx+radTop)+','+n(top+.6-tilt)+
        ' L'+n(cx+rad)+','+n(bottom)+' Q'+n(cx)+','+n(bottom+4)+' '+n(cx-rad)+','+n(bottom)+'Z';
      body+='<path d="'+bodyD+'" fill="'+url((lit?'wax':'waxUnlit')+i)+'"/>';
      body+='<path d="M'+n(cx-radTop)+','+n(top+1)+' L'+n(cx+radTop)+','+n(top+1)+' L'+n(cx+rad)+','+n(bottom)+' Q'+n(cx)+','+n(bottom+4)+' '+n(cx-rad)+','+n(bottom)+'Z" fill="'+url('waxDepth')+'"/>';
      if(burning&&newest) body+='<path class="unlit-veil" d="'+bodyD+'" fill="'+url('waxUnlit'+i)+'"/>';
      if(burning){ var gh=Math.min(46,(bottom-top)*.5); body+='<path class="warm" d="M'+n(cx-radTop)+','+n(top+.5)+' L'+n(cx+radTop)+','+n(top+.5)+' L'+n(cx+radTop+(rad-radTop)*gh/(bottom-top))+','+n(top+gh)+' L'+n(cx-radTop-(rad-radTop)*gh/(bottom-top))+','+n(top+gh)+'Z" fill="'+url('innerGlow')+'"/>'; }
      body+='<ellipse cx="'+n(cx)+'" cy="'+n(top+.3)+'" rx="'+n(radTop-.4)+'" ry="2.25" fill="'+url('waxTop'+i)+'"/>';
      }
      if(!out) body+='<ellipse cx="'+n(cx+.3)+'" cy="'+n(top+.4)+'" rx="3.3" ry=".85" fill="'+(lit?'#a3835c':light?'#c5b59b':'#93816c')+'" opacity=".5"/>';
      // Runs down the candle: one short run on a fresh candle, more and longer as it melts.
      if(lit){
        var gloss=light?.85:.7, wet=url('waxWet'+i);
        // the pool of liquid wax under the flame: brighter and wider as it melts
        if(!out) body+='<ellipse class="warm" cx="'+n(cx)+'" cy="'+n(top+.35)+'" rx="'+n(rad-.7)+'" ry="2.15" fill="'+url('molten')+'" opacity="'+n(.5+.5*Math.min(1,melt*2.5))+'"/>'+
          '<path d="M'+n(cx-rad+2.6)+','+n(top+.2)+' Q'+n(cx-rad*.4)+','+n(top-1.25)+' '+n(cx-.8)+','+n(top-.9)+'" fill="none" stroke="#ffffff" stroke-width=".7" stroke-linecap="round" opacity="'+gloss+'"/>';
        var room=bottom-top-2.5;
        // runs that formed early cool to matte wax in the candle's colour; fresh ones stay wet
        wx.runs.forEach(function(d){
          if(melt<d[3])return;
          var grow=d[3]===0?.35+melt*1.7:(melt-d[3])/(1-d[3])*1.25+.12;
          var len=Math.min(room,d[1]*grow);
          if(len<4.5||out)return;
          var old=melt>d[3]+.42;
          body+=waxDrip(cx+radTop*d[0],top+1.2-tilt*d[0],len,d[2],old?url('wax'+i):wet,waxEdge,old?gloss*.12:gloss);
        });
        if(melt>.04){
          // the candle slumps into its own puddle: a skirt from its sides out to the pool edge
          var rise=(1.8+ease*6.5)*(.6+.4*wx.pool), px=cap.x, py=cap.y+.3;
          over+='<path d="M'+n(px-poolRx)+','+n(py)+' A'+n(poolRx)+','+n(poolRy)+' 0 0 0 '+n(px+poolRx)+','+n(py)+
            ' C'+n(px+poolRx*.72)+','+n(py-1.2)+' '+n(cx+rad+1.2)+','+n(py-rise*.35)+' '+n(cx+rad)+','+n(py-rise)+
            ' L'+n(cx-rad)+','+n(py-rise)+
            ' C'+n(cx-rad-1.2)+','+n(py-rise*.35)+' '+n(px-poolRx*.72)+','+n(py-1.2)+' '+n(px-poolRx)+','+n(py)+'Z" fill="'+url('wax'+i)+'" mask="'+url('skirtFade')+'"/>';
          // soft lobes where the puddle creeps toward the rim
          [[-.62,.5,.26],[.5,.62,.3],[.05,.86,.22]].forEach(function(l){
            over+='<ellipse cx="'+n(px-SLANT[i]*poolRx*l[0])+'" cy="'+n(py+poolRy*l[1])+'" rx="'+n(poolRx*l[2]*(.5+ease*.7))+'" ry="'+n(poolRy*l[2]*(.6+ease*.6))+'" fill="'+wet+'"/>';
          });
          // wet highlights on the puddle
          over+='<path d="M'+n(px-poolRx*.62)+','+n(py+poolRy*.42)+' Q'+n(px-poolRx*.1)+','+n(py+poolRy*.98)+' '+n(px+poolRx*.42)+','+n(py+poolRy*.6)+'" fill="none" stroke="#ffffff" stroke-width=".8" stroke-linecap="round" opacity="'+gloss+'"/>'+
            '<ellipse cx="'+n(px-poolRx*.55)+'" cy="'+n(py-rise*.12)+'" rx="'+n(1.1+ease)+'" ry=".65" fill="#ffffff" opacity="'+n(gloss*.8)+'"/>';
        }
        // spill over the cup rim and down the metal
        var drop=base.y-cap.y, cap2=sham?.5:.82;
        wx.spills.forEach(function(d){
          var off=d[0], th=d[1];
          if(melt<=th)return;
          var len=Math.min(drop*cap2,drop*d[2]*(melt-th)/(1-th)*.62+3);
          var y0=cap.y+ry*Math.sqrt(Math.max(0,1-off*off))-.4;
          over+=waxDrip(cap.x+r*off,y0,len,d[3],wet,waxEdge,gloss);
        });
      }
      if(out){
        body+='<path class="smoke" d="M'+n(cx+.5)+','+n(bottom-4)+' c-3,-6 4,-10 1,-17 c-2.5,-5 2.5,-9 .5,-15 c-2,-5 2,-8 0,-13" fill="none" stroke="#cfc6b8" stroke-width="1.5" stroke-linecap="round"/>';
      } else if(lit){
        body+='<path d="M'+n(cx+.25)+','+n(top+.5)+' q1.2,-3.6 .6,-7.4 q-.3,-1.6 1.6,-2.6" fill="none" stroke="#1d1410" stroke-width="1.35" stroke-linecap="round"/>'+
          '<g class="ember"><circle cx="'+n(cx+2.4)+'" cy="'+n(top-9.6)+'" r="2.2" fill="'+url('ember')+'" opacity="'+n(1-bo*.5)+'"/>'+
          '<circle cx="'+n(cx+2.4)+'" cy="'+n(top-9.6)+'" r=".75" fill="#ffd08a"/></g>';
      } else {
        body+='<path d="M'+n(cx+.25)+','+n(top+.5)+' q1.1,-3.8 .3,-8.2" fill="none" stroke="'+(light?'#d8cdb8':'#cfc3ad')+'" stroke-width="1.2" stroke-linecap="round"/>'+
          '<path d="M'+n(cx+.55)+','+n(top-7.2)+' q.1,-.6 0,-1" fill="none" stroke="#6a5a48" stroke-width="1.2" stroke-linecap="round" opacity=".55"/>';
      }
      var flameY=top-7.6;
      var target={x:n(cx+(bottom-flameY+5)*Math.sin(lean*Math.PI/180)),y:n(flameY-5)};
      targets.candles[i]=target;
      if(sham)targets.shamash=target;
      if(!sham && ordinal===regularStart)targets.newest=target;
      if(burning){
        var flameLean=[-.7,.8,-1.3,.4,0,1,-.6,.75,-1][i];
        var scale=n([1,.94,1.04,.96,1.07,.98,1.02,.95,1][i]*1.3*(1-.55*bo)); // flames 30% larger (Liad, 2026-12-03); smaller as the stub drowns
        halos.push('<ellipse class="candle-halo'+(newest?' newest-light':'')+'" cx="'+n(cx)+'" cy="'+n(flameY-17)+'" rx="97" ry="111" fill="'+url('halo')+'" opacity="'+n(1-.6*bo)+'"/>');
        spills.push('<ellipse'+(newest?' class="newest-light"':'')+' cx="'+n(base.x)+'" cy="'+n(base.y-4)+'" rx="85" ry="29" fill="'+url('spill')+'"/>');
        reflections.push('<g'+(newest?' class="newest-light"':'')+'><ellipse cx="'+n(foot.x)+'" cy="'+n(foot.y+40)+'" rx="50" ry="52" fill="'+url('floorLight')+'"/>'+ 
          '<path d="M'+n(foot.x-5)+','+n(foot.y+11)+' Q'+n(foot.x-10)+','+n(foot.y+38)+' '+n(foot.x-14)+','+n(foot.y+109)+
          ' L'+n(foot.x+15)+','+n(foot.y+109)+' Q'+n(foot.x+9)+','+n(foot.y+38)+' '+n(foot.x+5)+','+n(foot.y+11)+'Z" fill="'+url('reflect')+'" opacity="'+(light?.28:.48)+'" filter="'+url('reflection')+'"/></g>');
        body+='<g class="flame" transform="translate('+n(cx)+' '+n(flameY)+') rotate('+n(flameLean-lean)+') scale('+scale+')">'+
          '<g class="flame-grow"><g class="flame-pivot" style="transform-origin:0px 0px;--flame-duration:'+(2.7+i*.19)+'s;--flame-delay:'+n(-i*.41-flameClock)+'s">'+
          '<path class="flame-glow" d="M-2.8 1 C-6.2 -.8 -7.1 -6 -5.4 -12.7 C-4.3 -18.7 -.4 -24.8 1.2 -35.2 C1.7 -26 6.2 -18.1 6.5 -10.9 C6.7 -3.5 3.8 1.8 -2.8 1Z" fill="'+url('flameOuter')+'" filter="'+url('flameSoft')+'"/>'+
          '<path class="flame-core" d="M-.7 .8 C-3.5 -.8 -3.4 -5.3 -2.4 -10.8 C-1.7 -14.4 -.2 -18 .4 -21.3 C1.6 -14.8 3.6 -10.2 3.1 -5.1 C2.9 -.8 1.3 1.8 -.7 .8Z" fill="'+url('flameCore')+'"/>'+
          '<ellipse cx=".1" cy="-.7" rx="3.1" ry="1.7" fill="#8397b8" opacity="'+(light?.42:.62)+'" filter="'+url('flameSoft')+'"/>'+
          '</g></g></g>';
      }
      candles.push('<g class="candle-unit '+(sham?'candle-shamash':'candle-regular')+(lit?' is-lit':' is-unlit')+(out?' is-out':'')+(!sham&&ordinal===regularStart?' is-newest':'')+'" data-candle-position="'+i+'">'+
        under+'<g transform="rotate('+lean+' '+n(cx)+' '+n(bottom)+')">'+body+'</g>'+over+'</g>');
    });
    // Stage shadows are drawn on the floor independently of the raised object.
    var shadows='<g class="object-shadow">'+
      '<path d="'+path(baseFoot,true)+'" transform="translate(-17 15)" fill="'+colors.shadow+'" opacity="'+(light?.25:.62)+'" filter="'+url('cast')+'"/>'+
      '<path d="'+path(baseFoot,true)+'" transform="translate(0 2)" fill="'+colors.shadow+'" opacity="'+(light?.24:.78)+'" filter="'+url('contact')+'"/>'+
      '</g>';
    // Solid body, rounded shoulder, top face, then a fine continuous metal edge.
    var wallPath=path(wallTop.concat(wallBottom.slice().reverse()),true);
    var body='<g class="plinth">'+
      '<path d="'+wallPath+'" fill="'+url('body')+'"/>'+
      '<path d="'+path(outerOutline,true)+'" fill="'+url('bevel')+'"/>'+
      '<path d="'+path(topOutline,true)+'" fill="'+url('top')+'"/>'+
      '<g clip-path="'+url('topClip')+'">'+spills.join('')+'</g>'+
      '<path d="'+path(wallTop,false)+'" fill="none" stroke="'+url('edge')+'" stroke-width="1.05"/>'+
      '<path d="'+path(wallBottom,false)+'" fill="none" stroke="'+(light?'#aa9275':'#776045')+'" stroke-width=".75" opacity="'+(light?.45:.32)+'"/>'+
      '</g>';
    var svg='<svg class="hanukkah-object" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" fill="none" aria-hidden="true" focusable="false">'+
      '<defs>'+def.join('')+'</defs>'+
      '<g class="ambient-candle-light">'+halos.join('')+'</g>'+
      '<g class="floor-reflections">'+reflections.join('')+'</g>'+
      shadows+body+holders.join('')+candles.join('')+'</svg>';
    return { markup:svg, targets:targets, viewBox:{width:W,height:H} };
  }
  var api={render:render};
  scope.HanukkahScene=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
