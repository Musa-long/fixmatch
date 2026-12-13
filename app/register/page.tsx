"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  getAuth,
} from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function RegisterPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function register(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      const userCredential =
        await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

      console.log(
        "Registration successful:",
        userCredential.user.uid
      );

      router.replace("/predictions");

    } catch (error: any) {
      console.error("FIREBASE REGISTRATION ERROR:", error);

      const errorCode = error?.code || "unknown";
      const errorMessage =
        error?.message || "Registration failed.";

      setError(`${errorCode}: ${errorMessage}`);

    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">

      <form
        onSubmit={register}
        className="w-full max-w-md bg-slate-900 p-8 rounded-2xl border border-slate-700"
      >
        <h1 className="text-3xl font-bold text-center mb-3">
          Create Account
        </h1>

        <p className="text-center text-slate-400 mb-8">
          Register to access GoalLock predictions.
        </p>

        {error && (
          <div className="bg-red-900/40 border border-red-500 text-red-200 p-3 rounded-lg mb-5 break-words">
            {error}
          </div>
        )}

        <input
          type="email"
          placeholder="Email Address"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full p-3 mb-4 rounded-lg bg-slate-800"
        />

        <input
          type="password"
          placeholder="Create Password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full p-3 mb-4 rounded-lg bg-slate-800"
        />

        <input
          type="password"
          placeholder="Confirm Password"
          required
          minLength={6}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="w-full p-3 mb-6 rounded-lg bg-slate-800"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-green-600 hover:bg-green-700 p-3 rounded-lg font-bold disabled:opacity-50"
        >
          {loading ? "Creating Account..." : "Register"}
        </button>

        <p className="text-center text-slate-400 mt-6">
          Already have an account?{" "}
          <a
            href="/login"
            className="text-green-400 font-bold"
          >
            Login here
          </a>
        </p>

      </form>
    </main>
  );
}
