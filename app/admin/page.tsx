"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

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
    async function checkAdmin() {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.replace("/login");
        return;
      }

      const { data: admin, error } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (error || !admin) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      setLoading(false);
    }

    checkAdmin();
  }, [router]);

  async function addPrediction(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const { data: newMatch, error: matchError } =
      await supabase
        .from("matches")
        .insert({
          home_team: match.split(" vs ")[0],
          away_team: match.split(" vs ")[1],
          league,
          vip_price: Number(price),
          status: "published",
        })
        .select()
        .single();

    if (matchError || !newMatch) {
      alert(matchError?.message || "Could not save match");
      setSaving(false);
      return;
    }

    const { error: predictionError } = await supabase
      .from("vip_predictions")
      .insert({
        match_id: newMatch.id,
        prediction,
        odds: Number(odds),
      });

    if (predictionError) {
      alert(
        "Match saved, but prediction failed: " +
        predictionError.message
      );
      setSaving(false);
      return;
    }

    alert("Football prediction added successfully!");

    setMatch("");
    setLeague("");
    setPrediction("");
    setOdds("");
    setPrice("");
    setSaving(false);
  }

  async function logout() {
    await supabase.auth.signOut();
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
