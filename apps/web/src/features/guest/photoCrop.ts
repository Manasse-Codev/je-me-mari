export type PhotoFocus = { x: number; y: number };

export async function detectPhotoFocus(image: HTMLImageElement): Promise<PhotoFocus> {
  const fallback = { x: 0.5, y: 0.38 };
  type FaceBox = { boundingBox: { x: number; y: number; width: number; height: number } };
  type DetectorConstructor = new () => { detect: (source: HTMLImageElement) => Promise<FaceBox[]> };
  const Detector = (window as Window & { FaceDetector?: DetectorConstructor }).FaceDetector;
  if (!Detector) return fallback;
  try {
    const faces = await new Detector().detect(image);
    if (!faces.length) return fallback;
    const left = Math.min(...faces.map(({ boundingBox }) => boundingBox.x));
    const right = Math.max(...faces.map(({ boundingBox }) => boundingBox.x + boundingBox.width));
    const top = Math.min(...faces.map(({ boundingBox }) => boundingBox.y));
    const bottom = Math.max(...faces.map(({ boundingBox }) => boundingBox.y + boundingBox.height));
    return {
      x: Math.min(0.9, Math.max(0.1, (left + right) / 2 / image.naturalWidth)),
      y: Math.min(0.9, Math.max(0.1, (top + bottom) / 2 / image.naturalHeight))
    };
  } catch {
    return fallback;
  }
}

export function coverCrop(imageWidth: number, imageHeight: number, boxSize: number, focus: PhotoFocus) {
  const scale = Math.max(boxSize / imageWidth, boxSize / imageHeight);
  const cropWidth = boxSize / scale;
  const cropHeight = boxSize / scale;
  return {
    x: Math.max(0, Math.min(imageWidth - cropWidth, focus.x * imageWidth - cropWidth / 2)),
    y: Math.max(0, Math.min(imageHeight - cropHeight, focus.y * imageHeight - cropHeight / 2)),
    width: cropWidth,
    height: cropHeight
  };
}
