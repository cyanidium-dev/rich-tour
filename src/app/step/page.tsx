import { getStepPage } from "@/entities/site-content/server";
import { Step } from "@/widgets/step-guide";

export default async function StepPage() {
  return <Step content={await getStepPage()} />;
}
