import { Helmet } from "react-helmet-async";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import { Loader2 } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import RequireAuth from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES } from "@/lib/categories";

const CUSTOM = "__custom__";

// A listing stores one photo (listings.image_url).
const uploadPhoto = async (userId: string, listingId: string, file: File) => {
  const path = `${userId}/${listingId}/${Date.now()}.${file.name.split(".").pop()}`;
  const bucket = supabase.storage.from("product-images");
  const { error } = await bucket.upload(path, file);
  if (error) throw error;
  return bucket.getPublicUrl(path).data.publicUrl;
};

const ListingForm = ({ user }: { user: User }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("edit");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [custom, setCustom] = useState(false);
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!!editId);

  useEffect(() => {
    if (!editId) return;
    const load = async () => {
      const { data, error } = await supabase
        .from("listings")
        .select("title, category, price, description")
        .eq("id", editId)
        .eq("seller_id", user.id)
        .maybeSingle();
      if (error || !data) {
        toast({ title: "Could not load this listing", variant: "destructive" });
        navigate("/my-listings", { replace: true });
        return;
      }
      setTitle(data.title ?? "");
      setCategory(data.category ?? "");
      setCustom(!!data.category && !CATEGORIES.includes(data.category));
      setPrice(data.price?.toString() ?? "");
      setDescription(data.description ?? "");
      setLoading(false);
    };
    load();
  }, [editId, user.id, navigate]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !category.trim()) {
      toast({ title: "Add a title and a category", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const fields = {
        title: title.trim(),
        category: category.trim(),
        price: Number(price),
        description: description.trim(),
      };
      const saved = editId
        ? await supabase.from("listings").update(fields).eq("id", editId).eq("seller_id", user.id).select("id").single()
        : await supabase.from("listings").insert({ ...fields, seller_id: user.id }).select("id").single();
      if (saved.error) throw saved.error;

      if (photo) {
        const image_url = await uploadPhoto(user.id, saved.data.id, photo);
        const { error } = await supabase.from("listings").update({ image_url }).eq("id", saved.data.id);
        if (error) throw error;
      }

      toast({ title: editId ? "Listing updated" : "Listing published" });
      navigate(editId ? "/my-listings" : "/listings");
    } catch (error) {
      toast({
        title: "Could not save the listing",
        description: (error as Error).message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="h-96 animate-pulse rounded-xl bg-muted" role="status" aria-label="Loading listing" />;

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border bg-card p-5">
      <div className="space-y-1.5">
        <Label htmlFor="title">Title</Label>
        <Input id="title" required maxLength={120} placeholder="e.g. DSA book" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="category">Category</Label>
          <Select
            value={custom ? CUSTOM : category}
            onValueChange={(value) => {
              setCustom(value === CUSTOM);
              setCategory(value === CUSTOM ? "" : value);
            }}
          >
            <SelectTrigger id="category">
              <SelectValue placeholder="Select a category" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((option) => (
                <SelectItem key={option} value={option}>{option}</SelectItem>
              ))}
              <SelectItem value={CUSTOM}>Custom</SelectItem>
            </SelectContent>
          </Select>
          {custom && (
            <Input aria-label="Custom category" placeholder="Type your category" maxLength={40} value={category} onChange={(e) => setCategory(e.target.value)} />
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="price">Price (₹)</Label>
          <Input id="price" type="number" inputMode="numeric" min={0} step={1} required value={price} onChange={(e) => setPrice(e.target.value)} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Description (optional)</Label>
        <Textarea id="description" rows={4} maxLength={1000} placeholder="Condition, pickup spot" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="photo">{editId ? "Replace photo (optional)" : "Photo (optional)"}</Label>
        <Input id="photo" type="file" accept="image/*" className="cursor-pointer" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
      </div>

      <Button type="submit" className="h-11 w-full text-base font-semibold" disabled={saving}>
        {saving && <Loader2 className="animate-spin" />}
        {editId ? "Save changes" : "Publish listing"}
      </Button>
    </form>
  );
};

const Sell = () => {
  const [searchParams] = useSearchParams();
  const heading = searchParams.get("edit") ? "Edit listing" : "Sell an item";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Helmet>
        <title>{`${heading} — BU_Basket`}</title>
        <meta name="description" content="List textbooks, electronics, furniture and hostel essentials for other BU students." />
        <link rel="canonical" href="https://bu-basket.com/sell" />
      </Helmet>
      <Navbar />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6">
        <h1 className="mb-4 text-2xl font-bold">{heading}</h1>
        <RequireAuth message="Sign in to create a listing.">
          {(user) => <ListingForm key={searchParams.get("edit") ?? "new"} user={user} />}
        </RequireAuth>
      </main>
      <Footer />
    </div>
  );
};

export default Sell;
