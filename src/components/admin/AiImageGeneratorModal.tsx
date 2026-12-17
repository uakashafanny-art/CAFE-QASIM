import React, { useState } from 'react';
import { Image as ImageIcon, Loader2, Sparkles, X } from 'lucide-react';
import {
  aiService,
  ASPECT_RATIO_OPTIONS,
  IMAGE_SIZE_OPTIONS,
  type AspectRatioOption,
  type ImageSizeOption,
} from '../../services/aiService';

interface AiImageGeneratorModalProps {
  open: boolean;
  defaultPrompt: string;
  onClose: () => void;
  onSelectImage: (imageUrl: string) => void;
}

export function AiImageGeneratorModal({
  open,
  defaultPrompt,
  onClose,
  onSelectImage,
}: AiImageGeneratorModalProps) {
  const [prompt, setPrompt] = useState(defaultPrompt);
  const [imageSize, setImageSize] = useState<ImageSizeOption>('1K');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>('4:3');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setPrompt(defaultPrompt);
      setError(null);
      setPreviewUrl(null);
    }
  }, [open, defaultPrompt]);

  if (!open) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await aiService.generateFoodImage({
        prompt,
        imageSize,
        aspectRatio,
      });
      setPreviewUrl(res.imageUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo generate nahi ho saki.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] bg-black/80 flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="AI Food Photo Studio"
        className="w-full max-w-lg bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-5 shadow-2xl animate-sheet-up my-auto"
      >
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#fb923c]" />
            <h3 className="text-lg font-black text-white">AI Dish Photo Generator</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI photo generator"
            className="p-1.5 rounded-lg text-[#a7d8cb] hover:text-white hover:bg-[#0b453c] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label htmlFor="ai-photo-prompt" className="block text-xs font-bold text-[#d7f0e8] mb-1.5">
              Dish / Deal Description
            </label>
            <textarea
              id="ai-photo-prompt"
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Maslan: Chicken Malai Boti skewers on dark slate with mint chutney and tandoori naan"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] focus:border-[#f97316] text-white text-sm outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ai-image-size" className="block text-xs font-bold text-[#d7f0e8] mb-1.5">
                Resolution (Image Size)
              </label>
              <select
                id="ai-image-size"
                value={imageSize}
                onChange={(e) => setImageSize(e.target.value as ImageSizeOption)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] focus:border-[#f97316] text-white text-sm font-bold outline-none"
              >
                {IMAGE_SIZE_OPTIONS.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ai-aspect-ratio" className="block text-xs font-bold text-[#d7f0e8] mb-1.5">
                Aspect Ratio
              </label>
              <select
                id="ai-aspect-ratio"
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as AspectRatioOption)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] focus:border-[#f97316] text-white text-sm font-bold outline-none"
              >
                {ASPECT_RATIO_OPTIONS.map((ar) => (
                  <option key={ar} value={ar}>
                    {ar}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div className="bg-[#ef4444]/15 border border-[#ef4444]/50 rounded-xl p-3 text-xs font-bold text-[#fecaca]">
              {error}
            </div>
          )}

          {previewUrl && (
            <div className="space-y-2">
              <div className="rounded-xl overflow-hidden border border-[#0e5a4d] bg-[#06231f]">
                <img src={previewUrl} alt={prompt} className="w-full max-h-64 object-contain mx-auto" />
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelectImage(previewUrl);
                  onClose();
                }}
                className="w-full bg-[#22c55e] hover:bg-[#16a34a] text-[#06231f] font-black text-sm py-3 rounded-xl cursor-pointer"
              >
                Ye Photo Menu Mein Lagayein
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || prompt.trim().length < 4}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#f97316] hover:bg-[#fb923c] disabled:opacity-50 text-white font-black text-sm py-3 rounded-xl cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Photo Ban Rahi Hai...</span>
              </>
            ) : (
              <>
                <ImageIcon className="w-4 h-4" />
                <span>Photo Generate Karein</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
