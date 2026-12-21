// Three depths share a gust. Keep the two dark flights outside the type column.
const paths=`<style>
  @keyframes drift{
    0%{opacity:0;transform:translate(0,0)}
    15%{opacity:.9;transform:translate(56px,-18px)}
    38%{transform:translate(134px,-56px)}
    61%{transform:translate(212px,-47px)}
    78%{opacity:.8;transform:translate(290px,-72px)}
    100%{opacity:0;transform:translate(360px,-110px)}
  }
  @keyframes tumble{
    0%,100%{transform:rotate(-25deg) scaleY(.95)}
    28%{transform:rotate(18deg) scaleY(.14)}
    54%{transform:rotate(43deg) scaleY(.85)}
    77%{transform:rotate(-14deg) scaleY(.24)}
  }
  .petal{opacity:0;animation:drift 8.6s linear infinite}
  .petal use{animation:tumble 3.2s ease-in-out infinite}
  g:nth-child(even)>.petal use{animation-direction:reverse;animation-duration:4.3s}
</style>
<defs>
  <g id="petal">
    <path d="M-11 5Q-4 -5 5 -4L10 -5Q8 2 -1 3Z"/>
    <path d="M-7 3Q0 -1 7 -3Q0 0 -7 3" fill="#928d82"/>
  </g>
</defs>`;

function flight(x,y,size,delay,duration) {
  return `<g transform="translate(${x} ${y})">
    <g class="petal" style="animation-delay:-${delay}s;animation-duration:${duration}s">
      <g transform="scale(${size})"><use xlink:href="#petal"/></g>
    </g>
  </g>`;
}

export function petals(character) {
  return `${paths}
    <g fill="#252222">
      ${flight(439,233,.73,1.3,8.6)}
      ${flight(452,163,.38,4,10.4)}
      ${flight(-30,1300,.53,5.6,12.4)}
      ${flight(179,1290,.82,1.2,10.8)}
    </g>
    ${character}
    <g fill="#fdf7e9" opacity=".8">
      ${flight(492,493,.32,.5,7.8)}
      ${flight(577,663,.68,5.1,8.6)}
      ${flight(602,1120,.4,6.8,9.5)}
      ${flight(570,1310,1.13,3.8,6.9)}
    </g>`;
}
