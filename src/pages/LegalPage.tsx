import React from "react";
import { Link, useLocation } from "react-router-dom";
import { PageHeading } from "../components/layout/PageHeading";

type LegalSection = { heading: string; paragraphs: string[] };

const pages: Record<string, { title: string; subtitle: string; sections: LegalSection[] }> = {
  "/privacy": {
    title: "Privacy Policy",
    subtitle: "How ARTS APPAREL handles customer information",
    sections: [
      { heading: "Information we collect", paragraphs: ["When you create an account or place an order, we may collect your name, email address, phone number, delivery address, order details and payment transaction reference. We use this information to provide store services and customer support."] },
      { heading: "How information is used", paragraphs: ["We use customer information to process and deliver orders, maintain account security, respond to enquiries, manage returns and improve the shopping experience. We do not ask customers to share passwords, one-time codes or full payment-card credentials with our team."] },
      { heading: "Photos and the AI fashion assistant", paragraphs: ["If you upload a photo to the AI fashion assistant, the image is sent to Cloudflare Workers AI so the assistant can provide clothing and styling suggestions. RTS APPAREL does not save the uploaded photo in its store database. The selected photo remains in the active chat page and may be sent again with follow-up questions until you remove it or leave the page. Only upload photos you have permission to share."] },
      { heading: "Storage and service providers", paragraphs: ["Account, order and store records are processed through our hosted database and infrastructure providers. We use service providers to operate the website, protect it and deliver requested features. Information may be retained for order, accounting, security and legal purposes."] },
      { heading: "Your choices and contact", paragraphs: ["You may contact us to request help with your account information or privacy questions. Some order records may need to be retained for legitimate business or legal requirements. Contact ARTS APPAREL at artsapparel@gmail.com or WhatsApp 03058165623."] },
    ],
  },
  "/terms": {
    title: "Terms & Conditions",
    subtitle: "Conditions for using the ARTS APPAREL online store",
    sections: [
      { heading: "Orders and availability", paragraphs: ["Submitting an order is a request to purchase. Orders are subject to product availability, stock validation, delivery details and confirmation by ARTS APPAREL. Product images are illustrative; colours may look slightly different on different screens."] },
      { heading: "Prices and payments", paragraphs: ["Prices are displayed in Pakistani Rupees (PKR). The final order total, including applicable delivery charges and discounts, is shown at checkout. Digital payment instructions and account details must be checked on the website at the time of purchase. Never send passwords, OTPs or card PINs to anyone."] },
      { heading: "Delivery", paragraphs: ["Delivery estimates are indicative and can vary by city, courier conditions, weather and other circumstances outside our control. Please provide a complete and reachable delivery address and phone number."] },
      { heading: "Accounts and acceptable use", paragraphs: ["You are responsible for keeping your account credentials private and for providing accurate order information. Do not misuse the website, attempt unauthorised access, submit fraudulent orders or interfere with store services."] },
      { heading: "Changes and contact", paragraphs: ["We may update these terms when store services or requirements change. The version published on this page applies from its displayed publication date. For questions, contact artsapparel@gmail.com or WhatsApp 03058165623."] },
    ],
  },
  "/returns": {
    title: "Return & Exchange Policy",
    subtitle: "Our current return and exchange requirements",
    sections: [
      { heading: "Return window and condition", paragraphs: ["Please contact ARTS APPAREL within 7 days of receiving your order if you need to request a return. Items must be unworn, unused and returned with their original tags attached. Keep the original packaging until your request is reviewed."] },
      { heading: "How to request help", paragraphs: ["Share your order number, registered phone number and a brief description of the issue with our support team before sending an item back. We will confirm the next steps and whether the request is eligible."] },
      { heading: "Size exchanges", paragraphs: ["Size exchanges depend on stock availability. An exchange is not confirmed until our team checks the requested size and confirms it with you."] },
      { heading: "Refunds and delivery costs", paragraphs: ["Refund method, return shipping arrangements and any applicable delivery costs will be confirmed by our team after reviewing the request. Do not assume a refund or exchange is approved until you receive confirmation."] },
      { heading: "Contact", paragraphs: ["For return or exchange assistance, contact WhatsApp 03058165623 or email artsapparel@gmail.com and include your order number."] },
    ],
  },
};

const LegalPage: React.FC = () => {
  const location = useLocation();
  const page = pages[location.pathname] || pages["/privacy"];
  return (
    <main className="max-w-4xl mx-auto px-4 md:px-8 py-12 space-y-8">
      <PageHeading title={page.title} subtitle={page.subtitle} breadcrumbs={[{ label: "Home", href: "/" }, { label: page.title }]} />
      <p className="text-xs text-[#777777]">Last updated: 17 December 2026</p>
      <div className="rounded-xl border border-[#E5E5E5] bg-white p-6 md:p-8 space-y-7">
        {page.sections.map((section) => (
          <section key={section.heading} className="space-y-2">
            <h2 className="text-lg font-semibold text-[#1A1A1A]">{section.heading}</h2>
            {section.paragraphs.map((paragraph) => <p key={paragraph} className="text-sm leading-7 text-[#555555]">{paragraph}</p>)}
          </section>
        ))}
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <Link to="/privacy" className="text-[#E63946] hover:underline">Privacy</Link>
        <Link to="/terms" className="text-[#E63946] hover:underline">Terms</Link>
        <Link to="/returns" className="text-[#E63946] hover:underline">Returns</Link>
      </div>
    </main>
  );
};

export default LegalPage;
