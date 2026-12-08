export interface ParsedCapacity {
  min: number;
  max: number;
}

export function parseCapacityInput(raw: string): {
  value: ParsedCapacity | null;
  error: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { value: null, error: "Kapasitas wajib diisi" };
  }

  const match = trimmed.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
  if (!match) {
    return {
      value: null,
      error: "Kapasitas harus berupa angka (misal: 70) atau rentang (misal: 70-80)",
    };
  }

  const min = parseInt(match[1], 10);
  const max = match[2] !== undefined ? parseInt(match[2], 10) : min;

  if (min < 1 || max < 1) {
    return { value: null, error: "Kapasitas minimal 1 orang" };
  }

  if (max < min) {
    return {
      value: null,
      error: "Kapasitas maksimal harus lebih besar atau sama dengan minimal",
    };
  }

  return { value: { min, max }, error: "" };
}

export function formatCapacityInput(min?: number, max?: number, fallback?: number): string {
  const minVal = min ?? fallback ?? 1;
  const maxVal = max ?? fallback ?? minVal;
  return minVal !== maxVal ? `${minVal}-${maxVal}` : String(minVal);
}

export function formatCapacityDisplay(min?: number, max?: number, fallback?: number): string {
  const minVal = min ?? fallback ?? 0;
  const maxVal = max ?? fallback ?? minVal;
  return minVal !== maxVal ? `${minVal}-${maxVal} orang` : `${minVal} orang`;
}
