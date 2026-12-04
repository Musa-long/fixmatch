export default function PredictionsPage() {
  const predictions = [
    {
      match: "Arsenal vs Chelsea",
      league: "Premier League",
      prediction: "Over 1.5 Goals",
      odds: "1.65",
      status: "VIP",
    },
    {
      match: "Real Madrid vs Barcelona",
      league: "La Liga",
      prediction: "Both Teams To Score",
      odds: "1.80",
      status: "VIP",
    },
    {
      match: "Bayern Munich vs Dortmund",
      league: "Bundesliga",
      prediction: "Home Win",
      odds: "1.75",
      status: "VIP",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6">
      <h1 className="text-3xl font-bold text-center mb-3">
        VIP Football Predictions
      </h1>

      <p className="text-center text-slate-400 mb-8">
        Unlock premium match predictions after payment.
      </p>

      <div className="max-w-2xl mx-auto space-y-5">
        {predictions.map((item, index) => (
          <div
            key={index}
            className="bg-slate-900 border border-slate-700 rounded-xl p-5"
          >
            <div className="flex justify-between mb-3">
              <span className="text-sm text-slate-400">
                {item.league}
              </span>
              <span className="text-yellow-400 font-bold">
                🔒 {item.status}
              </span>
            </div>

            <h2 className="text-xl font-bold mb-3">
              {item.match}
            </h2>

            <p className="text-slate-400">
              Prediction: 🔒 Locked
            </p>

            <p className="text-slate-400 mt-2">
              Odds: 🔒 Locked
            </p>

            <button className="w-full mt-5 bg-green-600 hover:bg-green-700 p-3 rounded-lg font-bold">
              Unlock Prediction
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
