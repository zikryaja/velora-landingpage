export function HotelContact({ english }: { english: boolean }) {
  const address = 'Jl. Taman Velora No. 12, Beji, Depok, ' + (english ? 'West Java' : 'Jawa Barat');
  const maps = 'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent('Jl. Taman Velora No. 12, Beji, Depok, Jawa Barat');

  return <address className="public-contact-links">
    <a href="https://wa.me/6281311256191">WhatsApp · {english ? '+62 813 1125 6191' : '0813 1125 6191'}</a>
    <a href="mailto:velora@hotel.com">{english ? 'Email' : 'Email reservasi'} · velora@hotel.com</a>
    <a href={maps}>{address} <span aria-hidden="true">↗</span></a>
  </address>;
}
