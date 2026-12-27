// Hand-drawn SVG sticker artwork — chunky outlines, slight tilts, retro scrapbook charm.
// Replaces emoji-as-artwork with bespoke cute illustrations.

export function goldenCharSVG(digit) {
  const isSix = String(digit) === '6';
  return `
  <div class="sticker-char ${isSix ? 'tilt-left' : 'tilt-right'}" aria-label="Golden ${digit}">
    <svg viewBox="0 0 180 190" class="char-svg" role="img" aria-label="Cute golden ${digit}">
      <!-- Little sparkle doodles -->
      <path d="M24 38 L28 24 L32 38 L46 42 L32 46 L28 60 L24 46 L10 42 Z" fill="#fff7e8" stroke="#0d1026" stroke-width="3.5" stroke-linejoin="round"/>
      <circle cx="152" cy="40" r="6" fill="#ff8fd0" stroke="#0d1026" stroke-width="3.5"/>
      <circle cx="158" cy="146" r="5" fill="#c5a8ff" stroke="#0d1026" stroke-width="3"/>
      <!-- Hard offset shadow digit -->
      <text x="96" y="156" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="168" fill="#0d1026" stroke="#0d1026" stroke-width="18" stroke-linejoin="round">${digit}</text>
      <!-- Deep gold extrusion -->
      <text x="92" y="152" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="168" fill="#c98817" stroke="#0d1026" stroke-width="10" stroke-linejoin="round">${digit}</text>
      <!-- Main golden face -->
      <text x="86" y="145" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="168" fill="#ffd45c" stroke="#0d1026" stroke-width="9" stroke-linejoin="round">${digit}</text>
      <!-- Gloss highlight stroke -->
      <path d="${isSix ? 'M66 56 Q80 34 102 36' : 'M54 38 L108 38'}" fill="none" stroke="#fff7e8" stroke-width="6.5" stroke-linecap="round" opacity="0.85"/>
      <!-- Cute eyes -->
      <g class="char-eyes">
        <ellipse cx="${isSix ? 72 : 84}" cy="${isSix ? 105 : 88}" rx="8.5" ry="10.5" fill="#0d1026"/>
        <ellipse cx="${isSix ? 106 : 114}" cy="${isSix ? 105 : 88}" rx="8.5" ry="10.5" fill="#0d1026"/>
        <circle cx="${isSix ? 69 : 81}" cy="${isSix ? 101 : 84}" r="3.2" fill="#fff7e8"/>
        <circle cx="${isSix ? 103 : 111}" cy="${isSix ? 101 : 84}" r="3.2" fill="#fff7e8"/>
      </g>
      <!-- Rosy cheeks -->
      <ellipse cx="${isSix ? 59 : 70}" cy="${isSix ? 118 : 101}" rx="8" ry="5" fill="#ff8fd0" opacity="0.9"/>
      <ellipse cx="${isSix ? 119 : 127}" cy="${isSix ? 118 : 101}" rx="8" ry="5" fill="#ff8fd0" opacity="0.9"/>
      <!-- Happy smile -->
      <path d="${isSix ? 'M80 120 Q89 131 98 120' : 'M91 102 Q99 113 107 102'}" fill="none" stroke="#0d1026" stroke-width="4.5" stroke-linecap="round"/>
      <!-- Tiny stick-figure waving arm -->
      <path d="${isSix ? 'M46 112 Q28 98 22 82' : 'M134 90 Q150 76 156 58'}" fill="none" stroke="#0d1026" stroke-width="6" stroke-linecap="round"/>
      <circle cx="${isSix ? 22 : 156}" cy="${isSix ? 82 : 58}" r="6.5" fill="#ffd45c" stroke="#0d1026" stroke-width="3.5"/>
    </svg>
  </div>`;
}

export function trophyStickerSVG() {
  return `
  <svg viewBox="0 0 88 88" class="trophy-svg" role="img" aria-label="Achievement trophy">
    <path d="M24 22 H64 V38 C64 52 54 58 44 58 C34 58 24 52 24 38 Z" fill="#ffd45c" stroke="#0d1026" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M24 28 H14 C12 40 16 46 26 46" fill="none" stroke="#ffd45c" stroke-width="8" stroke-linecap="round"/>
    <path d="M24 28 H14 C12 40 16 46 26 46" fill="none" stroke="#0d1026" stroke-width="4" stroke-linecap="round"/>
    <path d="M64 28 H74 C76 40 72 46 62 46" fill="none" stroke="#ffd45c" stroke-width="8" stroke-linecap="round"/>
    <path d="M64 28 H74 C76 40 72 46 62 46" fill="none" stroke="#0d1026" stroke-width="4" stroke-linecap="round"/>
    <rect x="38" y="57" width="12" height="12" fill="#c98817" stroke="#0d1026" stroke-width="4"/>
    <rect x="26" y="68" width="36" height="10" rx="3" fill="#4f86ff" stroke="#0d1026" stroke-width="4"/>
    <path d="M44 31 L47 38 L55 39 L49 44 L50.5 52 L44 48 L37.5 52 L39 44 L33 39 L41 38 Z" fill="#fff7e8" stroke="#0d1026" stroke-width="2.5" stroke-linejoin="round"/>
  </svg>`;
}

