import { useRef, useState, type FormEvent } from 'react';

type Quote = { quoteId: string; total: string; currency: string; nights: number };
type Booking = { bookingCode: string; trackingToken?: string; status: string; checkInDate: string; checkOutDate: string; total: string };
type PublicInvoice = {
  hotelName: string; bookingCode: string; checkInDate: string; checkOutDate: string;
  currency: string; total: string; paid: string; balance: string; invoiceNo: string; issuedAt: string;
};
const field = 'min-h-11 rounded-lg border border-velora-border bg-velora-surface px-3';
const button = field + ' disabled:opacity-50';

async function post<T>(path: string, body: object, key?: string): Promise<T> {
  const response = await fetch('/api/v1/public/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(key ? { 'Idempotency-Key': key } : {}) },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()).data;
}

export function BookRoom({ roomTypeId, query, english }: { roomTypeId: string; query: string; english: boolean }) {
  const t = (id: string, en: string) => english ? en : id;
  const [quote, setQuote] = useState<Quote | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [invalidContact, setInvalidContact] = useState(false);
  const attempt = useRef<{ body: object; key: string } | null>(null);

  async function getQuote() {
    const values = new URLSearchParams(query);
    setBusy(true);
    setError(false);
    try {
      setQuote(await post<Quote>('booking/quote', {
        roomTypeId, checkInDate: values.get('checkIn'), checkOutDate: values.get('checkOut'),
        adults: Number(values.get('adults')), children: Number(values.get('children')), roomCount: Number(values.get('roomCount')),
      }));
    } catch { setError(true); }
    finally { setBusy(false); }
  }

  async function reserve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quote || busy) return;
    if (!attempt.current) {
      const fields = new FormData(event.currentTarget);
      attempt.current = {
        key: crypto.randomUUID(),
        body: { quoteId: quote.quoteId, guest: {
          fullName: fields.get('fullName'), email: fields.get('email'), phone: fields.get('phone'),
        }, paymentChoice: 'PAY_AT_HOTEL', policyConsent: fields.get('consent') === 'on' },
      };
    }
    setBusy(true);
    setError(false);
    setInvalidContact(false);
    try {
      setBooking(await post<Booking>('bookings', attempt.current.body, attempt.current.key));
    } catch (failure) {
      if (failure instanceof Error && failure.message === '400') {
        attempt.current = null;
        setInvalidContact(true);
      } else setError(true);
    }
    finally { setBusy(false); }
  }

  if (booking) return <div className="space-y-1 break-words" role="status">
    <p>{t('Reservasi dikonfirmasi. Bayar di hotel saat kedatangan.', 'Reservation confirmed. Pay at the hotel on arrival.')}</p>
    <p>{t('Kode reservasi', 'Booking code')}: <strong>{booking.bookingCode}</strong></p>
    <p>{t('Simpan token pelacakan ini secara pribadi.', 'Save this tracking token privately.')} <code className="break-all">{booking.trackingToken}</code></p>
  </div>;

  return <div className="space-y-2">
    {!quote ? <button type="button" className={button} disabled={busy} onClick={() => void getQuote()}>
      {busy ? t('Memuat harga…', 'Loading price…') : t('Lihat harga dan pesan', 'Review price and book')}
    </button> : <form className="grid max-w-md gap-2" onSubmit={reserve}>
      <p>{quote.nights} {t('malam', 'nights')} · {new Intl.NumberFormat(english ? 'en-ID' : 'id-ID', {
        style: 'currency', currency: quote.currency,
      }).format(Number(quote.total))} · {t('Bayar di hotel', 'Pay at hotel')}</p>
      <label className="flex items-center gap-2 text-velora-muted">
        <input type="radio" disabled />
        {t('Pembayaran online — Matik Payment Gateway (Segera hadir)', 'Online payment — Matik Payment Gateway (Coming soon)')}
      </label>
      <fieldset className="grid gap-2" disabled={busy || attempt.current !== null}>
        <label className="grid">{t('Nama lengkap', 'Full name')}<input className={field} name="fullName" maxLength={120} required /></label>
        <label className="grid">Email<input className={field} name="email" type="email" maxLength={254} required /></label>
        <label className="grid">{t('Telepon', 'Phone')}<input className={field} name="phone" type="tel" maxLength={32} required /></label>
        <label><input name="consent" type="checkbox" required /> {t('Saya setuju data kontak dipakai untuk mengelola reservasi dan pembayaran dilakukan di hotel.', 'I agree to use my contact details to manage this reservation and to pay at the hotel.')}</label>
      </fieldset>
      <button className={button + ' bg-velora-gold text-[#151515]'} disabled={busy}>
        {busy ? t('Memproses…', 'Processing…') : attempt.current ? t('Coba lagi dengan data yang sama', 'Retry using the same details') : t('Konfirmasi reservasi', 'Confirm reservation')}
      </button>
      <button className={button} type="button" disabled={busy} onClick={() => {
        setQuote(null);
        setError(false);
        setInvalidContact(false);
        attempt.current = null;
      }}>{t('Kembali ke pilihan kamar', 'Back to room selection')}</button>
    </form>}
    {invalidContact && <p role="alert">{t('Periksa nama, email, dan nomor telepon.', 'Check the name, email, and phone number.')}</p>}
    {error && <p role="alert">{attempt.current
      ? t('Status pemesanan belum bisa dipastikan. Coba lagi dengan data yang sama sebelum membuat pesanan baru.', 'Booking status could not be confirmed. Retry with the same details before making a new booking.')
      : t('Harga atau kamar tidak tersedia. Coba cari tanggal lagi.', 'Price or room unavailable. Search your dates again.')}</p>}
  </div>;
}

