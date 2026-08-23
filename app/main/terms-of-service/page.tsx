import LegalPage from "@/components/LegalPage";

export default function TermsOfServicePage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms of Service"
      updated="23 July 2026"
      intro="These terms govern your use of Examology. By creating an account or using the product, you agree to them."
      sections={[
        {
          title: "The service",
          paragraphs: [
            "Examology provides practice quizzes and AI-assisted marking for exam preparation. Content is for practice only and is not an official exam paper or awarding-body assessment.",
          ],
        },
        {
          title: "Accounts",
          paragraphs: [
            "You are responsible for keeping your login details secure and for activity under your account. You must provide accurate information and be eligible to use the service in your region.",
          ],
        },
        {
          title: "Acceptable use",
          paragraphs: [
            "Do not misuse the platform, attempt to disrupt it, scrape content at scale, share answers in ways that undermine fair use, or use the service for anything unlawful.",
          ],
        },
        {
          title: "Plans & changes",
          paragraphs: [
            "Paid plans are billed according to the option you choose at checkout. We may update features or these terms; material changes will be communicated where required. Continued use after updates means you accept the revised terms.",
          ],
        },
      ]}
    />
  );
}
