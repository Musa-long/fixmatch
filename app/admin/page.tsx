"use client";

import { useState } from "react";

export default function AdminPage() {
  const [match, setMatch] = useState("");
  const [league, setLeague] = useState("");
  const [prediction, setPrediction] = useState("");
  const [odds, setOdds] = useState("");
  const [price, setPrice] = useState("");
  const [wallet, setWallet] = useState("");

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6">

      <div className="max-w-xl mx-auto">

        <h1 className="text-3xl font-bold text-center mb-8">
          Admin Dashboard
        </h1>

        <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">

          <h2 className="text-xl font-bold mb-5">
            Add Football Prediction
          </h2>

          <input
            placeholder="Match (e.g. Arsenal vs Chelsea)"
            value={match}
            onChange={(e) => setMatch(e.target.value)}
            className="w-full p-3 mb-4 bg-slate-800 rounded-lg"
          />

          <input
            placeholder="League"
            value={league}
            onChange={(e) => setLeague(e.target.value)}
            className="w-full p-3 mb-4 bg-slate-800 rounded-lg"
          />

          <input
            placeholder="Your prediction"
            value={prediction}
            onChange={(e) => setPrediction(e.target.value)}
            className="w-full p-3 mb-4 bg-slate-800 rounded-lg"
          />

          <input
            placeholder="Odds"
            value={odds}
            onChange={(e) => setOdds(e.target.value)}
            className="w-full p-3 mb-4 bg-slate-800 rounded-lg"
          />

          <input
            placeholder="VIP Price"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full p-3 mb-4 bg-slate-800 rounded-lg"
          />

          <h2 className="text-xl font-bold mt-8 mb-4">
            Cryptocurrency Wallet
          </h2>

          <textarea
            placeholder="Enter your cryptocurrency wallet address"
            value={wallet}
            onChange={(e) => setWallet(e.target.value)}
            className="w-full p-3 mb-5 bg-slate-800 rounded-lg"
          />

          <button
            onClick={() => alert("Admin information entered!")}
            className="w-full bg-green-600 p-3 rounded-lg font-bold"
          >
            Save Information
          </button>

        </div>
      </div>
    </main>
  );
}
