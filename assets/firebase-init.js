// Cấu hình Firebase Realtime Database cho project photos-image
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyD8BukwGkmicElnYC3p5iMUrdykrNVvE5U",
  authDomain: "photos-image.firebaseapp.com",
  databaseURL: "https://photos-image-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "photos-image",
  storageBucket: "photos-image.firebasestorage.app",
  messagingSenderId: "963324153935",
  appId: "1:963324153935:web:2d4bd122394fad33349a3a",
  measurementId: "G-0FNNWR0E7J"
};

(function initFirebase() {
  if (!window.firebase) {
    console.error("Thiếu SDK Firebase.");
    return;
  }
  if (!firebase.apps.length) {
    firebase.initializeApp(window.FIREBASE_CONFIG);
  }
  window.db = firebase.database();
  if (typeof firebase.analytics === "function") {
    try {
      firebase.analytics();
    } catch (_) {}
  }
})();
