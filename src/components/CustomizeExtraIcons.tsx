import React from 'react';

interface Props {
  kind: 'outfit' | 'hat' | 'ear' | 'pack' | 'glasses' | 'scarf';
  id: string;
}

/**
 * Bold, playful inline SVG icons for all 24 new creative outfits & accessories.
 */
export const CustomizeExtraIcon: React.FC<Props> = ({ kind, id }) => {
  if (kind === 'outfit') {
    switch (id) {
      case 'frog_raincoat':
        return (
          <g>
            <path d="M12 10 Q22 4 32 10 L36 33 H8 Z" fill="#4cb050" stroke="#2d6e30" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M14 9 Q22 15 30 9" fill="none" stroke="#ffcf40" strokeWidth="2.8" />
            <rect x="11" y="22" width="7" height="6" rx="1.5" fill="#ffcf40" />
            <rect x="26" y="22" width="7" height="6" rx="1.5" fill="#ffcf40" />
            <circle cx="22" cy="17" r="1.6" fill="#ffcf40" />
            <circle cx="22" cy="24" r="1.6" fill="#ffcf40" />
          </g>
        );
      case 'bee_costume':
        return (
          <g>
            <ellipse cx="9" cy="18" rx="6" ry="4" fill="#e6f5ff" stroke="#7fb3d5" strokeWidth="1.2" transform="rotate(-18 9 18)" />
            <ellipse cx="35" cy="18" rx="6" ry="4" fill="#e6f5ff" stroke="#7fb3d5" strokeWidth="1.2" transform="rotate(18 35 18)" />
            <path d="M12 10 Q22 5 32 10 L35 32 H9 Z" fill="#ffd230" stroke="#262120" strokeWidth="1.6" strokeLinejoin="round" />
            <rect x="10" y="16" width="24" height="4.5" fill="#262120" />
            <rect x="9" y="24" width="26" height="4.5" fill="#262120" />
          </g>
        );
      case 'dino_onesie':
        return (
          <g>
            <path d="M12 10 Q22 5 32 10 L35 33 H9 Z" fill="#3ba89e" stroke="#20635d" strokeWidth="1.6" strokeLinejoin="round" />
            <ellipse cx="22" cy="23" rx="8" ry="8" fill="#fff1c9" />
            <polygon points="33,12 39,14 33,17" fill="#ff785a" />
            <polygon points="34,19 40,21 34,24" fill="#ff785a" />
            <polygon points="34,26 40,28 34,31" fill="#ff785a" />
          </g>
        );
      case 'strawberry_dress':
        return (
          <g>
            <path d="M12 10 Q22 5 32 10 L36 33 H8 Z" fill="#e8435b" stroke="#8f2131" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M13 10 Q17 15 22 10 Q27 15 31 10" fill="#4ca64e" stroke="#2e6b30" strokeWidth="1.2" />
            <circle cx="17" cy="21" r="1.4" fill="#ffe57a" />
            <circle cx="26" cy="20" r="1.4" fill="#ffe57a" />
            <circle cx="22" cy="27" r="1.4" fill="#ffe57a" />
            <path d="M8 32 Q15 35 22 32 Q29 35 36 32" fill="none" stroke="#fffaf2" strokeWidth="2.5" />
          </g>
        );
      case 'chef_apron':
        return (
          <g>
            <path d="M12 10 Q22 5 32 10 L35 33 H9 Z" fill="#faf7f2" stroke="#8c7a6b" strokeWidth="1.5" strokeLinejoin="round" />
            <rect x="14" y="13" width="16" height="19" rx="2" fill="#d96e52" />
            <path d="M17 24 Q22 19 27 24" fill="none" stroke="#f0b65c" strokeWidth="3.2" strokeLinecap="round" />
          </g>
        );
      case 'disco_jacket':
        return (
          <g>
            <path d="M11 10 Q22 4 33 10 L36 33 H8 Z" fill="#a838c9" stroke="#59196e" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M14 9 L22 15 L30 9" fill="none" stroke="#ffcf40" strokeWidth="2.6" />
            <path d="M15 20 l1.5 3 3 1.5 -3 1.5 -1.5 3 -1.5 -3 -3 -1.5 3 -1.5z" fill="#63f5ff" />
            <path d="M28 17 l1.3 2.5 2.5 1.3 -2.5 1.3 -1.3 2.5 -1.3 -2.5 -2.5 -1.3 2.5 -1.3z" fill="#ffcf40" />
          </g>
        );
      case 'nye_tuxedo':
        return (
          <g>
            <path d="M12 10 L17 7 L27 7 L32 10 L38 18 L32 22 L30 18 L30 34 L14 34 L14 18 L12 22 L6 18 Z" fill="#161b2a" stroke="#0b0e17" strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="18,8 26,8 23.5,25 20.5,25" fill="#faf8f2" />
            <polygon points="14,10 18,8 20.5,23 15.5,19" fill="#0b0e17" stroke="#ffd45c" strokeWidth="0.7" />
            <polygon points="30,10 26,8 23.5,23 28.5,19" fill="#0b0e17" stroke="#ffd45c" strokeWidth="0.7" />
            <polygon points="18,10 22,12.2 18,14.4" fill="#ffd45c" />
            <polygon points="26,10 22,12.2 26,14.4" fill="#ffd45c" />
            <circle cx="22" cy="12.2" r="1.5" fill="#f5b82e" />
            <circle cx="22" cy="17.5" r="1.1" fill="#ffd45c" />
            <circle cx="22" cy="21.5" r="1.1" fill="#ffd45c" />
            <rect x="14" y="27" width="16" height="3.2" fill="#ffd45c" />
          </g>
        );
      case 'nye_sequin_gown':
        return (
          <g>
            <path d="M14 9 Q22 5 30 9 L37 34 H7 Z" fill="#f0c05a" stroke="#9e6d18" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M12 22 H32" stroke="#fff6db" strokeWidth="3" />
            <circle cx="17" cy="14" r="1.5" fill="#fff7d6" />
            <circle cx="23" cy="15" r="1.5" fill="#f59b84" />
            <circle cx="28" cy="13" r="1.5" fill="#fff7d6" />
            <circle cx="15" cy="28" r="1.6" fill="#fff7d6" />
            <circle cx="22" cy="29" r="1.6" fill="#a8f0ff" />
            <circle cx="29" cy="28" r="1.6" fill="#fff7d6" />
            <path d="M22 10 l1.2 2.4 2.4 1.2 -2.4 1.2 -1.2 2.4 -1.2 -2.4 -2.4 -1.2 2.4 -1.2z" fill="#ffffff" />
          </g>
        );
      case 'nye_firework_sweater':
        return (
          <g>
            <path d="M12 10 L17 7 L27 7 L32 10 L38 18 L32 22 L30 18 L30 34 L14 34 L14 18 L12 22 L6 18 Z" fill="#161e4a" stroke="#0c1130" strokeWidth="1.5" strokeLinejoin="round" />
            <rect x="14" y="30" width="16" height="3" fill="#ffd54f" />
            <path d="M16 11 Q22 14 28 11" fill="none" stroke="#ffd54f" strokeWidth="2.2" />
            {/* Gold firework burst */}
            <g stroke="#ffd54f" strokeWidth="1.2" strokeLinecap="round">
              <line x1="22" y1="15" x2="22" y2="23" />
              <line x1="18" y1="19" x2="26" y2="19" />
              <line x1="19.2" y1="16.2" x2="24.8" y2="21.8" />
              <line x1="24.8" y1="16.2" x2="19.2" y2="21.8" />
            </g>
            <circle cx="22" cy="19" r="1.5" fill="#ffffff" />
            <circle cx="16.5" cy="25.5" r="1.5" fill="#ff66a3" />
            <circle cx="27.5" cy="25" r="1.5" fill="#5ce6ff" />
          </g>
        );
    }
  }

  if (kind === 'hat') {
    switch (id) {
      case 'frog_hood':
        return (
          <g>
            <path d="M7 29 Q7 13 22 13 Q37 13 37 29 Z" fill="#52b84e" stroke="#2a6e28" strokeWidth="1.6" />
            <circle cx="14" cy="14" r="5.5" fill="#52b84e" stroke="#2a6e28" strokeWidth="1.4" />
            <circle cx="30" cy="14" r="5.5" fill="#52b84e" stroke="#2a6e28" strokeWidth="1.4" />
            <circle cx="14" cy="14" r="3.4" fill="#fff" />
            <circle cx="30" cy="14" r="3.4" fill="#fff" />
            <circle cx="14.5" cy="14" r="1.7" fill="#141414" />
            <circle cx="29.5" cy="14" r="1.7" fill="#141414" />
            <ellipse cx="11" cy="24" rx="2.8" ry="1.6" fill="#ff8fa3" />
            <ellipse cx="33" cy="24" rx="2.8" ry="1.6" fill="#ff8fa3" />
          </g>
        );
      case 'dino_crown':
        return (
          <g>
            <polygon points="8,30 10,12 17,20 22,9 27,20 34,12 36,30" fill="#f5c842" stroke="#996d12" strokeWidth="1.6" strokeLinejoin="round" />
            <circle cx="15" cy="25" r="2" fill="#ff476f" />
            <circle cx="22" cy="25" r="2" fill="#45d1ff" />
            <circle cx="29" cy="25" r="2" fill="#62ed85" />
          </g>
        );
      case 'rubber_duck_hat':
        return (
          <g>
            <ellipse cx="22" cy="26" rx="12" ry="7.5" fill="#ffe033" stroke="#9e7810" strokeWidth="1.5" />
            <circle cx="25" cy="16" r="7" fill="#ffe033" stroke="#9e7810" strokeWidth="1.5" />
            <ellipse cx="32" cy="17.5" rx="4" ry="2" fill="#f27024" />
            <rect x="20" y="7" width="10" height="4" rx="1.5" fill="#fff" stroke="#1f3666" strokeWidth="1.2" />
            <circle cx="27.5" cy="15" r="1.3" fill="#111" />
          </g>
        );
      case 'propeller_cap':
        return (
          <g>
            <line x1="22" y1="8" x2="22" y2="15" stroke="#dba942" strokeWidth="2.4" />
            <ellipse cx="22" cy="8" rx="12" ry="2.4" fill="#ffcf3d" stroke="#a67c14" strokeWidth="1.2" />
            <circle cx="22" cy="8" r="2.2" fill="#e63946" />
            <path d="M9 28 Q9 14 22 14 Q35 14 35 28 Z" fill="#ff5a5f" stroke="#5c2828" strokeWidth="1.5" />
            <path d="M16 15 Q22 14 22 28 H13 Q13 18 16 15 Z" fill="#ffca3a" />
            <path d="M22 14 Q28 14 31 28 H22 Z" fill="#8ac926" />
            <rect x="8" y="27" width="28" height="4" rx="2" fill="#2d7bd6" />
          </g>
        );
      case 'carrot_top_hat':
        return (
          <g>
            <path d="M22 12 C16 5 18 3 22 9 C26 3 28 5 22 12 Z" fill="#4ba346" stroke="#286125" strokeWidth="1.2" />
            <rect x="13" y="12" width="18" height="17" rx="2.5" fill="#f07d24" stroke="#8c420e" strokeWidth="1.5" />
            <rect x="13" y="24" width="18" height="4" fill="#4ba346" />
            <rect x="7" y="28" width="30" height="4.5" rx="2.2" fill="#f07d24" stroke="#8c420e" strokeWidth="1.5" />
          </g>
        );
      case 'pancake_hat':
        return (
          <g>
            <ellipse cx="22" cy="28" rx="14" ry="4.5" fill="#d99442" stroke="#7d4a1e" strokeWidth="1.4" />
            <ellipse cx="22" cy="23" rx="13.5" ry="4.5" fill="#e8ad5e" stroke="#7d4a1e" strokeWidth="1.4" />
            <ellipse cx="22" cy="18" rx="13" ry="4.2" fill="#f0c175" stroke="#7d4a1e" strokeWidth="1.4" />
            <path d="M13 18 Q22 22 31 18 C32 21 29 26 27 26 C25 26 26 21 22 21 C19 21 19 28 16 28 C14 28 14 22 12 22 Z" fill="#6e3112" />
            <rect x="17" y="11" width="10" height="5" rx="1.4" fill="#ffe86e" stroke="#9e7a18" strokeWidth="1.1" transform="rotate(-6 22 13)" />
          </g>
        );
    }
  }

  if (kind === 'ear') {
    switch (id) {
      case 'tiny_butterflies':
        return (
          <g>
            <ellipse cx="10" cy="17" rx="5" ry="6" fill="#ffa685" stroke="#a65238" strokeWidth="1.2" transform="rotate(-20 10 17)" />
            <ellipse cx="16" cy="17" rx="4" ry="5" fill="#ffb899" stroke="#a65238" strokeWidth="1.2" transform="rotate(20 16 17)" />
            <ellipse cx="28" cy="17" rx="4" ry="5" fill="#7fd8ff" stroke="#367a99" strokeWidth="1.2" transform="rotate(-20 28 17)" />
            <ellipse cx="34" cy="17" rx="5" ry="6" fill="#a1e4ff" stroke="#367a99" strokeWidth="1.2" transform="rotate(20 34 17)" />
          </g>
        );
      case 'jingle_bells':
        return (
          <g>
            <circle cx="14" cy="24" r="6" fill="#ffcf40" stroke="#996e14" strokeWidth="1.4" />
            <circle cx="30" cy="24" r="6" fill="#ffcf40" stroke="#996e14" strokeWidth="1.4" />
            <path d="M10 16 L18 16" stroke="#d93855" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M26 16 L34 16" stroke="#d93855" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        );
      case 'mini_sprouts':
        return (
          <g>
            <path d="M16 28 Q15 16 10 14 Q16 11 19 19" fill="#66c44f" stroke="#2f6e20" strokeWidth="1.3" />
            <path d="M28 28 Q29 16 34 14 Q28 11 25 19" fill="#66c44f" stroke="#2f6e20" strokeWidth="1.3" />
          </g>
        );
    }
  }

  if (kind === 'pack') {
    switch (id) {
      case 'strawberry_bag':
        return (
          <g>
            <path d="M20 7 Q10 8 9 19 Q9 31 20 34 Q31 31 31 19 Q30 8 20 7 Z" fill="#e63c55" stroke="#851c2c" strokeWidth="1.5" />
            <path d="M11 11 Q20 15 29 11 Q25 6 20 8 Q15 6 11 11 Z" fill="#4ba84b" stroke="#275c27" strokeWidth="1.2" />
            <circle cx="15" cy="19" r="1.4" fill="#ffe066" />
            <circle cx="24" cy="19" r="1.4" fill="#ffe066" />
            <circle cx="20" cy="26" r="1.4" fill="#ffe066" />
          </g>
        );
      case 'turtle_shell':
        return (
          <g>
            <ellipse cx="20" cy="20" rx="13" ry="15" fill="#dba866" stroke="#6e4b20" strokeWidth="1.5" />
            <ellipse cx="20" cy="19" rx="10" ry="12" fill="#3a8c4e" stroke="#1f542c" strokeWidth="1.4" />
            <polygon points="20,12 25,16 25,22 20,26 15,22 15,16" fill="#286638" />
          </g>
        );
      case 'rocket_pack':
        return (
          <g>
            <polygon points="10,12 14,4 18,12" fill="#8896a6" stroke="#424e59" strokeWidth="1.2" />
            <polygon points="22,12 26,4 30,12" fill="#8896a6" stroke="#424e59" strokeWidth="1.2" />
            <rect x="10" y="12" width="8" height="17" rx="2.5" fill="#f27b26" stroke="#8c400e" strokeWidth="1.3" />
            <rect x="22" y="12" width="8" height="17" rx="2.5" fill="#f27b26" stroke="#8c400e" strokeWidth="1.3" />
            <polygon points="11,29 14,36 17,29" fill="#ffcf33" />
            <polygon points="23,29 26,36 29,29" fill="#ffcf33" />
          </g>
        );
    }
  }

  if (kind === 'glasses') {
    switch (id) {
      case 'monocle':
        return (
          <g>
            <circle cx="29" cy="14" r="7.5" fill="#cceeff" fillOpacity="0.65" stroke="#d9a62e" strokeWidth="2.4" />
            <path d="M35.5 18 Q39 25 36 30" fill="none" stroke="#d9a62e" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );
      case 'pixel_shades':
        return (
          <g>
            <rect x="6" y="10" width="36" height="4" fill="#16191f" />
            <rect x="8" y="13" width="13" height="8" fill="#16191f" />
            <rect x="27" y="13" width="13" height="8" fill="#16191f" />
            <rect x="10" y="14" width="4" height="2" fill="#fff" />
            <rect x="29" y="14" width="4" height="2" fill="#fff" />
          </g>
        );
      case 'googly_glasses':
        return (
          <g>
            <line x1="20" y1="15" x2="28" y2="15" stroke="#333" strokeWidth="2" />
            <circle cx="14" cy="15" r="8" fill="#fff" stroke="#ff6b8b" strokeWidth="2.4" />
            <circle cx="34" cy="15" r="8" fill="#fff" stroke="#ff6b8b" strokeWidth="2.4" />
            <circle cx="12" cy="13" r="3" fill="#111" />
            <circle cx="36" cy="17" r="3" fill="#111" />
          </g>
        );
      case 'nye_2027':
        return (
          <g>
            <circle cx="14" cy="15" r="6.5" fill="#2a236b" fillOpacity="0.65" />
            <circle cx="32" cy="15" r="6.5" fill="#2a236b" fillOpacity="0.65" />
            <line x1="6" y1="15" x2="40" y2="15" stroke="#b88414" strokeWidth="2.4" />
            <text
              x="23"
              y="20.5"
              textAnchor="middle"
              fontSize="15.5"
              fontWeight="900"
              fontFamily="system-ui, -apple-system, sans-serif"
              fill="#ffd75e"
              stroke="#1a1f3d"
              strokeWidth="2.2"
              paintOrder="stroke"
              letterSpacing="-0.5"
            >
              2027
            </text>
            <path d="M4 6 l0.9 1.8 1.8 0.9 -1.8 0.9 -0.9 1.8 -0.9 -1.8 -1.8 -0.9 1.8 -0.9z" fill="#ffe875" />
            <path d="M42 6 l0.9 1.8 1.8 0.9 -1.8 0.9 -0.9 1.8 -0.9 -1.8 -1.8 -0.9 1.8 -0.9z" fill="#ffe875" />
          </g>
        );
    }
  }

  if (kind === 'scarf') {
    switch (id) {
      case 'carrot_bowtie':
        return (
          <g>
            <polygon points="6,10 20,16 6,22" fill="#f07d2b" stroke="#8a420e" strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="34,10 20,16 34,22" fill="#f07d2b" stroke="#8a420e" strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="20" cy="16" r="4.5" fill="#4ba346" stroke="#286125" strokeWidth="1.3" />
          </g>
        );
      case 'bacon_scarf':
        return (
          <g>
            <path d="M5 10 Q14 6 22 10 Q30 14 35 10 L35 22 Q28 26 20 22 Q12 18 5 22 Z" fill="#b83e32" stroke="#6e1f17" strokeWidth="1.3" />
            <path d="M5 15 Q14 11 22 15 Q30 19 35 15" fill="none" stroke="#f7d8b5" strokeWidth="3" />
          </g>
        );
      case 'rainbow_boa':
        return (
          <g>
            <circle cx="9" cy="16" r="6" fill="#ff5f96" />
            <circle cx="15" cy="15" r="6" fill="#ff9d42" />
            <circle cx="21" cy="16" r="6" fill="#ffe04d" />
            <circle cx="27" cy="15" r="6" fill="#62d982" />
            <circle cx="32" cy="16" r="6" fill="#52b8ff" />
          </g>
        );
    }
  }

  return null;
};
