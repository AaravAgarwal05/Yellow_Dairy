import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Search } from "lucide-react";
import { categoriesApi } from "../services/endpoints";
import { Card, CategoryIcon, Input, Skeleton } from "../components/common/UI";

export function CategoriesPage() {
  const [filter, setFilter] = useState("");
  const { data: categories, isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: categoriesApi.list,
  });

  const filtered = categories?.filter(
    (c) =>
      c.name.toLowerCase().includes(filter.toLowerCase()) ||
      c.description.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-charcoal dark:text-white">
            Service Categories
          </h1>
          <p className="text-sm text-muted dark:text-gray-400 mt-1">
            Browse all local service categories available across India on Yellow Diary.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3 pointer-events-none" />
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter categories..."
            className="pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered?.map((cat) => (
            <Link key={cat.id} to={`/explore?category_id=${cat.id}`}>
              <Card className="p-6 h-full hover:border-primary hover:shadow-md transition-all flex flex-col justify-between gap-4 group">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/15 text-charcoal dark:text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-charcoal transition-colors">
                    <CategoryIcon name={cat.icon_name} className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-charcoal dark:text-white">
                      {cat.name}
                    </h2>
                    <p className="text-xs text-muted dark:text-gray-400 mt-1 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-white/10 text-xs">
                  <span className="font-semibold text-charcoal dark:text-gray-200">
                    {cat.provider_count} providers listed
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-charcoal dark:text-primary group-hover:translate-x-0.5 transition-transform">
                    Browse <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
