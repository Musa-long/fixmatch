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
  addDoc,
  doc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";

export default function AdminPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [match, setMatch] = useState("");
  const [league, setLeague] = useState("");
  const [prediction, setPrediction] = useState("");
  const [odds, setOdds] = useState("");
  const [price, setPrice] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/login");
        return;
      }

      try {
        const adminRef = doc(db, "admin_users", user.uid);
        const adminSnap = await getDoc(adminRef);

        if (!adminSnap.exists()) {
          await signOut(auth);
          router.replace("/login");
          return;
        }

        setLoading(false);
      } catch (error) {
        console.error("Admin verification failed:", error);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  async function addPrediction(e: React.FormEvent) {
    e.preventDefault();

    const teams = match.split(/\s+vs\s+/i);

    if (teams.length !== 2 || !teams[0].trim() || !teams[1].trim()) {
      alert("Enter match in this format: Arsenal vs Chelsea");
      return;
    }

    if (
      !Number.isFinite(Number(odds)) ||
      Number(odds) <= 0 ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      alert("Enter valid odds and VIP price.");
      return;
    }

    setSaving(true);

    try {
      const newMatch = await addDoc(collection(db, "matches"), {
        home_team: teams[0].trim(),
        away_team: teams[1].trim(),
        league: league.trim(),
        vip_price: Number(price),
        status: "published",
        created_at: serverTimestamp(),
      });

      await addDoc(collection(db, "vip_predictions"), {
        match_id: newMatch.id,
        prediction: prediction.trim(),
        odds: Number(odds),
        created_at: serverTimestamp(),
      });

      alert("Football prediction added successfully!");

      setMatch("");
      setLeague("");
      setPrediction("");
      setOdds("");
      setPrice("");
    } catch (error) {
      console.error("Prediction error:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Could not save prediction."
      );
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    await signOut(auth);
    router.replace("/login");
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Checking administrator access...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-xl mx-auto">

        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">
            GoalLock Admin
          </h1>

          <button
            onClick={logout}
            className="bg-red-600 px-4 py-2 rounded-lg"
          >
            Logout
          </button>
        </div>

        <form
          onSubmit={addPrediction}
          className="bg-slate-900 border border-slate-700 rounded-xl p-6"
        >
          <h2 className="text-xl font-bold mb-5">
            Add Football Prediction
          </h2>

          <input
            required
            placeholder="Match (Arsenal vs Chelsea)"
            value={match}
            onChange={(e) => setMatch(e.target.value)}
            className="w-full p-3 mb-4 bg-slate-800 rounded-lg"
          />

          <input
            required
            placeholder="League"
            value={league}
            onChange={(e) => setLeague(e.target.value)}
            className="w-full p-3 mb-4 bg-slate-800 rounded-lg"
          />

          <input
            required
            placeholder="Prediction"
            value={prediction}
            onChange={(e) => setPrediction(e.target.value)}
            className="w-full p-3 mb-4 bg-slate-800 rounded-lg"
          />

          <input
            required
            type="number"
            step="0.01"
            min="0.01"
            placeholder="Odds"
            value={odds}
            onChange={(e) => setOdds(e.target.value)}
            className="w-full p-3 mb-4 bg-slate-800 rounded-lg"
          />

          <input
            required
            type="number"
            step="0.01"
            min="0"
            placeholder="VIP Price (USD)"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full p-3 mb-5 bg-slate-800 rounded-lg"
          />

          <button
            disabled={saving}
            type="submit"
            className="w-full bg-green-600 p-3 rounded-lg font-bold disabled:opacity-50"
          >
            {saving ? "Saving..." : "Publish Prediction"}
          </button>
        </form>

      </div>
    </main>
  );
}
