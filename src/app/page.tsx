import Link from "next/link";

const FEATURES = [
  {
    icon: "🎯",
    title: "Find Your Level",
    description: "Take a quick placement test and get matched with learners at your CEFR level.",
  },
  {
    icon: "👥",
    title: "Real Conversations",
    description: "Practice speaking with real people, not bots. Video calls with discussion topics.",
  },
  {
    icon: "📚",
    title: "Guided Topics",
    description: "480 articles across 8 topics, calibrated to your level. Never run out of things to say.",
  },
  {
    icon: "⭐",
    title: "Track Progress",
    description: "Rate conversations, build your reputation, and retake the test as you improve.",
  },
];

const LEVELS = [
  { level: "A1", color: "bg-cefr-a1", label: "Beginner" },
  { level: "A2", color: "bg-cefr-a2", label: "Elementary" },
  { level: "B1", color: "bg-cefr-b1", label: "Intermediate" },
  { level: "B2", color: "bg-cefr-b2", label: "Upper Intermediate" },
  { level: "C1", color: "bg-cefr-c1", label: "Advanced" },
  { level: "C2", color: "bg-cefr-c2", label: "Proficient" },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-white to-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
          <div className="max-w-3xl">
            <h1 className="text-5xl lg:text-7xl font-bold tracking-tight text-foreground">
              Start{" "}
              <span className="text-primary">real</span> learning,
              <br />
              see clear{" "}
              <span className="text-primary">progress</span>
            </h1>
            <p className="mt-6 text-xl text-muted max-w-2xl">
              Find language partners at your exact level. Have real conversations
              with real people. No subscriptions, no tutors — just practice.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center px-8 py-4 bg-primary text-white text-lg font-semibold rounded-xl hover:bg-primary-hover transition-colors shadow-lg shadow-primary/25"
              >
                Start now — it&apos;s free
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center px-8 py-4 bg-white text-foreground text-lg font-semibold rounded-xl border border-border hover:bg-gray-50 transition-colors"
              >
                I already have an account
              </Link>
            </div>
          </div>
        </div>

        {/* Decorative */}
        <div className="absolute top-20 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -z-10" />
        <div className="absolute bottom-0 right-40 w-64 h-64 bg-secondary/5 rounded-full blur-3xl -z-10" />
      </section>

      {/* CEFR Levels Bar */}
      <section className="border-y border-border bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-wrap items-center justify-center gap-4">
            {LEVELS.map(({ level, color, label }) => (
              <div key={level} className="flex items-center gap-2">
                <span className={`w-3 h-3 rounded-full ${color}`} />
                <span className="text-base font-semibold text-foreground">{level}</span>
                <span className="text-base text-muted">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground">
              How it works
            </h2>
            <p className="mt-4 text-lg text-muted max-w-2xl mx-auto">
              Three steps to better English. No credit card, no commitment.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: "1", title: "Take the test", desc: "Our adaptive placement test finds your exact CEFR level in under 5 minutes." },
              { step: "2", title: "Find a partner", desc: "Browse members at your level who are online now. Filter by topics you love." },
              { step: "3", title: "Start talking", desc: "Jump on a video call with guided discussion topics. Rate each other after." },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="w-16 h-16 bg-primary/10 text-primary text-2xl font-bold rounded-2xl flex items-center justify-center mx-auto">
                  {item.step}
                </div>
                <h3 className="mt-6 text-xl font-semibold text-foreground">{item.title}</h3>
                <p className="mt-3 text-base text-muted">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 lg:py-28 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground">
              Everything you need to level up
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="bg-white p-8 rounded-2xl border border-border hover:shadow-lg transition-shadow"
              >
                <div className="text-4xl mb-4">{feature.icon}</div>
                <h3 className="text-lg font-semibold text-foreground">{feature.title}</h3>
                <p className="mt-2 text-base text-muted">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 lg:py-28">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground">
            Ready to start speaking?
          </h2>
          <p className="mt-4 text-lg text-muted">
            Join thousands of learners practicing English every day.
            It only takes 5 minutes to find your level and start talking.
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center justify-center mt-8 px-10 py-4 bg-primary text-white text-lg font-semibold rounded-xl hover:bg-primary-hover transition-colors shadow-lg shadow-primary/25"
          >
            Create free account
          </Link>
        </div>
      </section>
    </div>
  );
}
