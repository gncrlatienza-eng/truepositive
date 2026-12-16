import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage } from "../utils/api";
import AuthModalShell from "../components/auth/AuthModalShell";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login({ email, password }, remember);
      navigate("/app");
    } catch (err) {
      setError(apiErrorMessage(err, "Something went wrong. Try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthModalShell>
      <h1 className="m-0 text-title-1-semibold text-text-primary">Log in</h1>
      <p className="mt-1 mb-6 text-body-regular text-text-secondary">Welcome back. Enter your details to continue.</p>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-status-rose-text/40 bg-status-rose-background px-3 py-2.5 text-body-regular text-status-rose-text"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Work email"
          type="email"
          isRequired
          autoComplete="email"
          value={email}
          onChange={setEmail}
          placeholder="you@company.com"
        />
        <Input
          label="Password"
          type={showPassword ? "text" : "password"}
          isRequired
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          placeholder="Your password"
          trailingAddon={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-pressed={showPassword}
              className="min-h-8 cursor-pointer border-0 bg-transparent px-1 text-body-2-medium text-text-secondary hover:text-text-primary"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          }
        />
        <Checkbox isSelected={remember} onChange={setRemember}>
          Keep me signed in for 30 days
        </Checkbox>
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? "Signing in…" : "Log in"}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-body-2-regular text-text-tertiary">
        <span className="h-px flex-1 bg-separator-border" />
        or
        <span className="h-px flex-1 bg-separator-border" />
      </div>

      <Button variant="secondary" className="w-full" onClick={() => navigate("/demo")}>
        Try the live demo (no account needed)
      </Button>

      <p className="mt-6 mb-0 text-center text-body-regular text-text-secondary">
        No account?{" "}
        <Link to="/onboarding" className="text-accent-400">
          Create a workspace
        </Link>
      </p>
    </AuthModalShell>
  );
}
