
const admin = require("firebase-admin");

const PROJECT_ID = process.env.PROJECT_ID;
const TITLE = (process.env.PUSH_TITLE || "").trim();
const BODY = (process.env.PUSH_BODY || "").trim();

if (!PROJECT_ID || !TITLE || !BODY) {
  throw new Error("PROJECT_ID, PUSH_TITLE ve PUSH_BODY zorunludur.");
}

admin.initializeApp({
  credential: admin.credential.applicationDefault(),
  projectId: PROJECT_ID
});

const db = admin.firestore();
const messaging = admin.messaging();

async function main() {
  const snapshot = await db.collection("devices").get();

  const tokens = snapshot.docs
    .filter(doc => !doc.data().banned)
    .map(doc => ({
      ref: doc.ref,
      token: doc.data().fcmToken
    }))
    .filter(item => typeof item.token === "string" && item.token.length > 0);

  if (!tokens.length) {
    console.log("Gönderilecek kayıtlı FCM cihaz tokenı bulunamadı.");
    return;
  }

  let success = 0;
  let failure = 0;

  for (let i = 0; i < tokens.length; i += 500) {
    const batch = tokens.slice(i, i + 500);

    const result = await messaging.sendEachForMulticast({
      tokens: batch.map(item => item.token),
      notification: {
        title: TITLE,
        body: BODY
      },
      webpush: {
        notification: {
          title: TITLE,
          body: BODY,
          icon: "/icon-192.png"
        },
        fcmOptions: {
          link: "/"
        }
      }
    });

    success += result.successCount;
    failure += result.failureCount;

    for (let j = 0; j < result.responses.length; j++) {
      const response = result.responses[j];

      if (
        !response.success &&
        [
          "messaging/invalid-registration-token",
          "messaging/registration-token-not-registered"
        ].includes(response.error?.code)
      ) {
        await batch[j].ref.update({
          fcmToken: admin.firestore.FieldValue.delete()
        });
      }
    }
  }

  console.log(`Bildirim gönderimi tamamlandı. Başarılı: ${success}, Başarısız: ${failure}`);
}

main().catch(error => {
  console.error("Bildirim gönderme hatası:", error);
  process.exit(1);
});
