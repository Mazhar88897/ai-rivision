import LegalPage from "@/components/LegalPage";

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy Policy"
      updated="23 July 2026"
      intro="This policy explains how Examology Ltd collects, uses, and protects your personal information when you use Examology."
      sections={[
        {
          title: "Information we collect",
          paragraphs: [
            "We may collect account details (such as name and email), study activity (answers, scores, and progress), and technical data (device, browser, and approximate location) needed to run and improve the service.",
          ],
        },
        {
          title: "How we use your information",
          paragraphs: [
            "We use your data to provide AI marking and results history, keep your account secure, communicate about your plan, and improve product quality. We do not sell your personal data.",
          ],
        },
        {
          title: "Sharing",
          paragraphs: [
            "We may share data with trusted processors who help us host, authenticate, or analyse the service — only as needed to operate Examology. We may also disclose information if required by law.",
          ],
        },
        {
          title: "Retention & your rights",
          paragraphs: [
            "We keep data only as long as needed for the purposes above or as required by law. Depending on where you live, you may have rights to access, correct, delete, or export your data. Contact support@examology.com to make a request.",
          ],
        },
      ]}
    />
  );
}
