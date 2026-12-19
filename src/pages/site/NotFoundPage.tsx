import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page Nahi Mila — Cafe Qasim';
  }, []);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center p-4 transition-colors">
      <div className="max-w-md w-full bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-8 text-center shadow-[var(--card-shadow)]">
        <div className="text-5xl font-black text-[var(--accent-strong)] font-mono-num">404</div>
        <h1 className="text-2xl font-black text-[var(--text)] mt-2">Page Nahi Mila</h1>
        <p className="text-sm text-[var(--muted)] mt-2">
          Jo page aap dhoond rahe hain woh maujood nahi hai.
        </p>
        <Link
          to="/"
          className="inline-block mt-5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm px-6 py-3 rounded-full transition-colors"
        >
          Home Par Jayein
        </Link>
      </div>
    </div>
  );
}
