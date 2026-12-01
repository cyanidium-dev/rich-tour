import "server-only";

import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";

import { createTourPreviewReader, mapTourPreview } from "@/entities/tour/server";
import { TOUR_PREVIEW_COOKIE, verifyTourPreviewSession } from "@/features/tour-preview/server";
import { AdditionalInfo, TourDetails } from "@/widgets/tour-details";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function TourPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cookieStore = await cookies();
  if (!(await verifyTourPreviewSession(cookieStore.get(TOUR_PREVIEW_COOKIE)?.value, id))) {
    notFound();
  }

  const token = process.env.SANITY_API_TOKEN;
  if (!token) notFound();
  const reader = createTourPreviewReader(token);
  const [rawDeparture, isPublished] = await Promise.all([
    reader.getDeparture(id),
    reader.isPublished(id),
  ]);
  if (!rawDeparture) notFound();

  const departures = rawDeparture.basicId ? await reader.getDates(rawDeparture.basicId) : [];
  const preview = mapTourPreview(rawDeparture, departures);
  if (!preview) notFound();

  return (
    <TourDetails
      tour={preview.tour}
      preview
      showDraftBanner={!isPublished}
      previewDate={rawDeparture.dateRange?.startDate}
      previewMissing={preview.missing}
      isLogin={false}
      companyName={undefined}
      email={undefined}
      phone={undefined}
      additionalInfo={
        preview.tour.additionalInfo ? <AdditionalInfo text={preview.tour.additionalInfo} /> : null
      }
    />
  );
}
