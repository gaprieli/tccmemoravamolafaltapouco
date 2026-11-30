import * as ImagePicker from 'expo-image-picker';
import { IMGBB_API_KEY } from '@env';

export interface SelectedImage { uri: string; base64: string; mimeType?: string | null; }

async function requestCamera(): Promise<SelectedImage[]> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) throw new Error('Permita o acesso à câmera para registrar esta lembrança.');
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1, base64: true });
  if (result.canceled) return [];
  const asset = result.assets[0];
  return asset?.base64 ? [{ uri: asset.uri, base64: asset.base64, mimeType: asset.mimeType }] : [];
}

async function requestGallery(multiple: boolean, limit: number): Promise<SelectedImage[]> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error('Permita o acesso à galeria para selecionar fotos.');
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'], quality: 1, base64: true,
    allowsMultipleSelection: multiple, selectionLimit: multiple ? limit : 1,
  });
  if (result.canceled) return [];
  return result.assets.filter((asset) => Boolean(asset.base64)).map((asset) => ({ uri: asset.uri, base64: asset.base64 ?? '', mimeType: asset.mimeType }));
}

export async function selectImages(source: 'camera' | 'gallery', multiple = true, limit = 6): Promise<SelectedImage[]> {
  return source === 'camera' ? requestCamera() : requestGallery(multiple, limit);
}

async function sendImage(image: string, filename: string): Promise<string> {
  if (!IMGBB_API_KEY) throw new Error('Configure IMGBB_API_KEY no arquivo .env.');
  const body = new FormData();
  body.append('image', image);
  body.append('name', filename);
  const response = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, { method: 'POST', body });
  const payload: unknown = await response.json();
  if (
    !response.ok || typeof payload !== 'object' || payload === null ||
    !('data' in payload) || typeof payload.data !== 'object' || payload.data === null ||
    !('url' in payload.data) || typeof payload.data.url !== 'string'
  ) {
    const message = typeof payload === 'object' && payload !== null && 'error' in payload
      && typeof payload.error === 'object' && payload.error !== null && 'message' in payload.error
      && typeof payload.error.message === 'string' ? payload.error.message : 'Não foi possível enviar a imagem.';
    throw new Error(`${message} Tente novamente.`);
  }
  return payload.data.url;
}

export async function uploadImage(base64: string, mimeType = 'image/jpeg'): Promise<string> {
  const extension = mimeType === 'image/png' ? 'png' : 'jpg';
  const imageData = base64.startsWith('data:') ? base64 : base64;
  return sendImage(imageData, `memora.${extension}`);
}

export async function uploadImages(images: SelectedImage[]): Promise<string[]> {
  const urls: string[] = [];
  for (const image of images) {
    const mimeType = image.mimeType ?? (image.base64.startsWith('iVBORw0KGgo') ? 'image/png' : 'image/jpeg');
    const extension = mimeType === 'image/png' ? 'png' : 'jpg';
    urls.push(await sendImage(image.base64, `memora.${extension}`));
  }
  return urls;
}
