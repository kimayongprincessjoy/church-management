type Props = {
  /** Colour of the "ChurchGate" wordmark. Use "#fff" on dark backgrounds. */
  textColor?: string;
  height?: number;
  className?: string;
};

// Transparent Churchgate logo: four-colour mark + wordmark (no background box).
export default function BrandLogo({ textColor = "#171717", height = 56, className }: Props) {
  const R = 46;
  const g = 3; // half-gap between quadrants
  const c = 50;
  const quarter = (sx: number, sy: number) =>
    `M${c + sx * g},${c + sy * g} L${c + sx * g},${c + sy * (g + R)} A${R},${R} 0 0 ${sx * sy > 0 ? 0 : 1} ${c + sx * (g + R)},${c + sy * g} Z`;
  return (
    <svg
      className={className}
      role="img"
      aria-label="ChurchGate"
      viewBox="0 0 400 100"
      height={height}
      style={{ display: "block", width: "auto" }}
    >
      <path d={quarter(-1, -1)} fill="#f7bf5b" />
      <path d={quarter(1, -1)} fill="#ff7a59" />
      <path d={quarter(-1, 1)} fill="#86c9b4" />
      <path d={quarter(1, 1)} fill="#f3ecde" stroke="#d9cfba" strokeWidth="1.5" />
      <text
        x="116"
        y="66"
        fill={textColor}
        fontFamily="Georgia, 'Times New Roman', serif"
        fontWeight="800"
        fontSize="48"
        textLength="275"
        lengthAdjust="spacingAndGlyphs"
        letterSpacing="-1"
      >
        ChurchGate
      </text>
    </svg>
  );
}
