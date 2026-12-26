import React from "react";
export default function Illustration() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 500 390"
      fill="none"
      stroke="#172c23"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <pattern
          id="shade"
          width="4"
          height="4"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(35)"
        >
          <path d="M0 0V4" strokeWidth="1.3" />
        </pattern>
        <pattern
          id="mesh"
          width="19"
          height="19"
          patternUnits="userSpaceOnUse"
          patternTransform="skewX(-10)"
        >
          <path d="M0 19V0H19" strokeWidth="3" />
        </pattern>
      </defs>
      {Array.from({ length: 10 }, (_, i) => (
        <ellipse
          key={i}
          cx="248"
          cy={348 + i}
          rx={156 - i * i}
          ry="1"
          strokeWidth=".65"
        />
      ))}
      <g transform="rotate(-7 250 200)">
        <path
          d="M107 305L354 305Q383 304 373 276L315 86Q310 72 324 71H395"
          strokeWidth="10"
        />
        <path
          d="M107 303H356Q380 303 371 277L313 86Q308 70 324 69H395"
          stroke="#faf9f3"
          strokeWidth="4"
        />
        <rect x="345" y="60" width="85" height="19" rx="9" fill="#14724f" />
        <path d="M351 65H423" stroke="#e0ffdb" />
        {[140, 333].map((a) => (
          <g key={a} transform={"translate(" + a + " 330)"}>
            <path d="M-14 -28L-9 0H10L15 -28Z" fill="url(#shade)" />
            <circle cx="6" r="21" fill="#152a20" />
            <circle r="21" fill="ivory" />
            <circle r="17" fill="url(#shade)" />
            <circle r="9" fill="#fff" />
            <circle r="4" fill="#152a20" />
          </g>
        ))}
        <path d="M114 277L371 277L328 122L49 122Z" fill="url(#shade)" />
        <g transform="rotate(-9 190 160)">
          <path
            d="M110 224V48L119 54L128 48L137 54L146 48L155 54L164 48L173 54L182 48L191 54L200 48L209 54L218 48L227 54L236 48V224Z"
            fill="#fffef5"
          />
          <path d="M118 70H226M118 75H226M122 92H177M208 92H222M122 106H165M205 106H222M122 120H180M204 120H222M122 134H158M205 134H222" />
          <path d="M118 80V200" stroke="url(#shade)" strokeWidth="10" />
        </g>
        <g transform="rotate(19 260 152)">
          <path d="M209 205V91L259 48L309 91V205Z" fill="#158357" />
          <circle cx="259" cy="73" r="6" fill="#faf9f3" />
          <path d="M259 73Q212 -28 270 13Q299 32 265 54" />
          <g stroke="#fffef3" strokeWidth="6">
            <circle cx="240" cy="119" r="10" />
            <circle cx="277" cy="153" r="10" />
            <path d="M238 159L278 112" />
          </g>
        </g>
        <path
          d="M43 122L102 277H351L303 122Z"
          fill="#fcfbf3"
          fillOpacity=".72"
        />
        <path d="M43 122L102 277H351L303 122Z" fill="url(#mesh)" />
        <path
          d="M43 122L102 277H351L303 122ZM44 130H305M101 270H348M303 122H329M351 277H372"
          strokeWidth="4"
        />
      </g>
      <path
        d="M53 65L66 82M41 91L58 96M83 56L84 75M405 201Q477 198 439 246Q420 263 420 237Q427 217 467 257M450 254L467 258L465 240"
        stroke="#13744c"
        strokeWidth="3"
      />
    </svg>
  );
}
