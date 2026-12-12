"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  Timestamp,
  writeBatch,
} from "firebase/firestore";

export default function AdminPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [homeTeam, setHomeTeam] = useState("");
  const [awayTeam, setAwayTeam] = useState("");
  const [league, setLeague] = useState("");
  const [kickoff, setKickoff] = useState("");
  const [prediction, setPrediction] = useState("");
  const [odds, setOdds] = useState("");
  const [price, setPrice] = useState("");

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

        setLoading(false);
      } catch (error) {
        console.error(error);
        setMessage("Could not verify admin access.");
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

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
      setMessage("Please enter a valid price, odds and kickoff date.");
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
      setMessage("Failed to publish prediction. Check Firebase permissions.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p style={{ padding: 30 }}>Checking admin access...</p>;
  }

  return (
    <main style={{ maxWidth: 650, margin: "30px auto", padding: 20 }}>
      <h1>Admin Dashboard</h1>
      <p>Add and publish VIP football predictions.</p>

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

      {message && <p style={{ marginTop: 20 }}>{message}</p>}

      <style jsx>{`
        label {
          display: block;
          margin-top: 16px;
          font-weight: bold;
        }

        input {
          width: 100%;
          padding: 12px;
          margin-top: 6px;
          border: 1px solid #ccc;
          border-radius: 6px;
          box-sizing: border-box;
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
      `}</style>
    </main>
  );
      }
