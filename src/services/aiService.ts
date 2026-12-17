export type ImageSizeOption = '1K' | '2K' | '4K';
export type AspectRatioOption = '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '9:16' | '16:9' | '21:9';

export const IMAGE_SIZE_OPTIONS: ImageSizeOption[] = ['1K', '2K', '4K'];
export const ASPECT_RATIO_OPTIONS: AspectRatioOption[] = [
  '1:1',
  '2:3',
  '3:2',
  '3:4',
  '4:3',
  '9:16',
  '16:9',
  '21:9',
];

export const aiService = {
  async generateFoodImage(params: {
    prompt: string;
    imageSize: ImageSizeOption;
    aspectRatio: AspectRatioOption;
  }): Promise<{ imageUrl: string; imageSize: ImageSizeOption; aspectRatio: AspectRatioOption }> {
    const res = await fetch('/api/ai/generate-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Image generation failed.');
    }
    return data;
  },

  async askBusinessAdvisor(params: {
    question: string;
    metrics: Record<string, unknown>;
  }): Promise<{ answer: string; thoughtSummary: string | null }> {
    const res = await fetch('/api/ai/business-advisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Advisor request failed.');
    }
    return data;
  },
};
