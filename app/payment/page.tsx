"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";

import {
  collection,
  addDoc,
  doc,
  getDoc,
  Timestamp,
} from "firebase/firestore";

type Wallet = {
  crypto: string;
  network: string;
  wallet_address: string;
};

export default function PaymentPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [transaction, setTransaction] = useState("");
  const [wallet, setWallet] = useState<Wallet | null>(null);

  const [plan, setPlan] = useState("");
  const [price, setPrice] = useState(0);

  const [loadingWallet, setLoadingWallet] = useState(true);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPaymentDetails() {
      try {
        const user = auth.currentUser;

        if (!user) {
          router.replace("/login");
          return;
        }

        setEmail(user.email || "");

        const params = new URLSearchParams(window.location.search);
        const selectedPlan = params.get("plan");

        if (
          selectedPlan !== "weekly" &&
          selectedPlan !== "monthly"
        ) {
          setError("Please select a valid subscription plan.");
          return;
        }

        setPlan(selectedPlan);

        // Load subscription prices
        const plansDoc = await getDoc(
          doc(db, "subscription_settings", "plans")
        );

        if (!plansDoc.exists()) {
          setError("Subscription prices are not available.");
          return;
        }

        const plans = plansDoc.data();

        const selectedPrice =
          selectedPlan === "weekly"
            ? Number(plans.weekly_price_usdt)
            : Number(plans.monthly_price_usdt);

        if (!Number.isFinite(selectedPrice) || selectedPrice <= 0) {
          setError("The selected subscription price is invalid.");
          return;
        }

        setPrice(selectedPrice);

        // Load payment wallet
        const walletDoc = await getDoc(
          doc(db, "crypto_wallets", "USDT_TRC20")
        );

        if (walletDoc.exists()) {
          setWallet(walletDoc.data() as Wallet);
        } else {
          setError("Payment wallet is currently unavailable.");
        }

      } catch (err) {
        console.error("Payment details error:", err);
        setError("Unable to load payment details.");
      } finally {
        setLoadingWallet(false);
      }
    }

    loadPaymentDetails();
  }, [router]);

  async function copyWallet() {
    if (!wallet) return;

    try {
      await navigator.clipboard.writeText(wallet.wallet_address);
      setCopied(true);

      setTimeout(() => setCopied(false), 2500);
    } catch {
      alert("Copy failed. Please copy the address manually.");
    }
  }

  async function submitPayment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const user = auth.currentUser;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (!wallet || !plan || price <= 0) {
      alert("Payment details are unavailable.");
      return;
    }

    if (!transaction.trim()) {
      alert("Please enter your transaction hash.");
      return;
    }

    setLoading(true);

    try {
      await addDoc(collection(db, "payment_submissions"), {
        user_id: user.uid,
        email: email.trim(),
        plan,
        amount_usdt: price,
        duration_days: plan === "weekly" ? 7 : 30,
        crypto: "USDT",
        network: "TRC20",
        transaction_hash: transaction.trim(),
        status: "pending",
        created_at: Timestamp.now(),
      });

      alert(
        "Payment submitted successfully! Your administrator will verify it."
      );

      setTransaction("");

      router.push("/predictions");

    } catch (err) {
      console.error("Payment submission error:", err);
      alert("Payment submission failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white px-5 py-10">

      <div className="max-w-lg mx-auto">

        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold mb-3">
            Unlock VIP Predictions
          </h1>

          <p className="text-slate-400">
            Complete your payment to request VIP access.
          </p>
        </div>

        {error && (
          <div className="bg-red-900/30 border border-red-700 p-4 rounded-xl mb-5">
            {error}
          </div>
        )}

        {loadingWallet ? (
          <p className="text-center text-slate-400">
            Loading payment details...
          </p>
        ) : (
          <>
            {/* SELECTED PLAN */}

            <div className="bg-slate-900 border border-green-600 rounded-2xl p-6 mb-6">

              <h2 className="text-xl font-bold mb-4">
                Your Subscription
              </h2>

              <p className="text-green-400 font-bold text-lg">
                {plan === "weekly"
                  ? "Weekly VIP - 7 Days"
                  : plan === "monthly"
                  ? "Monthly VIP - 30 Days"
                  : "No plan selected"}
              </p>

              <h2 className="text-3xl font-extrabold mt-3">
                {price > 0 ? `${price.toFixed(2)} USDT` : "--"}
              </h2>

            </div>

            {/* PAYMENT WALLET */}

            <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 mb-6">

              <h2 className="text-xl font-bold mb-4">
                Step 1: Make Payment
              </h2>

              {wallet ? (
                <>
                  <p className="text-green-400 font-bold">
                    {wallet.crypto} - {wallet.network}
                  </p>

                  <p className="text-sm text-slate-400 mt-4 mb-2">
                    Receiving Wallet Address
                  </p>

                  <div className="break-all text-sm font-mono bg-slate-800 p-4 rounded-lg">
                    {wallet.wallet_address}
                  </div>

                  <button
                    type="button"
                    onClick={copyWallet}
                    className="w-full mt-4 bg-green-600 hover:bg-green-700 rounded-lg p-3 font-bold"
                  >
                    {copied ? "Address Copied!" : "Copy Wallet Address"}
                  </button>

                  <div className="bg-yellow-900/30 border border-yellow-700 rounded-lg p-4 text-sm text-yellow-200 mt-5">
                    Send exactly {price.toFixed(2)} USDT using
                    the TRC20 network only.
                  </div>
                </>
              ) : (
                <p className="text-red-400">
                  Payment wallet unavailable.
                </p>
              )}

            </div>

            {/* PAYMENT SUBMISSION */}

            <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6">

              <h2 className="text-xl font-bold mb-4">
                Step 2: Submit Payment
              </h2>

              <form onSubmit={submitPayment}>

                <label className="block mb-2">
                  Email Address
                </label>

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-3 rounded-lg bg-slate-800 border border-slate-700 mb-5"
                />

                <label className="block mb-2">
                  Transaction Hash
                </label>

                <input
                  type="text"
                  required
                  value={transaction}
                  onChange={(e) => setTransaction(e.target.value)}
                  placeholder="Paste your transaction hash"
                  className="w-full p-3 rounded-lg bg-slate-800 border border-slate-700 mb-5"
                />

                <button
                  type="submit"
                  disabled={loading || !wallet || !plan || price <= 0}
                  className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 p-4 rounded-lg font-bold"
                >
                  {loading ? "Submitting..." : "Submit Payment"}
                </button>

              </form>

              <p className="text-xs text-slate-400 mt-5 text-center">
                Your subscription will only become active
                after administrator verification.
              </p>

            </div>
          </>
        )}

      </div>
    </main>
  );
              }
