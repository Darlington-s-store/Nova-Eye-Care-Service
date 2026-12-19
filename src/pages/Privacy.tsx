import { Layout } from "@/components/Layout";
import { CLINIC } from "@/lib/clinic";

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "1. Who we are",
    body: [
      `${CLINIC.name} ("NOVA Eye Care", "we", "us") operates this website and provides optometry and eye-care services from ${CLINIC.address}.`,
      `You can reach us at ${CLINIC.phones.join(" or ")} or ${CLINIC.email}.`,
    ],
  },
  {
    title: "2. Information we collect",
    body: [
      "Account details you provide such as your full name, phone number and email address.",
      "Health and clinical information you voluntarily submit for screening, medical history or appointment records (for example ocular history, current medications and allergies).",
      "Appointment and contact details submitted through our booking and contact forms.",
      "Technical data such as device type, browser and approximate location, used to keep the website secure and working correctly.",
    ],
  },
  {
    title: "3. How we use your information",
    body: [
      "To create and manage your account and verify your identity (including one-time passcodes by SMS).",
      "To schedule, confirm and provide eye-care services and to maintain your clinical records.",
      "To respond to enquiries and to send service-related notices.",
      "To protect the website against fraud, abuse and unauthorised access.",
    ],
  },
  {
    title: "4. AI consultations and automated tools",
    body: [
      "Our website may offer an automated assistant to help answer general questions. Conversations with it are used to generate a response and improve the service.",
      "The assistant does not replace a qualified optometrist. Do not enter urgent or sensitive clinical details into it — contact the clinic directly for medical advice.",
    ],
  },
  {
    title: "5. Sharing your information",
    body: [
      "We do not sell your personal information.",
      "We share information only with service providers that help us operate the website and clinic (for example hosting and SMS delivery), and only as needed to provide the service, or where required by law.",
    ],
  },
  {
    title: "6. How we protect your information",
    body: [
      "Sessions are carried by secure, HttpOnly cookies and access to clinical records is restricted to authorised staff.",
      "We apply security headers, encrypted connections and access controls to protect your data. No method of transmission or storage is completely secure, so we cannot guarantee absolute security.",
    ],
  },
  {
    title: "7. How long we keep your information",
    body: [
      "We keep your account and clinical records for as long as needed to provide care and to meet legal, regulatory and professional record-keeping requirements, after which they are deleted or anonymised.",
    ],
  },
  {
    title: "8. Your choices and rights",
    body: [
      "You can request access to, correction of, or deletion of your personal information, subject to any legal retention requirements.",
      `To make a request, contact us at ${CLINIC.email} or ${CLINIC.phones[0]}.`,
    ],
  },
  {
    title: "9. Cookies",
    body: [
      "We use essential cookies to keep you signed in and to protect forms against cross-site request forgery. We do not use them to sell your data.",
    ],
  },
  {
    title: "10. Changes to this policy",
    body: [
      "We may update this policy from time to time. The latest version is always published on this page.",
    ],
  },
];

const Privacy = () => (
  <Layout>
    <section className="relative overflow-hidden text-primary-foreground">
      <div className="absolute inset-0 bg-hero-gradient" aria-hidden />
      <div className="container relative py-16 md:py-20">
        <div className="max-w-3xl">
          <span className="inline-block px-3 py-1 text-xs font-semibold rounded-full bg-white/15 backdrop-blur mb-4">
            Your privacy
          </span>
          <h1 className="text-3xl md:text-4xl font-bold leading-tight mb-3">Privacy Policy</h1>
          <p className="text-base md:text-lg opacity-95">
            How NOVA Eye Care Services collects, uses and protects your personal and health information.
          </p>
          <p className="mt-3 text-sm opacity-80">Last updated: 20 December 2026</p>
        </div>
      </div>
    </section>

    <section className="container py-14">
      <div className="max-w-3xl space-y-8">
        {SECTIONS.map((s) => (
          <div key={s.title}>
            <h2 className="text-xl font-bold mb-3 text-slate-900">{s.title}</h2>
            <div className="space-y-3">
              {s.body.map((p) => (
                <p key={p} className="text-muted-foreground leading-relaxed">{p}</p>
              ))}
            </div>
          </div>
        ))}

        <div className="rounded-xl border border-border/70 bg-muted/30 p-6">
          <h2 className="text-lg font-bold mb-2 text-slate-900">Contact us</h2>
          <p className="text-muted-foreground leading-relaxed">
            {CLINIC.name} — {CLINIC.address}
          </p>
          <p className="text-muted-foreground leading-relaxed">
            Phone: {CLINIC.phones.join(", ")} · Email: {CLINIC.email}
          </p>
        </div>
      </div>
    </section>
  </Layout>
);

export default Privacy;
