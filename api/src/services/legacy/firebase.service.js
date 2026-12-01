/** FirebaseNotificationService (kreait/firebase-php) → firebase-admin. */
import fs from 'node:fs';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import { config } from '../../config/env.js';
import { logger } from '../../utils/logger.js';

function messaging() {
  if (!getApps().length) {
    const file = config.legacy.firebaseCredentialsPath;
    if (!file || !fs.existsSync(file)) {
      throw new Error('Firebase credentials not configured (FIREBASE_CREDENTIALS_PATH)');
    }
    initializeApp({ credential: cert(JSON.parse(fs.readFileSync(file, 'utf8'))) });
  }
  return getMessaging();
}

/** sendToTopic($topic, $title, $body, $image, $link) */
export function sendToTopic(topic, title, body, image = null, link = null) {
  const notification = { title: String(title ?? ''), body: String(body ?? '') };
  if (image) notification.imageUrl = image;
  return messaging().send({ topic, notification, data: { product_link: String(link ?? '') } });
}

/** bulksendNotification(): one message per token, failures only logged */
export async function bulkSend(tokens, title, body, image = null, link = null) {
  const fcm = messaging();
  for (let i = 0; i < tokens.length; i += 500) {
    const chunk = tokens.slice(i, i + 500).map((token) => ({
      token,
      notification: { title, body, ...(image ? { imageUrl: image } : {}) },
      data: { product_link: link ?? '' },
    }));
    const result = await fcm.sendEach(chunk);
    result.responses.forEach((r, idx) => {
      if (!r.success) logger.warn(`FCM send failed for a token (#${i + idx}): ${r.error?.message}`);
    });
  }
}
