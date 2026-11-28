import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const CTAJoin = () => (
  <section className="mx-auto max-w-6xl px-4 pb-20" aria-labelledby="cta-heading">
    <div className="rounded-3xl border bg-card px-6 py-12 text-center">
      <h2 id="cta-heading" className="mb-3 text-3xl font-extrabold tracking-tight md:text-4xl">
        Abhi tak join nahi kiya?
      </h2>
      <p className="mx-auto max-w-xl text-muted-foreground">
        College email se login karo. Verified BU ID ke saath safe community marketplace.
      </p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Button asChild variant="hero" size="lg" className="w-full sm:w-auto">
          <Link to="/login">Login / Sign up</Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="w-full rounded-full sm:w-auto">
          <Link to="/listings">Browse listings</Link>
        </Button>
      </div>
    </div>
  </section>
);

export default CTAJoin;
