import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";

export default function SignIn() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState("patient");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const profile = await login({ email, password });

      if (!profile) {
        setError("We couldn't find a profile for this account.");
        return;
      }
      if (profile.role !== role) {
        setError(
          `This account is registered as a ${profile.role}. Select "${
            profile.role === "doctor" ? "Doctor" : "Patient"
          }" above and try again.`
        );
        return;
      }

      toast.success("Signed in successfully");
      navigate(profile.role === "doctor" ? "/doctor" : "/home");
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
            Sign in
          </h2>
          <p className="mt-1 text-sm text-ink/60">
            Welcome back. Pick your role and sign in below.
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
                placeholder="••••••••"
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
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink/60">
            Don't have an account?{" "}
            <Link to="/signup" className="font-medium text-pine hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function mapAuthError(code) {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password.";
    case "auth/too-many-requests":
      return "Too many attempts. Try again in a moment.";
    default:
      return "Something went wrong. Please try again.";
  }
}
