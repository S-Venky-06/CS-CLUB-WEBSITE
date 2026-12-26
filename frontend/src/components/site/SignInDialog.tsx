"use client";

import { useState } from "react";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { useAuth, type SessionUser } from "@/components/providers/AuthProvider";
import Dialog from "@/components/ui/Dialog";
import Icon from "@/components/ui/icons";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "407408718192.apps.googleusercontent.com";

export default function SignInDialog({ onClose, onSignedIn }: { onClose: () => void; onSignedIn: (user: SessionUser) => void }) {
  const { login } = useAuth();
  const [google, setGoogle] = useState<"loading" | "ready" | "failed">("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function finish(idToken: string) {
    setBusy(true);
    setError("");
    const result = await login(idToken);
    setBusy(false);
    if (typeof result === "string") setError(result);
    else onSignedIn(result);
  }

  return (
    <Dialog open onClose={onClose} title="Sign in">
      <div className="space-y-5">
        <div className="flex gap-3.5 rounded-xl border border-orange/40 bg-orange/10 p-4">
          <Icon name="mail" className="mt-0.5 size-5 text-orange-bright" />
          <p>
            Use your <strong className="text-orange-bright">personal Gmail account</strong>. College accounts ending in @gcet.edu.in don&apos;t work,
            because the college blocks them from signing in to other sites.
          </p>
        </div>
        <GoogleOAuthProvider
          clientId={CLIENT_ID}
          onScriptLoadSuccess={() => setGoogle("ready")}
          onScriptLoadError={() => setGoogle("failed")}
        >
          <div className="flex min-h-11 justify-center [color-scheme:light]" hidden={busy}>
            {google === "loading" && <p className="text-haze">Loading Google sign-in</p>}
            {google === "ready" && (
              <GoogleLogin
                onSuccess={({ credential }) => credential && void finish(credential)}
                onError={() => setError("Google sign-in didn't work. Try again.")}
                size="large"
                width="280"
              />
            )}
          </div>
        </GoogleOAuthProvider>
        <div role="status" aria-live="polite">
          {busy && <p className="text-haze">Signing you in</p>}
          {google === "failed" && (
            <p className="text-bad">Google sign-in didn&apos;t load. Check your connection, then close this and open it again.</p>
          )}
          {error && <p className="text-bad">{error}</p>}
        </div>
      </div>
    </Dialog>
  );
}
