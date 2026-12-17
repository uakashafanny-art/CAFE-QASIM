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
      <section id="contact" className="pt-[22px] pb-[6px] px-[14px] max-w-[980px] mx-auto scroll-mt-[110px]">
        <h2 className="font-display text-[26px] font-black text-[var(--text)] mb-1">
          Rabta <span className="text-[var(--accent-light)]">Karein</span>
        </h2>
        <p className="text-[var(--muted)] text-[14px] mb-[14px]">
          Order ya maloomat ke liye:
        </p>

        <div className="bg-[var(--card)] text-[var(--text)] shadow-[var(--card-shadow)] rounded-[18px] p-[18px] leading-[1.85] text-[15px]">
          <div className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-[var(--accent-strong)] shrink-0 mt-1.5" />
            <div>
              <b className="text-[var(--text)]">Location: </b>
              <span className="text-[var(--soft)]">{settings.address}</span>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-[var(--accent-strong)] shrink-0 mt-1.5" />
            <div>
              <b className="text-[var(--text)]">Timing: </b>
              <span className="text-[var(--soft)]">{settings.timings_text}</span>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Phone className="w-4 h-4 text-[var(--accent-strong)] shrink-0 mt-1.5" />
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <b className="text-[var(--text)]">Phone: </b>
              <a href={`tel:${settings.phone_1.replace(/\s+/g, '')}`} className="text-[var(--soft)] hover:text-[var(--accent-strong)] font-bold">
                {settings.phone_1}
              </a>
              {settings.phone_2 && (
                <a href={`tel:${settings.phone_2.replace(/\s+/g, '')}`} className="text-[var(--soft)] hover:text-[var(--accent-strong)] font-bold">
                  {settings.phone_2}
                </a>
              )}
            </div>
          </div>

          <div className="flex gap-[10px] mt-[14px] flex-wrap">
            <a
              href={waLink}
              target="_blank"
              rel="noreferrer"
              className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 bg-[var(--success)] hover:bg-[var(--success-hover)] text-[var(--success-fg)] font-black p-[14px] rounded-[14px] text-sm transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Rabta
            </a>
            <a
              href={`tel:${settings.phone_1.replace(/\s+/g, '')}`}
              className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black p-[14px] rounded-[14px] text-sm transition-colors"
            >
              <Phone className="w-4 h-4" />
              Call Karein
            </a>
          </div>
        </div>
      </section>

      <footer className="text-center text-[var(--footer)] text-[13px] py-[14px] px-4 max-w-[980px] mx-auto leading-[1.7] mt-3">
        <p className="font-semibold text-[var(--muted)]">
          {settings.cafe_name} — {settings.address}
        </p>
        <div className="flex items-center justify-center gap-4 mt-1.5">
          <Link to="/track" className="hover:text-[var(--accent-strong)] underline underline-offset-4">
            Order Track Karein
          </Link>
          <span aria-hidden="true">·</span>
          <Link to="/admin/login" className="hover:text-[var(--accent-strong)] underline underline-offset-4">
            Admin Login
          </Link>
        </div>
      </footer>
    </>
  );
}
