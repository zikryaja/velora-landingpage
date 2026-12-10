import { useEffect, useState, type FormEvent } from 'react';
import { BookRoom, TrackBooking } from './Booking';

type Locale = 'id' | 'en';
type Room = {
  slug: string; nameId: string; nameEn: string; descriptionId: string; descriptionEn: string;
  capacity: number; sizeM2: number | null; baseRate: string;
  images?: { url: string; altId: string; altEn: string }[];
};
type Site = {
  name: string; currency: string;
  sections: { sectionKey: string; locale: Locale; structuredContent: { title: string; body: string; imageUrl?: string; imageAlt?: string } }[];
  facilities?: { id: string; nameId: string; nameEn: string; descriptionId: string; descriptionEn: string; imageUrl?: string; imageAltId?: string; imageAltEn?: string }[];
};
type Load<T> = { status: 'loading' } | { status: 'error' | 'missing' } | { status: 'ready'; data: T };
type Catalog = { data: Room[]; meta: { totalPages: number } };
type AvailableRoom = Pick<Room, 'slug' | 'nameId' | 'nameEn'> & { id: string; availableRooms: number };

function usePublicResource<T>(path: string) {
  const [result, setResult] = useState<Load<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setResult({ status: 'loading' });
    async function load() {
      try {
        const res = await fetch('/api/v1/public/' + path, { signal: controller.signal });
        if (res.status === 404) {
          if (!controller.signal.aborted) setResult({ status: 'missing' });
          return;
        }
        if (!res.ok) throw new Error('Public API request failed');
        const data: T = await res.json();
        if (!controller.signal.aborted) setResult({ status: 'ready', data });
      } catch {
        if (!controller.signal.aborted) setResult({ status: 'error' });
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt, path]);

  return { result, retry: () => setAttempt(value => value + 1) };
}

function Feedback({ status, locale, retry }: { status: 'loading' | 'error' | 'missing'; locale: Locale; retry: () => void }) {
  const english = locale === 'en';
  if (status === 'loading') return <p className="public-feedback-line" role="status">{english ? 'Loading…' : 'Memuat…'}</p>;
  if (status === 'missing') return <p className="public-feedback-line">{english ? 'Content is unavailable.' : 'Konten belum tersedia.'}</p>;
  return <div role="alert" className="flex flex-wrap items-center gap-3">
    <p>{english ? 'Could not load content.' : 'Konten gagal dimuat.'}</p>
    <button className="min-h-11 rounded-lg border border-velora-border px-4" onClick={retry}>{english ? 'Retry' : 'Coba lagi'}</button>
  </div>;
}

function RoomInfo({ room, locale, currency }: { room: Room; locale: Locale; currency: string }) {
  const english = locale === 'en';
  const rate = new Intl.NumberFormat(english ? 'en-ID' : 'id-ID', { style: 'currency', currency }).format(Number(room.baseRate));
  return <>
    {room.images?.[0] && <img className="public-room-image" src={room.images[0].url} alt={english ? room.images[0].altEn : room.images[0].altId} loading="lazy" />}
    <h2 className="font-heading text-2xl">{english ? room.nameEn : room.nameId}</h2>
    <p className="text-velora-muted">{english ? room.descriptionEn : room.descriptionId}</p>
    <p className="text-sm">{english ? 'Capacity' : 'Kapasitas'}: {room.capacity}{room.sizeM2 !== null && ` · ${room.sizeM2} m²`}</p>
    <p className="font-semibold text-velora-gold-text">{rate} <span className="font-normal">{english ? '/ night' : '/ malam'}</span></p>
  </>;
}

function CatalogList({ locale, currency }: { locale: Locale; currency: string }) {
  const [page, setPage] = useState(1);
  const { result, retry } = usePublicResource<Catalog>(`room-types?page=${page}&limit=12`);
  const english = locale === 'en';
  if (result.status !== 'ready') return <Feedback status={result.status} locale={locale} retry={retry} />;
  return <>
    {result.data.data.length === 0 ? <div className="public-empty-state" role="status">
      <span className="public-empty-state__mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 20V9l9-6 9 6v11" /><path d="M8 20v-6h8v6M7 10h.01M12 10h.01M17 10h.01" /></svg></span>
      <div><h3>{english ? 'Rooms will appear here' : 'Kamar akan tampil di sini'}</h3>
        <p>{english ? 'Room types have not been published yet.' : 'Belum ada tipe kamar yang dipublikasikan.'}</p></div>
    </div> :
      <ul className="public-room-grid">
        {result.data.data.map(room => <li key={room.slug} className="public-room-card">
          <RoomInfo room={room} locale={locale} currency={currency} />
          <a className="inline-flex min-h-11 items-center font-semibold text-velora-gold-text underline underline-offset-4"
            href={'/rooms/' + encodeURIComponent(room.slug)}>{english ? 'Room details' : 'Detail kamar'}</a>
        </li>)}
      </ul>}
    {(page > 1 || result.data.meta.totalPages > 1) && <div className="flex items-center gap-4">
      <button className="min-h-11 disabled:opacity-40" disabled={page === 1} onClick={() => setPage(value => value - 1)}>{english ? 'Previous' : 'Sebelumnya'}</button>
      <span>{page} / {Math.max(page, result.data.meta.totalPages)}</span>
      <button className="min-h-11 disabled:opacity-40" disabled={page >= result.data.meta.totalPages} onClick={() => setPage(value => value + 1)}>{english ? 'Next' : 'Berikutnya'}</button>
    </div>}
  </>;
}

