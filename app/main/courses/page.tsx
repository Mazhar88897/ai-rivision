import CoursesHero from "@/components/CoursesHero";
import PopularCourses from "@/components/PopularCourses";
import FeaturesOffer from "@/components/FeaturesOffer";
import HowItWorks from "@/components/HowItWorks";

export default function CoursesPage() {
  return (
    <main className="min-h-screen bg-[#F2F0E4]">
      <CoursesHero />
      <PopularCourses />
      <FeaturesOffer />
      <HowItWorks />
    </main>
  );
}

