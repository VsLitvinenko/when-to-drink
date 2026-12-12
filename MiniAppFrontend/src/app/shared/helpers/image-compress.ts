export interface ImageCompressOptions {
  maxSide: number;
  quality: number;
}

export const imageCompress = async (file: File, options?: ImageCompressOptions): Promise<File> => {
  const url = URL.createObjectURL(file);
  const maxSide = options?.maxSide ?? 512;
  const quality = options?.quality ?? 0.8;

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });

    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');

    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', quality));
    if (!blob) {
      throw new Error('Canvas toBlob failed');
    } else {
      return new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}
