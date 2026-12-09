import Link from "next/link";

/** Chrome mínimo para /login y /register: tarjeta centrada, sin nav. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mx-auto mb-6 block w-fit border-[2.5px] border-foreground bg-primary px-3 py-1.5 font-display text-sm tracking-wide text-primary-foreground uppercase shadow-hard-sm"
        >
          ☕ CoffeeProyect
        </Link>
        <div className="border-[2.5px] border-foreground bg-card p-6 shadow-hard">{children}</div>
      </div>
    </div>
  );
}
