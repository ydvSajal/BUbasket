import { Helmet } from "react-helmet-async";
import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES } from "@/lib/categories";

interface Listing {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  image_url: string;
  seller_hash: string;
}

/** Matches the seller_hash computed by get_public_listings(). */
const hashUserId = async (userId: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(userId));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
};

const Listings = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [listings, setListings] = useState<Listing[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [ownHash, setOwnHash] = useState<string | null>(null);
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [category, setCategory] = useState("All");

  const loadListings = useCallback(async () => {
    setStatus("loading");
    const { data, error } = await supabase.rpc("get_public_listings");
    if (error) {
      console.error("Error loading listings:", error);
      setStatus("failed");
      return;
    }
    setListings(data ?? []);
    setStatus("ready");
  }, []);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  useEffect(() => {
    if (!user) {
      setOwnHash(null);
      return;
    }
    hashUserId(user.id).then(setOwnHash, console.error);
  }, [user]);

  const needle = query.trim().toLowerCase();
  const visible = listings.filter(
    (listing) =>
      (category === "All" || listing.category === category) &&
      (!needle || `${listing.title} ${listing.description ?? ""}`.toLowerCase().includes(needle)),
  );
  const clearFilters = () => {
    setQuery("");
    setCategory("All");
  };

  const actionFor = (listing: Listing) => {
    if (!user) {
      return (
        <Button asChild variant="outline" className="w-full">
          <Link to="/login">Sign in to chat</Link>
        </Button>
      );
    }
    if (ownHash === listing.seller_hash) {
      return (
        <Button asChild variant="outline" className="w-full">
          <Link to={`/sell?edit=${listing.id}`}>Edit your listing</Link>
        </Button>
      );
    }
    return (
      <Button asChild className="w-full">
        <Link to={`/chat?listing_id=${listing.id}`}>Chat with seller</Link>
      </Button>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Helmet>
        <title>Browse Listings — BU_Basket | Student Marketplace</title>
        <meta name="description" content="Browse student listings on BU campus. Find textbooks, electronics, furniture, and daily essentials with college email verification." />
        <meta name="keywords" content="BU listings, student items for sale, campus marketplace, buy textbooks BU, electronics for sale, furniture marketplace, hostel essentials" />
        <link rel="canonical" href="https://bu-basket.com/listings" />
        <meta property="og:title" content="Browse Student Listings on BU_Basket" />
        <meta property="og:description" content="Find great deals from BU students. Textbooks, electronics & more." />
        <meta property="og:url" content="https://bu-basket.com/listings" />
        <meta property="og:image" content="https://bu-basket.com/sweet.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://bu-basket.com/sweet.png" />
      </Helmet>
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Browse listings</h1>
          <Button asChild size="sm">
            <Link to="/sell">Sell an item</Link>
          </Button>
        </div>

        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            aria-label="Search listings"
            placeholder="Search items"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-11 pl-9 text-base"
          />
        </div>

        <div className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1">
          {["All", ...CATEGORIES].map((option) => (
            <Button
              key={option}
              size="sm"
              variant={category === option ? "default" : "outline"}
              aria-pressed={category === option}
              onClick={() => setCategory(option)}
              className="shrink-0 rounded-full"
            >
              {option}
            </Button>
          ))}
        </div>

        {status === "loading" ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" role="status" aria-label="Loading listings">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((card) => (
              <div key={card} className="h-64 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        ) : status === "failed" ? (
          <div className="py-16 text-center">
            <p className="mb-4 text-sm text-muted-foreground">Could not load listings. Check your connection.</p>
            <Button variant="outline" onClick={loadListings}>Try again</Button>
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-xl border border-dashed py-16 text-center">
            <p className="mb-4 font-semibold">{listings.length ? "No items match your search" : "No listings yet"}</p>
            {listings.length ? (
              <Button variant="outline" onClick={clearFilters}>Clear filters</Button>
            ) : (
              <Button asChild>
                <Link to="/sell">Create the first listing</Link>
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {visible.map((listing) => (
              <article key={listing.id} className="flex flex-col overflow-hidden rounded-xl border bg-card">
                <img
                  src={listing.image_url || "/placeholder.svg"}
                  alt={listing.title}
                  loading="lazy"
                  className="aspect-[4/3] w-full bg-muted object-cover"
                />
                <div className="flex flex-1 flex-col p-3">
                  <p className="text-xs text-muted-foreground">{listing.category}</p>
                  <h2 className="line-clamp-2 font-semibold">{listing.title}</h2>
                  <p className="mt-1 text-lg font-bold text-brand">₹{listing.price}</p>
                  {listing.description && (
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{listing.description}</p>
                  )}
                  <div className="mt-auto pt-3">{actionFor(listing)}</div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Listings;
