import Link from "next/link";

interface GameCardProps {
  title: string;
  description: string;
  emoji: string;
  href: string;
  badge?: string;
  highlight?: boolean;
}

export default function GameCard({
  title,
  description,
  emoji,
  href,
  badge,
  highlight = false,
}: GameCardProps) {
  return (
    <Link
      href={href}
      className={`
        group relative flex flex-col gap-3 rounded-2xl p-5 transition-all
        hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0
        ${highlight
          ? "bg-[#0f2d6b] text-white"
          : "bg-white text-gray-800 border border-gray-100 hover:border-[#4f86f7]"
        }
      `}
    >
      {badge && (
        <span className="absolute top-3 right-3 text-xs font-bold bg-[#c8f135] text-[#0f2d6b] px-2 py-0.5 rounded-full">
          {badge}
        </span>
      )}
      <span className="text-3xl">{emoji}</span>
      <div>
        <h2 className={`font-bold text-lg leading-tight ${highlight ? "text-white" : "text-gray-900"}`}>
          {title}
        </h2>
        <p className={`text-sm mt-1 ${highlight ? "text-white/70" : "text-gray-500"}`}>
          {description}
        </p>
      </div>
      <span className={`text-xs font-semibold mt-auto ${highlight ? "text-[#c8f135]" : "text-[#1a56db]"} group-hover:underline`}>
        Jugar →
      </span>
    </Link>
  );
}
