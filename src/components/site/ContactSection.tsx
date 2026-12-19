import { Clock, ExternalLink, MapPin, MessageCircle, Phone, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CATEGORY_IMAGES, HERO_IMAGE } from '../../data/seedData';
import { formatRs } from '../../lib/format';
import { getOrderRules } from '../../lib/orderRules';
import type { Settings } from '../../types/db';
import { FoodImage } from './FoodImage';

interface ContactSectionProps {
  settings: Settings;
}

export function ContactSection({ settings }: ContactSectionProps) {
  const waPhone = settings.phone_1.replace(/[^0-9]/g, '');
  const waLink = `https://wa.me/${waPhone.startsWith('0') ? '92' + waPhone.slice(1) : waPhone}?text=${encodeURIComponent(
    `Assalamualaikum ${settings.cafe_name}, mujhe maloomat chahiye.`
  )}`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${settings.cafe_name}, ${settings.address}`
  )}`;
  const rules = getOrderRules(settings);

  const gallery = [
    { src: HERO_IMAGE, label: 'Taaza Chicken Karahi' },
    { src: CATEGORY_IMAGES.BBQ, label: 'Live Charcoal BBQ' },
    { src: CATEGORY_IMAGES.Nashta, label: 'Garam Desi Nashta' },
    { src: CATEGORY_IMAGES['Chai & Drinks'], label: 'Fresh Chai & Drinks' },
  ].filter((g) => Boolean(g.src));

  return (
    <>
      <section id="contact" className="pt-[24px] pb-[10px] px-4 sm:px-5 max-w-[1280px] mx-auto scroll-mt-[138px] sm:scroll-mt-[142px]">
        <h2 className="font-display text-[26px] sm:text-[30px] font-black text-[var(--text)] mb-1">
          Rabta &amp; <span className="text-[var(--accent-light)]">Location</span>
        </h2>
        <p className="text-[var(--muted)] text-[14px] mb-[14px]">
          Taza kitchen se seedha aap ke darwaze tak — Mazhar Farid Colony, Sadiqabad.
        </p>

        <div className="grid lg:grid-cols-2 gap-4">
          <div className="bg-[var(--card)] text-[var(--text)] shadow-[var(--card-shadow)] rounded-[18px] p-5 leading-[1.8] text-[15px] flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div
                className={`inline-flex items-center gap-2 text-xs font-extrabold px-3 py-1 rounded-full border ${
                  settings.online_orders_enabled
                    ? 'bg-[var(--success-soft)] text-[var(--success-text)] border-[var(--success-border)]'
                    : 'bg-[var(--danger-soft)] text-[var(--danger-text)] border-[var(--danger-border)]'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    settings.online_orders_enabled ? 'bg-[var(--success)]' : 'bg-[var(--danger)]'
                  }`}
                />
                <span>{settings.online_orders_enabled ? 'Abhi Khula Hai — Online Orders ON' : 'Abhi Band Hai — Call Karein'}</span>
              </div>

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
                <Truck className="w-4 h-4 text-[var(--accent-strong)] shrink-0 mt-1.5" />
                <div>
                  <b className="text-[var(--text)]">Delivery: </b>
                  <span className="text-[var(--soft)]">
                    {rules.deliveryAreaLabel} ({rules.deliveryTimeLabel}) • Min Order {formatRs(rules.minOrder)} • Fee: {rules.deliveryFeeLabel}
                  </span>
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
            </div>

            <div className="grid sm:grid-cols-3 gap-2.5">
              <a
                href={waLink}
                target="_blank"
                rel="noreferrer"
                className="min-h-[48px] inline-flex items-center justify-center gap-2 bg-[var(--success)] hover:bg-[var(--success-hover)] text-[var(--success-fg)] font-black py-3.5 px-4 rounded-[14px] text-sm transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                WhatsApp
              </a>
              <a
                href={`tel:${settings.phone_1.replace(/\s+/g, '')}`}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black py-3.5 px-4 rounded-[14px] text-sm transition-colors"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                Call Karein
              </a>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="min-h-[48px] inline-flex items-center justify-center gap-2 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] hover:opacity-90 font-extrabold py-3.5 px-4 rounded-[14px] text-sm transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-[var(--accent-strong)]" aria-hidden="true" />
                Google Maps
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {gallery.map((g) => (
              <div
                key={g.label}
                className="relative rounded-[18px] overflow-hidden h-[136px] sm:h-[154px] bg-[var(--surface-2)] shadow-[var(--card-shadow)]"
              >
                <FoodImage
                  src={g.src}
                  alt={g.label}
                  width={360}
                  height={200}
                  className="w-full h-full object-cover block"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 py-2 text-xs font-extrabold text-white">
                  {g.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="text-center text-[var(--footer)] text-[13px] py-[18px] px-4 max-w-[1280px] mx-auto leading-[1.7] mt-4">
        <p className="font-semibold text-[var(--muted)]">
          {settings.cafe_name} — {settings.address}
        </p>
        <div className="flex items-center justify-center gap-2 mt-1.5">
          <Link
            to="/rewards"
            className="min-h-[44px] inline-flex items-center px-3 hover:text-[var(--accent-strong)] underline underline-offset-4"
          >
            Loyalty Rewards
          </Link>
          <Link
            to="/track"
            className="min-h-[44px] inline-flex items-center px-3 hover:text-[var(--accent-strong)] underline underline-offset-4"
          >
            Order Track Karein
          </Link>
        </div>
      </footer>
    </>
  );
}