function RoomDetail({ slug, locale, currency }: { slug: string; locale: Locale; currency: string }) {
  const { result, retry } = usePublicResource<{ data: Room }>('room-types/' + encodeURIComponent(slug));
  return <section className="space-y-3">
    <a href="/rooms" className="inline-flex min-h-11 items-center text-velora-gold-text underline">{locale === 'en' ? 'Back to rooms' : 'Kembali ke daftar kamar'}</a>
    {result.status === 'ready' ? <RoomInfo room={result.data.data} locale={locale} currency={currency} /> :
      <Feedback status={result.status} locale={locale} retry={retry} />}
  </section>;
}

function AvailabilityResults({ query, locale }: { query: string; locale: Locale }) {
  const { result, retry } = usePublicResource<{ data: AvailableRoom[] }>('availability?' + query);
  const english = locale === 'en';
  if (result.status !== 'ready') return <Feedback status={result.status} locale={locale} retry={retry} />;
  if (result.data.data.length === 0) return <p className="public-empty-inline" role="status">{english ? 'No rooms match those dates and guest counts yet.' : 'Belum ada kamar yang cocok dengan tanggal dan jumlah tamu tersebut.'}</p>;
  return <ul className="space-y-2" aria-label={english ? 'Available rooms' : 'Kamar tersedia'}>
    {result.data.data.map(room => <li className="public-available-room" key={room.slug}>
      <a className="inline-flex min-h-11 items-center gap-2 text-velora-gold-text underline" href={'/rooms/' + encodeURIComponent(room.slug)}>
        {english ? room.nameEn : room.nameId} · {room.availableRooms} {english ? 'available' : 'tersedia'}
      </a>
      <BookRoom roomTypeId={room.id} query={query} english={english} />
    </li>)}
  </ul>;
}

function AvailabilitySearch({ locale }: { locale: Locale }) {
  const [query, setQuery] = useState('');
  const [invalid, setInvalid] = useState(false);
  const english = locale === 'en';
  const input = 'min-h-11 w-full rounded-lg border border-velora-border bg-velora-surface px-3';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const entries = new FormData(event.currentTarget);
    const checkIn = String(entries.get('checkIn'));
    const checkOut = String(entries.get('checkOut'));
    const valid = checkOut > checkIn && Number(entries.get('adults')) >= Number(entries.get('roomCount'));
    setInvalid(!valid);
    setQuery(valid ? new URLSearchParams({
      checkIn, checkOut, adults: String(entries.get('adults')),
      children: String(entries.get('children')), roomCount: String(entries.get('roomCount')),
    }).toString() : '');
  }

  return <div className="space-y-3">
    <form className="public-search-form" onSubmit={submit}>
      <label>{english ? 'Check-in' : 'Tanggal masuk'}<input className={input} type="date" name="checkIn" min={new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date())} required /></label>
      <label>{english ? 'Check-out' : 'Tanggal keluar'}<input className={input} type="date" name="checkOut" min={new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date())} required /></label>
      <label>{english ? 'Adults' : 'Dewasa'}<input className={input} type="number" name="adults" defaultValue={1} min={1} max={300} required /></label>
      <label>{english ? 'Children' : 'Anak'}<input className={input} type="number" name="children" defaultValue={0} min={0} max={300} required /></label>
      <label>{english ? 'Rooms' : 'Kamar'}<input className={input} type="number" name="roomCount" defaultValue={1} min={1} max={10} required /></label>
      <button className="public-button public-button--gold">{english ? 'Check availability' : 'Cek ketersediaan'}</button>
    </form>
    {invalid && <p role="alert">{english ? 'Check-out must follow check-in, with at least one adult per room.' : 'Tanggal keluar harus setelah tanggal masuk, dengan minimal satu orang dewasa per kamar.'}</p>}
    {query && <AvailabilityResults key={query} query={query} locale={locale} />}
  </div>;
}

