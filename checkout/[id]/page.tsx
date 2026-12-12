"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  limit,
  doc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

type Match = {
  home_team: string;
  away_team: string;
  competition: string;
  price_usdt: number;
};

type Wallet = {
  crypto: string;
  network: string;
  wallet_address: string;
};

export default function CheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const matchId = params.id as string;

  const [match, setMatch] = useState<Match | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [email, setEmail] = useState("");
  const [transaction, setTransaction] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadCheckout() {
      try {
        const matchSnapshot = await getDoc(
          doc(db, "matches", matchId)
        );

        if (!matchSnapshot.exists()) {
          setMatch(null);
          return;
        }

        const matchData = matchSnapshot.data() as Match;

        if (!matchData.price_usdt || matchData.price_usdt <= 0) {
          setMatch(null);
          return;
        }

        setMatch(matchData);

        const walletQuery = query(
          collection(db, "crypto_wallets"),
          where("crypto", "==", "USDT"),
          where("network", "==", "TRC20"),
          limit(1)
        );

        const walletSnapshot = await getDocs(walletQuery);

        if (!walletSnapshot.empty) {
          setWallet(walletSnapshot.docs[0].data() as Wallet);
        }
      } catch (error) {
        console.error("Checkout loading error:", error);
      } finally {
        setLoading(false);
      }
    }

    if (matchId) {
      loadCheckout();
    }
  }, [matchId]);

  async function copyWallet() {
    if (!wallet) return;

    try {
      await navigator.clipboard.writeText(wallet.wallet_address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert("Copy failed. Please copy the wallet address manually.");
    }
  }

  async function submitPayment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!match || !wallet) {
      alert("Match or payment wallet is unavailable.");
      return;
    }

    if (!email.trim() || !transaction.trim()) {
      alert("Please enter your email and transaction hash.");
      return;
    }

    setSubmitting(true);

    try {
      await addDoc(collection(db, "payment_submissions"), {
        match_id: matchId,
        match_name: `${match.home_team} vs ${match.away_team}`,
        email: email.trim(),
        amount_usdt: match.price_usdt,
        crypto: "USDT",
        network: "TRC20",
        transaction_hash: transaction.trim(),
        status: "pending",
        created_at: serverTimestamp(),
      });

      alert("Payment submitted! Your payment will be verified by our administrator.");

      router.push("/");
    } catch (error) {
      console.error("Payment submission error:", error);
      alert("Payment submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white p-10 text-center">
        Loading checkout...
      </main>
    );
  }

  if (!match) {
    return (
      <main className="min-h-screen bg-slate-950 text-white p-10 text-center">
        <h1 className="text-2xl font-bold">Match not found</h1>
        <button onClick={() => router.push("/")} className="mt-5 text-green-400">
          Return Home
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white px-5 py-10">
      <div className="max-w-lg mx-auto">
        <h1 className="text-3xl font-extrabold text-center mb-3">
          VIP Checkout
        </h1>

        <p className="text-slate-400 text-center mb-8">
          Complete payment to request access to this prediction.
        </p>

        <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 mb-6">
          <p className="text-green-400 text-sm font-bold">
            {match.competition}
          </p>

          <h2 className="text-xl font-bold mt-3">
            {match.home_team} vs {match.away_team}
          </h2>

          <div className="mt-5 border-t border-slate-700 pt-5">
            <p className="text-slate-400 text-sm">Amount to pay</p>
            <p className="text-3xl font-extrabold text-green-400">
              {Number(match.price_usdt).toFixed(2)} USDT
            </p>
            <p className="text-xs text-slate-400 mt-1">
              USDT TRC20 network only
            </p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">
            Step 1: Send Payment
          </h2>

          {wallet ? (
            <>
              <p className="text-sm text-slate-400 mb-2">
                Receiving wallet address
              </p>

              <div className="bg-slate-800 rounded-lg p-4 break-all font-mono text-sm">
                {wallet.wallet_address}
              </div>

              <button
                type="button"
                onClick={copyWallet}
                className="w-full mt-4 bg-green-600 p-3 rounded-lg font-bold"
              >
                {copied ? "Copied!" : "Copy Wallet Address"}
              </button>

              <div className="mt-4 bg-yellow-900/30 border border-yellow-700 rounded-lg p-4 text-sm text-yellow-200">
                Send exactly {Number(match.price_usdt).toFixed(2)} USDT
                using the TRC20 network. Sending through another network
                may result in lost funds.
              </div>
            </>
          ) : (
            <p className="text-red-400">
              Payment wallet unavailable. Please contact support.
            </p>
          )}
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
          <h2 className="text-xl font-bold mb-4">
            Step 2: Submit Payment
          </h2>

          <form onSubmit={submitPayment}>
            <label className="block mb-2">Email Address</label>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="w-full p-3 rounded-lg bg-slate-800 border border-slate-700 mb-5"
            />

            <label className="block mb-2">Transaction Hash</label>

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
              disabled={submitting || !wallet}
              className="w-full bg-green-600 disabled:opacity-50 p-4 rounded-lg font-bold"
            >
              {submitting ? "Submitting..." : "Submit Payment"}
            </button>
          </form>

          <p className="text-xs text-slate-400 mt-5 text-center">
            Access is not automatic. Your payment must be verified by an administrator.
          </p>
        </div>
      </div>
    </main>
  );
                                                                 }