export function TrackBooking({ english }: { english: boolean }) {
  const t = (id: string, en: string) => english ? en : id;
  const [booking, setBooking] = useState<Booking | null>(null);
  const [credentials, setCredentials] = useState<{ bookingCode: string; trackingToken: string } | null>(null);
  const [invoice, setInvoice] = useState<PublicInvoice | null>(null);
  const [invoiceBusy, setInvoiceBusy] = useState(false);
  const [invoiceError, setInvoiceError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function track(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError(false);
    setInvoice(null);
    setInvoiceError(false);
    setBooking(null);
    const nextCredentials = {
      bookingCode: String(fields.get('bookingCode') ?? '').trim().toUpperCase(),
      trackingToken: String(fields.get('trackingToken') ?? '').trim(),
    };
    try {
      setBooking(await post<Booking>('bookings/track', nextCredentials));
      setCredentials(nextCredentials);
    } catch { setError(true); }
    finally { setBusy(false); }
  }

  async function loadInvoice() {
    if (!credentials || invoiceBusy) return;
    setInvoiceBusy(true);
    setInvoiceError(false);
    try {
      setInvoice(await post<PublicInvoice>('bookings/invoice', credentials));
    } catch { setInvoiceError(true); }
    finally { setInvoiceBusy(false); }
  }

  const money = (value: string, currency: string) => new Intl.NumberFormat(english ? 'en-ID' : 'id-ID', {
    style: 'currency', currency, maximumFractionDigits: 0,
  }).format(Number(value));

  return <section className="space-y-3" id="track-booking">
    <h2 className="font-heading text-2xl">{t('Lacak reservasi', 'Track a booking')}</h2>
    <form className="grid max-w-md gap-2" onSubmit={track}>
      <label className="grid">{t('Kode reservasi', 'Booking code')}<input className={field} name="bookingCode" maxLength={32} required /></label>
      <label className="grid">{t('Token pelacakan', 'Tracking token')}<input className={field} name="trackingToken" autoComplete="off" maxLength={128} required /></label>
      <button className={button} disabled={busy}>{busy ? t('Memeriksa…', 'Checking…') : t('Lacak', 'Track')}</button>
    </form>
    {error && <p role="alert">{t('Reservasi tidak dapat ditampilkan. Periksa kode dan token.', 'Could not display the reservation. Check the code and token.')}</p>}
    {booking && <div className="space-y-3" role="status">
      <p>{booking.bookingCode} · {booking.checkInDate} – {booking.checkOutDate} · {booking.status === 'CONFIRMED' ? t('Dikonfirmasi', 'Confirmed') : booking.status.replaceAll('_', ' ')}</p>
      {booking.status === 'CHECKED_OUT' && <button className={button} disabled={invoiceBusy} onClick={() => void loadInvoice()}>{invoiceBusy ? t('Memuat invoice…', 'Loading invoice…') : t('Lihat invoice final', 'View final invoice')}</button>}
      {invoiceError && <p role="alert">{t('Invoice belum tersedia atau tidak dapat dimuat.', 'Invoice is not available or could not be loaded.')}</p>}
    </div>}
    {invoice && <article className="public-invoice" aria-labelledby="public-invoice-title">
      <header><p>{invoice.hotelName}</p><h2 id="public-invoice-title">{t('Invoice final', 'Final invoice')}</h2><p>{invoice.invoiceNo} · {new Intl.DateTimeFormat(english ? 'en-ID' : 'id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date(invoice.issuedAt))}</p></header>
      <dl>
        <div><dt>{t('Kode booking', 'Booking code')}</dt><dd>{invoice.bookingCode}</dd></div>
        <div><dt>{t('Tanggal menginap', 'Stay dates')}</dt><dd>{invoice.checkInDate} – {invoice.checkOutDate}</dd></div>
        <div><dt>{t('Total', 'Total')}</dt><dd>{money(invoice.total, invoice.currency)}</dd></div>
        <div><dt>{t('Dibayar', 'Paid')}</dt><dd>{money(invoice.paid, invoice.currency)}</dd></div>
        <div><dt>{t('Sisa', 'Balance')}</dt><dd>{money(invoice.balance, invoice.currency)}</dd></div>
      </dl>
      <button className={button + ' public-invoice__print'} onClick={() => window.print()}>{t('Cetak / Simpan PDF', 'Print / Save PDF')}</button>
    </article>}
  </section>;
}
