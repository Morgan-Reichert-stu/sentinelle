/**
 * Mini-capture : montre une zone d'une vraie capture de l'app (coordonnées en px CSS d'un écran 1600×1000),
 * cadrée au format 16:10 autour de la zone.
 */
const W = 1600, H = 1000, RATIO = W / H;

export function Crop({ src, box, alt, className = "" }: { src: string; box: { x: number; y: number; w: number; h: number }; alt: string; className?: string }) {
  let w = Math.max(box.w * 1.25, box.h * 1.25 * RATIO);
  w = Math.min(W, w);
  const h = w / RATIO;
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  const left = Math.min(Math.max(cx - w / 2, 0), W - w);
  const top = Math.min(Math.max(cy - h / 2, 0), H - h);
  const size = (W / w) * 100;
  const px = W - w > 0 ? (left / (W - w)) * 100 : 0;
  const py = H - h > 0 ? (top / (H - h)) * 100 : 0;
  return (
    <div
      role="img"
      aria-label={alt}
      className={`aspect-[16/10] w-full rounded-lg border border-slate-200 bg-white bg-no-repeat ${className}`}
      style={{ backgroundImage: `url(${src})`, backgroundSize: `${size}% auto`, backgroundPosition: `${px}% ${py}%` }}
    />
  );
}
