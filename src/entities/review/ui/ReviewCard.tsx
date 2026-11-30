import { formatDate } from "@/shared/lib";

import type { Review } from "../model/types";

interface ReviewCardProps {
  review: Review;
}
export default function ReviewCard({ review }: ReviewCardProps) {
  const { name, _createdAt, text } = review;
  const formattedDate = formatDate(_createdAt);
  return (
    <div className="min-h-full rounded-[12px] bg-white px-6 py-[30px] shadow-card">
      <div className="mb-5 flex items-center justify-between text-main">
        <p className="text-16semi">{name}</p>
        <p className="text-16reg">{formattedDate}</p>
      </div>
      <p className="line-clamp-5 text-[14px] font-light lg:leading-[150%]">{text}</p>
    </div>
  );
}
