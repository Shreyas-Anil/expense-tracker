import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';

const MAX_BYTES = 1_572_864; // ~1.5 MB
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];

function estimateBytesFromBase64(base64) {
  return Math.floor(((base64 || '').length * 3) / 4);
}

function normalizeImageMime(mimeType) {
  if (mimeType === 'image/png' || mimeType === 'image/webp' || mimeType === 'image/jpeg') {
    return mimeType;
  }
  return 'image/jpeg';
}

async function processImageAsset(asset) {
  let base64 = asset.base64;
  if (!base64 && asset.uri) {
    const file = new File(asset.uri);
    base64 = await file.base64();
  }
  if (!base64) {
    throw new Error('Could not read the selected image.');
  }

  const size = estimateBytesFromBase64(base64);
  if (size > MAX_BYTES) {
    throw new Error('Image is larger than 1.5 MB. Please choose a smaller image.');
  }

  const mimeType = normalizeImageMime(asset.mimeType);
  const rawName = asset.fileName || `receipt-${Date.now()}.jpg`;
  return {
    fileName: rawName.slice(0, 180),
    mimeType,
    size,
    dataUrl: `data:${mimeType};base64,${base64}`,
  };
}

export async function pickReceiptFromGallery() {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Gallery permission is needed to attach a receipt photo.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.55,
    base64: true,
  });

  if (result.canceled || !result.assets?.[0]) return null;
  return processImageAsset(result.assets[0]);
}

export async function pickReceiptFromCamera() {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Camera permission is needed to capture a receipt photo.');
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.55,
    base64: true,
  });

  if (result.canceled || !result.assets?.[0]) return null;
  return processImageAsset(result.assets[0]);
}

export async function pickReceiptFromDocuments() {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  const mimeType = asset.mimeType || 'application/pdf';

  if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
    throw new Error('Please choose a JPG, PNG, WebP image, or PDF file.');
  }

  const file = new File(asset.uri);
  const base64 = await file.base64();
  const size = asset.size || estimateBytesFromBase64(base64);

  if (size > MAX_BYTES) {
    throw new Error('Receipt file must be 1.5 MB or smaller.');
  }

  return {
    fileName: (asset.name || `receipt-${Date.now()}.pdf`).slice(0, 180),
    mimeType,
    size,
    dataUrl: `data:${mimeType};base64,${base64}`,
  };
}

export async function shareReceiptFile(receipt) {
  if (!receipt?.dataUrl) {
    throw new Error('Receipt file data is unavailable.');
  }

  const base64 = receipt.dataUrl.split(',')[1] || '';
  const safeName = (receipt.fileName || 'receipt').replace(/[^a-zA-Z0-9._-]/g, '_');
  const tempFile = new File(Paths.cache, `${Date.now()}-${safeName}`);
  tempFile.create({ overwrite: true });
  await tempFile.write(base64, { encoding: 'base64' });

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Sharing is not available on this device.');
  }

  await Sharing.shareAsync(tempFile.uri, {
    mimeType: receipt.mimeType || 'application/octet-stream',
    dialogTitle: receipt.fileName || 'Receipt',
  });
}
