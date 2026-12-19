import { getReadySupabase } from '../lib/supabaseClient';

const MAX_CATEGORY_MEDIA_BYTES = 25 * 1024 * 1024; // 25 MB
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm']);

async function resizeImageToJpegBlob(file: File, maxWidth = 1200, quality = 0.82): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Image compression failed'));
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image file'));
    };
    img.src = url;
  });
}

async function fileToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read media blob'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Extracts the first frame of an uploaded MP4/WebM file onto an HTML5 canvas
 * and returns a compressed JPEG Blob suitable as a <video poster="...">.
 */
export async function extractVideoPosterBlob(file: File, maxWidth = 1280): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const objectUrl = URL.createObjectURL(file);
    let settled = false;

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute('src');
      video.load();
    };

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        reject(new Error('Video poster banana timeout ho gaya'));
      }
    }, 10_000);

    const captureFrame = () => {
      if (settled) return;
      try {
        const vw = video.videoWidth || 1280;
        const vh = video.videoHeight || 720;
        let width = vw;
        let height = vh;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Canvas context unavailable');
        }
        ctx.drawImage(video, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timer);
            cleanup();
            if (blob) resolve(blob);
            else reject(new Error('Video frame poster export nahi ho saka'));
          },
          'image/jpeg',
          0.82
        );
      } catch (err) {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        cleanup();
        reject(err instanceof Error ? err : new Error('Poster capture failed'));
      }
    };

    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    video.onloadeddata = () => {
      if (video.duration && Number.isFinite(video.duration) && video.duration > 0.25) {
        try {
          video.currentTime = 0.1;
          return;
        } catch {
          // fallback to current frame
        }
      }
      captureFrame();
    };

    video.onseeked = captureFrame;

    video.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      reject(new Error('Video file parhi nahi ja saki (sirf MP4 ya WebM upload karein)'));
    };

    video.src = objectUrl;
  });
}

function sanitizeSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'category'
  );
}

export const storageService = {
  async uploadMenuImage(file: File, folder: 'items' | 'deals', entityId: number | string): Promise<string> {
    const compressed = await resizeImageToJpegBlob(file);

    const client = await getReadySupabase();
    if (!client) {
      return fileToDataUrl(compressed);
    }

    const path = `${folder}/${entityId}-${Date.now()}.jpg`;
    const { error } = await client.storage.from('menu-images').upload(path, compressed, {
      contentType: 'image/jpeg',
      upsert: true,
    });

    if (error) throw new Error(error.message);

    const { data } = client.storage.from('menu-images').getPublicUrl(path);
    return data.publicUrl;
  },

  async uploadCategoryImage(file: File, categoryKey: string): Promise<string> {
    const mime = file.type.toLowerCase();
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const isImage = ALLOWED_IMAGE_TYPES.has(mime) || ['jpg', 'jpeg', 'png', 'webp'].includes(ext);

    if (!isImage) {
      throw new Error('Sirf JPG, PNG ya WebP image upload karein.');
    }
    if (file.size > MAX_CATEGORY_MEDIA_BYTES) {
      throw new Error('File size 25 MB se kam honi chahiye.');
    }

    const compressed = await resizeImageToJpegBlob(file, 1400, 0.84);

    const client = await getReadySupabase();
    if (!client) {
      return fileToDataUrl(compressed);
    }

    const path = `categories/${sanitizeSlug(categoryKey)}-${Date.now()}.jpg`;
    const { error } = await client.storage.from('category-media').upload(path, compressed, {
      contentType: 'image/jpeg',
      upsert: true,
    });

    if (error) throw new Error(error.message);

    const { data } = client.storage.from('category-media').getPublicUrl(path);
    return data.publicUrl;
  },

  async uploadCategoryVideo(
    file: File,
    categoryKey: string
  ): Promise<{ videoUrl: string; posterUrl: string; isSessionOnly: boolean }> {
    const mime = file.type.toLowerCase();
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const isVideo = ALLOWED_VIDEO_TYPES.has(mime) || ['mp4', 'webm'].includes(ext);

    if (!isVideo) {
      throw new Error('Sirf MP4 ya WebM video upload karein.');
    }
    if (file.size > MAX_CATEGORY_MEDIA_BYTES) {
      throw new Error('Video size 25 MB se kam honi chahiye.');
    }

    const posterBlob = await extractVideoPosterBlob(file);

    const client = await getReadySupabase();
    if (!client) {
      const posterDataUrl = await fileToDataUrl(posterBlob);
      const sessionVideoUrl = URL.createObjectURL(file);
      return {
        videoUrl: sessionVideoUrl,
        posterUrl: posterDataUrl,
        isSessionOnly: true,
      };
    }

    const slug = sanitizeSlug(categoryKey);
    const ts = Date.now();
    const videoExt = ext === 'webm' || mime === 'video/webm' ? 'webm' : 'mp4';
    const contentType = videoExt === 'webm' ? 'video/webm' : 'video/mp4';

    const videoPath = `categories/${slug}-${ts}.${videoExt}`;
    const posterPath = `categories/${slug}-${ts}-poster.jpg`;

    const [{ error: vidErr }, { error: postErr }] = await Promise.all([
      client.storage.from('category-media').upload(videoPath, file, {
        contentType,
        upsert: true,
      }),
      client.storage.from('category-media').upload(posterPath, posterBlob, {
        contentType: 'image/jpeg',
        upsert: true,
      }),
    ]);

    if (vidErr) throw new Error(vidErr.message);
    if (postErr) throw new Error(postErr.message);

    const { data: vidPublic } = client.storage.from('category-media').getPublicUrl(videoPath);
    const { data: postPublic } = client.storage.from('category-media').getPublicUrl(posterPath);

    return {
      videoUrl: vidPublic.publicUrl,
      posterUrl: postPublic.publicUrl,
      isSessionOnly: false,
    };
  },

  async uploadHeroImage(file: File): Promise<string> {
    const mime = file.type.toLowerCase();
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const isImage = ALLOWED_IMAGE_TYPES.has(mime) || ['jpg', 'jpeg', 'png', 'webp'].includes(ext);

    if (!isImage) {
      throw new Error('Sirf JPG, PNG ya WebP image upload karein.');
    }
    if (file.size > MAX_CATEGORY_MEDIA_BYTES) {
      throw new Error('File size 25 MB se kam honi chahiye.');
    }

    const compressed = await resizeImageToJpegBlob(file, 1600, 0.85);

    const client = await getReadySupabase();
    if (!client) {
      return fileToDataUrl(compressed);
    }

    const path = `hero/hero-${Date.now()}.jpg`;
    const { error } = await client.storage.from('category-media').upload(path, compressed, {
      contentType: 'image/jpeg',
      upsert: true,
    });

    if (error) throw new Error(error.message);

    const { data } = client.storage.from('category-media').getPublicUrl(path);
    return data.publicUrl;
  },
};
