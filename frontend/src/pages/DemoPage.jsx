import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage } from "../utils/api";
import AuthModalShell from "../components/auth/AuthModalShell";
import { Spinner } from "@/components/base/spinner/spinner";

// /demo: signs straight into the read-only demo workspace, so the README and
// landing page can link to a working dashboard with no signup.
export default function DemoPage() {
  const { demoLogin } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const started = useRef(false);

  useEffect(() => {
    // StrictMode runs effects twice in dev; one sign-in is enough.
    if (started.current) return;
    started.current = true;
    demoLogin()
      .then(() => navigate("/app", { replace: true }))
      .catch((err) => setError(apiErrorMessage(err, "Couldn't open the demo.")));
  }, [demoLogin, navigate]);

  return (
    <AuthModalShell>
      <h1 className="m-0 text-title-1-semibold text-text-primary">TruePositive demo</h1>
      {error ? (
        <>
          <p role="alert" className="mt-3 mb-4 text-body-regular text-status-rose-text">
            {error}
          </p>
          <Link to="/" className="text-body-regular text-accent-400">
            ← Back
          </Link>
        </>
      ) : (
        <p className="mt-3 mb-0 flex items-center gap-3 text-body-regular text-text-secondary">
          <Spinner size="sm" aria-label="Opening the demo" />
          Opening the demo workspace. The server may take up to a minute to wake up.
        </p>
      )}
    </AuthModalShell>
  );
}
