import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#06231f] text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#08302a] border border-[#0e5a4d] rounded-3xl p-8 text-center">
        <div className="text-5xl font-black text-[#fb923c] font-mono-num">404</div>
        <h1 className="text-2xl font-black text-white mt-2">Page Nahi Mila</h1>
        <p className="text-sm text-[#a7d8cb] mt-2">
          Jo page aap dhoond rahe hain woh maujood nahi hai.
        </p>
        <Link
          to="/"
          className="inline-block mt-5 bg-[#f97316] hover:bg-[#fb923c] text-white font-black text-sm px-6 py-3 rounded-full transition-colors"
        >
          Home Par Jayein
        </Link>
      </div>
    </div>
  );
}
