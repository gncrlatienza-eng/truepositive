import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { Select, SelectItem } from "@/components/base/select/select";

const TEAM_SIZES = ["1-5 analysts", "6-20 analysts", "21-50 analysts", "51-100 analysts", "100+ analysts"];

// 0 = empty, 1 = weak, 2 = ok, 3 = strong
function strengthLevel(pw) {
  if (!pw) return 0;
  const hasLen = pw.length >= 8;
  const hasUpperLower = /[a-z]/.test(pw) && /[A-Z]/.test(pw);
  const hasNumber = /[0-9]/.test(pw);
  const hasSymbol = /[^A-Za-z0-9]/.test(pw);
  if (hasLen && hasUpperLower && hasNumber && hasSymbol) return 3;
  if (hasLen && hasUpperLower && hasNumber) return 2;
  return 1;
}

const STRENGTH = {
  1: { label: "Weak", bar: "bg-status-rose-text" },
  2: { label: "Good", bar: "bg-status-orange-text" },
  3: { label: "Strong", bar: "bg-status-lime-text" },
};

function sanitizeSlug(v) {
  return v
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .slice(0, 32);
}

function ShowHide({ shown, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={shown}
      className="min-h-8 cursor-pointer border-0 bg-transparent px-1 text-body-2-medium text-text-secondary hover:text-text-primary"
    >
      {shown ? "Hide" : "Show"}
    </button>
  );
}

function Group({ title, children }) {
  return (
    <fieldset className="m-0 flex flex-col gap-4 border-0 p-0">
      <legend className="mb-3 p-0 text-headline-medium text-text-primary">{title}</legend>
      {children}
    </fieldset>
  );
}

// Step 1: the account and the workspace it belongs to, in one form.
export default function OnboardingStep1({ onNext }) {
  const { signup } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [teamSize, setTeamSize] = useState(TEAM_SIZES[0]);
  const [slug, setSlug] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState({});

  const strength = strengthLevel(password);
  const nameError = touched.fullName && fullName.trim().length < 2 ? "At least 2 characters" : "";
  const confirmError =
    touched.confirmPassword && confirmPassword && confirmPassword !== password ? "Passwords don't match" : "";
  const slugError =
    touched.slug && slug && (slug.length < 3 || /^-|-$/.test(slug))
      ? "3-32 characters, no leading or trailing hyphen"
      : "";

  const canSubmit =
    fullName.trim().length >= 2 &&
    email &&
    strength >= 2 &&
    confirmPassword === password &&
    orgName.trim().length >= 3 &&
    slug.length >= 3 &&
    agreeTerms;

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ fullName: true, slug: true, confirmPassword: true });
    if (!canSubmit) return;
    setError("");
    setSubmitting(true);
    try {
      await signup({
        full_name: fullName,
        email,
        password,
        org_name: orgName,
        team_size: teamSize,
        workspace_slug: slug,
        agree_terms: agreeTerms,
        invite_code: inviteCode.trim() || null,
      });
      onNext();
    } catch (err) {
      if (!err.response) {
        setError(
          "Can't reach the server. Wait a minute and try again; if it keeps failing, the server address or CORS setting is wrong.",
        );
        return;
      }
      const detail = err.response.data?.detail;
      const firstIssue = Array.isArray(detail) ? detail[0]?.msg?.replace(/^Value error, /, "") : null;
      setError(typeof detail === "string" ? detail : firstIssue || "Check the form for errors and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <h1 className="m-0 text-title-1-semibold text-text-primary">Create your workspace</h1>
      <p className="mt-1 mb-6 text-body-regular text-text-secondary">
        Set up your first environment. You can add teammates later.
      </p>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-status-rose-text/40 bg-status-rose-background px-3 py-2.5 text-body-regular text-status-rose-text"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-8">
        <Group title="Your account">
          <Input
            label="Full name"
            autoComplete="name"
            value={fullName}
            onChange={setFullName}
            onBlur={() => setTouched((t) => ({ ...t, fullName: true }))}
            isInvalid={!!nameError}
            errorMessage={nameError}
            placeholder="Your full name"
          />
          <Input
            label="Work email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={setEmail}
            hint="Used to log in and receive alerts."
            placeholder="you@company.com"
          />
          <div className="flex flex-col gap-2">
            <Input
              label="Password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={setPassword}
              hint={password ? undefined : "At least 8 characters, with upper and lower case and a number."}
              placeholder="Choose a password"
              trailingAddon={<ShowHide shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
            />
            {password && (
              <div className="flex items-center gap-2" aria-live="polite">
                <span className="flex flex-1 gap-1" aria-hidden="true">
                  {[1, 2, 3].map((i) => (
                    <span
                      key={i}
                      className={`h-1 flex-1 rounded-full ${i <= strength ? STRENGTH[strength].bar : "bg-background-tertiary-default"}`}
                    />
                  ))}
                </span>
                <span className="text-body-2-regular text-text-secondary">{STRENGTH[strength].label}</span>
              </div>
            )}
          </div>
          <Input
            label="Confirm password"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            onBlur={() => setTouched((t) => ({ ...t, confirmPassword: true }))}
            isInvalid={!!confirmError}
            errorMessage={confirmError}
            placeholder="Re-enter your password"
            trailingAddon={<ShowHide shown={showConfirmPassword} onToggle={() => setShowConfirmPassword((v) => !v)} />}
          />
        </Group>

        <Group title="Your organization">
          <Input
            label="Organization name"
            value={orgName}
            onChange={setOrgName}
            hint="Your company, hospital, agency or team."
            placeholder="Organization name"
          />
          <Select
            label="Team size"
            popoverClassName="bui-scope"
            selectedKey={teamSize}
            onSelectionChange={(key) => key && setTeamSize(String(key))}
          >
            {TEAM_SIZES.map((size) => (
              <SelectItem key={size} id={size}>
                {size}
              </SelectItem>
            ))}
          </Select>
          <Input
            label="Workspace name"
            value={slug}
            onChange={(v) => setSlug(sanitizeSlug(v))}
            onBlur={() => setTouched((t) => ({ ...t, slug: true }))}
            isInvalid={!!slugError}
            errorMessage={slugError}
            hint="Lowercase letters, numbers and hyphens. Permanent: it can't be changed later."
            placeholder="acme-corp"
            leadingAddon={<span className="font-mono text-body-2-regular text-text-tertiary">truepositive.io/</span>}
          />
        </Group>

        <div className="flex flex-col gap-4">
          <Input
            label="Invite code (optional)"
            value={inviteCode}
            onChange={setInviteCode}
            hint="Only needed if whoever invited you set one up."
            placeholder="Leave blank if you weren't given one"
          />
          <Checkbox isSelected={agreeTerms} onChange={setAgreeTerms}>
            I agree to the terms and confirm I am authorized to collect security telemetry for this organization.
          </Checkbox>
        </div>

        <div className="flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={submitting || !canSubmit}>
            {submitting ? "Creating…" : "Create workspace"}
          </Button>
          <p className="m-0 text-center text-body-regular text-text-secondary">
            Already have an account?{" "}
            <Link to="/login" className="text-accent-400">
              Log in
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}
