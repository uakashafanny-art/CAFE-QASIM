export function Marquee() {
  const stripText =
    'FAMILY DEAL Rs 1,999  •  BBQ PLATTER DEAL Rs 2,499  •  STUDENT DEAL Rs 599  •  KASHMIRI CHAI Rs 200  •  CASH ON DELIVERY SADIQABAD  •  ';
  return (
    <div className="bg-[var(--accent-strong)] text-white overflow-hidden whitespace-nowrap py-[9px] font-extrabold text-sm">
      <div className="animate-marquee">
        <span>{stripText}</span>
        <span>{stripText}</span>
      </div>
    </div>
  );
}
