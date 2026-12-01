import Image from "next/image";

import type { Document } from "../model/types";

interface DocumentCardProps {
  document: Document;
}

export default function DocumentCard({ document }: DocumentCardProps) {
  const { image } = document;

  return (
    <a href={image?.url || ""} target="_blank" rel="noopener noreferrer nofollow">
      <div className="relative h-[377px] w-[265px]">
        <Image
          src={image?.url}
          alt={image?.alt}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="h-auto w-full object-contain object-top"
        />
      </div>
    </a>
  );
}
