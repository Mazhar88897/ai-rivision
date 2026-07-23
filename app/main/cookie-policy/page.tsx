import LegalPage from "@/components/LegalPage";

export default function CookiePolicyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Cookie Policy"
      updated="23 July 2026"
      intro="This policy describes how Grademark uses cookies and similar technologies when you visit or use the site."
      sections={[
        {
          title: "What cookies are",
          paragraphs: [
            "Cookies are small files stored on your device. They help the site remember preferences, keep you signed in, and understand how the product is used.",
          ],
        },
        {
          title: "How we use cookies",
          paragraphs: [
            "We use essential cookies for authentication and security, and optional analytics cookies to improve performance and features. We do not use cookies to sell your personal information.",
          ],
        },
        {
          title: "Your choices",
          paragraphs: [
            "You can control cookies through your browser settings. Blocking essential cookies may prevent sign-in or core features from working correctly.",
          ],
        },
        {
          title: "Updates",
          paragraphs: [
            "We may update this policy when our practices change. The “Last updated” date at the top reflects the latest version.",
          ],
        },
      ]}
    />
  );
}
