import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ContactSection } from '../../components/site/ContactSection';
import { FloatingCartButton } from '../../components/site/FloatingCartButton';
import { MobileBottomNav } from '../../components/site/MobileBottomNav';
import { SiteFooter } from '../../components/site/SiteFooter';
import { TopBar } from '../../components/site/TopBar';
import { SEED_SETTINGS } from '../../data/seedData';
import { useSettings } from '../../hooks/useMenu';

export default function ContactPage() {
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;

  useEffect(() => {
    document.title = `Rabta & Location — ${settings.cafe_name}`;
  }, [settings.cafe_name]);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 sm:pb-16 transition-colors">
      <TopBar cafeName={settings.cafe_name} />

      <main className="max-w-[1280px] mx-auto">
        <div className="px-4 sm:px-5 pt-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--muted)] hover:text-[var(--accent-strong)]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Home par Wapas Jayein</span>
          </Link>
        </div>

        <ContactSection settings={settings} />
      </main>

      <SiteFooter settings={settings} />
      <FloatingCartButton />
      <MobileBottomNav />
    </div>
  );
}
