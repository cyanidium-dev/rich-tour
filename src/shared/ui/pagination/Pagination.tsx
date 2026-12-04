"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import { cn } from "@/shared/lib";

import AnimatedWrapper from "../animation/AnimatedWrapper";
import { fadeInAnimation } from "../animation/animationVariants";
import ArrowInCircleIcon from "../icons/ArrowInCircleIcon";

type PaginationProps<T> = {
  items: T[];
  renderItems: (items: T[]) => ReactNode;
  scrollTargetId: string;
  useItemsPerPage: () => number;
  maxVisiblePages?: number;
  className?: string;
};

export default function Pagination<T>({
  items,
  renderItems,
  scrollTargetId,
  useItemsPerPage,
  maxVisiblePages = 4,
  className = "",
}: PaginationProps<T>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const pageFromQuery = Number(searchParams.get("page")) || 1;
  const [currentPage, setCurrentPage] = useState(pageFromQuery);

  const itemsPerPage = useItemsPerPage();
  const [hasMeasuredPageSize, setHasMeasuredPageSize] = useState(false);
  const totalPages = Math.max(1, Math.ceil(items.length / itemsPerPage));

  useEffect(() => {
    setHasMeasuredPageSize(true);
  }, []);

  useEffect(() => {
    const nextPage = Number(searchParams.get("page")) || 1;
    setCurrentPage(nextPage);
  }, [searchParams]);

  useEffect(() => {
    if (hasMeasuredPageSize && currentPage > totalPages) {
      const params = new URLSearchParams(searchParams.toString());
      params.set("page", totalPages.toString());
      setCurrentPage(totalPages);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }
  }, [currentPage, hasMeasuredPageSize, totalPages, pathname, router, searchParams]);

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const currentItems = items.slice(
    (safeCurrentPage - 1) * itemsPerPage,
    safeCurrentPage * itemsPerPage,
  );

  const generatePageNumbers = () => {
    const pageNumbers: number[] = [];
    const halfVisible = Math.floor(maxVisiblePages / 2);

    let startPage = Math.max(1, safeCurrentPage - halfVisible);
    let endPage = startPage + maxVisiblePages - 1;

    if (endPage > totalPages) {
      endPage = totalPages;
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(i);
    }

    return pageNumbers;
  };

  const pageNumbers = generatePageNumbers();

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages) return;

    setCurrentPage(page);

    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    router.push(`${pathname}?${params.toString()}`, { scroll: false });

    const targetElement = document.getElementById(scrollTargetId);
    if (targetElement) {
      const yOffset = -120;
      const yPosition = targetElement.getBoundingClientRect().top + window.pageYOffset + yOffset;

      window.scrollTo({
        top: yPosition,
      });
    }
  };

  return (
    <>
      <div key={safeCurrentPage} className={className}>
        {renderItems(currentItems)}
      </div>

      {items.length > itemsPerPage && (
        <AnimatedWrapper
          animation={fadeInAnimation({ y: 30 })}
          className="mx-auto mt-9 flex items-center justify-center gap-[33px]"
        >
          <button
            aria-label="left"
            className={cn(
              "flex size-[42px] cursor-pointer items-center justify-center rounded-[7.6px] p-[10.5] shadow-pagination transition duration-300 ease-in-out enabled:hover:brightness-125 enabled:focus-visible:brightness-125 enabled:active:scale-95",
              safeCurrentPage === 1 ? "bg-white text-black" : "bg-main text-white",
            )}
            onClick={() => handlePageChange(safeCurrentPage - 1)}
            disabled={safeCurrentPage === 1}
          >
            <ArrowInCircleIcon className="size-[21px] rotate-180" />
          </button>

          <div>
            {pageNumbers.map((page) => (
              <button
                key={page}
                aria-label={page.toString()}
                className={cn(
                  "cursor-pointer px-[8px] py-2 text-16med transition duration-300 ease-in-out",
                  page === safeCurrentPage ? "text-main" : "xl:hover:text-main",
                )}
                onClick={() => handlePageChange(page)}
              >
                {page}
              </button>
            ))}
          </div>

          <button
            aria-label="right"
            className={cn(
              "flex size-[42px] cursor-pointer items-center justify-center rounded-[7.6px] p-[10.5px] shadow-pagination transition duration-300 ease-in-out enabled:hover:brightness-125 enabled:focus-visible:brightness-125 enabled:active:scale-95",
              safeCurrentPage === totalPages ? "bg-white text-black" : "bg-main text-white",
            )}
            onClick={() => handlePageChange(safeCurrentPage + 1)}
            disabled={safeCurrentPage === totalPages}
          >
            <ArrowInCircleIcon className="size-[21px]" />
          </button>
        </AnimatedWrapper>
      )}
    </>
  );
}
