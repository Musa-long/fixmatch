"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/lib/firebase";

import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

interface Match {
  id: string;
  home_team: string;
  away_team: string;
  competition: string;
  price_usdt: number;
  kickoff?: {
    toDate: () => Date;
  };
}

export default function PredictionsPage() {
  const router = useRouter();

  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadMatches() {
      try {
        const matchesQuery = query(
          collection(db, "matches"),
          where("is_published", "==", true)
        );

        const snapshot = await getDocs(matchesQuery);

        const results = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        })) as Match[];

        setMatches(results);
      } catch (err) {
        console.error("Failed to load matches:", err);
        setError("Unable to load predictions. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadMatches();
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-2xl mx-auto">

        <h1 className="text-3xl font-bold text-center mb-3">
          VIP Football Predictions
        </h1>

        <p className="text-center text-slate-400 mb-8">
          Unlock premium football predictions after payment.
        </p>

        {loading && (
          <p className="text-center text-slate-400">
            Loading predictions...
          </p>
        )}

        {error && (
          <p className="text-center text-red-400">{error}</p>
        )}

        {!loading && !error && matches.length === 0 && (
          <div className="bg-slate-900 p-8 rounded-xl text-center">
            <h2 className="text-xl font-bold mb-2">
              No Predictions Available
            </h2>
            <p className="text-slate-400">
              New football predictions will appear here.
              Please check again later.
            </p>
          </div>
        )}

        <div className="space-y-5">
          {matches.map((item) => (
            <div
              key={item.id}
              className="bg-slate-900 border border-slate-700 rounded-xl p-5"
            >
              <div className="flex justify-between mb-3">
                <span className="text-sm text-slate-400">
                  {item.competition}
                </span>

                <span className="text-yellow-400 font-bold">
                  🔒 VIP
                </span>
              </div>

              <h2 className="text-xl font-bold mb-4">
                {item.home_team} vs {item.away_team}
              </h2>

              <div className="bg-slate-800 rounded-lg p-4">
                <p className="text-slate-400">
                  Prediction: 🔒 Locked
                </p>
                <p className="text-slate-400 mt-2">
                  Odds: 🔒 Locked
                </p>
              </div>

              <p className="text-green-400 font-bold mt-4">
                VIP Price: ${Number(item.price_usdt).toFixed(2)} USDT
              </p>

              <button
                onClick={() => router.push("/payment")}
                className="w-full mt-5 bg-green-600 hover:bg-green-700 p-3 rounded-lg font-bold"
              >
                Unlock Prediction
              </button>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
