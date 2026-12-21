// Cubic ink strokes in portrait coordinates. The two sides share a root and a
// tip, so fine strands taper even when the wind bends them in opposite arcs.
const wisps=[
  [684,18, 632,85, 558,106, 617,181, 1.6,10],
  [672,32, 615,129, 610,176, 669,196, 2.8,7],
  [744,40, 747,85, 733,108, 760,128, 1.45,5],
  [683,83, 685,144, 723,177, 745,169, 1.7,8],
  [693,143, 699,215, 808,281, 878,267, 2.4,16],
  [830,-8, 927,75, 977,144, 1113,18, 4,25],
  [888,39, 957,122, 1024,46, 1110,81, 1.9,28],
  [848,104, 920,208, 1031,122, 1104,175, 3,18],
  [875,169, 962,218, 983,308, 1109,203, 5,22],
  [884,181, 985,294, 1019,301, 1114,236, 1.8,21],
  [858,172, 906,301, 1054,281, 1101,417, 3,15],
  [688,117, 695,298, 955,461, 1112,284, 4.8,33],
  [691,137, 734,317, 958,459, 1110,289, 1.7,37],
  [1026,834, 1082,911, 1100,955, 1030,977, 2.1,14]
];
const sheen=[
  [844,25, 914,108, 1012,143, 1100,95, 1.2,18],
  [825,68, 895,162, 1030,130, 1100,205, 1,13],
  [702,196, 733,282, 827,346, 944,283, 1.1,9],
  [710,227, 758,305, 892,432, 1011,336, 1.3,14],
  [688,117, 695,298, 955,461, 1112,284, .85,33]
];

function stroke([x,y,a,b,c,d,u,v,width,lift],root,bend,tip) {
  const length=Math.hypot(u-x,v-y);
  const dx=width*(v-y)/length, dy=width*(x-u)/length;
  const point=(x,y)=>`${Number(x.toFixed(1))} ${Number(y.toFixed(1))}`;
  b-=lift*root;
  d-=lift*bend;
  v-=lift*tip;
  return 'M'+x+' '+y+'C'+point(a+dx,b+dy)+' '+point(c+dx,d+dy)+' '+point(u,v)+
    'C'+point(c-dx,d-dy)+' '+point(a-dx,b-dy)+' '+x+' '+y+'Z';
}

// Each gust reaches the tips after the bends, then the tips briefly overshoot.
const gust=[
  ['0%,100%',0,0,0],['14%',.24,.32,.08],['28%',.35,.96,.58],
  ['38%',.14,.72,1],['52%',-.06,.06,.36],['64%',.09,-.08,-.14],
  ['77%',.16,.5,.18],['86%',.02,.16,.59]
];

function bundle(name,paths,fill,delay) {
  const frames=gust.map(([time,root,bend,tip])=>{
    const shape=paths.map(path=>stroke(path,root,bend,tip)).join('');
    return time+'{d:path("'+shape+'")}';
  });
  const still=paths.map(path=>stroke(path,0,0,0)).join('');
  return `<style>@keyframes ${name}{${frames.join('')}}
    .${name}{animation:${name} 8.6s ease-in-out ${delay}s infinite}
  </style><path class="${name}" d="${still}" fill="${fill}"/>`;
}

export function locks() {
  return bundle('wisps',wisps,'#0e0d10',0)+bundle('sheen',sheen,'#fff5',.34);
}
