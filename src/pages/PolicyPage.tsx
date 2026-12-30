import { usePageMeta } from '../hooks/usePageMeta';

type PolicyType = 'privacy' | 'terms' | 'shipping' | 'return';

const CONTENT: Record<
  PolicyType,
  { title: string; updated: string; sections: Array<{ heading: string; body: string }> }
> = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: 'Information We Collect',
        body: 'We collect only the personal details required to fulfil your jewellery orders, arrange insured delivery, and provide concierge assistance — including your name, email address, mobile number, and shipping address.',
      },
      {
        heading: 'Payment Security',
        body: 'Online payments are processed through PCI-DSS compliant Razorpay servers. Samruddhi Family Showroom never stores your card numbers, CVV, UPI PINs, or banking passwords.',
      },
      {
        heading: 'Data Protection & Control',
        body: 'Your account records are protected using encrypted database authentication and strict Row Level Security policies. We never sell or rent customer data to third parties.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    updated: 'December 2026',
    sections: [
      {
        heading: 'Pricing & Hallmarking',
        body: 'All prices displayed on the website are inclusive of applicable 3% GST. Every gold piece is BIS 916 hallmarked and diamond jewellery carries independent IGI certification. Minor variations in handmade weight (±3%) may occur.',
      },
      {
        heading: 'Order Acceptance',
        body: 'Orders are confirmed upon inventory verification. In the rare event a bespoke or one-of-a-kind showroom piece becomes unavailable, our concierge will notify you immediately for an alternative or full refund.',
      },
      {
        heading: 'Intellectual Property',
        body: 'All product photography, brand emblems, editorial copy, and jewellery designs remain the exclusive property of Samruddhi Family Showroom.',
      },
    ],
  },
  shipping: {
    title: 'Shipping Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: '100% Insured Vault Delivery',
        body: 'Every shipment travels inside tamper-evident luxury security boxes insured for its full invoice value until signed for by you at your doorstep. We recommend recording a brief unboxing video upon receipt.',
      },
      {
        heading: 'Shipping Charges & Timelines',
        body: 'Enjoy complimentary insured delivery on orders above ₹25,000. Standard orders below this threshold carry a flat insured transit fee of ₹499. Metro cities receive orders in 3–4 business days; other Indian PIN codes in 5–7 business days.',
      },
      {
        heading: 'Order Tracking',
        body: 'Once dispatched, your courier name and AWB tracking ID are immediately updated inside your Account and on our public Track Order page.',
      },
    ],
  },
  return: {
    title: 'Return, Exchange & Refund Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: '15-Day Hassle-Free Return',
        body: 'Unworn jewellery in original condition with intact security tags, velvet box, and hallmark/IGI certificates is eligible for return or exchange within 15 days of delivery.',
      },
      {
        heading: '100% Lifetime Gold Exchange',
        body: 'Bring your Samruddhi gold jewellery back anytime for a transparent lifetime exchange calculated at prevailing gold market value for verified net gold weight.',
      },
      {
        heading: 'Refund Processing',
        body: 'After quality inspection at our showroom laboratory, approved refunds are credited back to the original payment method (or NEFT bank transfer for COD orders) within 5–7 business days.',
      },
    ],
  },
};

export function PolicyPage({ type }: { type: PolicyType }) {
  const data = CONTENT[type];
  usePageMeta({ title: data.title });

  return (
    <div className="bg-ivory py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white border border-sand p-8 sm:p-12 space-y-8">
        <div className="pb-6 border-b border-sand">
          <p className="text-[11px] uppercase tracking-[0.28em] text-gold-dark mb-2">
            Samruddhi Policies
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-obsidian mb-2">
            {data.title}
          </h1>
          <p className="text-xs text-taupe">Last updated: {data.updated}</p>
        </div>

        <div className="space-y-6">
          {data.sections.map((sec) => (
            <section key={sec.heading} className="space-y-2">
              <h2 className="font-serif text-2xl text-obsidian">{sec.heading}</h2>
              <p className="text-sm text-charcoal leading-relaxed">{sec.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
