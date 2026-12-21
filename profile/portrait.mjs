import {eyes} from './eyes.mjs';
import {locks} from './locks.mjs';

const motion=`<style>
  @keyframes breathe{
    0%,100%{transform:scaleY(1)}
    38%{transform:scaleY(1.009)}
    84%{transform:scaleY(1.0004)}
  }
  @keyframes lean{
    0%,100%{transform:skewX(0)}
    32%{transform:skewX(-.36deg)}
    63%{transform:skewX(-.04deg)}
    81%{transform:skewX(-.17deg)}
  }
  @keyframes breeze{
    0%,100%{transform:skewY(0)}
    15%{transform:skewY(-.18deg)}
    34%{transform:skewY(-5.4deg)}
    49%{transform:skewY(-3.2deg)}
    64%{transform:skewY(0)}
    81%{transform:skewY(-2.8deg)}
  }
  @keyframes undertow{
    0%,100%{transform:skewY(0)}
    36%{transform:skewY(-2.35deg)}
    62%{transform:skewY(-.14deg)}
    84%{transform:skewY(-1.3deg)}
  }
  @keyframes hem{
    0%,100%{transform:skewX(0)}
    40%{transform:skewX(1.5deg)}
    69%{transform:skewX(.04deg)}
    87%{transform:skewX(.7deg)}
  }
  @keyframes swing{
    0%,100%{transform:rotate(0)}
    34%{transform:rotate(-5deg)}
    54%{transform:rotate(1.6deg)}
    69%{transform:rotate(-.8deg)}
    81%{transform:rotate(.4deg)}
  }
  @keyframes glint{
    0%,33%,39%,100%{opacity:0;transform:scale(.3)}
    35%{opacity:.94;transform:scale(.72)}
  }
  .character,.torso,.hem{transform-origin:0 860px}
  .character{animation:breathe 5.6s ease-in-out infinite}
  .torso{animation:lean 8.6s ease-in-out infinite}
  .hem{animation:hem 8.6s ease-in-out infinite}
  .hair,.under{transform-origin:900px 0}
  .hair{animation:breeze 8.6s ease-in-out infinite}
  .under{animation:undertow 8.6s ease-in-out infinite}
  .pendant{transform-origin:757px 367px;animation:swing 4.3s ease-in-out infinite}
  .glint{opacity:0;transform-origin:757px 380px;animation:glint 8.6s ease-out infinite}
</style>`;

// Keep the bail fixed to the last link. The original cross is under the shirt ink.
const pendant=`<path fill="#0d0c0e" d="M741 373L752 374L754 369H760V374L773 376V386L761 385V411H752V385L741 384Z"/>
<g class="pendant">
  <path fill="none" stroke="#fffdf8" stroke-width="3" d="M757 370L756 408M743 379L769 381"/>
  <path class="glint" fill="white" d="M757 360Q758 379 772 380Q758 381 757 400Q756 381 742 380Q756 379 757 360"/>
</g>`;

export function portrait(webp) {
  // Split inside solid ink, leaving a small overlap for antialiasing and wind.
  return `${motion}<defs>
    <image id="portrait" width="1086" height="1448" xlink:href="data:image/webp;base64,${webp}"/>
    <clipPath id="coat"><path d="M0 0H903V161Q982 208 1086 165V864H0Z"/></clipPath>
    <clipPath id="inner"><path d="M900 133Q996 143 1086 157V174Q983 210 900 163Z"/></clipPath>
    <clipPath id="outer"><path d="M900 0H1086V177Q984 158 900 146Z"/></clipPath>
    <clipPath id="skirt"><path d="M0 860H1086V1448H0Z"/></clipPath>
  </defs>
  <g class="hem"><use xlink:href="#portrait" clip-path="url(#skirt)"/></g>
  <g class="character"><g class="torso">
    <use xlink:href="#portrait" clip-path="url(#coat)"/>
    <g class="under"><use xlink:href="#portrait" clip-path="url(#inner)"/></g>
    <g class="hair"><use xlink:href="#portrait" clip-path="url(#outer)"/></g>
    ${eyes()}${pendant}${locks()}
  </g></g>`;
}
