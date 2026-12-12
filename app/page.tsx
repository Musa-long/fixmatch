import Nav from "@/components/Nav";
import { adminDb } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function Home() {
  let matches: any[] = [];

  try {
    const db = adminDb();

    const snapshot = await db
      .collection("matches")
      .where("is_published", "==", true)
      .orderBy("kickoff", "asc")
      .limit(20)
      .get();

    matches = snapshot.docs.map((document) => ({
      id: document.id,
      ...document.data(),
    }));
  } catch (error) {
    console.error("Could not load matches:", error);
  }

  function formatKickoff(kickoff: any) {
    if (!kickoff) return "Date to be announced";

    const date =
      typeof kickoff.toDate === "function"
        ? kickoff.toDate()
        : new Date(kickoff);

    if (Number.isNaN(date.getTime())) {
      return "Date to be announced";
    }

    return date.toLocaleString("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Africa/Lagos",
    });
  }

  return (
    <main>
      <Nav />

      <section className="hero">
        <div className="hero-content">
          <span className="badge">GOALLOCK VIP PREDICTIONS</span>

          <h1>
            Make Smarter
            <br />
            Football Decisions.
          </h1>

          <p>
            Get access to our premium football predictions,
            match analysis and VIP selections.
          </p>

          <a href="#matches" className="hero-button">
            Explore Predictions
          </a>
        </div>
      </section>

      <section className="matches-section" id="matches">
        <div className="section-heading">
          <span>PREMIUM SELECTIONS</span>
          <h2>Upcoming Matches</h2>
          <p>Unlock VIP predictions using USDT.</p>
        </div>

        {matches.length === 0 ? (
          <div className="empty">
            <h3>No matches available yet</h3>
            <p>New football predictions will appear here.</p>
          </div>
        ) : (
          <div className="match-grid">
            {matches.map((match) => (
              <article className="match-card" key={match.id}>
                <div className="match-top">
                  <span>{match.competition || "Football"}</span>
                  <span className="vip-label">VIP</span>
                </div>

                <h3>
                  {match.home_team} <span>VS</span> {match.away_team}
                </h3>

                <p className="kickoff">
                  Kickoff: {formatKickoff(match.kickoff)}
                </p>

                <div className="locked">
                  <span>🔒</span>
                  <p>Premium prediction locked</p>
                </div>

                <div className="price-row">
                  <div>
                    <small>VIP ACCESS</small>
                    <strong>
                      {Number(match.price_usdt || 0).toFixed(2)} USDT
                    </strong>
                  </div>

                  <a href={`/checkout/${match.id}`}>
                    Unlock
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="why">
        <h2>Why Choose GoalLock?</h2>

        <div className="features">
          <div>
            <h3>Premium Predictions</h3>
            <p>Access exclusive VIP football selections.</p>
          </div>

          <div>
            <h3>USDT Payments</h3>
            <p>Pay conveniently using USDT TRC20.</p>
          </div>

          <div>
            <h3>Secure Access</h3>
            <p>VIP predictions are available after payment approval.</p>
          </div>
        </div>
      </section>

      <footer>
        <p>© {new Date().getFullYear()} GoalLock. All rights reserved.</p>
        <p>Football predictions involve risk. No outcome is guaranteed.</p>
      </footer>

      <style jsx>{`
        main {
          background: #08111f;
          color: white;
          min-height: 100vh;
        }

        .hero {
          padding: 90px 20px;
          background: linear-gradient(135deg, #102b25, #08111f);
        }

        .hero-content {
          max-width: 1100px;
          margin: auto;
        }

        .badge,
        .section-heading span {
          color: #22c55e;
          font-weight: bold;
          letter-spacing: 2px;
          font-size: 12px;
        }

        h1 {
          font-size: clamp(40px, 7vw, 68px);
          line-height: 1.1;
          margin: 20px 0;
        }

        .hero-content p {
          color: #cbd5e1;
          max-width: 520px;
          line-height: 1.7;
        }

        .hero-button {
          display: inline-block;
          margin-top: 20px;
          padding: 14px 24px;
          background: #16a34a;
          color: white;
          text-decoration: none;
          border-radius: 7px;
          font-weight: bold;
        }

        .matches-section,
        .why {
          max-width: 1100px;
          margin: auto;
          padding: 65px 20px;
        }

        .section-heading {
          text-align: center;
          margin-bottom: 35px;
        }

        .section-heading h2,
        .why h2 {
          font-size: 32px;
          margin: 12px 0;
        }

        .section-heading p,
        .why p {
          color: #94a3b8;
        }

        .match-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 20px;
        }

        .match-card {
          background: #142033;
          padding: 22px;
          border: 1px solid #26364d;
          border-radius: 12px;
        }

        .match-top,
        .price-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .match-top {
          color: #94a3b8;
          font-size: 13px;
        }

        .vip-label {
          background: #14532d;
          color: #4ade80;
          padding: 5px 10px;
          border-radius: 20px;
        }

        .match-card h3 {
          font-size: 20px;
          margin: 25px 0 12px;
        }

        .match-card h3 span {
          color: #22c55e;
          font-size: 13px;
        }

        .kickoff {
          color: #94a3b8;
          font-size: 13px;
        }

        .locked {
          margin: 22px 0;
          padding: 15px;
          background: #0b1627;
          border-radius: 8px;
          text-align: center;
          color: #cbd5e1;
        }

        .locked span {
          font-size: 24px;
        }

        .locked p {
          margin-bottom: 0;
        }

        .price-row {
          border-top: 1px solid #26364d;
          padding-top: 18px;
        }

        .price-row small {
          display: block;
          color: #94a3b8;
          margin-bottom: 5px;
        }

        .price-row strong {
          color: #4ade80;
          font-size: 18px;
        }

        .price-row a {
          background: #16a34a;
          color: white;
          padding: 10px 17px;
          border-radius: 6px;
          text-decoration: none;
          font-weight: bold;
        }

        .empty {
          text-align: center;
          padding: 45px 15px;
          background: #142033;
          border-radius: 12px;
        }

        .empty p {
          color: #94a3b8;
        }

        .why {
          text-align: center;
        }

        .features {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 20px;
          margin-top: 30px;
        }

        .features div {
          background: #142033;
          padding: 25px;
          border-radius: 10px;
        }

        footer {
          text-align: center;
          padding: 25px 15px;
          background: #050b14;
          color: #94a3b8;
          font-size: 13px;
        }
      `}</style>
    </main>
  );
}
