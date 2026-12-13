"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";

import {
  onAuthStateChanged,
  signOut,
} from "firebase/auth";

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
  deleteDoc,
  setDoc,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";

type Match = {
  id: string;
  home_team: string;
  away_team: string;
  competition: string;
  kickoff?: any;
  price_usdt: number;
  is_published: boolean;
};

type Payment = {
  id: string;
  email: string;
  crypto?: string;
  network?: string;
  transaction?: string;
  transaction_hash?: string;
  status: string;
  plan?: string;
  duration_days?: number;
  created_at?: any;
};

export default function AdminPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [matches, setMatches] = useState<Match[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  const [wallet, setWallet] = useState("");
  const [walletId, setWalletId] = useState("USDT_TRC20");

  const [weeklyPrice, setWeeklyPrice] = useState("");
  const [monthlyPrice, setMonthlyPrice] = useState("");

  const [homeTeam, setHomeTeam] = useState("");
  const [awayTeam, setAwayTeam] = useState("");
  const [league, setLeague] = useState("");
  const [kickoff, setKickoff] = useState("");
  const [prediction, setPrediction] = useState("");
  const [odds, setOdds] = useState("");
  const [price, setPrice] = useState("");

  const [selectedPlans, setSelectedPlans] = useState<string[]>([
    "weekly",
    "monthly",
  ]);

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

        await loadDashboard();
      } catch (error) {
        console.error(error);
        setMessage("Unable to load the admin dashboard.");
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  async function loadDashboard() {
    try {
      const matchSnapshot = await getDocs(
        collection(db, "matches")
      );

      const matchList = matchSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      })) as Match[];

      matchList.sort((a, b) => {
        const aTime = a.kickoff?.toMillis?.() || 0;
        const bTime = b.kickoff?.toMillis?.() || 0;
        return bTime - aTime;
      });

      setMatches(matchList);

      const paymentSnapshot = await getDocs(
        collection(db, "payment_submissions")
      );

      const paymentList = paymentSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      })) as Payment[];

      setPayments(paymentList);

      const walletDoc = await getDoc(
        doc(db, "crypto_wallets", "USDT_TRC20")
      );

      if (walletDoc.exists()) {
        setWallet(walletDoc.data().wallet_address || "");
      }

      const plansDoc = await getDoc(
        doc(db, "subscription_settings", "plans")
      );

      if (plansDoc.exists()) {
        const data = plansDoc.data();

        setWeeklyPrice(
          data.weekly_price_usdt?.toString() || ""
        );

        setMonthlyPrice(
          data.monthly_price_usdt?.toString() || ""
        );
      }
    } catch (error) {
      console.error(error);
      setMessage("There was a problem loading dashboard data.");
    }

    setLoading(false);
  }

  async function saveWallet() {
    if (!wallet.trim()) {
      setMessage("Please enter your USDT TRC20 wallet address.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      await setDoc(
        doc(db, "crypto_wallets", walletId),
        {
          crypto: "USDT",
          network: "TRC20",
          wallet_address: wallet.trim(),
          updated_at: serverTimestamp(),
        },
        { merge: true }
      );

      setMessage("Wallet address saved successfully.");
    } catch (error) {
      console.error(error);
      setMessage("Could not save wallet address.");
    }

    setSaving(false);
  }

  async function savePlans() {
    if (
      selectedPlans.includes("weekly") &&
      (!weeklyPrice || Number(weeklyPrice) <= 0)
    ) {
      setMessage("Enter a valid weekly subscription price.");
      return;
    }

    if (
      selectedPlans.includes("monthly") &&
      (!monthlyPrice || Number(monthlyPrice) <= 0)
    ) {
      setMessage("Enter a valid monthly subscription price.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      await setDoc(
        doc(db, "subscription_settings", "plans"),
        {
          weekly_price_usdt: Number(weeklyPrice),
          monthly_price_usdt: Number(monthlyPrice),
          updated_at: serverTimestamp(),
        },
        { merge: true }
      );

      setMessage("Subscription prices saved successfully.");
    } catch (error) {
      console.error(error);
      setMessage("Could not save subscription prices.");
    }

    setSaving(false);
  }

  async function addPrediction() {
    if (
      !homeTeam.trim() ||
      !awayTeam.trim() ||
      !league.trim() ||
      !kickoff ||
      !prediction.trim() ||
      !odds ||
      !price
    ) {
      setMessage("Please complete all prediction fields.");
      return;
    }

    if (
      Number(odds) <= 0 ||
      Number(price) <= 0 ||
      isNaN(Number(odds)) ||
      isNaN(Number(price))
    ) {
      setMessage("Enter valid odds and price.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const batch = writeBatch(db);

      const matchRef = doc(collection(db, "matches"));
      const predictionRef = doc(
        collection(db, "vip_predictions")
      );

      batch.set(matchRef, {
        home_team: homeTeam.trim(),
        away_team: awayTeam.trim(),
        competition: league.trim(),
        kickoff: Timestamp.fromDate(new Date(kickoff)),
        price_usdt: Number(price),
        is_published: true,
        created_at: serverTimestamp(),
      });

      batch.set(predictionRef, {
        match_id: matchRef.id,
        prediction: prediction.trim(),
        odds: Number(odds),
        created_at: serverTimestamp(),
      });

      await batch.commit();

      setHomeTeam("");
      setAwayTeam("");
      setLeague("");
      setKickoff("");
      setPrediction("");
      setOdds("");
      setPrice("");

      setMessage("Prediction added successfully.");

      await loadDashboard();
    } catch (error) {
      console.error(error);
      setMessage("Could not add prediction.");
    }

    setSaving(false);
  }

  async function approvePayment(payment: Payment) {
    if (!payment.email) {
      setMessage("This payment has no customer email.");
      return;
    }

    const confirmed = window.confirm(
      `Approve payment for ${payment.email}?`
    );

    if (!confirmed) return;

    setSaving(true);
    setMessage("");

    try {
      const paymentRef = doc(
        db,
        "payment_submissions",
        payment.id
      );

      const subscriptionId = encodeURIComponent(
        payment.email.trim().toLowerCase()
      );

      const subscriptionRef = doc(
        db,
        "user_subscriptions",
        subscriptionId
      );

      const subscriptionDoc = await getDoc(subscriptionRef);

      const duration =
        Number(payment.duration_days) ||
        (payment.plan?.toLowerCase().includes("month") ? 30 : 7);

      let expiryDate = new Date();

      if (subscriptionDoc.exists()) {
        const oldExpiry = subscriptionDoc.data().expires_at;

        if (
          oldExpiry?.toDate &&
          oldExpiry.toDate().getTime() > Date.now()
        ) {
          expiryDate = oldExpiry.toDate();
        }
      }

      expiryDate.setDate(expiryDate.getDate() + duration);

      await updateDoc(paymentRef, {
        status: "approved",
        approved_at: serverTimestamp(),
      });

      await setDoc(
        subscriptionRef,
        {
          email: payment.email.trim().toLowerCase(),
          status: "active",
          expires_at: Timestamp.fromDate(expiryDate),
          updated_at: serverTimestamp(),
        },
        { merge: true }
      );

      setMessage("Payment approved and subscription activated.");

      await loadDashboard();
    } catch (error) {
      console.error(error);
      setMessage("Could not approve payment.");
    }

    setSaving(false);
  }

  async function rejectPayment(paymentId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to reject this payment?"
    );

    if (!confirmed) return;

    setSaving(true);
    setMessage("");

    try {
      await updateDoc(
        doc(db, "payment_submissions", paymentId),
        {
          status: "rejected",
          reviewed_at: serverTimestamp(),
        }
      );

      setMessage("Payment rejected.");

      await loadDashboard();
    } catch (error) {
      console.error(error);
      setMessage("Could not reject payment.");
    }

    setSaving(false);
  }

  async function togglePublish(match: Match) {
    setSaving(true);
    setMessage("");

    try {
      await updateDoc(
        doc(db, "matches", match.id),
        {
          is_published: !match.is_published,
        }
      );

      setMessage(
        match.is_published
          ? "Match hidden successfully."
          : "Match published successfully."
      );

      await loadDashboard();
    } catch (error) {
      console.error(error);
      setMessage("Could not update match.");
    }

    setSaving(false);
  }

  async function deleteMatch(matchId: string) {
    const confirmed = window.confirm(
      "Delete this match and its prediction permanently?"
    );

    if (!confirmed) return;

    setSaving(true);
    setMessage("");

    try {
      const predictionQuery = query(
        collection(db, "vip_predictions"),
        where("match_id", "==", matchId)
      );

      const predictionSnapshot = await getDocs(
        predictionQuery
      );

      const batch = writeBatch(db);

      batch.delete(doc(db, "matches", matchId));

      predictionSnapshot.docs.forEach((item) => {
        batch.delete(item.ref);
      });

      await batch.commit();

      setMessage("Match deleted successfully.");

      await loadDashboard();
    } catch (error) {
      console.error(error);
      setMessage("Could not delete match.");
    }

    setSaving(false);
  }

  async function logout() {
    await signOut(auth);
    router.replace("/login");
  }

  const publishedCount = matches.filter(
    (match) => match.is_published
  ).length;

  const pendingCount = payments.filter(
    (payment) => payment.status === "pending"
  ).length;

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-green-500";

  const labelClass =
    "mb-2 block text-sm font-medium text-slate-300";

  const sectionClass =
    "w-full rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg";

  const buttonClass =
    "w-full rounded-xl bg-green-500 px-4 py-3 font-bold text-slate-950 transition hover:bg-green-400 disabled:opacity-50";

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p className="text-lg">Loading admin dashboard...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-6 text-white">
      <div className="mx-auto w-full max-w-2xl space-y-6">

        {/* HEADER */}

        <header className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm font-semibold uppercase tracking-widest text-green-400">
            GoalLock Admin
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Admin Dashboard
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Manage predictions, subscriptions and customer payments.
          </p>

          <button
            onClick={logout}
            className="mt-5 w-full rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 font-semibold text-red-400 hover:bg-red-500/20"
          >
            Logout
          </button>
        </header>

        {/* MESSAGE */}

        {message && (
          <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-300">
            {message}
          </div>
        )}

        {/* DASHBOARD STATISTICS */}

        <section className="space-y-3">
          <h2 className="text-xl font-bold">
            Dashboard Overview
          </h2>

          <div className={sectionClass}>
            <p className="text-sm text-slate-400">
              Total Matches
            </p>
            <p className="mt-2 text-3xl font-bold">
              {matches.length}
            </p>
          </div>

          <div className={sectionClass}>
            <p className="text-sm text-slate-400">
              Published Matches
            </p>
            <p className="mt-2 text-3xl font-bold text-green-400">
              {publishedCount}
            </p>
          </div>

          <div className={sectionClass}>
            <p className="text-sm text-slate-400">
              Pending Payments
            </p>
            <p className="mt-2 text-3xl font-bold text-yellow-400">
              {pendingCount}
            </p>
          </div>
        </section>

        {/* CRYPTO WALLET */}

        <section className={sectionClass}>
          <h2 className="text-xl font-bold">
            Crypto Payment Wallet
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Set the wallet address customers should use for payment.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className={labelClass}>
                Cryptocurrency
              </label>

              <input
                value="USDT"
                disabled
                className={`${inputClass} opacity-70`}
              />
            </div>

            <div>
              <label className={labelClass}>
                Network
              </label>

              <input
                value="TRC20"
                disabled
                className={`${inputClass} opacity-70`}
              />
            </div>

            <div>
              <label className={labelClass}>
                Wallet Address
              </label>

              <textarea
                value={wallet}
                onChange={(e) => setWallet(e.target.value)}
                placeholder="Enter your USDT TRC20 wallet address"
                rows={3}
                className={inputClass}
              />
            </div>

            <button
              onClick={saveWallet}
              disabled={saving}
              className={buttonClass}
            >
              {saving ? "Saving..." : "Save Wallet Address"}
            </button>
          </div>
        </section>

        {/* SUBSCRIPTION PRICES */}

        <section className={sectionClass}>
          <h2 className="text-xl font-bold">
            Subscription Settings
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Set the prices customers pay to unlock predictions.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className={labelClass}>
                Weekly Subscription — 7 Days (USDT)
              </label>

              <input
                type="number"
                min="0"
                value={weeklyPrice}
                onChange={(e) => setWeeklyPrice(e.target.value)}
                placeholder="Enter weekly price"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                Monthly Subscription — 30 Days (USDT)
              </label>

              <input
                type="number"
                min="0"
                value={monthlyPrice}
                onChange={(e) => setMonthlyPrice(e.target.value)}
                placeholder="Enter monthly price"
                className={inputClass}
              />
            </div>

            <button
              onClick={savePlans}
              disabled={saving}
              className={buttonClass}
            >
              {saving ? "Saving..." : "Save Subscription Prices"}
            </button>
          </div>
        </section>

        {/* CUSTOMER PAYMENTS */}

        <section className={sectionClass}>
          <h2 className="text-xl font-bold">
            Customer Payments
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Review customer payment submissions and approve or reject them.
          </p>

          <div className="mt-5 space-y-4">
            {payments.length === 0 && (
              <p className="rounded-xl bg-slate-800 p-4 text-center text-sm text-slate-400">
                No payment submissions yet.
              </p>
            )}

            {payments.map((payment) => (
              <div
                key={payment.id}
                className="space-y-3 rounded-xl border border-slate-700 bg-slate-950 p-4"
              >
                <div>
                  <p className="text-xs text-slate-500">
                    CUSTOMER EMAIL
                  </p>
                  <p className="break-all font-semibold">
                    {payment.email || "No email provided"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    PAYMENT METHOD
                  </p>
                  <p className="font-medium">
                    {payment.crypto || "USDT"}{" "}
                    {payment.network || "TRC20"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    TRANSACTION ID
                  </p>
                  <p className="break-all text-sm text-slate-300">
                    {payment.transaction ||
                      payment.transaction_hash ||
                      "Not provided"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    STATUS
                  </p>

                  <p
                    className={`font-bold ${
                      payment.status === "approved"
                        ? "text-green-400"
                        : payment.status === "rejected"
                        ? "text-red-400"
                        : "text-yellow-400"
                    }`}
                  >
                    {(payment.status || "pending").toUpperCase()}
                  </p>
                </div>

                {payment.status === "pending" && (
                  <div className="space-y-2 pt-2">
                    <button
                      onClick={() => approvePayment(payment)}
                      disabled={saving}
                      className={buttonClass}
                    >
                      Approve Payment
                    </button>

                    <button
                      onClick={() => rejectPayment(payment.id)}
                      disabled={saving}
                      className="w-full rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 font-bold text-red-400 hover:bg-red-500/20"
                    >
                      Reject Payment
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ADD NEW PREDICTION */}

        <section className={sectionClass}>
          <h2 className="text-xl font-bold">
            Add Football Prediction
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Enter the match details and VIP prediction below.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className={labelClass}>
                Home Team
              </label>

              <input
                value={homeTeam}
                onChange={(e) => setHomeTeam(e.target.value)}
                placeholder="Example: Arsenal"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                Away Team
              </label>

              <input
                value={awayTeam}
                onChange={(e) => setAwayTeam(e.target.value)}
                placeholder="Example: Chelsea"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                League / Competition
              </label>

              <input
                value={league}
                onChange={(e) => setLeague(e.target.value)}
                placeholder="Example: Premier League"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                Match Date and Time
              </label>

              <input
                type="datetime-local"
                value={kickoff}
                onChange={(e) => setKickoff(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                VIP Prediction
              </label>

              <input
                value={prediction}
                onChange={(e) => setPrediction(e.target.value)}
                placeholder="Example: Home Win"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                Odds
              </label>

              <input
                type="number"
                step="0.01"
                value={odds}
                onChange={(e) => setOdds(e.target.value)}
                placeholder="Example: 1.85"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                Prediction Price (USDT)
              </label>

              <input
                type="number"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Enter price"
                className={inputClass}
              />
            </div>

            <button
              onClick={addPrediction}
              disabled={saving}
              className={buttonClass}
            >
              {saving ? "Adding..." : "Publish Prediction"}
            </button>
          </div>
        </section>

        {/* MANAGE MATCHES */}

        <section className={sectionClass}>
          <h2 className="text-xl font-bold">
            Manage Predictions
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Publish, hide or delete your football matches.
          </p>

          <div className="mt-5 space-y-4">
            {matches.length === 0 && (
              <p className="rounded-xl bg-slate-800 p-4 text-center text-sm text-slate-400">
                No matches have been added yet.
              </p>
            )}

            {matches.map((match) => (
              <div
                key={match.id}
                className="space-y-3 rounded-xl border border-slate-700 bg-slate-950 p-4"
              >
                <h3 className="text-lg font-bold">
                  {match.home_team} vs {match.away_team}
                </h3>

                <p className="text-sm text-slate-400">
                  {match.competition}
                </p>

                <p className="text-sm text-slate-400">
                  Price: {match.price_usdt} USDT
                </p>

                <p
                  className={`font-semibold ${
                    match.is_published
                      ? "text-green-400"
                      : "text-yellow-400"
                  }`}
                >
                  {match.is_published
                    ? "Published"
                    : "Hidden"}
                </p>

                <button
                  onClick={() => togglePublish(match)}
                  disabled={saving}
                  className={buttonClass}
                >
                  {match.is_published
                    ? "Hide Match"
                    : "Publish Match"}
                </button>

                <button
                  onClick={() => deleteMatch(match.id)}
                  disabled={saving}
                  className="w-full rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 font-bold text-red-400 hover:bg-red-500/20"
                >
                  Delete Match
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* FOOTER */}

        <footer className="pb-6 text-center text-xs text-slate-500">
          GoalLock Admin Dashboard
        </footer>

      </div>
    </main>
  );
}
