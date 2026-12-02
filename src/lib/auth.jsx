
import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink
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

export async function finishPhoneLogin(confirmation, otp) {
  return confirmation.confirm(otp);
}

export async function startEmailLinkLogin(email) {
  const actionCodeSettings = {
    url: window.location.origin,
    handleCodeInApp: true
  };

  await sendSignInLinkToEmail(auth, email, actionCodeSettings);
  window.localStorage.setItem("emailForSignIn", email);
}

export async function finishEmailLinkLogin(email, link = window.location.href) {
  if (!isSignInWithEmailLink(auth, link)) {
    throw new Error("Invalid email sign-in link");
  }

  const result = await signInWithEmailLink(auth, email, link);
  window.localStorage.removeItem("emailForSignIn");
  return result;
}

export function isEmailLinkLogin(link = window.location.href) {
  return isSignInWithEmailLink(auth, link);
}

export async function logout() {
  return signOut(auth);
}
