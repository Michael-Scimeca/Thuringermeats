"use client";

import Image from "next/image";
import { getCategorySvgIcon } from "@/lib/category-icons";

export function CategoryIconMedallion({
  categoryId,
  fallbackPhoto,
  active = false,
  compact = false,
}: {
  categoryId: string;
  fallbackPhoto: string;
  active?: boolean;
  compact?: boolean;
}) {
  const svgUrl = getCategorySvgIcon(categoryId);

  if (!svgUrl) {
    return (
      <span className="tm-cat-medallion" data-active={active || undefined} data-compact={compact || undefined}>
        <Image src={fallbackPhoto} alt="" width={64} height={64} className="tm-cat-medallion-fallback" />
      </span>
    );
  }

  return (
    <span
      className="tm-cat-medallion"
      data-active={active || undefined}
      data-compact={compact || undefined}
      aria-hidden="true"
    >
      <span
        className="tm-cat-medallion-svg"
        style={{
          maskImage: `url("${svgUrl}")`,
          WebkitMaskImage: `url("${svgUrl}")`,
        }}
      />
    </span>
  );
}