export function heartStickerSVG(size = 52) {
  return `
  <svg viewBox="0 0 64 60" width="${size}" height="${size * 0.94}" class="heart-sticker" role="img" aria-label="Hand-drawn heart">
    <path d="M32 54 C32 54 7 38 7 19 C7 9 15 5 22 5 C27 5 30 9 32 13 C34 9 37 5 42 5 C49 5 57 9 57 19 C57 38 32 54 32 54 Z"
      fill="#ff5cad" stroke="#0d1026" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M17 17 Q20 11 25 13" fill="none" stroke="#fff7e8" stroke-width="4" stroke-linecap="round"/>
    <circle cx="48" cy="18" r="2.6" fill="#ffd45c"/>
  </svg>`;
}

export function bouquetStickerSVG(size = 64) {
  return `
  <svg viewBox="0 0 80 86" width="${size}" height="${size * 1.07}" class="bouquet-sticker" role="img" aria-label="Ribboned flower bouquet">
    <!-- Paper wrap -->
    <path d="M16 40 L40 78 L64 40 Z" fill="#fff7e8" stroke="#0d1026" stroke-width="4" stroke-linejoin="round"/>
    <path d="M24 44 L40 76 L56 44" fill="none" stroke="#c5a8ff" stroke-width="3.5"/>
    <!-- Leaves -->
    <ellipse cx="22" cy="36" rx="9" ry="5" transform="rotate(-35 22 36)" fill="#5bb89a" stroke="#0d1026" stroke-width="3"/>
    <ellipse cx="58" cy="36" rx="9" ry="5" transform="rotate(35 58 36)" fill="#5bb89a" stroke="#0d1026" stroke-width="3"/>
    <!-- Flowers -->
    <circle cx="28" cy="28" r="10" fill="#ff8fd0" stroke="#0d1026" stroke-width="3.5"/>
    <circle cx="28" cy="28" r="3.5" fill="#ffd45c" stroke="#0d1026" stroke-width="2"/>
    <circle cx="52" cy="28" r="10" fill="#c5a8ff" stroke="#0d1026" stroke-width="3.5"/>
    <circle cx="52" cy="28" r="3.5" fill="#ffd45c" stroke="#0d1026" stroke-width="2"/>
    <circle cx="40" cy="19" r="11.5" fill="#ff5cad" stroke="#0d1026" stroke-width="3.5"/>
    <circle cx="40" cy="19" r="4" fill="#fff7e8" stroke="#0d1026" stroke-width="2"/>
    <!-- Ribbon bow -->
    <path d="M40 58 C30 50 24 58 34 64 Z" fill="#4f86ff" stroke="#0d1026" stroke-width="3"/>
    <path d="M40 58 C50 50 56 58 46 64 Z" fill="#4f86ff" stroke="#0d1026" stroke-width="3"/>
    <path d="M36 62 L30 76 M44 62 L50 76" stroke="#4f86ff" stroke-width="5" stroke-linecap="round"/>
    <path d="M36 62 L30 76 M44 62 L50 76" stroke="#0d1026" stroke-width="2" stroke-linecap="round"/>
    <circle cx="40" cy="60" r="4" fill="#ffd45c" stroke="#0d1026" stroke-width="2.5"/>
  </svg>`;
}

export function handIconHintSVG(mode) {
  if (mode === 'six_seven') {
    return `
    <svg viewBox="0 0 110 44" class="mini-hint-svg" aria-hidden="true">
      <g class="palm-bob-a">
        <path d="M18 28 Q26 18 38 22 L44 26 Q32 34 18 30 Z" fill="#4f86ff" stroke="#0d1026" stroke-width="3" stroke-linejoin="round"/>
        <path d="M29 14 L29 6 M25 10 L29 6 L33 10" stroke="#ffd45c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </g>
      <g class="palm-bob-b">
        <path d="M66 22 Q78 18 88 28 Q74 34 62 26 Z" fill="#c5a8ff" stroke="#0d1026" stroke-width="3" stroke-linejoin="round"/>
        <path d="M77 32 L77 40 M73 36 L77 40 L81 36" stroke="#ff8fd0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </g>
    </svg>`;
  }
  if (mode === 'heart') {
    return `
    <svg viewBox="0 0 72 44" class="mini-hint-svg" aria-hidden="true">
      <path d="M36 37 C22 28 14 21 16 13 C18 8 27 8 36 17 C45 8 54 8 56 13 C58 21 50 28 36 37 Z" fill="none" stroke="#ff8fd0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 4"/>
      <circle cx="36" cy="17" r="3" fill="#fff7e8"/>
      <circle cx="36" cy="36" r="3" fill="#ffd45c"/>
    </svg>`;
  }
  if (mode === 'fist') {
    return `
    <svg viewBox="0 0 64 44" class="mini-hint-svg" aria-hidden="true">
      <path d="M20 34 V20 C20 14 28 14 28 20 V22 C28 14 36 14 36 20 V22 C36 16 44 16 44 22 V30 C44 37 22 39 20 34 Z" fill="#c5a8ff" stroke="#0d1026" stroke-width="3" stroke-linejoin="round"/>
      <path d="M32 14 V6 M28 10 L32 6 L36 10" stroke="#ffd45c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </svg>`;
  }
  return '';
}
