import { useState } from 'react';
import { Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { toast } from 'sonner';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { submitContactMessage } from '../services/api';
import { usePageMeta } from '../hooks/usePageMeta';

export function ContactPage() {
  usePageMeta({
    title: 'Contact & Showroom',
    description:
      'Connect with Samruddhi Family Showroom for bridal consultations, custom orders, or customer support.',
  });

  const { settings } = useStoreSettings();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Bridal Consultation');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    const { error } = await submitContactMessage({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      subject,
      message: message.trim(),
    });
    setSending(false);
    if (error) {
      toast.error(error);
    } else {
      toast.success('Message received! Our concierge team will reach out shortly.');
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    }
  };

  const cleanWa = (settings.whatsapp_number || '919820145678').replace(/\D/g, '');

  return (
    <div className="bg-ivory">
      <section className="bg-beige/70 border-b border-sand py-16 px-4 text-center">
        <p className="text-[11px] uppercase tracking-[0.28em] text-gold-dark mb-2">
          Personal Concierge
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-obsidian mb-3">Contact Us</h1>
        <p className="text-sm text-taupe max-w-xl mx-auto">
          We welcome private bridal appointments, bespoke design requests, and inquiries regarding online orders.
        </p>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Info */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-sand p-7 space-y-6">
            <h2 className="font-serif text-3xl text-obsidian">Showroom Details</h2>

            <div className="space-y-4 text-sm">
              <div className="flex gap-4">
                <MapPin size={18} className="text-gold-dark shrink-0 mt-1" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-taupe">Address</p>
                  <p className="text-obsidian font-medium">
                    {settings.address}, {settings.city}, {settings.state} – {settings.pincode}
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <Phone size={18} className="text-gold-dark shrink-0 mt-1" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-taupe">Telephone</p>
                  <a href={`tel:${settings.phone}`} className="text-obsidian font-medium hover:text-maroon">
                    {settings.phone}
                  </a>
                </div>
              </div>
              <div className="flex gap-4">
                <Mail size={18} className="text-gold-dark shrink-0 mt-1" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-taupe">Email</p>
                  <a href={`mailto:${settings.email}`} className="text-obsidian font-medium hover:text-maroon break-all">
                    {settings.email}
                  </a>
                </div>
              </div>
              <div className="flex gap-4">
                <Clock size={18} className="text-gold-dark shrink-0 mt-1" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-taupe">Business Hours</p>
                  <p className="text-obsidian font-medium">{settings.business_hours}</p>
                </div>
              </div>
            </div>

            <a
              href={`https://wa.me/${cleanWa}?text=${encodeURIComponent('Hello Samruddhi Family Showroom, I would like to book a consultation.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-[#128C4B] hover:bg-[#0e743e] text-white py-3.5 text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle size={16} /> Chat on WhatsApp
            </a>
          </div>
        </div>

        {/* Form */}
        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="bg-white border border-sand p-7 sm:p-10 space-y-5">
            <h2 className="font-serif text-3xl text-obsidian mb-2">Write to Our Concierge</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-charcoal mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-charcoal mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-charcoal mb-1.5">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-charcoal mb-1.5">
                  Inquiry Topic
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full border border-sand px-4 py-3 text-sm bg-white focus:border-gold focus:outline-none"
                >
                  <option>Bridal Consultation</option>
                  <option>Order Support</option>
                  <option>Custom Jewellery Design</option>
                  <option>Exchange &amp; Repair</option>
                  <option>General Inquiry</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-charcoal mb-1.5">
                Message *
              </label>
              <textarea
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us how we can assist you..."
                className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={sending}
              className="bg-obsidian hover:bg-maroon text-ivory px-9 py-3.5 text-xs uppercase tracking-[0.22em] font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-60"
            >
              <Send size={14} /> {sending ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </section>

      {/* Google Maps */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="border border-gold/40 bg-beige h-[380px] overflow-hidden">
          <iframe
            title="Samruddhi Family Showroom Location"
            src={settings.maps_embed_url}
            className="w-full h-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </div>
  );
}
