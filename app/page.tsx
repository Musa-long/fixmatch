import Nav from '@/components/Nav';
import { adminDb } from '@/lib/server';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const db = adminDb();

  const snapshot = await db
    .collection('matches')
    .where('is_published', '==', true)
    .orderBy('kickoff', 'asc')
    .limit(6)
    .get();

  const matches = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  return (
    <>
      <Nav />

      <main className="wrap">
        <div className="hero">
          <div>
            <div className="eyebrow">
              <i className="dot" /> Research-led match insights
            </div>

            <h1>
              See the game.<br />
              <em>Know the angles.</em>
            </h1>

            <p className="lead">
              Football analysis, match selections and premium predictions
              delivered straight to your inbox.
            </p>

            <div className="hero-actions">
              <a className="btn" href="#predictions">
                Explore predictions ↗
              </a>
              <a className="btn secondary" href="#how">
                How access works
              </a>
            </div>

            <p className="muted">
              Independent sports analysis · 18+ · Predictions are not guarantees
            </p>
          </div>

          <div className="hero-card">
            <div className="cardtop">
              <span>GOALLOCK MATCH CENTRE</span>
              <span className="live">● PREMIUM</span>
            </div>

            <div className="fixture">
              <div className="club">
                <div className="crest">⚽</div>
                HOME
              </div>
              <div className="vs">
                <strong>VS</strong>
                UPCOMING FIXTURE
              </div>
              <div className="club">
                <div className="crest">⚽</div>
                AWAY
              </div>
            </div>

            <div className="insight">
              <span>Detailed analysis</span>
              <b>Included</b>
            </div>

            <div className="insight">
              <span>Premium selection</span>
              <b>🔒 Locked</b>
            </div>

            <div className="insight">
              <span>Delivery</span>
              <b>Email access</b>
            </div>
          </div>
        </div>

        <section id="predictions">
          <div className="sectionhead">
            <div>
              <div className="eyebrow">Premium access</div>
              <h2>Upcoming match insights</h2>
              <p className="muted">
                Unlock a selection to see the full analysis and prediction.
              </p>
            </div>
            <span className="pill">SECURE CHECKOUT</span>
          </div>

          <div className="grid">
            {matches.length > 0 ? (
              matches.map((m: any) => (
                <article className="matchcard" key={m.id}>
                  <div className="matchmeta">
                    <span>{m.competition || 'Football'}</span>

                    <span>
                      {(typeof m.kickoff?.toDate === 'function'
                        ? m.kickoff.toDate()
                        : new Date(m.kickoff)
                      ).toLocaleString('en-GB', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>

                  <div className="teams">
                    <span>{m.home_team}</span>
                    <span>VS</span>
                    <span>{m.away_team}</span>
                  </div>

                  <div className="locked">
                    🔒 Prediction & analysis hidden
                  </div>

                  <div className="price">
                    ₦{Number(m.price_ngn).toLocaleString('en-NG')}
                  </div>

                  <a className="btn" href={`/checkout/${m.id}`}>
                    Unlock prediction →
                  </a>
                </article>
              ))
            ) : (
              <div className="panel">
                <h3>New predictions coming soon</h3>
                <p>
                  Upcoming fixtures and premium selections will appear here.
                </p>
              </div>
            )}
          </div>
        </section>

        <section id="how">
          <h2>How it works</h2>

          <div className="features">
            <div className="feature">
              <h3>① Choose a match</h3>
              <p>Select the premium analysis you want to access.</p>
            </div>

            <div className="feature">
              <h3>② Pay with crypto</h3>
              <p>Follow the payment instructions.</p>
            </div>

            <div className="feature">
              <h3>③ Get your prediction</h3>
              <p>Receive your prediction by email after payment verification.</p>
            </div>
          </div>
        </section>

        <section id="about" className="panel">
          <h2>Clear analysis. Honest expectations.</h2>
          <p>
            GoalLock provides football information and opinions.
            Predictions are not guaranteed results or profits.
            Please participate responsibly and only if you are 18 or older.
          </p>
        </section>
      </main>

      <footer className="wrap footer">
        © {new Date().getFullYear()} GoalLock. All rights reserved.
        <a href="/admin">Admin</a>
      </footer>
    </>
  );
}
