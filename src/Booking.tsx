import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';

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

type CheckoutRoom = {
  nameId: string; nameEn: string; descriptionId?: string; descriptionEn?: string;
  capacity?: number; sizeM2?: number | null;
  images?: { url: string; altId: string; altEn: string }[];
};

function stayDate(value: string | null, english: boolean) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(english ? 'en-ID' : 'id-ID', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${value}T12:00:00Z`));
}

export function BookRoom({ roomTypeId, query, english, room }: { roomTypeId: string; query: string; english: boolean; room: CheckoutRoom }) {
  const t = (id: string, en: string) => english ? en : id;
  const values = new URLSearchParams(query);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [invalidContact, setInvalidContact] = useState(false);
  const [copyNotice, setCopyNotice] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const confirmationTitleRef = useRef<HTMLHeadingElement>(null);
  const attempt = useRef<{ body: object; key: string } | null>(null);

  useEffect(() => {
    if (quote && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  }, [quote]);

  useEffect(() => {
    if (booking) confirmationTitleRef.current?.focus();
  }, [booking]);

  async function copyReference(value: string, kind: 'code' | 'token') {
    try {
      await navigator.clipboard.writeText(value);
      setCopyNotice(kind === 'code' ? t('Kode reservasi disalin.', 'Booking code copied.') : t('Token pelacakan disalin.', 'Tracking token copied.'));
    } catch {
      setCopyNotice(t('Tidak dapat menyalin otomatis. Pilih teks untuk menyalinnya secara manual.', 'Could not copy automatically. Select the text to copy it manually.'));
    }
  }

  async function getQuote() {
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

  const closeCheckout = () => {
    if (busy || (attempt.current && !booking)) return;
    dialogRef.current?.close();
    setCopyNotice('');
    if (!booking) setQuote(null);
  };
  const roomName = english ? room.nameEn : room.nameId;
  const total = quote && new Intl.NumberFormat(english ? 'en-ID' : 'id-ID', {
    style: 'currency', currency: quote.currency, maximumFractionDigits: 0,
  }).format(Number(quote.total));

  return <>
    {booking ? <button className="public-checkout-open" type="button" onClick={() => dialogRef.current?.showModal()}>{t('Lihat konfirmasi reservasi', 'View booking confirmation')}</button> :
      <button type="button" className="public-checkout-open" disabled={busy} onClick={() => void getQuote()}>
        {busy ? t('Memuat harga…', 'Loading price…') : t('Pilih kamar', 'Select room')} <span aria-hidden="true">→</span>
      </button>}
    {error && !quote && <p role="alert">{t('Harga atau kamar tidak tersedia. Coba cari tanggal lagi.', 'Price or room unavailable. Search your dates again.')}</p>}
    {quote && createPortal(<dialog ref={dialogRef} className="public-checkout-dialog" data-complete={booking ? 'true' : 'false'} aria-labelledby="checkout-title" onCancel={event => {
      if (busy || (attempt.current && !booking)) event.preventDefault();
    }} onClose={() => { setCopyNotice(''); if (!booking) setQuote(null); }}>
      <div className="public-checkout-page">
        <header className="public-checkout-hero">
          <img src={room.images?.[0]?.url ?? '/velora-dusk.jpg'} alt="" />
          <div><p className="public-eyebrow">VELORA HOTEL</p><h2 id="checkout-title" ref={confirmationTitleRef} tabIndex={booking ? -1 : undefined}>{booking ? t('Reservasi dikonfirmasi', 'Reservation confirmed') : t('Selesaikan pemesanan', 'Complete your booking')}</h2><p>{t('Kamar', 'Rooms')} <span aria-hidden="true">/</span> {roomName}</p></div>
          <button className="public-checkout-close" type="button" onClick={closeCheckout} aria-label={t('Tutup checkout', 'Close checkout')}>×</button>
        </header>
        <ol className="public-checkout-steps" aria-label={t('Tahap pemesanan', 'Booking steps')}>
          <li><span>01</span>{t('Detail menginap', 'Stay details')}</li>
          <li aria-current={booking ? undefined : 'step'}><span>02</span>{t('Data pemesan', 'Guest details')}</li>
          <li aria-current={booking ? 'step' : undefined}><span>03</span>{t('Selesai', 'Complete')}</li>
        </ol>
        {booking ? <div className="public-checkout-confirmation">
          <div className="public-checkout-confirmation__intro">
            <span className="public-checkout-confirmation__icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg></span>
            <div><h3>{t('Detail reservasi', 'Reservation details')}</h3><p>{t('Pembayaran dilakukan di hotel saat kedatangan.', 'Payment is made at the hotel on arrival.')}</p></div>
          </div>
          <dl>
            <div><dt>{t('Kode reservasi', 'Booking code')}</dt><dd><span>{booking.bookingCode}</span>
              <button type="button" className="public-checkout-copy" aria-label={t('Salin kode reservasi', 'Copy booking code')} onClick={() => void copyReference(booking.bookingCode, 'code')}>{t('Salin', 'Copy')}</button></dd></div>
            {booking.trackingToken && <div><dt>{t('Token pelacakan pribadi', 'Private tracking token')}</dt><dd><code>{booking.trackingToken}</code>
              <button type="button" className="public-checkout-copy" aria-label={t('Salin token pelacakan', 'Copy tracking token')} onClick={() => void copyReference(booking.trackingToken!, 'token')}>{t('Salin', 'Copy')}</button></dd></div>}
          </dl>
          <p className="public-checkout-confirmation__note">{t('Simpan kode dan token ini untuk melacak reservasi Anda.', 'Save this code and token to track your reservation.')}</p>
          <p className="public-checkout-copy-notice" role="status">{copyNotice}</p>
          <div className="public-checkout-confirmation__footer">
            <button type="button" className="public-checkout-submit" onClick={closeCheckout}>{t('Kembali ke kamar', 'Back to room')} <span aria-hidden="true">→</span></button>
          </div>
        </div> : <div className="public-checkout-layout">
          <div className="public-checkout-main">
            <section className="public-checkout-panel" aria-labelledby="checkout-room-title">
              <h3 id="checkout-room-title">{t('Detail pemesanan', 'Booking details')}</h3>
              <div className="public-checkout-room">
                {room.images?.[0] && <img src={room.images[0].url} alt={english ? room.images[0].altEn : room.images[0].altId} />}
                <div><h4>{roomName}</h4><p>{[`${values.get('adults')} ${t('dewasa', 'adults')}`, room.sizeM2 ? `${room.sizeM2} m²` : null].filter(Boolean).join(' · ')}</p>{(english ? room.descriptionEn : room.descriptionId) && <p>{english ? room.descriptionEn : room.descriptionId}</p>}</div>
              </div>
              <dl className="public-checkout-dates"><div><dt>{t('Check-in', 'Check-in')}</dt><dd>{stayDate(values.get('checkIn'), english)}</dd></div><div><dt>{t('Check-out', 'Check-out')}</dt><dd>{stayDate(values.get('checkOut'), english)}</dd></div><div><dt>{t('Durasi', 'Duration')}</dt><dd>{quote.nights} {t('malam', 'nights')}</dd></div></dl>
            </section>
            <section className="public-checkout-panel" aria-labelledby="checkout-guest-title">
              <h3 id="checkout-guest-title">{t('Data pemesan', 'Guest details')}</h3>
              <p className="public-checkout-helper">{t('Isi kontak yang dapat dihubungi terkait reservasi ini.', 'Enter contact details we can use for this reservation.')}</p>
              <form id="public-checkout-form" className="public-checkout-form" onSubmit={reserve}>
                <fieldset disabled={busy || attempt.current !== null}>
                  <label>{t('Nama lengkap', 'Full name')}<input name="fullName" autoComplete="name" maxLength={120} required /></label>
                  <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
                  <label>{t('Nomor telepon', 'Phone number')}<input name="phone" type="tel" autoComplete="tel" maxLength={32} required /></label>
                  <label className="public-checkout-consent"><input name="consent" type="checkbox" required /><span>{t('Saya setuju data kontak dipakai untuk mengelola reservasi. Pembayaran dilakukan di hotel.', 'I agree to use my contact details to manage this reservation. Payment is made at the hotel.')}</span></label>
                </fieldset>
              </form>
              {invalidContact && <p role="alert">{t('Periksa nama, email, dan nomor telepon.', 'Check the name, email, and phone number.')}</p>}
              {error && <p role="alert">{attempt.current
                ? t('Status pemesanan belum bisa dipastikan. Coba lagi dengan data yang sama sebelum membuat pesanan baru.', 'Booking status could not be confirmed. Retry with the same details before making a new booking.')
                : t('Harga atau kamar tidak tersedia. Coba cari tanggal lagi.', 'Price or room unavailable. Search your dates again.')}</p>}
            </section>
          </div>
          <aside className="public-checkout-summary" aria-label={t('Ringkasan pemesanan', 'Booking summary')}>
            <h3>{t('Ringkasan pemesanan', 'Booking summary')}</h3>
            <dl><div><dt>{roomName} × {values.get('roomCount')}</dt><dd>{quote.nights} {t('malam', 'nights')}</dd></div><div><dt>{t('Jumlah tamu', 'Guests')}</dt><dd>{values.get('adults')} {t('dewasa', 'adults')}{Number(values.get('children')) > 0 ? `, ${values.get('children')} ${t('anak', 'children')}` : ''}</dd></div><div><dt>{t('Pembayaran', 'Payment')}</dt><dd>{t('Di hotel', 'At hotel')}</dd></div></dl>
            <div className="public-checkout-total"><span>{t('Total pemesanan', 'Booking total')}</span><strong>{total}</strong></div>
            <p>{t('Total dihitung dari harga yang tersedia untuk tanggal pilihan Anda.', 'The total is based on the rate available for your selected dates.')}</p>
            <button className="public-checkout-submit" type="submit" form="public-checkout-form" disabled={busy}>{busy ? t('Memproses…', 'Processing…') : attempt.current ? t('Coba lagi dengan data yang sama', 'Retry with the same details') : t('Konfirmasi reservasi', 'Confirm booking')} <span aria-hidden="true">→</span></button>
            {!attempt.current && <button type="button" className="public-checkout-back" onClick={closeCheckout}>{t('Ubah pilihan kamar', 'Change room selection')}</button>}
          </aside>
        </div>}
      </div>
    </dialog>, document.body)}
  </>;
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
    <h2>{t('Masukkan detail reservasi', 'Enter your booking details')}</h2>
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
