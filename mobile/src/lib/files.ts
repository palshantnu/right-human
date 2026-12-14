/** Share a product with its photo, and save a PDF to the phone (old app: react-native-share + blob-util). */
import { Linking, Platform, Share as RNShare } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import Share from 'react-native-share';

const safeName = (s: string) => s.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'right-human';

/** Share text + link with the product photo attached; falls back to a plain text share. */
export async function shareWithImage(message: string, imageUrl: string | null) {
  if (imageUrl) {
    try {
      const res = await ReactNativeBlobUtil.config({ fileCache: true, appendExt: 'jpg' }).fetch('GET', imageUrl);
      try {
        const b64 = await res.base64();
        await Share.open({ message, url: `data:image/jpeg;base64,${b64}`, type: 'image/jpeg', failOnCancel: false });
      } finally {
        res.flush().catch(() => undefined);
      }
      return;
    } catch {
      // fall through to the text share
    }
  }
  await RNShare.share({ message });
}

/**
 * Save a PDF to the phone. Android: Downloads folder via the system download manager (shows a notification).
 * iOS: saves to the app's Documents and opens the share sheet ("Save to Files"). Opens the URL in the browser on failure.
 */
export async function downloadPdf(url: string, title: string) {
  const name = `${safeName(title)}.pdf`;
  try {
    if (Platform.OS === 'android') {
      await ReactNativeBlobUtil.config({
        addAndroidDownloads: { useDownloadManager: true, notification: true, title: name, description: 'Right Human PDF', mime: 'application/pdf', mediaScannable: true, path: `${ReactNativeBlobUtil.fs.dirs.LegacyDownloadDir}/${name}` },
      }).fetch('GET', url);
      return 'Saved to Downloads';
    }
    const res = await ReactNativeBlobUtil.config({ path: `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/${name}` }).fetch('GET', url);
    await Share.open({ url: `file://${res.path()}`, type: 'application/pdf', filename: name, failOnCancel: false });
    return null;
  } catch {
    await Linking.openURL(url);
    return null;
  }
}
