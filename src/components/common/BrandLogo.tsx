import React from "react";

interface BrandLogoProps {
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
  variant?: "light" | "dark";
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ showTagline = false, size = "md", variant = "dark", className = "" }) => {
  const textSize = size === "sm" ? "text-lg sm:text-xl" : size === "lg" ? "text-3xl sm:text-5xl" : "text-2xl sm:text-3xl";
  const primary = variant === "dark" ? "text-white" : "text-[#1A1A1A]";
  return (
    <span className={"inline-flex min-w-0 flex-col items-start leading-none " + className}>
      <span className={"font-serif-display font-black tracking-tight whitespace-nowrap " + textSize + " " + primary}>
        ARTS <span className="text-[#E63946]">APPAREL</span>
      </span>
      {showTagline && <span className={"mt-2 text-[9px] font-semibold uppercase tracking-[0.22em] " + (variant === "dark" ? "text-[#CCCCCC]" : "text-[#666666]")}>Premium Men's Fashion</span>}
    </span>
  );
};

export default BrandLogo;
