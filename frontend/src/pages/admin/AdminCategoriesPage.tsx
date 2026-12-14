import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Tags } from "lucide-react";
import { adminApi, categoriesApi } from "../../services/endpoints";
import { getApiErrorMessage } from "../../services/api";
import { Button, Card, CategoryIcon, Input, Skeleton } from "../../components/common/UI";

export function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [iconName, setIconName] = useState("Wrench");

  const { data: categories, isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: categoriesApi.list,
  });

  const createMutation = useMutation({
    mutationFn: adminApi.createCategory,
    onSuccess: () => {
      toast.success("Category created!");
      setName("");
      setSlug("");
      setDescription("");
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to create category.")),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) {
      toast.error("Name and slug are required.");
      return;
    }
    createMutation.mutate({
      name: name.trim(),
      slug: slug.trim().toLowerCase(),
      description: description.trim(),
      icon_name: iconName,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal dark:text-white">
          Manage Categories
        </h1>
        <p className="text-sm text-muted dark:text-gray-400 mt-0.5">
          View and add service categories across Yellow Diary.
        </p>
      </div>

      <Card className="p-5">
        <h2 className="text-base font-bold text-charcoal dark:text-white mb-3 flex items-center gap-2">
          <Plus className="w-4 h-4 text-primary" />
          Add Service Category
        </h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <Input
            placeholder="Name (e.g. Solar Repair)"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
            }}
          />
          <Input
            placeholder="Slug (e.g. solar-repair)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
          />
          <Input
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex gap-2">
            <select
              value={iconName}
              onChange={(e) => setIconName(e.target.value)}
              className="h-10 px-2 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#141518] text-xs"
            >
              <option value="Wrench">Wrench</option>
              <option value="Zap">Zap</option>
              <option value="Droplets">Droplets</option>
              <option value="Hammer">Hammer</option>
              <option value="Wind">Wind</option>
              <option value="Paintbrush">Paintbrush</option>
              <option value="Sparkles">Sparkles</option>
              <option value="Car">Car</option>
              <option value="Filter">Filter</option>
              <option value="Bug">Bug</option>
            </select>
            <Button type="submit" variant="primary" disabled={createMutation.isPending}>
              Add
            </Button>
          </div>
        </form>
      </Card>

      {isLoading ? (
        <Skeleton className="h-48" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {categories?.map((cat) => (
            <Card key={cat.id} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/15 text-charcoal dark:text-primary flex items-center justify-center">
                  <CategoryIcon name={cat.icon_name} className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-charcoal dark:text-white">{cat.name}</h3>
                  <p className="text-xs text-muted dark:text-gray-400">
                    /{cat.slug} • {cat.provider_count} providers
                  </p>
                </div>
              </div>
              <Tags className="w-4 h-4 text-muted" />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
