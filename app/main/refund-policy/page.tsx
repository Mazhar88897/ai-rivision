import LegalPage from "@/components/LegalPage";

export default function RefundPolicyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Refund Policy"
      updated="23 July 2026"
      intro="We want Examology to be useful. This policy explains when refunds may apply for eligible paid plans."
      sections={[
        {
          title: "14-day window",
          paragraphs: [
            "For eligible new subscriptions, you may request a refund within 14 days of purchase if the plan has not been substantially used beyond reasonable trial activity.",
          ],
        },
        {
          title: "How to request",
          paragraphs: [
            "Email support@examology.com with the account email and order details. We aim to respond within one working day and process approved refunds to the original payment method.",
          ],
        },
        {
          title: "Non-refundable cases",
          paragraphs: [
            "Refunds may be declined where the refund window has passed, the account shows extensive completed practice inconsistent with a trial, or the request relates to promotional or non-eligible plan types.",
          ],
        },
        {
          title: "Cancellations",
          paragraphs: [
            "You can cancel a recurring plan to stop future renewals. Cancellation does not automatically refund the current billing period unless it also qualifies under this policy.",
          ],
        },
      ]}
    />
  );
}
