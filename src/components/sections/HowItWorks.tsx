const steps = [
  { title: "Account Banao", desc: "College email se sign up karo" },
  { title: "Cheezein Dalo ya Dhoondo", desc: "Jo bechna hai daalo, jo chahiye wo dhoondo" },
  { title: "Deal Pakka Karo", desc: "Mess ya lobby mein milo, done deal" },
];

const HowItWorks = () => (
  <section className="mx-auto max-w-6xl px-4 pb-20">
    <h2 className="mb-10 text-3xl font-extrabold tracking-tight md:text-4xl">Kaise Kaam Karta Hai?</h2>
    <ol className="grid gap-8 md:grid-cols-3">
      {steps.map((step, index) => (
        <li key={step.title} className="border-t-2 border-brand pt-4">
          <p className="text-sm font-bold text-brand">{index + 1}</p>
          <h3 className="mb-1 mt-1 text-xl font-bold">{step.title}</h3>
          <p className="text-muted-foreground">{step.desc}</p>
        </li>
      ))}
    </ol>
  </section>
);

export default HowItWorks;
