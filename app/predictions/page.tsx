"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/lib/firebase";

import {
  collection,
  getDocs,
  query,
  where,
  doc,
  getDoc,
  Timestamp,
} from "firebase/firestore";

interface Match {
  id: string;
  home_team: string;
  away_team: string;
  competition: string;
  price_usdt: number;
  kickoff?: Timestamp;
}

export default function PredictionsPage() {
  const router = useRouter();

  const [matches, setMatches] = useState<Match[]>([]);
  const [weeklyPrice, setWeeklyPrice] = useState<number | null>(null);
  const [monthlyPrice, setMonthlyPrice] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPage() {
      try {
        // Load published matches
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

        // Load subscription prices
        const plansDoc = await getDoc(
          doc(db, "subscription_settings", "plans")
        );

        if (plansDoc.exists()) {
          const data = plansDoc.data();

          setWeeklyPrice(Number(data.weekly_price_usdt));
          setMonthlyPrice(Number(data.monthly_price_usdt));
        }

      } catch (err) {
        console.error("Customer page error:", err);
        setError("Unable to load predictions and subscription plans.");
      } finally {
        setLoading(false);
      }
    }

    loadPage();
  }, []);

  function choosePlan(plan: string) {
    router.push(`/payment?plan=${plan}`);
  }

  if (loading) {
    return (
      <main className="page">
        <p>Loading VIP predictions...</p>
      </main>
    );
  }

  return (
    <main className="page">

      <div className="container">

        <header>
          <h1>GOAL<span>LOCK</span></h1>
          <p>Premium Football Predictions</p>
        </header>

        <section className="intro">
          <h2>Unlock VIP Predictions</h2>
          <p>
            Get access to premium football predictions,
            odds and expert picks with a VIP subscription.
          </p>
        </section>

        {error && <p className="error">{error}</p>}

        {/* SUBSCRIPTION PLANS */}

        <h2 className="section-title">Choose Your VIP Plan</h2>

        <div className="plans">

          <div className="plan">
            <h3>Weekly VIP</h3>
            <p className="duration">7 Days Access</p>

            <h2>
              {weeklyPrice !== null
                ? `${weeklyPrice.toFixed(2)} USDT`
                : "Price unavailable"}
            </h2>

            <ul>
              <li>Access to VIP predictions</li>
              <li>Full prediction details</li>
              <li>Full betting odds</li>
              <li>7 days of access</li>
            </ul>

            <button
              disabled={weeklyPrice === null || weeklyPrice <= 0}
              onClick={() => choosePlan("weekly")}
            >
              Subscribe Weekly
            </button>
          </div>

          <div className="plan featured">
            <span className="badge">POPULAR</span>

            <h3>Monthly VIP</h3>
            <p className="duration">30 Days Access</p>

            <h2>
              {monthlyPrice !== null
                ? `${monthlyPrice.toFixed(2)} USDT`
                : "Price unavailable"}
            </h2>

            <ul>
              <li>Access to VIP predictions</li>
              <li>Full prediction details</li>
              <li>Full betting odds</li>
              <li>30 days of access</li>
            </ul>

            <button
              disabled={monthlyPrice === null || monthlyPrice <= 0}
              onClick={() => choosePlan("monthly")}
            >
              Subscribe Monthly
            </button>
          </div>

        </div>

        {/* AVAILABLE MATCHES */}

        <h2 className="section-title">Available Predictions</h2>

        {matches.length === 0 && !error && (
          <div className="empty">
            No published predictions available yet.
          </div>
        )}

        <div className="matches">

          {matches.map((match) => (
            <div className="match" key={match.id}>

              <span className="league">
                {match.competition}
              </span>

              <h3>
                {match.home_team} vs {match.away_team}
              </h3>

              {match.kickoff && (
                <p className="date">
                  {match.kickoff.toDate().toLocaleString()}
                </p>
              )}

              <div className="locked">
                🔒 VIP Prediction: Locked
                <br />
                🔒 Odds: Locked
              </div>

              <button onClick={() => choosePlan("weekly")}>
                Unlock VIP Access
              </button>

            </div>
          ))}

        </div>

        <footer>
          GOALLOCK © 2026 — Football Intelligence
        </footer>

      </div>

      <style jsx>{`
        .page {
          min-height: 100vh;
          background: #020617;
          color: white;
          padding: 25px 15px;
        }

        .container {
          max-width: 900px;
          margin: auto;
        }

        header {
          text-align: center;
          padding: 20px;
        }

        header h1 {
          font-size: 32px;
          font-weight: 900;
        }

        header h1 span {
          color: #22c55e;
        }

        header p, .intro p {
          color: #94a3b8;
        }

        .intro {
          text-align: center;
          padding: 30px 10px;
        }

        .intro h2 {
          font-size: 27px;
          color: #22c55e;
        }

        .section-title {
          margin: 35px 0 20px;
          font-size: 23px;
        }

        .plans {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 20px;
        }

        .plan {
          background: #1e293b;
          padding: 25px;
          border-radius: 14px;
          border: 1px solid #334155;
          position: relative;
        }

        .featured {
          border: 2px solid #22c55e;
        }

        .badge {
          background: #16a34a;
          padding: 5px 10px;
          border-radius: 20px;
          font-size: 11px;
        }

        .plan h3 {
          font-size: 22px;
          margin-top: 15px;
        }

        .plan h2 {
          color: #22c55e;
          font-size: 25px;
          margin: 15px 0;
        }

        .duration, .date {
          color: #94a3b8;
        }

        li {
          margin: 12px 0;
          color: #cbd5e1;
        }

        button {
          width: 100%;
          background: #16a34a;
          color: white;
          padding: 14px;
          border: none;
          border-radius: 8px;
          font-weight: bold;
          margin-top: 20px;
          cursor: pointer;
        }

        button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .match {
          background: #1e293b;
          border: 1px solid #334155;
          padding: 22px;
          border-radius: 12px;
          margin-bottom: 18px;
        }

        .league {
          color: #22c55e;
        }

        .locked {
          background: #0f172a;
          padding: 18px;
          border-radius: 8px;
          color: #facc15;
          line-height: 2;
          margin-top: 15px;
        }

        .empty {
          background: #1e293b;
          padding: 25px;
          border-radius: 10px;
          color: #94a3b8;
        }

        .error {
          color: #f87171;
          text-align: center;
        }

        footer {
          text-align: center;
          color: #64748b;
          padding: 35px 10px;
        }
      `}</style>

    </main>
  );
          }
