import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AuthCard, safeRedirect } from "@/components/auth/AuthCard";
import { Loader2, Mail, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthError, AuthField, PasswordField } from "@/components/auth/AuthField";
import { BRAND } from "@/lib/brand";
import { isEmail } from "@/lib/auth-store";
import { register } from "@/lib/auth-actions";
import { errorMessage } from "@/lib/http-client";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create account — Cairn" },
      { name: "description", content: "Create a Cairn account and start asking questions about your documents." },
      { property: "og:title", content: "Create account — Cairn" },
      { property: "og:description", content: "Create a Cairn account and start asking questions about your documents." },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { redirect?: string } => ({
    redirect: typeof s["redirect"] === "string" ? (s["redirect"] as string) : undefined,
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!name.trim()) return setError("Enter your name.");
    if (!isEmail(email)) return setError("Enter a valid email address.");
    if (!password) return setError("Choose a password.");
    setError("");
    setLoading(true);
    try {
      await register(email.trim(), name.trim(), password);
      navigate({ to: safeRedirect(redirect) as "/", replace: true });
    } catch (err) {
      setError(errorMessage(err, "Could not create the account."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title="Create your account"
      subtitle={`Start using ${BRAND.name} in less than a minute.`}
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" search={{ redirect }} className="font-medium text-primary hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <AuthField
          id="name"
          label="Full name"
          autoComplete="name"
          placeholder="Your name"
          icon={<User className="size-4" />}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <AuthField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          icon={<Mail className="size-4" />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PasswordField
          id="password"
          label="Password"
          autoComplete="new-password"
          placeholder="Choose a password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <AuthError message={error} />}
        <Button type="submit" disabled={loading} className="h-10 w-full text-sm font-medium">
          {loading ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" /> Creating account…
            </>
          ) : (
            "Create account"
          )}
        </Button>
      </form>
    </AuthCard>
  );
}
