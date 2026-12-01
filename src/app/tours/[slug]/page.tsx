import { notFound } from "next/navigation";

import { getAuthAgentProfile } from "@/entities/session/server";
import { getTourPage, mapTourPage } from "@/entities/tour/server";
import { AdditionalInfo, TourDetails } from "@/widgets/tour-details";

interface TourPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ departure?: string }>;
}

export default async function TourPage({ params, searchParams }: TourPageProps) {
  const [{ slug }, { departure: departureId }] = await Promise.all([params, searchParams]);

  const [rawTour, user] = await Promise.all([
    getTourPage(slug, departureId),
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
