import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AuthCard, safeRedirect } from "@/components/auth/AuthCard";
import { Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthError, AuthField, PasswordField } from "@/components/auth/AuthField";
import { BRAND } from "@/lib/brand";
import { isEmail } from "@/lib/auth-store";
import { login } from "@/lib/auth-actions";
import { errorMessage } from "@/lib/http-client";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Log in — Cairn" },
      { name: "description", content: "Log in to Cairn to search and chat with your documents and get answers with cited sources." },
      { property: "og:title", content: "Log in — Cairn" },
      { property: "og:description", content: "Log in to Cairn to search and chat with your documents and get answers with cited sources." },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { redirect?: string } => ({
    redirect: typeof s["redirect"] === "string" ? (s["redirect"] as string) : undefined,
  }),
  component: LoginPage,
});

function LoginPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!isEmail(email)) return setError("Enter a valid email address.");
    if (!password) return setError("Enter your password.");
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate({ to: safeRedirect(redirect) as "/", replace: true });
    } catch (err) {
      setError(errorMessage(err, "Could not log in."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title="Welcome back"
      subtitle={`Log in to continue to ${BRAND.name}.`}
      footer={
        <>
          New here?{" "}
          <Link to="/register" search={{ redirect }} className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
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
          autoComplete="current-password"
          placeholder="Your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <AuthError message={error} />}
        <Button type="submit" disabled={loading} className="h-10 w-full text-sm font-medium">
          {loading ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" /> Logging in…
            </>
          ) : (
            "Log in"
          )}
        </Button>
      </form>
    </AuthCard>
  );
}
