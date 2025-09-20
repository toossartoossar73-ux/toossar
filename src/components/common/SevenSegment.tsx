import React from 'react';

/*
  SevenSegment display for digits 0-9 and a few symbols (comma, dash, space).
  - color: main segment color (e.g. #22C55E for green)
  - size: height of a single digit block in px
  - value: string to render (only [0-9], ',', '-', ' ' are supported)

  Usage:
    <SevenSegment value="123,45" size={48} color="#22C55E" />
*/

type SevenSegmentProps = {
  value: string;
  size?: number;
  color?: string;
  backgroundColor?: string | null; // null => transparent with no inner shadow
  segmentOffOpacity?: number; // 0-1 opacity for off segments
  className?: string;
};

// Segment map: a-g booleans
const DIGITS: Record<string, [boolean, boolean, boolean, boolean, boolean, boolean, boolean]> = {
  '0': [true,  true,  true,  true,  true,  true,  false],
  '1': [false, true,  true,  false, false, false, false],
  '2': [true,  true,  false, true,  true,  false, true ],
  '3': [true,  true,  true,  true,  false, false, true ],
  '4': [false, true,  true,  false, false, true,  true ],
  '5': [true,  false, true,  true,  false, true,  true ],
  '6': [true,  false, true,  true,  true,  true,  true ],
  '7': [true,  true,  true,  false, false, false, false],
  '8': [true,  true,  true,  true,  true,  true,  true ],
  '9': [true,  true,  true,  true,  false, true,  true ],
  // for dash '-': only middle segment (g)
  '-': [false, false, false, false, false, false, true],
  // for space
  ' ': [false, false, false, false, false, false, false],
};

const SevenSegmentDigit: React.FC<{
  char: string;
  size: number;
  color: string;
  bg: string;
  offOpacity: number;
}> = ({ char, size, color, bg, offOpacity }) => {
  const map = DIGITS[char] || DIGITS[' '];
  const thickness = Math.max(4, Math.round(size * 0.12));
  const width = Math.round(size * 0.6);
  const segColor = color;

  const hasBg = !!bg;
  const bgStyle = hasBg ? bg : 'transparent';
  const boxShadow = hasBg ? `inset 0 0 ${Math.round(size * 0.12)}px rgba(0,0,0,0.6)` : 'none';

  // Wrapper uses CSS grid to position 7 segments (a,b,c,d,e,f,g)
  return (
    <div
      className="relative"
      style={{
        width: width,
        height: size,
        background: bgStyle,
        borderRadius: Math.round(size * 0.08),
        boxShadow,
      }}
    >
      {/* a (top horizontal) */}
      <div
        style={{
          position: 'absolute', left: thickness, right: thickness, top: thickness/2,
          height: thickness,
          background: segColor,
          opacity: map[0] ? 1 : offOpacity,
          borderRadius: thickness,
        }}
      />
      {/* b (top-right vertical) */}
      <div
        style={{
          position: 'absolute', right: thickness/2, top: thickness,
          width: thickness,
          height: (size/2 - thickness),
          background: segColor,
          opacity: map[1] ? 1 : offOpacity,
          borderRadius: thickness,
        }}
      />
      {/* c (bottom-right vertical) */}
      <div
        style={{
          position: 'absolute', right: thickness/2, bottom: thickness,
          width: thickness,
          height: (size/2 - thickness),
          background: segColor,
          opacity: map[2] ? 1 : offOpacity,
          borderRadius: thickness,
        }}
      />
      {/* d (bottom horizontal) */}
      <div
        style={{
          position: 'absolute', left: thickness, right: thickness, bottom: thickness/2,
          height: thickness,
          background: segColor,
          opacity: map[3] ? 1 : offOpacity,
          borderRadius: thickness,
        }}
      />
      {/* e (bottom-left vertical) */}
      <div
        style={{
          position: 'absolute', left: thickness/2, bottom: thickness,
          width: thickness,
          height: (size/2 - thickness),
          background: segColor,
          opacity: map[4] ? 1 : offOpacity,
          borderRadius: thickness,
        }}
      />
      {/* f (top-left vertical) */}
      <div
        style={{
          position: 'absolute', left: thickness/2, top: thickness,
          width: thickness,
          height: (size/2 - thickness),
          background: segColor,
          opacity: map[5] ? 1 : offOpacity,
          borderRadius: thickness,
        }}
      />
      {/* g (middle horizontal) */}
      <div
        style={{
          position: 'absolute', left: thickness, right: thickness, top: (size/2 - thickness/2),
          height: thickness,
          background: segColor,
          opacity: map[6] ? 1 : offOpacity,
          borderRadius: thickness,
        }}
      />
    </div>
  );
};

const Dot: React.FC<{ size: number; color: string; bg: string; offOpacity: number }>
  = ({ size, color, bg, offOpacity }) => {
  const thickness = Math.max(4, Math.round(size * 0.12));
  const width = Math.round(size * 0.6);
  const dotSize = Math.round(thickness * 0.9);
  return (
    <div
      className="relative flex items-center"
      style={{ width, height: size, background: bg, borderRadius: Math.round(size * 0.08) }}
    >
      <div style={{ marginLeft: width/2 - dotSize/2, width: dotSize, height: dotSize, borderRadius: dotSize, background: color, opacity: 1 }} />
    </div>
  );
};

export const SevenSegment: React.FC<SevenSegmentProps> = ({
  value,
  size = 48,
  color = '#22C55E', // green-500
  backgroundColor = null, // default transparent
  segmentOffOpacity = 0.12,
  className,
}) => {
  const chars = String(value).split('');
  return (
    <div className={className} style={{ display: 'flex', gap: Math.round(size * 0.12) }}>
      {chars.map((ch, i) => {
        if (ch === ',') return <Dot key={i} size={size} color={color} bg={backgroundColor ?? 'transparent'} offOpacity={segmentOffOpacity}/>;
        return (
          <SevenSegmentDigit
            key={i}
            char={/[0-9\- ]/.test(ch) ? ch : ' '}
            size={size}
            color={color}
            bg={backgroundColor ?? ''}
            offOpacity={segmentOffOpacity}
          />
        );
      })}
    </div>
  );
};

export default SevenSegment;