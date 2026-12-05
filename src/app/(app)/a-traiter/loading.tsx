import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="flex h-full" aria-busy="true" aria-label="Chargement">
      <div className="w-[400px] shrink-0 space-y-3 border-r p-5">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-4 w-48" />
        <div className="flex gap-2 pt-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-7 w-16 rounded-full" />)}</div>
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex gap-3 pt-3">
            <Skeleton className="size-8 rounded-xl" />
            <div className="flex-1 space-y-2"><Skeleton className="h-3 w-24" /><Skeleton className="h-4 w-full" /><Skeleton className="h-3 w-3/4" /></div>
          </div>
        ))}
      </div>
      <div className="flex-1 space-y-4 p-8">
        <Skeleton className="h-7 w-2/3" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
    </div>
  );
}
