import { BookOpen, ShoppingBasket, Users } from "lucide-react";

const features = [
  { title: "Books & Notes", desc: "Assignment se exam tak — sab kuch yahan milta hai.", Icon: BookOpen },
  { title: "Daily Essentials", desc: "Bucket, hanger, Maggie — hostel life ke sab items.", Icon: ShoppingBasket },
  { title: "Bhai-Chara Deals", desc: "Seedha students se deal — na middleman, na extra drama.", Icon: Users },
];

const Features = () => (
  <section className="mx-auto max-w-6xl px-4 py-20">
    <div className="mb-10 max-w-2xl">
      <h2 className="mb-3 text-3xl font-extrabold tracking-tight md:text-4xl">
        Hostel waale <span className="text-gradient-primary">BU_Basket</span> kyun?
      </h2>
      <p className="text-lg text-muted-foreground">Campus ke andar hi deals — fast, friendly, aur bilkul simple.</p>
    </div>
    <div className="grid gap-4 md:grid-cols-3">
      {features.map(({ title, desc, Icon }) => (
        <div key={title} className="rounded-2xl border bg-card p-6">
          <span className="mb-4 inline-flex rounded-xl bg-brand/10 p-3 text-brand">
            <Icon className="h-6 w-6" aria-hidden />
          </span>
          <h3 className="mb-2 text-xl font-bold">{title}</h3>
          <p className="leading-relaxed text-muted-foreground">{desc}</p>
        </div>
      ))}
    </div>
  </section>
);

export default Features;
