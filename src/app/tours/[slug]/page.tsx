import { notFound } from "next/navigation";

import { sanityClient as client, SANITY_CACHE_TAGS, sanityFetchOptions } from "@/shared/api/server";
import type { RawTourPage } from "@/entities/tour/server";
import { mapTourPage, tourPageQuery } from "@/entities/tour/server";
import { TourDetails } from "@/widgets/tour-details";
import { getAuthAgentProfile } from "@/lib/sanity/users/getAuthUserProfile";

import AdditionalInfo from "./_components/AdditionalInfo";

interface TourPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ departure?: string }>;
}

export default async function TourPage({ params, searchParams }: TourPageProps) {
  const [{ slug }, { departure: departureId }] = await Promise.all([params, searchParams]);

  const [rawTour, user] = await Promise.all([
    client.fetch<RawTourPage | null>(
      tourPageQuery,
      { slug, departureId: departureId || null },
      sanityFetchOptions(300, [SANITY_CACHE_TAGS.tours]),
    ),
    getAuthAgentProfile(),
  ]);

  if (!rawTour) notFound();

  const tour = mapTourPage(rawTour);
  if (!tour) notFound();

  const userData = {
    companyName: user?.companyName,
    email: user?.email,
    phone: user?.phone,
  };

  return (
    <TourDetails
      {...userData}
      tour={tour}
      isLogin={Boolean(user)}
      additionalInfo={tour.additionalInfo ? <AdditionalInfo text={tour.additionalInfo} /> : null}
    />
  );
}
