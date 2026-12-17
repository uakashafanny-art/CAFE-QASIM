import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Settings } from '../../types/db';

interface ContactSectionProps {
  settings: Settings;
}

export function ContactSection({ settings }: ContactSectionProps) {
  const waPhone = settings.phone_1.replace(/[^0-9]/g, '');
  const waLink = `https://wa.me/${waPhone.startsWith('0') ? '92' + waPhone.slice(1) : waPhone}?text=${encodeURIComponent(
    `Assalamualaikum ${settings.cafe_name}, mujhe maloomat chahiye.`
  )}`;

  return (
    <>
      <section id="contact" className="pt-7 pb-4 px-3.5 max-w-[980px] mx-auto scroll-mt-28">
        <h2 className="font-display text-2xl sm:text-[26px] font-black text-white">
          Rabta <span className="text-[#fb923c]">Karein</span>
        </h2>
        <p className="text-[#a7d8cb] text-sm mt-1 mb-3.5">
          Order ke baare mein maloomat ya seedha call ke liye:
        </p>

        <div className="bg-[#0a3a32] rounded-[18px] p-5 border border-[#0e5a4d]/60 space-y-3 text-sm sm:text-base">
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[#fb923c] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-white">Location: </span>
              <span className="text-[#d7f0e8]">{settings.address}</span>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#fb923c] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-white">Timing: </span>
              <span className="text-[#d7f0e8]">{settings.timings_text}</span>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Phone className="w-5 h-5 text-[#fb923c] shrink-0 mt-0.5" />
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <a href={`tel:${settings.phone_1.replace(/\s+/g, '')}`} className="text-[#d7f0e8] hover:text-[#fb923c] font-bold">
                {settings.phone_1}
              </a>
              {settings.phone_2 && (
                <a href={`tel:${settings.phone_2.replace(/\s+/g, '')}`} className="text-[#d7f0e8] hover:text-[#fb923c] font-bold">
                  {settings.phone_2}
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={`tel:${settings.phone_1.replace(/\s+/g, '')}`}
              className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 bg-[#f97316] hover:bg-[#fb923c] text-white font-black py-3.5 px-4 rounded-[14px] text-sm transition-colors"
            >
              <Phone className="w-4 h-4" />
              Call Karein
            </a>
            <a
              href={waLink}
              target="_blank"
              rel="noreferrer"
              className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 bg-[#22c55e] hover:bg-[#16a34a] text-[#06231f] font-black py-3.5 px-4 rounded-[14px] text-sm transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Rabta
            </a>
          </div>
        </div>
      </section>

      <footer className="text-center text-[#7fb3a5] text-xs sm:text-sm py-6 px-4 max-w-[980px] mx-auto border-t border-[#0e5a4d]/50 mt-4">
        <p className="font-semibold text-[#a7d8cb]">
          {settings.cafe_name} — {settings.address}
        </p>
        <div className="flex items-center justify-center gap-5 mt-2">
          <Link to="/track" className="hover:text-[#fb923c] underline underline-offset-4">
            Order Track Karein
          </Link>
          <span aria-hidden="true">·</span>
          <Link to="/admin/login" className="hover:text-[#fb923c] underline underline-offset-4">
            Staff / Admin Login
          </Link>
        </div>
      </footer>
    </>
  );
}
