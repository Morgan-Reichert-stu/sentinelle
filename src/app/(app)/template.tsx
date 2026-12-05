/**
 * Re-monté à chaque navigation : la page arrive en fondu.
 * Opacité seulement (pas de transform), pour ne pas casser les barres en position fixe.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in h-full">{children}</div>;
}
