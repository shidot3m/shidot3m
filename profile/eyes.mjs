// Both lids share the same clock. A short second blink follows the second beat.
const beats=[15,48,50.4,79];
const times=(...offsets)=>beats.flatMap(beat=>offsets.map(dt=>(beat+dt).toFixed(2)+'%')).join(',');

function layer(name,fill,open,closed) {
  return `<style>
    @keyframes ${name}{
      0%,${times(0,1.55)},100%{opacity:0;d:path("${open}")}
      ${times(.13,1.33)}{opacity:1}
      ${times(.46,.79)}{d:path("${closed}")}
    }
    .${name}{opacity:0;animation:${name} 16s ease-in-out infinite}
  </style><path class="${name}" fill="${fill}" d="${closed}"/>`;
}

export function eyes() {
  // Keep the bottom lash line and move the upper lid over the original iris.
  const skin=layer('blink','url(#eyeshadow)',
    'M701 129Q730 129 745 141Q722 136 701 129Z M777 148Q785 136 831 134Q793 141 777 148Z',
    'M701 129Q730 129 745 141Q711 154 701 129Z M777 148Q785 136 831 134Q807 166 777 148Z');
  const lash=layer('lash','#110f10',
    'M700 128C712 136 736 131 745 142Q740 140 737 141Q719 143 708 138L705 139L706 137Z '+
    'M777 148C789 136 815 141 831 134L825 140L827 140Q811 147 787 148L784 149L785 148Z',
    'M700 128C710 144 723 146 745 141Q740 143 737 144Q719 150 710 144L706 145L708 143Z '+
    'M777 148C793 154 810 154 831 134L823 145L827 144Q814 159 790 153L788 155L788 152Z');
  return `<defs>
    <linearGradient id="eyeshadow" x2="0" y2="1">
      <stop stop-color="#decab8"/><stop offset=".48" stop-color="#f8ecdf"/><stop offset="1" stop-color="#e7d4c2"/>
    </linearGradient>
  </defs>${skin}${lash}`;
}
