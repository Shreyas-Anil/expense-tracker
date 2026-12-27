const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];

const MAX_FINAL_BYTES = 1_572_864; // ~1.5 MB
const MAX_IMAGE_DIMENSION = 1400;

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

function estimateDataUrlBytes(dataUrl) {
  const base64 = dataUrl.split(',')[1] || '';
  return Math.floor((base64.length * 3) / 4);
}

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
          const ratio = Math.min(MAX_IMAGE_DIMENSION / width, MAX_IMAGE_DIMENSION / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        let dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        let size = estimateDataUrlBytes(dataUrl);

        if (size > MAX_FINAL_BYTES) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.58);
          size = estimateDataUrlBytes(dataUrl);
        }

        if (size > MAX_FINAL_BYTES) {
          reject(new Error('Image is still over 1.5 MB after compression. Please pick a smaller image.'));
          return;
        }

        const cleanName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
        resolve({
          fileName: cleanName.slice(0, 180),
          mimeType: 'image/jpeg',
          size,
          dataUrl,
        });
      } catch {
        reject(new Error('Failed to process receipt image.'));
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Invalid image file.'));
    };

    img.src = objectUrl;
  });
}

export async function prepareReceiptUpload(file) {
  if (!file) return null;

  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Please upload a JPG, PNG, WebP image, or a PDF file.');
  }

  if (file.type === 'application/pdf') {
    if (file.size > MAX_FINAL_BYTES) {
      throw new Error('PDF receipt must be 1.5 MB or smaller.');
    }
    const dataUrl = await readFileAsDataUrl(file);
    return {
      fileName: file.name.slice(0, 180),
      mimeType: 'application/pdf',
      size: file.size,
      dataUrl,
    };
  }

  return compressImageFile(file);
}

export function triggerDataUrlDownload(dataUrl, fileName) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName || 'receipt';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
