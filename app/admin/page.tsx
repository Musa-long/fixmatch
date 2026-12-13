"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";

import { onAuthStateChanged, signOut } from "firebase/auth";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  Timestamp,
  writeBatch,
  updateDoc,
  setDoc,
  addDoc,
} from "firebase/firestore";

interface Match {
  id: string;
  home_team: string;
  away_team: string;
  competition: string;
  price_usdt: number;
  is_published: boolean;
  kickoff?: Timestamp;
}

interface Payment {
  id: string;
  email: string;
  crypto: string;
  network: string;
  transaction_hash: string;
  status: string;
  created_at?: string;
}

export default function AdminPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [matches, setMatches] = useState<Match[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  const [wallet, setWallet] = useState("");
  const [walletId, setWalletId] = useState("");

  const [weeklyPrice, setWeeklyPrice] = useState("");
  const [monthlyPrice, setMonthlyPrice] = useState("");

  const [selectedPlans, setSelectedPlans] = useState<
    Record<string, string>
  >({});

  const [homeTeam, setHomeTeam] = useState("");
  const [awayTeam, setAwayTeam] = useState("");
  const [league, setLeague] = useState("");
  const [kickoff, setKickoff] = useState("");
  const [prediction, setPrediction] = useState("");
  const [odds, setOdds] = useState("");
  const [price, setPrice] = useState("");

  // LOAD MATCHES
  async function loadMatches() {
    const snapshot = await getDocs(collection(db, "matches"));

    const results = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data(),
    })) as Match[];

    results.sort((a, b) => {
      const dateA = a.kickoff?.toDate().getTime() || 0;
      const dateB = b.kickoff?.toDate().getTime() || 0;

      return dateB - dateA;
    });

    setMatches(results);
  }

  // LOAD WALLET
  async function loadWallet() {
    const walletQuery = query(
      collection(db, "crypto_wallets"),
      where("crypto", "==", "USDT"),
      where("network", "==", "TRC20")
    );

    const snapshot = await getDocs(walletQuery);

    if (!snapshot.empty) {
      const item = snapshot.docs[0];

      setWalletId(item.id);
      setWallet(item.data().wallet_address || "");
    }
  }

  // LOAD SUBSCRIPTION PRICES
  async function loadPrices() {
    const snapshot = await getDoc(
      doc(db, "subscription_settings", "plans")
    );

    if (snapshot.exists()) {
      const data = snapshot.data();

      setWeeklyPrice(
        data.weekly_price_usdt?.toString() || ""
      );

      setMonthlyPrice(
        data.monthly_price_usdt?.toString() || ""
      );
    }
  }

  // LOAD PAYMENTS
  async function loadPayments() {
    const snapshot = await getDocs(
      collection(db, "payment_submissions")
    );

    const results = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data(),
    })) as Payment[];

    results.sort((a, b) =>
      (b.created_at || "").localeCompare(a.created_at || "")
    );

    setPayments(results);
  }

  // REFRESH DASHBOARD
  async function refreshDashboard() {
    await Promise.all([
      loadMatches(),
      loadWallet(),
      loadPrices(),
      loadPayments(),
    ]);
  }

  // CHECK ADMIN ACCESS
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/login");
        return;
      }

      try {
        const adminDoc = await getDoc(
          doc(db, "admin_users", user.uid)
        );

        if (!adminDoc.exists()) {
          await signOut(auth);
          router.replace("/login");
          return;
        }

        await refreshDashboard();
        setLoading(false);
      } catch (error) {
        console.error("Admin loading error:", error);

        setMessage(
          "Could not load admin dashboard. Check Firestore permissions."
        );

        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  // SAVE WALLET
  async function saveWallet() {
    if (!wallet.trim()) {
      setMessage("Enter your receiving wallet address.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      if (walletId) {
        await updateDoc(
          doc(db, "crypto_wallets", walletId),
          {
            wallet_address: wallet.trim(),
          }
        );
      } else {
        const result = await addDoc(
          collection(db, "crypto_wallets"),
          {
            crypto: "USDT",
            network: "TRC20",
            wallet_address: wallet.trim(),
          }
        );

        setWalletId(result.id);
      }

      setMessage("Receiving wallet saved successfully.");
    } catch (error) {
      console.error(error);
      setMessage("Could not save wallet. Check Firestore permissions.");
    } finally {
      setSaving(false);
    }
  }

  // SAVE SUBSCRIPTION PRICES
  async function savePrices() {
    const weekly = Number(weeklyPrice);
    const monthly = Number(monthlyPrice);

    if (
      !Number.isFinite(weekly) ||
      weekly <= 0 ||
      !Number.isFinite(monthly) ||
      monthly <= 0
    ) {
      setMessage("Enter valid weekly and monthly prices.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      await setDoc(
        doc(db, "subscription_settings", "plans"),
        {
          weekly_price_usdt: weekly,
          monthly_price_usdt: monthly,
          updated_at: Timestamp.now(),
        },
        { merge: true }
      );

      setMessage("Subscription prices saved successfully.");
    } catch (error) {
      console.error(error);
      setMessage("Could not save prices. Check Firestore permissions.");
    } finally {
      setSaving(false);
    }
  }

  // APPROVE PAYMENT
  async function approvePayment(payment: Payment) {
    if (!payment.email) {
      setMessage("This payment has no customer email.");
      return;
    }

    const plan = selectedPlans[payment.id] || "weekly";

    const amount =
      plan === "weekly"
        ? Number(weeklyPrice)
        : Number(monthlyPrice);

    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage("Set the subscription prices before approving payments.");
      return;
    }

    if (
      !window.confirm(
        `Have you verified this USDT transaction? Approve ${plan} subscription for ${payment.email}?`
      )
    ) {
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const email = payment.email.trim().toLowerCase();
      const subscriptionId = encodeURIComponent(email);

      const subscriptionRef = doc(
        db,
        "user_subscriptions",
        subscriptionId
      );

      const subscriptionSnapshot = await getDoc(subscriptionRef);

      const now = new Date();
      let startDate = now;

      if (subscriptionSnapshot.exists()) {
        const oldExpiry =
          subscriptionSnapshot.data().expires_at;

        if (oldExpiry && oldExpiry.toDate() > now) {
          startDate = oldExpiry.toDate();
        }
      }

      const days = plan === "weekly" ? 7 : 30;

      const expiryDate = new Date(startDate);
      expiryDate.setDate(expiryDate.getDate() + days);

      const batch = writeBatch(db);

      batch.update(
        doc(db, "payment_submissions", payment.id),
        {
          status: "approved",
          plan,
          amount,
          approved_at: Timestamp.now(),
        }
      );

      batch.set(
        subscriptionRef,
        {
          email,
          plan,
          status: "active",
          started_at: Timestamp.fromDate(startDate),
          expires_at: Timestamp.fromDate(expiryDate),
          updated_at: Timestamp.now(),
        },
        { merge: true }
      );

      await batch.commit();

      setMessage(
        `${plan} subscription activated for ${email}.`
      );

      await loadPayments();
    } catch (error) {
      console.error(error);

      setMessage(
        "Payment approval failed. Check Firestore permissions."
      );
    } finally {
      setSaving(false);
    }
  }

  // REJECT PAYMENT
  async function rejectPayment(paymentId: string) {
    if (!window.confirm("Reject this payment submission?")) {
      return;
    }

    setSaving(true);

    try {
      await updateDoc(
        doc(db, "payment_submissions", paymentId),
        {
          status: "rejected",
          rejected_at: Timestamp.now(),
        }
      );

      setMessage("Payment rejected.");

      await loadPayments();
    } catch (error) {
      console.error(error);
      setMessage("Could not reject payment.");
    } finally {
      setSaving(false);
    }
  }

  // ADD FOOTBALL PREDICTION
  async function addPrediction(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    const priceNumber = Number(price);
    const oddsNumber = Number(odds);
    const kickoffDate = new Date(kickoff);

    if (
      !homeTeam.trim() ||
      !awayTeam.trim() ||
      !league.trim() ||
      !kickoff ||
      !prediction.trim() ||
      !Number.isFinite(priceNumber) ||
      priceNumber <= 0 ||
      !Number.isFinite(oddsNumber) ||
      oddsNumber <= 0 ||
      Number.isNaN(kickoffDate.getTime())
    ) {
      setMessage("Please complete all fields correctly.");
      return;
    }

    setSaving(true);

    try {
      const batch = writeBatch(db);

      const matchRef = doc(collection(db, "matches"));
      const predictionRef = doc(collection(db, "vip_predictions"));

      batch.set(matchRef, {
        home_team: homeTeam.trim(),
        away_team: awayTeam.trim(),
        competition: league.trim(),
        kickoff: Timestamp.fromDate(kickoffDate),
        price_usdt: priceNumber,
        is_published: true,
        created_at: Timestamp.now(),
      });

      batch.set(predictionRef, {
        match_id: matchRef.id,
        prediction: prediction.trim(),
        odds: oddsNumber,
        created_at: Timestamp.now(),
      });

      await batch.commit();

      setHomeTeam("");
      setAwayTeam("");
      setLeague("");
      setKickoff("");
      setPrediction("");
      setOdds("");
      setPrice("");

      setMessage("Prediction published successfully.");

      await loadMatches();
    } catch (error) {
      console.error(error);
      setMessage("Failed to publish prediction.");
    } finally {
      setSaving(false);
    }
  }

  // HIDE MATCH
  async function hideMatch(matchId: string) {
    if (!window.confirm("Hide this prediction?")) {
      return;
    }

    try {
      await updateDoc(
        doc(db, "matches", matchId),
        {
          is_published: false,
        }
      );

      setMessage("Prediction hidden.");

      await loadMatches();
    } catch (error) {
      console.error(error);
      setMessage("Could not hide prediction.");
    }
  }

  // PUBLISH MATCH
  async function publishMatch(matchId: string) {
    try {
      await updateDoc(
        doc(db, "matches", matchId),
        {
          is_published: true,
        }
      );

      setMessage("Prediction published again.");

      await loadMatches();
    } catch (error) {
      console.error(error);
      setMessage("Could not publish prediction.");
    }
  }

  // DELETE MATCH
  async function deleteMatch(matchId: string) {
    if (
      !window.confirm(
        "Permanently delete this match and its VIP prediction?"
      )
    ) {
      return;
    }

    try {
      const predictionQuery = query(
        collection(db, "vip_predictions"),
        where("match_id", "==", matchId)
      );

      const snapshot = await getDocs(predictionQuery);
      const batch = writeBatch(db);

      snapshot.docs.forEach((item) => {
        batch.delete(item.ref);
      });

      batch.delete(doc(db, "matches", matchId));

      await batch.commit();

      setMessage("Match and VIP prediction deleted.");

      await loadMatches();
    } catch (error) {
      console.error(error);
      setMessage("Could not delete prediction.");
    }
  }

  // LOADING SCREEN
  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white p-5">
        <p>Checking admin access...</p>
      </main>
    );
  }

  // ADMIN DASHBOARD
  return (
    <main className="min-h-screen bg-slate-950 text-white p-5">
      <div className="max-w-3xl mx-auto">

        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">
            Admin Dashboard
          </h1>

          <button
            onClick={async () => {
              await signOut(auth);
              router.replace("/login");
            }}
            className="bg-red-600 px-4 py-2 rounded-lg"
          >
            Logout
          </button>
        </div>

        <p className="text-slate-400 mb-8">
          Manage payments, subscriptions, wallet and predictions.
        </p>

        {message && (
          <div className="bg-slate-800 border border-slate-600 rounded-lg p-4 mb-6 break-words">
            {message}
          </div>
        )}

        {/* RECEIVING WALLET */}
        <section className="bg-slate-900 p-5 rounded-xl mb-6">
          <h2 className="text-xl font-bold mb-4">
            USDT TRC20 Receiving Wallet
          </h2>

          <label className="block mb-2">
            Wallet Address
          </label>

          <input
            className="w-full p-3 rounded-lg bg-slate-800 mb-4"
            value={wallet}
            onChange={(e) => setWallet(e.target.value)}
            placeholder="Enter your USDT TRC20 wallet address"
          />

          <button
            onClick={saveWallet}
            disabled={saving}
            className="bg-green-600 px-5 py-3 rounded-lg disabled:opacity-50"
          >
            Save Receiving Wallet
          </button>
        </section>

        {/* SUBSCRIPTION PRICES */}
        <section className="bg-slate-900 p-5 rounded-xl mb-6">
          <h2 className="text-xl font-bold mb-4">
            Weekly and Monthly Subscriptions
          </h2>

          <label className="block mb-2">
            Weekly Subscription Price (USDT)
          </label>

          <input
            className="w-full p-3 rounded-lg bg-slate-800 mb-4"
            type="number"
            min="0.01"
            step="0.01"
            value={weeklyPrice}
            onChange={(e) => setWeeklyPrice(e.target.value)}
            placeholder="Weekly price"
          />

          <label className="block mb-2">
            Monthly Subscription Price (USDT)
          </label>

          <input
            className="w-full p-3 rounded-lg bg-slate-800 mb-4"
            type="number"
            min="0.01"
            step="0.01"
            value={monthlyPrice}
            onChange={(e) => setMonthlyPrice(e.target.value)}
            placeholder="Monthly price"
          />

          <button
            onClick={savePrices}
            disabled={saving}
            className="bg-green-600 px-5 py-3 rounded-lg disabled:opacity-50"
          >
            Save Subscription Prices
          </button>
        </section>

        {/* CUSTOMER PAYMENTS */}
        <section className="bg-slate-900 p-5 rounded-xl mb-10">
          <div className="flex justify-between items-center gap-3 mb-5">
            <h2 className="text-xl font-bold">
              Customer Payments ({payments.length})
            </h2>

            <button
              onClick={loadPayments}
              className="bg-blue-600 px-3 py-2 rounded-lg"
            >
              Refresh
            </button>
          </div>

          {payments.length === 0 && (
            <p className="text-slate-400">
              No payment submissions yet.
            </p>
          )}

          <div className="space-y-4">
            {payments.map((payment) => (
              <div
                key={payment.id}
                className="border border-slate-700 rounded-lg p-4"
              >
                <p className="font-bold break-all">
                  {payment.email}
                </p>

                <p className="text-sm text-slate-400 mt-2">
                  {payment.crypto} {payment.network}
                </p>

                <p className="text-sm break-all mt-2">
                  Transaction Hash:
                  <br />
                  {payment.transaction_hash}
                </p>

                <p className="mt-3">
                  Status:{" "}
                  <span
                    className={
                      payment.status === "approved"
                        ? "text-green-400"
                        : payment.status === "rejected"
                        ? "text-red-400"
                        : "text-yellow-400"
                    }
                  >
                    {payment.status}
                  </span>
                </p>

                {payment.status === "pending" && (
                  <>
                    <label className="block mt-4 mb-2">
                      Subscription Plan
                    </label>

                    <select
                      className="w-full p-3 rounded-lg bg-slate-800"
                      value={selectedPlans[payment.id] || "weekly"}
                      onChange={(e) =>
                        setSelectedPlans((previous) => ({
                          ...previous,
                          [payment.id]: e.target.value,
                        }))
                      }
                    >
                      <option value="weekly">
                        Weekly — ${weeklyPrice || "Not set"}
                      </option>

                      <option value="monthly">
                        Monthly — ${monthlyPrice || "Not set"}
                      </option>
                    </select>

                    <div className="flex flex-wrap gap-2 mt-4">
                      <button
                        onClick={() => approvePayment(payment)}
                        disabled={saving}
                        className="bg-green-600 px-4 py-2 rounded-lg disabled:opacity-50"
                      >
                        Approve Payment
                      </button>

                      <button
                        onClick={() => rejectPayment(payment.id)}
                        disabled={saving}
                        className="bg-red-600 px-4 py-2 rounded-lg disabled:opacity-50"
                      >
                        Reject Payment
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ADD PREDICTION */}
        <section className="bg-slate-900 p-5 rounded-xl mb-10">
          <h2 className="text-xl font-bold mb-5">
            Add Football Prediction
          </h2>

          <form onSubmit={addPrediction}>
            <label className="block mb-2">
              Home Team
            </label>

            <input
              className="w-full p-3 rounded-lg bg-slate-800 mb-4"
              value={homeTeam}
              onChange={(e) => setHomeTeam(e.target.value)}
              placeholder="Arsenal"
              required
            />

            <label className="block mb-2">
              Away Team
            </label>

            <input
              className="w-full p-3 rounded-lg bg-slate-800 mb-4"
              value={awayTeam}
              onChange={(e) => setAwayTeam(e.target.value)}
              placeholder="Chelsea"
              required
            />

            <label className="block mb-2">
              League
            </label>

            <input
              className="w-full p-3 rounded-lg bg-slate-800 mb-4"
              value={league}
              onChange={(e) => setLeague(e.target.value)}
              placeholder="Premier League"
              required
            />

            <label className="block mb-2">
              Match Date and Kickoff Time
            </label>

            <input
              className="w-full p-3 rounded-lg bg-slate-800 mb-4"
              type="datetime-local"
              value={kickoff}
              onChange={(e) => setKickoff(e.target.value)}
              required
            />

            <label className="block mb-2">
              VIP Prediction
            </label>

            <input
              className="w-full p-3 rounded-lg bg-slate-800 mb-4"
              value={prediction}
              onChange={(e) => setPrediction(e.target.value)}
              placeholder="Example: Home Win"
              required
            />

            <label className="block mb-2">
              Odds
            </label>

            <input
              className="w-full p-3 rounded-lg bg-slate-800 mb-4"
              type="number"
              min="0.01"
              step="0.01"
              value={odds}
              onChange={(e) => setOdds(e.target.value)}
              placeholder="Example: 1.85"
              required
            />

            <label className="block mb-2">
              Price (USDT)
            </label>

            <input
              className="w-full p-3 rounded-lg bg-slate-800 mb-4"
              type="number"
              min="0.01"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Example: 5"
              required
            />

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-green-600 px-5 py-3 rounded-lg font-bold disabled:opacity-50"
            >
              {saving ? "Please wait..." : "Publish Prediction"}
            </button>
          </form>
        </section>

        {/* MANAGE PREDICTIONS */}
        <section className="bg-slate-900 p-5 rounded-xl mb-10">
          <div className="flex justify-between items-center gap-3 mb-5">
            <h2 className="text-xl font-bold">
              Manage Predictions ({matches.length})
            </h2>

            <button
              onClick={loadMatches}
              className="bg-blue-600 px-3 py-2 rounded-lg"
            >
              Refresh
            </button>
          </div>

          {matches.length === 0 && (
            <p className="text-slate-400">
              No matches have been added yet.
            </p>
          )}

          <div className="space-y-4">
            {matches.map((match) => (
              <div
                key={match.id}
                className="border border-slate-700 rounded-lg p-4"
              >
                <h3 className="font-bold text-lg">
                  {match.home_team} vs {match.away_team}
                </h3>

                <p className="text-slate-400 mt-1">
                  {match.competition}
                </p>

                <p className="text-sm mt-2">
                  Price: ${match.price_usdt} USDT
                </p>

                <p className="text-sm mt-1">
                  Status:{" "}
                  <span
                    className={
                      match.is_published
                        ? "text-green-400"
                        : "text-yellow-400"
                    }
                  >
                    {match.is_published ? "Published" : "Hidden"}
                  </span>
                </p>

                {match.kickoff && (
                  <p className="text-sm text-slate-400 mt-1">
                    Kickoff: {match.kickoff.toDate().toLocaleString()}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 mt-4">
                  {match.is_published ? (
                    <button
                      onClick={() => hideMatch(match.id)}
                      className="bg-yellow-600 px-4 py-2 rounded-lg"
                    >
                      Hide
                    </button>
                  ) : (
                    <button
                      onClick={() => publishMatch(match.id)}
                      className="bg-green-600 px-4 py-2 rounded-lg"
                    >
                      Publish
                    </button>
                  )}

                  <button
                    onClick={() => deleteMatch(match.id)}
                    className="bg-red-600 px-4 py-2 rounded-lg"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

      </div>
    </main>
  );
}
