import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowRight,
  MapPin,
  PhoneCall,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { aiApi, categoriesApi, metaApi, providersApi } from "../services/endpoints";
import {
  Button,
  Card,
  CategoryCardSkeleton,
  CategoryIcon,
  Input,
  ProviderCardSkeleton,
  Select,
} from "../components/common/UI";
import { MATERIAL_EASE, MotionPage, MotionStaggerGrid, MotionStaggerItem } from "../components/common/Motion";
import { ProviderCard } from "../components/providers/ProviderCard";

export function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedState, setSelectedState] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [aiMode, setAiMode] = useState(true);
  const [aiQuery, setAiQuery] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const { data: categories, isLoading: loadingCategories } = useQuery({
    queryKey: ["categories"],
    queryFn: categoriesApi.list,
  });

  const { data: states } = useQuery({
    queryKey: ["india-states"],
    queryFn: metaApi.states,
  });

  const { data: cities } = useQuery({
    queryKey: ["india-cities", selectedState],
    queryFn: () => metaApi.cities(selectedState),
    enabled: Boolean(selectedState),
  });

  const { data: featuredProviders, isLoading: loadingFeatured } = useQuery({
    queryKey: ["featured-providers"],
    queryFn: () => providersApi.featured(6),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (selectedCategory) params.set("category_id", selectedCategory);
    if (selectedState) params.set("state", selectedState);
    if (selectedCity) params.set("city", selectedCity);
    navigate(`/explore?${params.toString()}`);
  };

  const handleSmartAiSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (aiQuery.trim().length < 3) {
      toast.error("Please describe what service you need.");
      return;
    }
    setAiLoading(true);
    try {
      const parsed = await aiApi.parseSearch(aiQuery.trim());
      const params = new URLSearchParams();
      if (parsed.category_id) params.set("category_id", String(parsed.category_id));
      if (parsed.state) params.set("state", parsed.state);
      if (parsed.city) params.set("city", parsed.city);
      if (parsed.max_charge !== undefined && parsed.max_charge !== null) {
        params.set("max_charge", String(parsed.max_charge));
      }
      if (parsed.verified_only) params.set("verified_only", "true");
      if (!parsed.category_id && parsed.keywords) params.set("q", parsed.keywords);
      toast.success(
        `AI matched: ${parsed.category_name || "All Services"}${
          parsed.city ? ` in ${parsed.city}` : ""
        }`
      );
      navigate(`/explore?${params.toString()}`);
    } catch {
      toast.error("Could not parse your request. Please try again.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <MotionPage>
      {/* Hero Section */}
      <section className="bg-charcoal text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 relative z-10">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-primary text-xs font-semibold mb-5">
              <MapPin className="w-3.5 h-3.5" />
              Serving All Indian States & Major Cities
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Find Trusted Local Services{" "}
              <span className="text-primary">Near You.</span>
            </h1>
            <p className="mt-4 text-base sm:text-lg text-gray-300 max-w-2xl leading-relaxed">
              Discover electricians, plumbers, repair technicians, and other local professionals across Madhya Pradesh. Compare ratings, check verification badges, and connect directly.
            </p>
          </div>

          {/* Search Mode Toggle + Bar */}
          <div className="mt-8 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAiMode(true)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                aiMode
                  ? "bg-primary text-charcoal"
                  : "bg-white/10 text-gray-300 hover:bg-white/20"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Smart AI Search
            </button>
            <button
              type="button"
              onClick={() => setAiMode(false)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                !aiMode
                  ? "bg-primary text-charcoal"
                  : "bg-white/10 text-gray-300 hover:bg-white/20"
              }`}
            >
              Standard Search
            </button>
          </div>

          <AnimatePresence mode="wait">
          {aiMode ? (
            <motion.form
              key="ai-search"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: MATERIAL_EASE }}
              onSubmit={handleSmartAiSearch}
              className="mt-3 bg-white dark:bg-[#1c1d21] rounded-2xl p-3 shadow-xl border border-primary/40 grid grid-cols-1 md:grid-cols-12 gap-3"
            >
              <div className="md:col-span-9 relative flex items-center">
                <Sparkles className="w-4 h-4 text-primary absolute left-3.5 pointer-events-none" />
                <Input
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  placeholder='Describe your need, e.g. "My split AC is leaking water in Mumbai under ₹400"'
                  className="pl-10 border-gray-200 h-11"
                />
              </div>
              <div className="md:col-span-3">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full h-11"
                  disabled={aiLoading}
                >
                  <Sparkles className="w-4 h-4" />
                  {aiLoading ? "Understanding..." : "Smart Search"}
                </Button>
              </div>
            </motion.form>
          ) : (
            <motion.form
              key="standard-search"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: MATERIAL_EASE }}
              onSubmit={handleSearch}
              className="mt-3 bg-white dark:bg-[#1c1d21] rounded-2xl p-3 shadow-xl border border-white/10 grid grid-cols-1 md:grid-cols-12 gap-3"
            >
            <div className="md:col-span-4 relative flex items-center">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 pointer-events-none" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search electrician, plumber, business..."
                className="pl-10 border-gray-200 h-11"
              />
            </div>

            <div className="md:col-span-2">
              <Select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="h-11 border-gray-200"
                aria-label="Service Category"
              >
                <option value="">All Categories</option>
                {categories?.map((cat) => (
                  <option key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select
                value={selectedState}
                onChange={(e) => {
                  setSelectedState(e.target.value);
                  setSelectedCity("");
                }}
                className="h-11 border-gray-200"
                aria-label="State"
              >
                <option value="">Select State</option>
                {states?.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                disabled={!selectedState}
                className="h-11 border-gray-200 disabled:opacity-60"
                aria-label="City"
              >
                <option value="">
                  {selectedState ? "All Cities in State" : "Select State First"}
                </option>
                {selectedState &&
                  cities?.map((city) => (
                    <option key={`${city.state_code}-${city.name}`} value={city.name}>
                      {city.name}
                    </option>
                  ))}
              </Select>
            </div>

            <div className="md:col-span-2">
              <Button type="submit" variant="primary" size="lg" className="w-full h-11">
                Search
              </Button>
            </div>
          </motion.form>
          )}
          </AnimatePresence>
        </div>
      </section>

      {/* Popular Service Categories */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-charcoal dark:text-white">Popular Service Categories</h2>
            <p className="text-sm text-muted dark:text-gray-400 mt-1">
              Browse skilled local professionals by category across India.
            </p>
          </div>
          <Link
            to="/explore"
            className="text-sm font-semibold text-charcoal dark:text-primary hover:text-primary inline-flex items-center gap-1"
          >
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingCategories ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <CategoryCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <MotionStaggerGrid className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {categories?.map((cat) => (
              <MotionStaggerItem key={cat.id}>
                <Link
                  to={`/explore?category_id=${cat.id}`}
                  className="group bg-white dark:bg-[#1c1d21] rounded-2xl border border-gray-200/80 dark:border-white/10 p-4 hover:border-primary hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col items-start justify-between gap-3 h-full"
                >
                  <div className="w-10 h-10 rounded-xl bg-primary/15 text-charcoal dark:text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-charcoal transition-colors">
                    <CategoryIcon name={cat.icon_name} className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-charcoal dark:text-white">{cat.name}</h3>
                    <p className="text-xs text-muted dark:text-gray-400 mt-0.5">
                      {cat.provider_count} {cat.provider_count === 1 ? "provider" : "providers"}
                    </p>
                  </div>
                </Link>
              </MotionStaggerItem>
            ))}
          </MotionStaggerGrid>
        )}
      </section>

      {/* Featured Providers */}
      <section className="bg-white dark:bg-[#17181c] border-y border-gray-200/80 dark:border-white/10 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-charcoal dark:text-white">Featured Verified Providers</h2>
              <p className="text-sm text-muted dark:text-gray-400 mt-1">
                Top-rated local professionals from our directory.
              </p>
            </div>
            <Link
              to="/explore?verified_only=true"
              className="text-sm font-semibold text-charcoal dark:text-primary hover:text-primary inline-flex items-center gap-1"
            >
              Explore verified <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loadingFeatured ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProviderCardSkeleton key={i} />
              ))}
            </div>
          ) : (
            <MotionStaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProviders?.map((provider) => (
                <MotionStaggerItem key={provider.id}>
                  <ProviderCard provider={provider} />
                </MotionStaggerItem>
              ))}
            </MotionStaggerGrid>
          )}
        </div>
      </section>

      {/* Why Yellow Diary? */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl font-bold text-charcoal dark:text-white">Why Yellow Diary?</h2>
          <p className="text-sm text-muted dark:text-gray-400 mt-2">
            Built to make finding reliable neighbourhood technicians simple, transparent, and fast.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: MapPin,
              title: "Discover Nearby Pros",
              desc: "Search by locality, city, or interactive map to find technicians closest to you.",
            },
            {
              icon: Star,
              title: "Compare Real Ratings",
              desc: "Read genuine citizen reviews and compare visiting charges before calling.",
            },
            {
              icon: ShieldCheck,
              title: "Admin-Verified Badges",
              desc: "Easily spot providers whose listings have been reviewed by platform admins.",
            },
            {
              icon: PhoneCall,
              title: "Connect Directly",
              desc: "Call or message service providers directly via phone or WhatsApp with zero middlemen.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-6">
                <div className="w-11 h-11 rounded-xl bg-primary/20 text-charcoal dark:text-primary flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-charcoal dark:text-white text-base">{item.title}</h3>
                <p className="text-sm text-muted dark:text-gray-400 mt-1.5 leading-relaxed">{item.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>
    </MotionPage>
  );
}
