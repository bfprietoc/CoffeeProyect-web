import Image from "next/image";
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
          <Image
            src="/brand/mark.png"
            alt=""
            width={18}
            height={21}
            className="mr-2 inline-block align-[-4px] [filter:invert(1)_brightness(1.7)]"
          />
          Beardtisan
        </Link>
        <div className="border-[2.5px] border-foreground bg-card p-6 shadow-hard">{children}</div>
      </div>
    </div>
  );
}
