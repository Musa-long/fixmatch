"use client";

import { useState } from "react";

export default function PaymentPage() {
  const [email, setEmail] = useState("");
  const [crypto, setCrypto] = useState("USDT");
  const [transaction, setTransaction] = useState("");

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-md mx-auto pt-10">

        <h1 className="text-3xl font-bold text-center mb-3">
          Unlock VIP Predictions
        </h1>

        <p className="text-center text-slate-400 mb-8">
          Complete your payment to receive your predictions.
        </p>

        <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">

          <label className="block mb-2">
            Email Address
          </label>

          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-3 rounded-lg bg-slate-800 mb-5"
          />

          <label className="block mb-2">
            Select Cryptocurrency
          </label>

          <select
            value={crypto}
            onChange={(e) => setCrypto(e.target.value)}
            className="w-full p-3 rounded-lg bg-slate-800 mb-5"
          >
            <option value="USDT">USDT (TRC20)</option>
            <option value="BTC">Bitcoin (BTC)</option>
            <option value="ETH">Ethereum (ETH)</option>
            <option value="BNB">BNB</option>
          </select>

          <div className="bg-slate-800 p-4 rounded-lg mb-5">
            <p className="text-yellow-400 font-bold mb-2">
              Payment Instructions
            </p>

            <p className="text-sm text-slate-300">
              Send payment to the official wallet address displayed by the administrator.
            </p>
          </div>

          <label className="block mb-2">
            Transaction ID
          </label>

          <input
            type="text"
            placeholder="Enter transaction hash"
            value={transaction}
            onChange={(e) => setTransaction(e.target.value)}
            className="w-full p-3 rounded-lg bg-slate-800 mb-5"
          />

          <button
            onClick={() => {
              if (!email || !transaction) {
                alert("Please complete all fields");
                return;
              }

              alert("Payment submitted for verification!");
            }}
            className="w-full bg-green-600 p-3 rounded-lg font-bold"
          >
            Submit Payment
          </button>

        </div>
      </div>
    </main>
  );
}
