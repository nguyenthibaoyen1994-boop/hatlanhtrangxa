interface QrVisualProps {
  code: string;
  size?: number;
  className?: string;
}

/**
 * Generates a deterministic, crisp QR-style matrix SVG uniquely derived from the batch code.
 */
export function QrVisual({ code, size = 112, className = '' }: QrVisualProps) {
  const gridSize = 21;

  // Simple deterministic PRNG seeded by code string
  let seed = 0;
  for (let i = 0; i < code.length; i++) {
    seed = (seed * 31 + code.charCodeAt(i)) >>> 0;
  }

  const isFinderCell = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= gridSize - 7;
    const inBottomLeft = r >= gridSize - 7 && c < 7;
    return inTopLeft || inTopRight || inBottomLeft;
  };

  const isFinderFilled = (r: number, c: number) => {
    const lr = r < 7 ? r : r - (gridSize - 7);
    const lc = c < 7 ? c : c - (gridSize - 7);
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const cells: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (isFinderCell(r, c)) {
        if (isFinderFilled(r, c)) cells.push({ r, c });
      } else if (
        (r === 7 && c < 8) ||
        (c === 7 && r < 8) ||
        (r === 7 && c >= gridSize - 8) ||
        (c === gridSize - 8 && r < 8) ||
        (r === gridSize - 8 && c < 8) ||
        (c === 7 && r >= gridSize - 8)
      ) {
        // quiet separator around finders
      } else {
        const hash = ((seed ^ ((r + 3) * 73856093) ^ ((c + 5) * 19349663)) >>> 0) % 11;
        if (hash < 5) {
          cells.push({ r, c });
        }
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${gridSize + 2} ${gridSize + 2}`}
      className={`bg-white border border-[#2E7D32]/15 rounded-md ${className}`}
      role="img"
      aria-label={`Mã QR truy xuất mẻ ${code}`}
    >
      <rect width={gridSize + 2} height={gridSize + 2} fill="#FFFFFF" />
      {cells.map(({ r, c }) => (
        <rect
          key={`${r}-${c}`}
          x={c + 1}
          y={r + 1}
          width={1}
          height={1}
          fill="#1C2A1E"
        />
      ))}
    </svg>
  );
}
