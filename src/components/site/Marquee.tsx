export function Marquee() {
  const stripText =
    'FAMILY DEAL Rs 1,999  •  BBQ PLATTER DEAL Rs 2,499  •  STUDENT DEAL Rs 599  •  GARAM GARAM PARATHA & KARAK CHAI  •  CASH ON DELIVERY SADIQABAD  •  ';
  return (
    <div className="bg-[#f97316] text-white overflow-hidden whitespace-nowrap py-2.5 font-extrabold text-sm">
      <div className="animate-marquee">
        <span>{stripText}</span>
        <span>{stripText}</span>
      </div>
    </div>
  );
}
