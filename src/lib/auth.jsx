import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";

export function useAuth() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const snap = await getDoc(doc(db, "users", currentUser.uid));
        setProfile(snap.exists() ? snap.data() : null);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
  }, []);

  return { user, profile, loading };
}

export async function startPhoneLogin(phone, containerId = "recaptcha-container") {
  const verifier = new RecaptchaVerifier(auth, containerId, {
    size: "invisible"
  });

  await verifier.render();

  return signInWithPhoneNumber(auth, phone, verifier);
}
    window.recaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
      size: "invisible"
    });
  }
  return signInWithPhoneNumber(auth, phone, window.recaptchaVerifier);
}

export async function finishPhoneLogin(confirmation, otp) {
  return confirmation.confirm(otp);
}

export async function logout() {
  return signOut(auth);
}
