// Orthographic projection shared by the relief shader, evidence marks and picking.
function globe(pick) {
 const el=id=>document.getElementById(id), scene=el('scene'), earth=el('earth'),flat=el('flat'),pins=el('pins'),ctx=pins.getContext('2d'),labels=el('labels');
 const rad=Math.PI/180, gl=earth.getContext('webgl',{antialias:false});
 let lon=66,lat=26,zoom=1,w,h,r,x,y,light,points=[],hits=[],line,drag,frame,program;
 const relief=new Image(); relief.src='/atlas/relief.webp';
 if(gl){
  program=gl.createProgram();
  function shader(type,source){
   const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s);
  }
  shader(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}');
  shader(gl.FRAGMENT_SHADER,`
   precision highp float;
   uniform sampler2D terrain;
   uniform vec2 view;
   uniform float day;
   varying vec2 v;
   void main(){
    float z=sqrt(max(0.,1.-dot(v,v)));
    float t=view.y;
    float a=atan(v.x,z*cos(t)-v.y*sin(t))+view.x;
    float b=asin(clamp(v.y*cos(t)+z*sin(t),-1.,1.));
    vec2 uv=vec2(fract(.5+a/6.2831853),.5-b/3.14159265);
    vec3 data=texture2D(terrain,uv).rgb;
    float grain=fract(sin(dot(floor(uv*8000.),vec2(12.98,78.23)))*43758.54);
    float sun=.50+.50*dot(vec3(v,z),normalize(vec3(-.52,.72,.65)));
    vec3 sea=vec3(.045,.132,.178)+day*vec3(.16,.19,.19);
    vec3 soil=vec3(.37,.42,.40)+day*vec3(.24,.20,.15);
    vec3 col=mix(sea,soil*(.32+pow(data.r,3.)*1.52),data.g);
    col=col*sun+vec3(1.,.85,.62)*data.b*.45+(grain-.5)*(.026+.065*data.g);
    vec2 grid=abs(fract(uv*vec2(24.,12.)+.5)-.5);
    col+=.073*(1.-smoothstep(.0,.009,min(grid.x,grid.y)));
    col+=vec3(.38,.65,.85)*pow(1.-z,4.)*.72;
    gl_FragColor=vec4(col,1.);
   }`);
  gl.linkProgram(program);gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  function texture(){
   const width=relief.naturalWidth||2048,height=width/2,c=document.createElement('canvas');c.width=width;c.height=height;
   const g=c.getContext('2d',{willReadFrequently:true}),path=d3.geoPath(d3.geoEquirectangular().scale(width/(2*Math.PI)).translate([width/2,height/2]),g);
   g.fillStyle='#000';g.fillRect(0,0,width,height);g.beginPath();path(window.PILOT_LAND);g.fillStyle='#0f0';g.fill();g.strokeStyle='#0ff';g.lineWidth=1.15;g.stroke();
   g.globalCompositeOperation='lighter';g.fillStyle='#c00000';
   if(relief.naturalWidth){const other=document.createElement('canvas');other.width=width;other.height=height;const k=other.getContext('2d');k.drawImage(relief,0,0);k.globalCompositeOperation='multiply';k.fillStyle='red';k.fillRect(0,0,width,height);g.drawImage(other,0,0)}
   else g.fillRect(0,0,width,height);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);schedule()
  }
  texture();relief.onload=texture;
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
 function draw(){
  frame=0; w=scene.clientWidth;h=scene.clientHeight;if(!w||!h)return;
  light=document.documentElement.dataset.mode==='light';
  const mobile=innerWidth<=760,dpr=Math.min(devicePixelRatio,2);
  r=Math.min(w*(mobile?.438:.445),(h-32)*.465)*zoom;x=w*.5;y=(h-26)*.5;
  const size=Math.min(2400,Math.round(r*2*dpr));
  Object.assign(el('sphere').style,{width:2*r+'px',height:2*r+'px',left:x-r+'px',top:y-r+'px'});
  const proj=d3.geoOrthographic().rotate([-lon,-lat]).translate([x,y]).scale(r);
  if(gl){
   if(earth.width!==size)earth.width=earth.height=size;
   gl.viewport(0,0,size,size);gl.uniform2f(gl.getUniformLocation(program,'view'),lon*rad,lat*rad);gl.uniform1f(gl.getUniformLocation(program,'day'),+light);gl.drawArrays(gl.TRIANGLES,0,3)
  }else{
   flat.width=flat.height=size;const g=flat.getContext('2d');g.scale(size/(2*r),size/(2*r));g.translate(r-x,r-y);
   const path=d3.geoPath(proj,g);
   g.fillStyle='#102937';g.fillRect(x-r,y-r,r*2,r*2);
   g.beginPath();path(window.PILOT_LAND);g.fillStyle=light?'#8a8878':'#52625f';g.fill();g.strokeStyle='#dbc591';g.lineWidth=.55;g.stroke();
   g.beginPath();path(d3.geoGraticule().step([15,15])());g.strokeStyle='#ffffff30';g.stroke();
   const shadow=g.createRadialGradient(x-r*.3,y-r*.4,0,x,y,r);shadow.addColorStop(0,'#ceeafa19');shadow.addColorStop(.87,'#000b1b75');shadow.addColorStop(1,'#92dbff4d');g.fillStyle=shadow;g.fillRect(x-r,y-r,r*2,r*2)
  }
  pins.width=w*dpr;pins.height=h*dpr;ctx.scale(dpr,dpr);
  if(!light){for(let i=0;i<w*h/1300;i++){let a=w*(.5+.5*Math.sin(i*331.34)),b=h*(.5+.5*Math.sin(i*48.211));if(Math.hypot(a-x,b-y)>r+3){ctx.fillStyle='rgba(207,233,255,'+(.12+i%7*.046)+')';ctx.fillRect(a,b,1,1)}}}
  if(line)for(const other of line.slice(1)){ctx.beginPath();d3.geoPath(proj,ctx)({type:'LineString',coordinates:[line[0],other].map(c=>[c.lng,c.lat])});ctx.lineWidth=2;ctx.strokeStyle='#ffcf86';ctx.setLineDash([5,3]);ctx.stroke();ctx.setLineDash([])}
  labels.replaceChildren();hits=[];const boxes=[];
  for(const item of points){
   const c=item.card,coord=[c.lng,c.lat];if(d3.geoDistance([lon,lat],coord)>1.562)continue;
   let [a,b]=proj(coord);if(a<0||a>w||b<0||b>h)continue;
   hits.push({a,b,item});const color=item.color;
   const radius=8+Math.min(22,Math.sqrt(item.group.length)*3),halo=ctx.createRadialGradient(a,b,0,a,b,radius);
   halo.addColorStop(0,color+'c0');halo.addColorStop(1,color+'00');ctx.fillStyle=halo;ctx.fillRect(a-radius,b-radius,2*radius,2*radius)
   ctx.beginPath();ctx.arc(a,b,4,0,7);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#fffe';ctx.lineWidth=1;ctx.stroke();
  }
  for(const {a,b,item} of hits){
   if(boxes.length>=(mobile?4:7))break;
   if(!item.title)continue;const title=item.title.split(' (')[0];ctx.font=(mobile?12:15)+'px Inter Tight';const width=ctx.measureText(title).width+8;if(width>w*.34)continue;
   const dir=a<x?-1:1,off=mobile?24:44;
   for(const [dx,dy] of [[dir,-1],[dir,1],[-dir,-1],[-dir,1]]){
    const end=a+dx*off*.66,top=b+dy*off,left=dx<0?end-width:end+5;
    if(left<4||(!mobile&&left+width>w-62&&Math.abs(top-h/2)<102)||left+width>w-8||top<16||top>h-36||boxes.some(o=>Math.abs(o.top-top)<32&&left<o.right+6&&left+width>o.left-6)||hits.some(o=>Math.abs(o.b-top)<14&&o.a>left-6&&o.a<left+width+5))continue;
    boxes.push({top,left,right:left+width});ctx.strokeStyle=item.color;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(end-dx*8,top);ctx.lineTo(end,top);ctx.stroke();
    ctx.beginPath();ctx.arc(a,b,8,0,7);ctx.stroke();
    const btn=document.createElement('button');if(light&&Math.hypot(left+width/2-x,top-y)>r-10){btn.style.color='#152732';btn.style.textShadow='0 0 4px #fffc'}btn.style.left=left+'px';btn.style.top=top+'px';btn.textContent=title;btn.onclick=()=>pick(item.group);labels.append(btn);break
   }
  }
 }
 function scale(z){zoom=Math.max(.72,Math.min(5,z));schedule()}
 pins.onpointerdown=e=>{pins.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,lon,lat]};
 pins.onpointermove=e=>{if(!drag)return;lon=drag[2]-(e.clientX-drag[0])*65/r;lat=Math.max(-89,Math.min(89,drag[3]+(e.clientY-drag[1])*65/r));schedule()};
 pins.onpointercancel=()=>drag=null;
 pins.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6){
   const nearby=hits.filter(o=>Math.hypot(o.a-e.offsetX,o.b-e.offsetY)<14);
   if(nearby.length)pick(nearby.flatMap(o=>o.item.group))
  }drag=null
 };
 pins.onwheel=e=>{e.preventDefault();scale(zoom*Math.exp(-e.deltaY*.001))};
 el('plus').onclick=()=>scale(zoom*1.3);el('minus').onclick=()=>scale(zoom/1.3);
 el('reset').onclick=()=>{lon=66;lat=26;scale(1)};
 new ResizeObserver(schedule).observe(scene);
 return {update(data,edge){points=data;line=edge;schedule()},focus(c){lon=c.lng;lat=c.lat;scale(1)},schedule};
}
