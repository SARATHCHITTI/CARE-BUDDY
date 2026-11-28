import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";

export default function SignUp() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState("patient");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setSubmitting(true);
    try {
      const profile = await signup({ email, password, name, role });
      toast.success("Account created. Welcome to CareBuddy");
      navigate(profile.role === "doctor" ? "/doctor/complete-profile" : "/home");
    } catch (err) {
      setError(mapAuthError(err.code));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden flex-col justify-between bg-pine px-12 py-10 text-paper md:flex">
        <div className="flex items-center gap-2 text-sm tracking-wide uppercase opacity-80">
          <span className="grid h-8 w-8 place-items-center rounded-full border border-paper/40 font-display text-base">
            +
          </span>
          CareBuddy
        </div>
        <h1 className="font-display text-5xl leading-[1.1] font-medium">
          Your health,
          <br />
          kept in one
          <br />
          quiet place.
        </h1>
        <p className="max-w-sm text-sm text-paper/70">
          Medications, vitals, records and appointments — for you, and for the
          doctors you choose to share them with.
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 md:hidden">
            <span className="font-display text-2xl font-medium text-ink">
              CareBuddy
            </span>
          </div>

          <h2 className="font-display text-3xl font-medium text-ink">
            Create your account
          </h2>
          <p className="mt-1 text-sm text-ink/60">
            Pick your role and fill in your details below.
          </p>

          {/* Role toggle */}
          <div className="mt-6 grid grid-cols-2 gap-2">
            {["patient", "doctor"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`rounded-md border py-2.5 text-sm font-medium capitalize transition-colors ${
                  role === r
                    ? "border-pine bg-pine text-paper"
                    : "border-line bg-transparent text-ink/70 hover:border-ink/30"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink/60">
                Full name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                placeholder="Your full name"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink/60">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink/60">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                placeholder="At least 6 characters"
              />
            </div>

            {error && (
              <p className="rounded-md bg-coral/10 px-3 py-2 text-sm text-coral">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-pine py-2.5 text-sm font-medium text-paper transition-colors hover:bg-pine-dark disabled:opacity-60"
            >
              {submitting ? "Creating account…" : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink/60">
            Already have an account?{" "}
            <Link to="/signin" className="font-medium text-pine hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function mapAuthError(code) {
  switch (code) {
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in.";
    case "auth/invalid-email":
      return "That email address doesn't look right.";
    case "auth/weak-password":
      return "Password must be at least 6 characters.";
    default:
      return "Something went wrong. Please try again.";
  }
}
