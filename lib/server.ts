import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

function getFirebaseAdmin() {
  if (getApps().length > 0) {
    return getApps()[0];
  }

  return initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
  });
}

export function adminDb() {
  return getFirestore(getFirebaseAdmin());
}

export async function isAdmin(userId: string) {
  const db = adminDb();

  const admin = await db
    .collection("admin_users")
    .doc(userId)
    .get();

  return admin.exists;
}
