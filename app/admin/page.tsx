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
  Timestamp,
  writeBatch,
  setDoc,
} from "firebase/firestore";

export default function AdminPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingWallet, setSavingWallet] = useState(false);
  const [savingPlans, setSavingPlans] = useState(false);

  const [message, setMessage] = useState("");
  const [walletMessage, setWalletMessage] = useState("");
  const [planMessage, setPlanMessage] = useState("");

  // Prediction fields
  const [homeTeam, setHomeTeam] = useState("");
  const [awayTeam, setAwayTeam] = useState("");
  const [league, setLeague] = useState("");
  const [kickoff, setKickoff] = useState("");
  const [prediction, setPrediction] = useState("");
  const [odds, setOdds] = useState("");
  const [price, setPrice] = useState("");

  // Wallet fields
  const [crypto, setCrypto] = useState("USDT");
  const [network, setNetwork] = useState("TRC20");
  const [walletAddress, setWalletAddress] = useState("");

  // Subscription prices
  const [weeklyPrice, setWeeklyPrice] = useState("");
  const [monthlyPrice, setMonthlyPrice] = useState("");

  // Admin authentication and saved settings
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

        // Load saved wallet
        const walletDoc = await getDoc(
          doc(db, "crypto_wallets", "USDT_TRC20")
        );

        if (walletDoc.exists()) {
          const data = walletDoc.data();

          setCrypto(data.crypto || "USDT");
          setNetwork(data.network || "TRC20");
          setWalletAddress(data.wallet_address || "");
        }

        // Load subscription prices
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

        setLoading(false);

      } catch (error) {
        console.error(error);
        setMessage("Could not load admin settings.");
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  // Save wallet
  async function saveWallet(e: React.FormEvent) {
    e.preventDefault();

    setWalletMessage("");

    if (!walletAddress.trim()) {
      setWalletMessage("Please enter your wallet address.");
      return;
    }

    setSavingWallet(true);

    try {
      await setDoc(
        doc(db, "crypto_wallets", "USDT_TRC20"),
        {
          crypto,
          network,
          wallet_address: walletAddress.trim(),
          updated_at: Timestamp.now(),
        }
      );

      setWalletMessage("Wallet address saved successfully!");

    } catch (error) {
      console.error(error);
      setWalletMessage("Failed to save wallet.");
    } finally {
      setSavingWallet(false);
    }
  }

  // Save subscription prices
  async function savePlans(e: React.FormEvent) {
    e.preventDefault();

    setPlanMessage("");

    const weekly = Number(weeklyPrice);
    const monthly = Number(monthlyPrice);

    if (
      !weeklyPrice ||
      !monthlyPrice ||
      !Number.isFinite(weekly) ||
      !Number.isFinite(monthly) ||
      weekly <= 0 ||
      monthly <= 0
    ) {
      setPlanMessage("Enter valid prices for both plans.");
      return;
    }

    setSavingPlans(true);

    try {
      await setDoc(
        doc(db, "subscription_settings", "plans"),
        {
          weekly_price_usdt: weekly,
          monthly_price_usdt: monthly,
          updated_at: Timestamp.now(),
        }
      );

      setPlanMessage("Subscription prices saved successfully!");

    } catch (error) {
      console.error(error);
      setPlanMessage("Failed to save subscription prices.");
    } finally {
      setSavingPlans(false);
    }
  }

  // Publish prediction
  async function addPrediction(e: React.FormEvent) {
    e.preventDefault();

    setMessage("");

    if (
      !homeTeam.trim() ||
      !awayTeam.trim() ||
      !league.trim() ||
      !kickoff ||
      !prediction.trim() ||
      !odds.trim() ||
      !price
    ) {
      setMessage("Please complete all fields.");
      return;
    }

    const priceNumber = Number(price);
    const oddsNumber = Number(odds);
    const kickoffDate = new Date(kickoff);

    if (
      !Number.isFinite(priceNumber) ||
      priceNumber <= 0 ||
      !Number.isFinite(oddsNumber) ||
      oddsNumber <= 0 ||
      Number.isNaN(kickoffDate.getTime())
    ) {
      setMessage("Please enter valid match details.");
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

      setMessage("Prediction published successfully!");

      setHomeTeam("");
      setAwayTeam("");
      setLeague("");
      setKickoff("");
      setPrediction("");
      setOdds("");
      setPrice("");

    } catch (error) {
      console.error(error);
      setMessage("Failed to publish prediction.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p style={{ padding: 30 }}>Checking admin access...</p>;
  }

  return (
    <main className="admin">

      <h1>Admin Dashboard</h1>
      <p>Manage your football prediction website.</p>

      {/* WALLET SECTION */}

      <section className="card">
        <h2>Crypto Payment Wallet</h2>

        <p>
          Set the wallet address customers will use
          to pay for VIP subscriptions.
        </p>

        <form onSubmit={saveWallet}>
          <label>Cryptocurrency</label>

          <select
            value={crypto}
            onChange={(e) => setCrypto(e.target.value)}
          >
            <option value="USDT">USDT</option>
          </select>

          <label>Network</label>

          <select
            value={network}
            onChange={(e) => setNetwork(e.target.value)}
          >
            <option value="TRC20">TRC20</option>
          </select>

          <label>Wallet Address</label>

          <input
            value={walletAddress}
            onChange={(e) => setWalletAddress(e.target.value)}
            placeholder="Enter your USDT TRC20 wallet address"
            required
          />

          <button type="submit" disabled={savingWallet}>
            {savingWallet ? "Saving Wallet..." : "Save Wallet Address"}
          </button>
        </form>

        {walletMessage && (
          <p className="message">{walletMessage}</p>
        )}
      </section>

      {/* SUBSCRIPTION SECTION */}

      <section className="card">
        <h2>VIP Subscription Prices</h2>

        <p>Set the prices customers will pay for VIP access.</p>

        <form onSubmit={savePlans}>
          <label>Weekly Subscription (7 Days) - USDT</label>

          <input
            type="number"
            min="0.01"
            step="0.01"
            value={weeklyPrice}
            onChange={(e) => setWeeklyPrice(e.target.value)}
            placeholder="Enter weekly price"
            required
          />

          <label>Monthly Subscription (30 Days) - USDT</label>

          <input
            type="number"
            min="0.01"
            step="0.01"
            value={monthlyPrice}
            onChange={(e) => setMonthlyPrice(e.target.value)}
            placeholder="Enter monthly price"
            required
          />

          <button type="submit" disabled={savingPlans}>
            {savingPlans ? "Saving Prices..." : "Save Subscription Prices"}
          </button>
        </form>

        {planMessage && (
          <p className="message">{planMessage}</p>
        )}
      </section>

      {/* PREDICTION SECTION */}

      <section className="card">
        <h2>Add Football Prediction</h2>

        <form onSubmit={addPrediction}>
          <label>Home Team</label>

          <input
            value={homeTeam}
            onChange={(e) => setHomeTeam(e.target.value)}
            placeholder="Arsenal"
            required
          />

          <label>Away Team</label>

          <input
            value={awayTeam}
            onChange={(e) => setAwayTeam(e.target.value)}
            placeholder="Chelsea"
            required
          />

          <label>League</label>

          <input
            value={league}
            onChange={(e) => setLeague(e.target.value)}
            placeholder="Premier League"
            required
          />

          <label>Match Date and Kickoff Time</label>

          <input
            type="datetime-local"
            value={kickoff}
            onChange={(e) => setKickoff(e.target.value)}
            required
          />

          <label>VIP Prediction</label>

          <input
            value={prediction}
            onChange={(e) => setPrediction(e.target.value)}
            placeholder="Over 1.5 Goals"
            required
          />

          <label>Odds</label>

          <input
            type="number"
            step="0.01"
            min="1"
            value={odds}
            onChange={(e) => setOdds(e.target.value)}
            placeholder="1.85"
            required
          />

          <label>VIP Price (USDT)</label>

          <input
            type="number"
            step="0.01"
            min="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="5"
            required
          />

          <button type="submit" disabled={saving}>
            {saving ? "Publishing..." : "Publish Prediction"}
          </button>
        </form>

        {message && (
          <p className="message">{message}</p>
        )}
      </section>

      <style jsx>{`
        .admin {
          max-width: 700px;
          margin: 30px auto;
          padding: 20px;
          color: #fff;
          background: #0f172a;
          min-height: 100vh;
        }

        .card {
          background: #1e293b;
          padding: 22px;
          margin-top: 25px;
          border-radius: 12px;
        }

        h2 {
          color: #22c55e;
        }

        label {
          display: block;
          margin-top: 16px;
          font-weight: bold;
        }

        input, select {
          width: 100%;
          padding: 13px;
          margin-top: 7px;
          border: 1px solid #475569;
          border-radius: 6px;
          box-sizing: border-box;
          background: #fff;
          color: #111;
        }

        button {
          width: 100%;
          padding: 14px;
          margin-top: 24px;
          background: #16a34a;
          color: white;
          border: none;
          border-radius: 6px;
          font-weight: bold;
          cursor: pointer;
        }

        button:disabled {
          opacity: 0.6;
        }

        .message {
          margin-top: 18px;
          color: #4ade80;
        }
      `}</style>

    </main>
  );
        }
