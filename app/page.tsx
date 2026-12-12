import Nav from "@/components/Nav";
import { adminDb } from "@/lib/server";
import "./home.css";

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
    <main className="home-page">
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
    </main>
  );
}
