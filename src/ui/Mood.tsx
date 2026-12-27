const MOUTHS = ['M13 27q7-6 14 0', 'M14 26q6-3 12 0', 'M14 25h12', 'M14 24q6 4 12 0', 'M13 23q7 8 14 0'];

/** Una cara, de 1 a 5. Decorativa: el nombre va siempre en texto. */
export const MoodFace = ({ value }: { value: number }) => (
  <svg className="mood-face" viewBox="0 0 40 40" aria-hidden="true" data-mood={value}>
    <circle cx="20" cy="20" r="18" />
    <path d="M14 16v1.500M26 16v1.500" strokeWidth="3.400" />
    <path d={MOUTHS[value - 1]} />
  </svg>
);
