import { Skeleton } from "@/components/ui/skeleton";

/** Squelette affiché pendant le chargement d'une page de la console. */
export default function Loading() {
  return (
    <div className="space-y-6 p-6" aria-busy="true" aria-label="Chargement">
      <Skeleton className="h-40 w-full rounded-[28px]" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-5">
        <Skeleton className="h-72 rounded-2xl xl:col-span-3" />
        <Skeleton className="h-72 rounded-2xl xl:col-span-2" />
      </div>
    </div>
  );
}
