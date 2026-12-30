import { X, Ruler } from 'lucide-react';

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
}

const RING_SIZES = [
  { size: '8', diameter: '15.3 mm', circumference: '48.0 mm' },
  { size: '10', diameter: '15.9 mm', circumference: '50.0 mm' },
  { size: '12', diameter: '16.5 mm', circumference: '51.9 mm' },
  { size: '14', diameter: '17.2 mm', circumference: '54.0 mm' },
  { size: '16', diameter: '17.8 mm', circumference: '55.9 mm' },
  { size: '18', diameter: '18.5 mm', circumference: '58.1 mm' },
];

const BANGLE_SIZES = [
  { size: '2.2', diameter: '54.0 mm', label: 'Extra Small' },
  { size: '2.4', diameter: '57.2 mm', label: 'Small' },
  { size: '2.6', diameter: '60.3 mm', label: 'Medium (Most Popular)' },
  { size: '2.8', diameter: '63.5 mm', label: 'Large' },
];

export function SizeGuideModal({ open, onClose }: SizeGuideModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian/60 backdrop-blur-xs">
      <div className="bg-ivory w-full max-w-2xl border border-gold/40 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-5 border-b border-sand flex items-center justify-between sticky top-0 bg-ivory">
          <div className="flex items-center gap-2.5">
            <Ruler size={18} className="text-gold-dark" />
            <h3 className="font-serif text-2xl text-obsidian">Indian Size Guide</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-sand hover:border-obsidian flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <h4 className="text-xs uppercase tracking-[0.2em] text-gold-dark font-semibold mb-3">
              Ring Sizes (Indian Standard)
            </h4>
            <div className="overflow-x-auto border border-sand bg-white">
              <table className="w-full text-sm">
                <thead className="bg-beige text-left text-xs uppercase tracking-wider text-charcoal">
                  <tr>
                    <th className="px-4 py-3">Size</th>
                    <th className="px-4 py-3">Inner Diameter</th>
                    <th className="px-4 py-3">Circumference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/60">
                  {RING_SIZES.map((r) => (
                    <tr key={r.size}>
                      <td className="px-4 py-2.5 font-medium">{r.size}</td>
                      <td className="px-4 py-2.5 text-taupe">{r.diameter}</td>
                      <td className="px-4 py-2.5 text-taupe">{r.circumference}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-[0.2em] text-gold-dark font-semibold mb-3">
              Bangle Sizes
            </h4>
            <div className="overflow-x-auto border border-sand bg-white">
              <table className="w-full text-sm">
                <thead className="bg-beige text-left text-xs uppercase tracking-wider text-charcoal">
                  <tr>
                    <th className="px-4 py-3">Bangle Size</th>
                    <th className="px-4 py-3">Inner Diameter</th>
                    <th className="px-4 py-3">Fit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/60">
                  {BANGLE_SIZES.map((b) => (
                    <tr key={b.size}>
                      <td className="px-4 py-2.5 font-medium">{b.size}</td>
                      <td className="px-4 py-2.5 text-taupe">{b.diameter}</td>
                      <td className="px-4 py-2.5 text-taupe">{b.label}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-xs text-taupe bg-beige/70 p-4 border-l-2 border-gold">
            Need help finding your exact size? Message our bridal concierge on WhatsApp and we will guide you with a quick measurement tip or complimentary sizing ring.
          </p>
        </div>
      </div>
    </div>
  );
}
