import {readFileSync} from 'node:fs';
import {portrait} from './portrait.mjs';
import {shore} from './shore.mjs';
import {petals} from './petals.mjs';

const black='#121110', dim='#4d4945';
const sans="Arial, Helvetica, 'Liberation Sans', sans-serif";
const serif="'Times New Roman', 'Liberation Serif', Times, serif";
const mono="'Courier New', 'Liberation Mono', monospace";
const esc=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const base64=name=>readFileSync(new URL(name,import.meta.url)).toString('base64');
const group=(id, x, y, body, scale=1)=>'<g id="'+id+'" transform="translate('+x+' '+y+') scale('+scale+')">'+body+'</g>';
const line=(x,y,x2,y2,stroke=1.5,color=black)=>'<path d="M'+x+' '+y+' L'+x2+' '+y2+'" stroke="'+color+'" stroke-width="'+stroke+'" fill="none"/>';
const star=(x,y,s)=>'<path transform="translate('+x+' '+y+') scale('+s+')" d="M0 -1C.07 -.16 .15 -.08 .82 0C.15 .08 .07 .16 0 1C-.07 .16 -.15 .08 -.82 0C-.15 -.08 -.07 -.16 0 -1Z"/>';
const text=(x,y,content,size,options={})=> {
  const {font=sans,weight=400,anchor='start',italic=false,spacing=0,fill=black}=options;
  return '<text x="'+x+'" y="'+y+'" font-family="'+font+'" font-size="'+size+'" font-weight="'+weight+'" font-style="'+(italic?'italic':'normal')+'" text-anchor="'+anchor+'" letter-spacing="'+spacing+'" fill="'+fill+'">'+esc(content)+'</text>';
};
const estimate=(str)=>Array.from(str).reduce((acc,c)=>acc+(
  /[ ilI.,:;'!|·]/.test(c)?.25:/[mwWM]/.test(c)?.88:/[a-z0-9]/.test(c)?.54:/[A-Z]/.test(c)?.68:/[\u0400-\u04FF]/.test(c)?.62:1),0);
const fit=(str,sz,width)=>Math.min(sz,Math.floor(width/Math.max(1,estimate(str))*10)/10);
const short=(str,max)=>{let a=Array.from(str);while(a.length && estimate(a.join(''))>max-0.8)a.pop();return a.join('')+(a.length<Array.from(str).length?'…':'')};
function wrapTitle(title,max){
  const words=title.trim().replace(/\s+/g,' ').split(' ');
  let first='';
  while(words.length && estimate((first+' '+words[0]).trim())<=max) first=(first+' '+words.shift()).trim();
  if (!first) return [short(words.join(' '),max)];
  return words.length?[first,short(words.join(' '),max)]:[first];
}
function heading(title,width,extra=''){
  const start=title.length*15.3+18;
  return text(0,0,title,21,{font:mono,weight:700,spacing:2.7})+
    line(start,-7,width-(extra?extra.length*11.4+16:0),-7,1.3)+
    (extra?text(width,-1,extra,20,{font:mono,anchor:'end',fill:dim}):'');
}
function links(config,w){
  const rows=(config.links||[]).slice(0,4);
  return heading('LINKS',w,rows.length?String(rows.length).padStart(2,'0'):'')+rows.map((l,i)=>{
    const y=52+i*42;
    return text(0,y,l.label,27,{font:serif,italic:true,spacing:-.6})+
      text(w-30,y-4,l.value,17,{anchor:'end',font:mono,fill:dim,spacing:.5})+
      '<path d="M'+(w-18)+' '+y+'l12-12m-11 0h11v11" stroke="'+black+'" stroke-width="1.6" fill="none"/>'+
      line(0,y+14,w,y+14,1,'#d9d4cb');
  }).join('');
}
function stack(config,w) {
  const size=Math.min(...config.stack.map(row=>fit(row,26,w)));
  return heading('STACK',w)+config.stack.map((row,i)=>text(0,49+i*39,row,size,{font:serif,spacing:-.45})).join('');
}
function projects(config,state,w) {
  const list=((state.projects&&state.projects.length)?state.projects:config.projects).slice(0,3);
  const head=heading('PROJECTS',w);
  if(!list.length) return head;
  const ink=.84, separator=1.3;
  const widths=list.map(name=>estimate(name)*ink);
  const size=Math.min(47,Math.floor(w*.9/(widths.reduce((a,b)=>a+b,0)+Math.max(0,list.length-1)*separator)*10)/10);
  let x=0;
  return head+list.map((name,i)=>{
    let out=text(x,62,name,size,{font:serif,italic:true,spacing:-size*.028});
    x+=widths[i]*size;
    if(i<list.length-1) {
      out+=star(x+size*separator/2,62-size*.27,size*.27);
      x+=size*separator;
    } else if(list.length===1) {
      out+=star(x+size*.38,62-size*.27,size*.27);
    }
    return out;
  }).join('');
}
function activity(a,w){
  const date=new Date(a.asOf+'T00:00:00Z').toLocaleDateString('en-GB',{day:'2-digit',month:'short',timeZone:'UTC'}).toUpperCase();
  const values=[a.total,a.current,a.best], xs=[w*.18,w*.56,w*.87], labels=['contributions','streak','best'];
  return heading('ACTIVITY',w,date)+line(w*.38,34,w*.38,126,1.05,'#8e8a82')+line(w*.735,34,w*.735,126,1.05,'#8e8a82')+
    values.map((n,i)=>text(xs[i],88,n,Math.min(64,(i===0?228:163)/String(n).length),{font:serif,italic:true,spacing:-1.9,anchor:'middle'})+
    text(xs[i],123,labels[i],22,{anchor:'middle',fill:dim,spacing:-.4})).join('');
}
function record(spinning=true){
  let grooves='';
  for(let i=24;i<54;i+=3.8)grooves+='<circle r="'+i+'" fill="none" stroke="#52504c" stroke-width=".92"/>';
  return '<g transform="translate(57 91)"><g class="'+(spinning?'spin':'')+'"><circle r="55"/>'+grooves+
    '<path d="M-47 -23 A52 52 0 0 1 -19 -48 L-9 -22 A24 24 0 0 0 -21 -10Z M47 23 A52 52 0 0 1 19 48 L9 22 A24 24 0 0 0 21 10Z" fill="#ffffff" opacity=".14"/>'+
    '<circle r="19.8" fill="#f3efe8"/>'+star(0,0,13)+'<circle cx="9" cy="-7" r="1.8" fill="#121110"/><circle r="2" fill="#f3efe8"/></g></g>';
}
function music(song,w){
  if(!song){
    return heading('NOW PLAYING',w,'YANDEX MUSIC')+record(false)+
      text(132,80,'nothing playing',25,{weight:600,spacing:-.55})+
      text(132,119,'тишина',23,{fill:dim});
  }
  const rows=wrapTitle(song.title,(w-128)/24.5);
  return heading('NOW PLAYING',w,'YANDEX MUSIC')+record()+rows.map((s,i)=>text(132,(rows.length===2?64:80)+i*31,s,fit(s,25,w-132),{weight:600,spacing:-.55})).join('')+
    text(132,rows.length===2?133:119,short(song.artist,(w-132)/23),23,{fill:dim});
}
export function design(c,state,mobile=false) {
  const song=state.track;
  const [width,height]=mobile?[636,1540]:[1086,1448];
  const illustration=mobile
    ?'<image width="'+width+'" height="212" xlink:href="data:image/jpeg;base64,'+base64('header-ink.jpg')+'"/>'
    :shore(base64('background.jpg'))+petals(portrait(base64('character.webp')));
  const content=mobile?[
    group('links',42,250,links(c,418),1.24),
    group('stack',42,505,stack(c,418),1.32),
    group('projects',42,780,projects(c,state,440),1.25),
    group('activity',42,920,activity(state.activity,440),1.25),
    group('music',42,1120,music(song,440),1.25)
  ]:[
    group('links',45,263,links(c,383),1.04),
    group('stack',45,455,stack(c,383)),
    group('projects',45,672,projects(c,state,450)),
    group('activity',45,811,activity(state.activity,465)),
    group('music',45,1006,music(song,490))
  ];
  return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" role="img" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'" fill="'+black+'">\n'+
    '<title>shidot3m</title>\n<desc>'+esc(c.stack.join(' · ')+' · '+(song?song.artist+' — '+song.title:'nothing playing'))+'</desc>\n'+
    '<rect width="100%" height="100%" fill="#f4f0e9"/>\n'+
    '<style>@keyframes shido-spin{to{transform:rotate(360deg)}}.spin{transform-origin:0 0;animation:shido-spin 7s linear infinite}'+
    '@media (prefers-reduced-motion:reduce){svg *{animation:none!important}}</style>\n'+
    illustration+'\n'+content.join('\n')+'\n</svg>\n';
}
