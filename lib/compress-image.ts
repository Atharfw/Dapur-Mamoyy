const MAX_BYTES = 1_500_000;

async function loadBitmap(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {}
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", quality);
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function compressImage(file: Blob, maxWidth = 1024): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("bukan_gambar");
  const source = await loadBitmap(file);
  const width = "naturalWidth" in source ? source.naturalWidth : source.width;
  const height = "naturalHeight" in source ? source.naturalHeight : source.height;
  if (!width || !height) throw new Error("gambar_rusak");

  let targetWidth = Math.min(maxWidth, width);
  let quality = 0.82;

  for (let attempt = 0; attempt < 5; attempt++) {
    const scale = targetWidth / width;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const blob = await toBlob(canvas, quality);
    canvas.width = 0;
    canvas.height = 0;
    if (blob.size <= MAX_BYTES || attempt === 4) {
      if ("close" in source) source.close();
      return blobToBase64(blob);
    }
    quality = Math.max(0.5, quality - 0.12);
    targetWidth = Math.round(targetWidth * 0.85);
  }
  throw new Error("gagal_kompres");
}

export function blobToBase64Data(blob: Blob) {
  return blobToBase64(blob);
}
