const water=`<style>
  @keyframes swell{
    0%,100%{transform:translateX(-1px) scaleY(1)}
    42%{transform:translateX(-7px) scaleY(1.17)}
    75%{transform:translateX(-4px) scaleY(.97)}
  }
  @keyframes breaker{
    0%,100%{transform:translate(-5px,0) scaleY(1)}
    34%{transform:translate(-1px,-1px) scaleY(1.14)}
    65%{transform:translate(-9px,3px) scaleY(.94)}
  }
  @keyframes wash{
    0%,100%{transform:translate(-2px,0) scaleY(1)}
    26%{transform:translate(-10px,4px) scaleY(.94)}
    70%{transform:translate(-4px,1px) scaleY(1.14)}
  }
  @keyframes glimmer{
    0%,100%{opacity:0;transform:translateY(-1px) scaleX(.7)}
    37%{opacity:1;transform:translateY(0) scaleX(1)}
    76%{opacity:0;transform:translateY(2px) scaleX(1.13)}
  }
  .swell{transform-origin:0 1371px;animation:swell 5.6s ease-in-out infinite}
  .breaker{transform-origin:0 1412px;animation:breaker 4.3s ease-in-out infinite}
  .wash{transform-origin:0 1448px;animation:wash 5.6s ease-in-out -1.7s infinite}
  .shine path{transform-origin:310px 1400px;opacity:0;animation:glimmer 2.4s ease-in-out infinite}
  .shine path:nth-child(2){animation-duration:1.6s;animation-delay:-.8s}
  .shine path:nth-child(3){animation-duration:2.1s;animation-delay:-1.6s}
</style>
<defs>
  <clipPath id="swell"><path d="M0 1372H580V1409H0Z"/></clipPath>
  <clipPath id="breaker"><path d="M0 1399Q150 1396 306 1399T580 1400V1429H0Z"/></clipPath>
  <clipPath id="wash"><path d="M0 1427Q140 1422 290 1426T580 1427V1448H0Z"/></clipPath>
</defs>
<g class="swell"><use xlink:href="#print" clip-path="url(#swell)"/></g>
<g class="breaker"><use xlink:href="#print" clip-path="url(#breaker)"/></g>
<g class="wash"><use xlink:href="#print" clip-path="url(#wash)"/></g>
<g class="shine" fill="none" stroke="#fffdf5" stroke-linecap="round" stroke-width="1.7">
  <path d="M286 1373h9m8 0h4M329 1383h11M282 1398h15M299 1393h13m6 0h3M337 1412h13M232 1418h16M307 1428h18"/>
  <path d="M319 1378h11M305 1384h7M292 1389h15M264 1394h6m4 0h5M317 1399h19M279 1417h13m7 0h4M352 1421h12"/>
  <path d="M305 1371h15M285 1381h10M351 1386h6M303 1397h14M247 1404h12M298 1411h14M313 1423h10m3 0h9M235 1432h21"/>
</g>`;

const flight=`<style>
  @keyframes coast{
    0%{transform:translate(-50px,1332px)}
    26%{transform:translate(130px,1285px)}
    63%{transform:translate(392px,1310px)}
    100%{transform:translate(660px,1248px)}
  }
  @keyframes wing{
    0%,48%,100%{transform:rotate(0)}
    10%,32%{transform:rotate(28deg)}
    21%,43%{transform:rotate(-18deg)}
    77%{transform:rotate(-8deg)}
  }
  @keyframes glide{
    0%,100%{transform:translate(0,0) rotate(0)}
    43%{transform:translate(3px,-6px) rotate(-8deg)}
    81%{transform:translate(6px,2px) rotate(6deg)}
  }
  .flock{animation:coast 32s linear -21s infinite}
  .near{animation:glide 6.4s ease-in-out infinite}
  .middle{animation:glide 5.2s ease-in-out -2s infinite}
  .far{animation:glide 7.8s ease-in-out -5s infinite}
  .gull{animation:wing 3.8s ease-in-out infinite}
  .middle .gull{animation-duration:3.2s;animation-delay:-1s}
  .far .gull{animation-duration:4.3s;animation-delay:-2.7s}
</style>
<defs>
  <clipPath id="sky"><path d="M340 1242H450V1292H340Z"/></clipPath>
  <path id="wing" d="M-1 0Q5 -8 16 -4Q6 -4 1 2Z"/>
</defs>
<use xlink:href="#print" clip-path="url(#sky)" transform="translate(0 56)"/>`;

function gull(depth,pose) {
  return `<g transform="${pose}"><g class="${depth}">
    <use class="gull" xlink:href="#wing"/>
    <g transform="scale(-1 1)"><use class="gull" xlink:href="#wing"/></g>
    <path d="M-4 3L-2 0Q2 -3 5 1Z"/>
  </g></g>`;
}

export function shore(jpeg) {
  // Sample blank paper above the printed birds, then replace them with ink wings.
  return `<image id="print" width="1086" height="1448" xlink:href="data:image/jpeg;base64,${jpeg}"/>
  ${water}${flight}
  <g class="flock" transform="translate(425 1312)">
    ${gull('near','rotate(-13)')}
    ${gull('middle','translate(-29 21) rotate(-6) scale(.57)')}
    ${gull('far','translate(-66 25) rotate(4) scale(.48)')}
  </g>`;
}
