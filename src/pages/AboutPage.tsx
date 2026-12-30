import { Link } from 'react-router-dom';
import { Award, Gem, HeartHandshake, ShieldCheck, ArrowRight } from 'lucide-react';
import { usePageMeta } from '../hooks/usePageMeta';

export function AboutPage() {
  usePageMeta({
    title: 'Our Heritage & Craftsmanship',
    description:
      'Discover the story of Samruddhi Family Showroom — decades of master karigar artistry, BIS 916 hallmark purity, and generational trust.',
  });

  return (
    <div className="bg-ivory">
      {/* Hero */}
      <section className="relative bg-obsidian text-ivory py-24 lg:py-32 overflow-hidden">
        <img
          src="/images/hero-collections.jpg"
          alt="Samruddhi Heritage"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-obsidian/70 via-obsidian/60 to-obsidian" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <img
            src="/images/samruddhi-logo.jpg"
            alt="Samruddhi Family Showroom Crest"
            className="w-20 h-20 rounded-full ring-2 ring-gold mx-auto mb-6"
          />
          <p className="text-[11px] uppercase tracking-[0.3em] text-gold mb-3">
            Our Story
          </p>
          <h1 className="font-serif text-4xl sm:text-6xl leading-tight mb-6">
            A Family Legacy Forged in Purity &amp; Grace
          </h1>
          <p className="text-sm sm:text-base text-ivory/80 max-w-2xl mx-auto leading-relaxed font-light">
            The name <em>Samruddhi</em> embodies prosperity, abundance, and auspicious beginnings. For generations, our family showroom has honoured India’s sacred jewellery traditions while embracing the refined restraint of contemporary global luxury.
          </p>
        </div>
      </section>

      {/* Craftsmanship Story */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        <div className="relative">
          <div className="aspect-[16/11] overflow-hidden border border-gold/40 bg-beige">
            <img
              src="/images/craftsmanship.jpg"
              alt="Master Karigar Hand-Setting Diamonds"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="hidden sm:block absolute -bottom-6 -right-6 bg-maroon-dark border border-gold/50 text-ivory px-7 py-5">
            <p className="font-serif text-4xl text-gold-light">100%</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-ivory/80">
              BIS 916 Hallmarked
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <p className="text-[11px] uppercase tracking-[0.28em] text-gold-dark">
            Atelier Artistry
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl text-obsidian leading-tight">
            Where Every Facet Tells a Story
          </h2>
          <p className="text-sm text-charcoal leading-relaxed">
            Every Samruddhi piece passes through the hands of master karigars trained in centuries-old techniques — from royal Rajasthani jadau and polki setting to intricate South Indian temple nakshi carving and precision European solitaire prongs.
          </p>
          <p className="text-sm text-taupe leading-relaxed">
            Before reaching your family, every ornament undergoes stringent purity verification, ultrasonic polishing, and independent HUID hallmarking — ensuring it shines just as brilliantly fifty years from today.
          </p>
          <Link
            to="/collections"
            className="inline-flex items-center gap-2 bg-obsidian hover:bg-maroon text-ivory px-8 py-3.5 text-xs uppercase tracking-[0.2em] transition-colors"
          >
            Explore Our Collections <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      {/* Pillars */}
      <section className="bg-beige/60 border-y border-sand py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Award, stat: 'BIS 916', label: 'Guaranteed Hallmarked Gold Purity' },
              { icon: Gem, stat: 'IGI', label: 'Certified Natural Solitaire Diamonds' },
              { icon: ShieldCheck, stat: '15-Day', label: 'Hassle-Free Returns & Insured Delivery' },
              { icon: HeartHandshake, stat: '100%', label: 'Transparent Weight Exchange Value' },
            ].map(({ icon: Icon, stat, label }) => (
              <div key={stat} className="bg-ivory border border-sand p-8 text-center">
                <Icon size={24} className="text-gold-dark mx-auto mb-4" />
                <p className="font-serif text-4xl text-obsidian mb-1">{stat}</p>
                <p className="text-xs text-taupe uppercase tracking-wider">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Showroom Invitation */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-20 text-center">
        <p className="text-[11px] uppercase tracking-[0.28em] text-gold-dark mb-3">
          Private Bridal Appointments
        </p>
        <h2 className="font-serif text-4xl sm:text-5xl text-obsidian mb-4">
          Visit Samruddhi Family Showroom
        </h2>
        <p className="text-sm text-taupe max-w-xl mx-auto mb-8 leading-relaxed">
          Experience our bridal vaults in person over warm hospitality, or book a personalised WhatsApp video viewing with our senior gemologists from anywhere in India.
        </p>
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 border border-obsidian hover:bg-obsidian hover:text-ivory px-9 py-3.5 text-xs uppercase tracking-[0.2em] transition-colors"
        >
          Book a Consultation <ArrowRight size={14} />
        </Link>
      </section>
    </div>
  );
}
