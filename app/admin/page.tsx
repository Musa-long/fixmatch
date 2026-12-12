"use client";

import { useEffect, useState } from "react";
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
  deleteDoc,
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

export default function AdminPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);

  const [homeTeam, setHomeTeam] = useState("");
  const [awayTeam, setAwayTeam] = useState("");
  const [league, setLeague] = useState("");
  const [kickoff, setKickoff] = useState("");
  const [prediction, setPrediction] = useState("");
  const [odds, setOdds] = useState("");
  const [price, setPrice] = useState("");

  async function loadMatches() {
    try {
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
    } catch (error) {
      console.error(error);
      setMessage("Could not load matches.");
    }
  }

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

        await loadMatches();
        setLoading(false);
      } catch (error) {
        console.error(error);
        await signOut(auth);
        router.replace("/login");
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
      setMessage("Please enter valid price, odds and kickoff date.");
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

      await loadMatches();
    } catch (error) {
      console.error(error);
      setMessage("Failed to publish prediction.");
    } finally {
      setSaving(false);
    }
  }

  async function hideMatch(matchId: string) {
    if (!window.confirm("Hide this prediction from the website?")) {
      return;
    }

    try {
      await updateDoc(doc(db, "matches", matchId), {
        is_published: false,
      });

      setMessage("Prediction hidden successfully.");
      await loadMatches();
    } catch (error) {
      console.error(error);
      setMessage("Could not hide prediction.");
    }
  }

  async function publishMatch(matchId: string) {
    try {
      await updateDoc(doc(db, "matches", matchId), {
        is_published: true,
      });

      setMessage("Prediction published again.");
      await loadMatches();
    } catch (error) {
      console.error(error);
      setMessage("Could not publish prediction.");
    }
  }

  async function deleteMatch(matchId: string) {
    if (
      !window.confirm(
        "Permanently delete this match and its VIP prediction? This cannot be undone."
      )
    ) {
      return;
    }

    try {
      const predictionQuery = query(
        collection(db, "vip_predictions"),
        where("match_id", "==", matchId)
      );

      const predictionSnapshot = await getDocs(predictionQuery);

      const batch = writeBatch(db);

      predictionSnapshot.docs.forEach((item) => {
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

  if (loading) {
    return <p style={{ padding: 30 }}>Checking admin access...</p>;
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-5">
      <div className="max-w-3xl mx-auto">

        <h1 className="text-3xl font-bold mb-2">
          Admin Dashboard
        </h1>

        <p className="text-slate-400 mb-8">
          Add and manage VIP football predictions.
        </p>

        <section className="bg-slate-900 p-5 rounded-xl mb-10">
          <h2 className="text-xl font-bold mb-5">
            Add Football Prediction
          </h2>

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
              required
            />

            <label>VIP Price (USDT)</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />

            <button type="submit" disabled={saving}>
              {saving ? "Publishing..." : "Publish Prediction"}
            </button>
          </form>
        </section>

        <section>
          <h2 className="text-2xl font-bold mb-5">
            Manage Predictions ({matches.length})
          </h2>

          {matches.length === 0 && (
            <p className="text-slate-400">
              No matches have been added yet.
            </p>
          )}

          <div className="space-y-4">
            {matches.map((match) => (
              <div
                key={match.id}
                className="bg-slate-900 border border-slate-700 p-5 rounded-xl"
              >
                <div className="flex justify-between gap-3 mb-3">
                  <span className="font-bold">
                    {match.home_team} vs {match.away_team}
                  </span>

                  <span className={
                    match.is_published
                      ? "text-green-400"
                      : "text-red-400"
                  }>
                    {match.is_published ? "Published" : "Hidden"}
                  </span>
                </div>

                <p className="text-slate-400 text-sm">
                  {match.competition}
                </p>

                <p className="text-green-400 mt-2">
                  ${Number(match.price_usdt).toFixed(2)} USDT
                </p>

                <div className="flex flex-wrap gap-2 mt-4">
                  {match.is_published ? (
                    <button
                      type="button"
                      onClick={() => hideMatch(match.id)}
                      className="bg-yellow-600 px-4 py-2 rounded-lg"
                    >
                      Hide
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => publishMatch(match.id)}
                      className="bg-green-600 px-4 py-2 rounded-lg"
                    >
                      Publish Again
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => deleteMatch(match.id)}
                    className="bg-red-600 px-4 py-2 rounded-lg"
                  >
                    Delete Permanently
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {message && (
          <p className="mt-6 text-center text-yellow-300">
            {message}
          </p>
        )}

      </div>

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
          border: 1px solid #475569;
          border-radius: 6px;
          background: #1e293b;
          color: white;
          box-sizing: border-box;
        }

        form button {
          width: 100%;
          padding: 14px;
          margin-top: 24px;
          background: #16a34a;
          border: none;
          border-radius: 6px;
          font-weight: bold;
          color: white;
        }
      `}</style>
    </main>
  );
          }
