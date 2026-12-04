import React from "react";

export function BrandLogo({
  variant = "dark",
  showTagline = false,
}: {
  variant?: "dark" | "light";
  showTagline?: boolean;
}) {
  const titleColor = variant === "light" ? "text-[#FAF8F1]" : "text-[#102D25]";
  const taglineColor = variant === "light" ? "text-[#C5A46D]" : "text-[#173F32]/75";

  return (
    <span className="inline-flex items-center gap-3 select-none">
      <svg
        width="34"
        height="34"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle
          cx="20"
          cy="20"
          r="18.5"
          stroke={variant === "light" ? "#C5A46D" : "#173F32"}
          strokeWidth="1.25"
        />
        <path
          d="M20 7C17.2 11.4 17.2 17.6 20 22C22.8 17.6 22.8 11.4 20 7Z"
          fill="#C5A46D"
        />
        <path
          d="M14.2 14.5C12.2 18.8 14.2 24.1 18.5 26.8C18.6 21.8 16.9 17.5 14.2 14.5Z"
          fill={variant === "light" ? "#FAF8F1" : "#173F32"}
        />
        <path
          d="M25.8 14.5C27.8 18.8 25.8 24.1 21.5 26.8C21.4 21.8 23.1 17.5 25.8 14.5Z"
          fill={variant === "light" ? "#FAF8F1" : "#173F32"}
        />
        <path
          d="M20 22V32"
          stroke="#C5A46D"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span className={`font-serif text-xl sm:text-2xl font-semibold tracking-tight ${titleColor}`}>
          Pishori Prestige
        </span>
        {showTagline && (
          <span className={`text-[10px] uppercase tracking-[0.22em] font-medium mt-1 ${taglineColor}`}>
            Pure by Nature
          </span>
        )}
      </span>
    </span>
  );
}
