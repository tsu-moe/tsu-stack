import { SiteLayout } from "@/widgets/site-layout";

import { useBlurFadeViewport } from "@/pages/home/hooks/use-blur-fade-viewport.hook";

import { FaqSection } from "./faq-section";
import { HeroSection } from "./hero-section";
import { SetupSection } from "./setup-section";
import { StackLogosSection } from "./stack-logos-section";
import { StartSection } from "./start-section";
import { TestimonialsSection } from "./testimonials-section";

export function HomePage() {
  const pageRef = useBlurFadeViewport();

  return (
    <SiteLayout>
      <div ref={pageRef} className="flex flex-col gap-38 pb-38 sm:gap-52 sm:pb-44">
        <div>
          <HeroSection />
          <StackLogosSection />
        </div>
        <SetupSection />
        <TestimonialsSection />
        <FaqSection />
        <StartSection />
      </div>
    </SiteLayout>
  );
}
