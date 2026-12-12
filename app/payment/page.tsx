"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { collection, addDoc, getDocs, query, where, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";

type Wallet = {
  crypto: string;
  network: string;
  wallet_address: string;
};

export default function PaymentPage() {
  const [email, setEmail] = useState("");
  const [transaction, setTransaction] = useState("");
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [loadingWallet, setLoadingWallet] = useState(true);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function getWallet() {
      try {
        const walletQuery = query(
          collection(db, "crypto_wallets"),
          where("crypto", "==", "USDT"),
          where("network", "==", "TRC20"),
          limit(1)
        );

        const snapshot = await getDocs(walletQuery);

        if (!snapshot.empty) {
          setWallet(snapshot.docs[0].data() as Wallet);
        }
      } catch (error) {
        console.error("Wallet error:", error);
      } finally {
        setLoadingWallet(false);
      }
    }

    getWallet();
  }, []);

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

    if (!wallet) {
      alert("Payment wallet is currently unavailable.");
      return;
    }

    setLoading(true);

    try {
      await addDoc(collection(db, "payment_submissions"), {
        email: email.trim(),
        crypto: "USDT",
        network: "TRC20",
        transaction_hash: transaction.trim(),
        status: "pending",
        created_at: new Date().toISOString(),
      });

      alert(
        "Payment submitted successfully! Your payment will be checked by our administrator."
      );

      setEmail("");
      setTransaction("");
    } catch (error) {
      console.error("Payment submission error:", error);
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
            Pay with cryptocurrency to request access to premium football predictions.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">
            Step 1: Make Your Payment
          </h2>

          {loadingWallet ? (
            <p className="text-slate-400">Loading payment wallet...</p>
          ) : wallet ? (
            <>
              <div className="bg-slate-800 rounded-xl p-4 mb-4">
                <p className="text-sm text-slate-400 mb-2">
                  Cryptocurrency
                </p>

                <p className="font-bold text-green-400">
                  {wallet.crypto} - {wallet.network}
                </p>

                <p className="text-sm text-slate-400 mt-4 mb-2">
                  Receiving Wallet Address
                </p>

                <div className="break-all text-sm font-mono">
                  {wallet.wallet_address}
                </div>

                <button
                  type="button"
                  onClick={copyWallet}
                  className="w-full mt-4 bg-green-600 hover:bg-green-700 rounded-lg p-3 font-bold"
                >
                  {copied ? "Address Copied!" : "Copy Wallet Address"}
                </button>
              </div>

              <div className="bg-yellow-900/30 border border-yellow-700 rounded-lg p-4 text-sm text-yellow-200">
                Important: Send USDT using the TRC20 network only.
                Sending through another network may result in lost funds.
              </div>
            </>
          ) : (
            <p className="text-red-400">
              Payment wallet unavailable. Please contact support.
            </p>
          )}
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-4">
            Step 2: Submit Payment Details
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
              placeholder="Enter your email address"
              className="w-full p-3 rounded-lg bg-slate-800 border border-slate-700 mb-5 outline-none"
            />

            <label className="block mb-2">
              Cryptocurrency
            </label>

            <input
              type="text"
              value="USDT TRC20"
              readOnly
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
              className="w-full p-3 rounded-lg bg-slate-800 border border-slate-700 mb-5 outline-none"
            />

            <button
              type="submit"
              disabled={loading || !wallet || loadingWallet}
              className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 p-4 rounded-lg font-bold"
            >
              {loading ? "Submitting..." : "Submit Payment"}
            </button>
          </form>

          <p className="text-xs text-slate-400 mt-5 text-center">
            Payments are subject to administrator verification.
            Submitting a transaction hash does not automatically unlock predictions.
          </p>
        </div>
      </div>
    </main>
  );
}