export function PublicContent({ locale }: { locale: Locale }) {
  const { result, retry } = usePublicResource<{ data: Site }>('site');
  const site = result.status === 'ready' ? result.data.data : null;
  const root = window.location.pathname === '/';
  const slug = /^\/rooms\/([a-z0-9-]+)\/?$/.exec(window.location.pathname)?.[1];
  const english = locale === 'en';
  const sections = site?.sections.filter(section => section.locale === locale) ?? [];
  const hero = sections.find(section => section.sectionKey === 'hero');
  const currency = site?.currency ?? 'IDR';
  if (window.location.pathname === '/track-booking') return <section className="public-task-page">
    <p className="public-eyebrow">{english ? 'YOUR STAY' : 'MASA MENGINAP ANDA'}</p>
    <h1>{english ? 'Track your reservation' : 'Lacak reservasi Anda'}</h1>
    <p className="public-lead">{english ? 'Enter the booking code and private tracking token from your confirmation.' : 'Masukkan kode booking dan token pribadi yang diberikan saat reservasi dibuat.'}</p>
    <TrackBooking english={english} />
  </section>;

  if (slug) return <section className="public-task-page public-room-detail">
    <a href="/rooms" className="public-text-link">{english ? '← All rooms' : '← Semua kamar'}</a>
    <RoomDetail slug={slug} locale={locale} currency={currency} />
    <div id="availability" className="public-section">
      <h2>{english ? 'Check your dates' : 'Cek tanggal menginap'}</h2>
      <AvailabilitySearch locale={locale} />
    </div>
  </section>;

  if (!root) return <section className="public-task-page" id="rooms">
    <p className="public-eyebrow">{site?.name ?? 'VELORA HOTEL'}</p>
    <h1>{english ? 'Find a room for your stay' : 'Pilih kamar untuk masa menginap Anda'}</h1>
    <p className="public-lead">{english ? 'Compare room types, capacity and nightly rates, then check availability for your dates.' : 'Bandingkan tipe kamar, kapasitas, dan tarif per malam, lalu cek ketersediaan sesuai tanggal.'}</p>
    <div id="availability" className="public-section"><AvailabilitySearch locale={locale} /></div>
    <section className="public-section" aria-labelledby="room-title">
      <h2 id="room-title">{english ? 'Room types' : 'Tipe kamar'}</h2>
      <CatalogList locale={locale} currency={currency} />
    </section>
  </section>;

  const title = hero?.structuredContent.title ?? 'Velora Hotel';
  const body = hero?.structuredContent.body ?? (english
    ? 'A comfortable, modern stay for the moments you want to remember.'
    : 'Pengalaman menginap yang nyaman, modern, dan tak terlupakan.');
  return <>
    <section className="public-hero">
      <img src={hero?.structuredContent.imageUrl ?? '/velora-dusk.jpg'} alt={hero?.structuredContent.imageUrl ? hero.structuredContent.imageAlt ?? '' : ''} aria-hidden={!hero?.structuredContent.imageUrl} fetchPriority="high" decoding="async" />
      <div className="public-hero__content">
        <p className="public-eyebrow">{english ? 'VELORA HOTEL · A PLACE TO UNWIND' : 'VELORA HOTEL · RUANG UNTUK BERISTIRAHAT'}</p>
        <h1>{title.split('\n').map((line, index) => <span key={index}>{index > 0 && <><br /><em>{line}</em></>}{index === 0 && line}</span>)}</h1>
        <p className="public-hero__copy">{body}</p>
        <div className="public-hero__actions"><a className="public-button public-button--gold" href="#availability">{english ? 'Book now' : 'Booking sekarang'} <span aria-hidden="true">→</span></a><a className="public-button public-button--outline" href="#rooms">{english ? 'Explore rooms' : 'Lihat kamar'}</a></div>
      </div>
      <span className="public-hero__caption">{english ? 'Illustrative hotel image' : 'Gambar ilustrasi hotel'}</span>
    </section>
    {result.status !== 'ready' && <div className="public-feedback"><Feedback status={result.status} locale={locale} retry={retry} /></div>}
    <section id="availability" className="public-booking-section" aria-labelledby="availability-title">
      <div className="public-section-heading"><p className="public-eyebrow">{english ? 'PLAN YOUR STAY' : 'RENCANAKAN MENGINAP'}</p><h2 id="availability-title">{english ? 'Find your dates' : 'Cari tanggal menginap'}</h2></div>
      <AvailabilitySearch locale={locale} />
    </section>
    <section className="public-benefits" aria-label={english ? 'Velora Hotel benefits' : 'Keunggulan Velora Hotel'}>
      {[
        [english ? 'Comfortable rooms' : 'Kamar nyaman', english ? 'Thoughtfully designed for a restful stay.' : 'Dirancang untuk istirahat yang lebih tenang.', 'room'],
        [english ? 'Safe and trusted' : 'Aman & terpercaya', english ? 'Care and attention in every detail.' : 'Perhatian dan kepedulian di setiap detail.', 'shield'],
        [english ? 'Personal service' : 'Layanan 24/7', english ? 'Our team is here when you need us.' : 'Tim kami siap membantu kapan pun.', 'service'],
        [english ? 'Considered facilities' : 'Fasilitas lengkap', english ? 'Useful comforts for time well spent.' : 'Kenyamanan untuk setiap momen.', 'spark'],
      ].map(([title, description, icon]) => <article key={title}>
        <span className="public-benefit-icon" aria-hidden="true"><svg viewBox="0 0 24 24">{icon === 'room' ? <><path d="M3 19v-8M3 15h18v4M21 19v-7a3 3 0 0 0-3-3h-5v6M3 12h10M7 12V9a2 2 0 0 0-2-2H3" /></> : icon === 'shield' ? <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></> : icon === 'service' ? <><path d="M4 14v-3a8 8 0 0 1 16 0v3" /><path d="M4 14h3v5H5a2 2 0 0 1-2-2v-1a2 2 0 0 1 1-2ZM20 14h-3v5h2a2 2 0 0 0 2-2v-1a2 2 0 0 0-1-2ZM17 20a5 5 0 0 1-5 2h-2" /></> : <><path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></>}</svg></span>
        <div><h2>{title}</h2><p>{description}</p></div>
      </article>)}
    </section>
    <section id="rooms" className="public-section public-rooms-section" aria-labelledby="room-title">
      <div className="public-section-heading"><p className="public-eyebrow">{english ? 'ROOMS & SUITES' : 'KAMAR & SUITE'}</p><h2 id="room-title">{english ? 'Choose your room' : 'Pilih tipe kamar'}</h2><p>{english ? 'Discover an inviting room for a considered, comfortable stay.' : 'Temukan kamar yang nyaman untuk pengalaman menginap yang lebih baik.'}</p><a className="public-text-link" href="/rooms">{english ? 'View all rooms' : 'Lihat semua kamar'} <span aria-hidden="true">→</span></a></div>
      <CatalogList locale={locale} currency={currency} />
    </section>
    {sections.filter(section => section.sectionKey !== 'hero').map((section, index) => <section key={section.sectionKey} id={index === 0 ? 'about' : undefined} className="public-editorial-section">
      {section.structuredContent.imageUrl && <img className="public-editorial-image" src={section.structuredContent.imageUrl} alt={section.structuredContent.imageAlt ?? ''} loading="lazy" />}
      <p className="public-eyebrow">VELORA HOTEL</p><h2>{section.structuredContent.title}</h2>
      <p className="public-editorial-copy">{section.structuredContent.body}</p>
    </section>)}
    {site && <section id="facilities" className="public-section public-facilities" aria-labelledby="facility-title">
      <div className="public-section-heading"><p className="public-eyebrow">{english ? 'AT THE HOTEL' : 'DI HOTEL'}</p><h2 id="facility-title">{english ? 'Facilities' : 'Fasilitas'}</h2></div>
      {site.facilities?.length ? <ul>{site.facilities.map(facility => <li key={facility.id}>{facility.imageUrl && <img className="public-facility-image" src={facility.imageUrl} alt={english ? facility.imageAltEn ?? facility.nameEn : facility.imageAltId ?? facility.nameId} loading="lazy" />}<h3>{english ? facility.nameEn : facility.nameId}</h3><p>{english ? facility.descriptionEn : facility.descriptionId}</p></li>)}</ul> : <div className="public-empty-state public-facilities-empty" role="status"><span className="public-empty-state__mark" aria-hidden="true">✦</span><div><h3>{english ? 'Facilities will appear here' : 'Informasi fasilitas segera hadir'}</h3><p>{english ? 'Hotel facilities have not been published yet.' : 'Informasi fasilitas belum dipublikasikan.'}</p></div></div>}
    </section>}
    <section className="public-final-cta"><div><p className="public-eyebrow">{english ? 'YOUR NEXT STAY' : 'PENGALAMAN BERIKUTNYA'}</p><h2>{english ? 'Make room for a better stay.' : 'Temukan ruang untuk beristirahat.'}</h2><p>{english ? 'Choose your dates and discover your stay at Velora Hotel.' : 'Pilih tanggal menginap dan temukan kenyamanan di Velora Hotel.'}</p><a className="public-button public-button--gold" href="#availability">{english ? 'Find a room' : 'Cari kamar'} <span aria-hidden="true">→</span></a></div></section>
  </>;
}
