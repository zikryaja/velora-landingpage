import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BookRoom, TrackBooking } from './Booking';
import { HotelContact } from './HotelContact';
import { roomAmenities } from './roomAmenities';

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
type AvailableRoom = Pick<Room, 'slug' | 'nameId' | 'nameEn' | 'capacity' | 'baseRate'> & { id: string; availableRooms: number };

function usePublicResource<T>(path: string | null) {
  const [result, setResult] = useState<Load<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (path === null) return;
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

function CatalogList({ locale, currency, reveal = false }: { locale: Locale; currency: string; reveal?: boolean }) {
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
        {result.data.data.map(room => <li key={room.slug} className="public-room-card" data-reveal={reveal ? 'up' : undefined}>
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
  if (result.status !== 'ready') return <Feedback status={result.status} locale={locale} retry={retry} />;
  const room = result.data.data;
  const english = locale === 'en';
  const rate = new Intl.NumberFormat(english ? 'en-ID' : 'id-ID', { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(room.baseRate));
  const amenities = roomAmenities(room.slug, english);
  return <>
    <div className="public-detail-hero">
      {room.images?.[0] && <img src={room.images[0].url} alt={english ? room.images[0].altEn : room.images[0].altId} />}
      <div className="public-detail-hero-content">
        <p className="public-eyebrow">{english ? 'ROOMS & SUITES' : 'KAMAR & SUITE'}</p>
        <h1>{english ? room.nameEn : room.nameId}</h1>
        <p className="public-detail-meta"><span>{room.capacity} {english ? 'guests' : 'tamu'}</span>{room.sizeM2 !== null && <span>{room.sizeM2} m²</span>}</p>
      </div>
    </div>
    <div className="public-detail-layout">
      <div className="public-detail-main">
        <div className="public-detail-description"><p className="public-eyebrow">{english ? 'THE ROOM' : 'TENTANG KAMAR'}</p><h2>{english ? 'A place to settle in' : 'Ruang untuk beristirahat'}</h2><p>{english ? room.descriptionEn : room.descriptionId}</p></div>
        {amenities.length > 0 && <section className="public-detail-amenities" aria-labelledby="room-amenities-title">
          <div><p className="public-eyebrow">{english ? 'IN YOUR ROOM' : 'DI DALAM KAMAR'}</p><h2 id="room-amenities-title">{english ? 'Included with your room' : 'Yang Anda dapatkan'}</h2></div>
          <ul>{amenities.map(amenity => <li key={amenity}><span aria-hidden="true">✓</span>{amenity}</li>)}</ul>
        </section>}
      </div>
      <aside id="availability" className="public-detail-booking" aria-labelledby="detail-booking-title">
        <p className="public-eyebrow">{english ? 'PLAN YOUR STAY' : 'RENCANAKAN MENGINAP'}</p>
        <div className="public-detail-rate"><strong>{rate}</strong><span>{english ? '/ night' : '/ malam'}</span></div>
        <h2 id="detail-booking-title">{english ? 'Check availability' : 'Cek ketersediaan'}</h2>
        <p className="public-detail-booking-copy">{english ? 'Choose your dates to see available rooms and the total price.' : 'Pilih tanggal untuk melihat kamar tersedia dan total harga.'}</p>
        <AvailabilitySearch locale={locale} currency={currency} selectedSlug={room.slug} selectedRoom={room} />
      </aside>
    </div>
  </>;
}

function AvailableRoomCard({ room, query, locale, currency, selectedRoom }: {
  room: AvailableRoom; query: string; locale: Locale; currency: string; selectedRoom?: Room;
}) {
  const english = locale === 'en';
  const { result } = usePublicResource<{ data: Room }>(selectedRoom ? null : 'room-types/' + encodeURIComponent(room.slug));
  const detail = selectedRoom ?? (result.status === 'ready' ? result.data.data : null);
  const photo = detail?.images?.[0];
  const name = english ? room.nameEn : room.nameId;
  const rate = new Intl.NumberFormat(english ? 'en-ID' : 'id-ID', { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(room.baseRate));
  return <li className="public-available-room">
    <a className="public-available-room__photo" href={'/rooms/' + encodeURIComponent(room.slug)} aria-label={english ? `Details for ${name}` : `Detail ${name}`}>
      {photo ? <img src={photo.url} alt="" loading="lazy" /> : <span aria-hidden="true" className="public-available-room__placeholder"><svg viewBox="0 0 24 24"><path d="M3 19v-8m0 4h18v4m0-4v-3a3 3 0 0 0-3-3h-5v6M3 12h10M7 12V9a2 2 0 0 0-2-2H3" /></svg></span>}
    </a>
    <div className="public-available-room__info">
      <h4><a href={'/rooms/' + encodeURIComponent(room.slug)}>{name}</a></h4>
      <p>{room.capacity} {english ? 'guests' : 'tamu'}{detail?.sizeM2 != null && ` · ${detail.sizeM2} m²`}</p>
      <span className="public-availability-badge">{room.availableRooms} {english ? 'room(s) available' : 'kamar tersedia'}</span>
    </div>
    <div className="public-available-room__action">
      <p className="public-available-room__rate"><strong>{rate}</strong><span> / {english ? 'night' : 'malam'}</span></p>
      <span className="public-available-room__rate-note">{english ? 'Base rate' : 'Tarif dasar'}</span>
      <BookRoom roomTypeId={room.id} query={query} english={english} room={detail ?? room} />
    </div>
  </li>;
}

function AvailabilityResults({ query, locale, currency, selectedSlug, selectedRoom }: { query: string; locale: Locale; currency: string; selectedSlug?: string; selectedRoom?: Room }) {
  const { result, retry } = usePublicResource<{ data: AvailableRoom[] }>('availability?' + query);
  const english = locale === 'en';
  if (result.status !== 'ready') return <Feedback status={result.status} locale={locale} retry={retry} />;
  const rooms = selectedSlug ? result.data.data.filter(room => room.slug === selectedSlug) : result.data.data;
  if (rooms.length === 0) return <p className="public-empty-inline" role="status">{english ? 'This room is unavailable for the selected dates or guest count.' : 'Kamar ini belum tersedia untuk tanggal atau jumlah tamu yang dipilih.'}</p>;
  return <ul className="public-available-rooms" aria-label={english ? 'Available rooms' : 'Kamar tersedia'}>
    {rooms.map(room => <AvailableRoomCard key={room.slug} room={room} query={query} locale={locale} currency={currency} selectedRoom={selectedRoom} />)}
  </ul>;
}

function AvailabilitySearch({ locale, currency, selectedSlug, selectedRoom }: { locale: Locale; currency: string; selectedSlug?: string; selectedRoom?: Room }) {
  const [search, setSearch] = useState<{ query: string; revision: number } | null>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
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
    const query = new URLSearchParams({
      checkIn, checkOut, adults: String(entries.get('adults')),
      children: String(entries.get('children')), roomCount: String(entries.get('roomCount')),
    }).toString();
    setSearch(valid ? previous => ({ query, revision: (previous?.revision ?? 0) + 1 }) : null);
  }

  function closeResults() {
    setSearch(null);
    submitRef.current?.focus();
  }

  const dates = search ? new URLSearchParams(search.query) : null;
  const formatDate = (value: string | null) => value ? new Intl.DateTimeFormat(english ? 'en-GB' : 'id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(value + 'T12:00:00Z')) : '';

  return <div className="public-availability-search">
    <form className="public-search-form" onSubmit={submit}>
      <label>{english ? 'Check-in' : 'Tanggal masuk'}<input className={input} type="date" name="checkIn" min={new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date())} required /></label>
      <label>{english ? 'Check-out' : 'Tanggal keluar'}<input className={input} type="date" name="checkOut" min={new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date())} required /></label>
      <label>{english ? 'Adults' : 'Dewasa'}<input className={input} type="number" name="adults" defaultValue={1} min={1} max={300} required /></label>
      <label>{english ? 'Children' : 'Anak'}<input className={input} type="number" name="children" defaultValue={0} min={0} max={300} required /></label>
      <label>{english ? 'Rooms' : 'Kamar'}<input className={input} type="number" name="roomCount" defaultValue={1} min={1} max={10} required /></label>
      <button ref={submitRef} className="public-button public-button--gold">{english ? 'Check availability' : 'Cek ketersediaan'}</button>
    </form>
    {invalid && <p role="alert">{english ? 'Check-out must follow check-in, with at least one adult per room.' : 'Tanggal keluar harus setelah tanggal masuk, dengan minimal satu orang dewasa per kamar.'}</p>}
    {search && dates && <section className="public-availability-results" aria-labelledby="availability-results-title">
      <div className="public-availability-results__header">
        <div><h3 id="availability-results-title">{english ? 'Available rooms' : 'Ketersediaan kamar'}</h3>
          <p>{formatDate(dates.get('checkIn'))} – {formatDate(dates.get('checkOut'))} · {Number(dates.get('adults')) + Number(dates.get('children'))} {english ? 'guests' : 'tamu'} · {dates.get('roomCount')} {english ? 'room(s)' : 'kamar'}</p></div>
        <button type="button" className="public-availability-close" onClick={closeResults}><span aria-hidden="true">×</span> {english ? 'Close' : 'Tutup'}</button>
      </div>
      <AvailabilityResults key={search.revision} query={search.query} locale={locale} currency={currency} selectedSlug={selectedSlug} selectedRoom={selectedRoom} />
    </section>}
  </div>;
}

function AboutPage({ locale, site }: { locale: Locale; site: Site | null }) {
  const english = locale === 'en';
  const { result } = usePublicResource<Catalog>('room-types?limit=3');
  const room = result.status === 'ready' ? result.data.data[0] : null;
  const facility = site?.facilities?.find(item => item.imageUrl);
  return <div className="public-about">
    <section className="public-about-hero">
      <img src="/velora-about.webp" alt="" fetchPriority="high" />
      <div><p className="public-eyebrow">{english ? 'ABOUT VELORA' : 'TENTANG VELORA'}</p><h1>{english ? 'A closer look at Velora' : 'Mengenal Velora lebih dekat'}</h1><p>{english ? 'A calm place to pause, stay, and enjoy the coast.' : 'Tempat untuk berhenti sejenak, beristirahat, dan menikmati suasana pesisir.'}</p></div>
    </section>
    <section className="public-about-story" aria-labelledby="about-story-title">
      <div className="public-about-images">
        <img data-reveal="left" src={room?.images?.[0]?.url ?? '/velora-deluxe-king.webp'} alt={room?.images?.[0] ? english ? room.images[0].altEn : room.images[0].altId : english ? 'Velora Deluxe King room' : 'Kamar Deluxe King Velora'} loading="lazy" />
        <img data-reveal="right" src={facility?.imageUrl ?? '/velora-pool.webp'} alt={facility?.imageUrl ? english ? facility.imageAltEn ?? facility.nameEn : facility.imageAltId ?? facility.nameId : english ? 'Velora infinity pool' : 'Kolam infinity Velora'} loading="lazy" />
      </div>
      <div className="public-about-story-copy" data-reveal="right"><p className="public-eyebrow">VELORA HOTEL</p><h2 id="about-story-title">{english ? 'Room to feel at ease' : 'Ruang untuk merasa nyaman'}</h2><p>{english ? 'Velora brings together thoughtfully designed rooms and places to slow down. From a restful night in your room to dinner by the sea, each space is meant to make a stay feel unhurried.' : 'Velora memadukan kamar yang nyaman dengan ruang untuk menikmati waktu lebih pelan. Dari istirahat di kamar hingga makan malam dengan pemandangan laut, setiap sudut dirancang agar masa menginap terasa tenang.'}</p><a className="public-about-link" href="/rooms">{english ? 'Explore our rooms' : 'Jelajahi kamar'} <span aria-hidden="true">↗</span></a></div>
    </section>
    <section className="public-about-approach" aria-labelledby="about-approach-title">
      <div className="public-about-approach__intro" data-reveal="left"><p className="public-eyebrow">{english ? 'OUR APPROACH' : 'PENDEKATAN KAMI'}</p><h2 id="about-approach-title">{english ? 'The details of a good stay' : 'Hal kecil yang membuat nyaman'}</h2><p>{english ? 'A good stay comes from the details you feel throughout the day.' : 'Kenyamanan terasa dari hal-hal yang menemani Anda sepanjang hari.'}</p></div>
      <div className="public-about-approach__list" data-reveal="right">
        <article><h3>{english ? 'Comfort in every room' : 'Nyaman di setiap kamar'}</h3><p>{english ? 'Choose the room size and bed arrangement that suit your stay.' : 'Pilih luas kamar dan susunan tempat tidur yang sesuai kebutuhan Anda.'}</p></article>
        <article><h3>{english ? 'Time to unwind' : 'Waktu untuk bersantai'}</h3><p>{english ? 'Enjoy the pool, warm-water bath, and quiet corners around the hotel.' : 'Nikmati kolam renang, pemandian air hangat, dan sudut-sudut tenang di hotel.'}</p></article>
        <article><h3>{english ? 'A clear booking journey' : 'Pemesanan yang jelas'}</h3><p>{english ? 'View room rates and availability before confirming your stay.' : 'Lihat harga dan ketersediaan kamar sebelum mengonfirmasi pemesanan.'}</p></article>
      </div>
    </section>
    <section className="public-about-cta" data-reveal="up"><div><p className="public-eyebrow">VELORA HOTEL</p><h2>{english ? 'Find your place at Velora' : 'Temukan ruang Anda di Velora'}</h2><p>{english ? 'Choose your dates and discover a room for your next stay.' : 'Pilih tanggal dan temukan kamar untuk perjalanan berikutnya.'}</p><a className="public-button public-button--gold" href="/rooms">{english ? 'View rooms' : 'Lihat kamar'} <span aria-hidden="true">→</span></a></div></section>
  </div>;
}

const homeSectionOrder = ['about', 'benefits', 'facilities', 'faq', 'contact', 'footer'];

type WebsiteContent = Site['sections'][number]['structuredContent'];

const defaultHomeContent: Record<Locale, Partial<Record<string, WebsiteContent>>> = {
  id: {
    about: {
      title: 'Tentang Velora Hotel',
      body: 'Rencanakan waktu beristirahat di Velora, baik untuk perjalanan singkat, urusan kerja, maupun liburan bersama keluarga. Jelajahi pilihan kamar dan fasilitas hotel sebelum menentukan jadwal menginap.\n\nBandingkan kapasitas dan tarif kamar, lalu cek ketersediaan sesuai tanggal perjalanan Anda. Setelah memesan, simpan kode reservasi atau tautan pribadi agar detail menginap mudah dibuka kembali.',
    },
    faq: {
      title: 'Jam check-in dan check-out',
      body: 'Check-in mulai pukul 12.00 WIB.\nCheck-out paling lambat pukul 11.00 WIB.\n\nSiapkan identitas pemesan dan kode reservasi saat tiba. Jika berencana datang lebih awal atau membutuhkan waktu tambahan sebelum check-out, hubungi tim hotel untuk menanyakan ketersediaannya.',
    },
    contact: {
      title: 'Hubungi Velora Hotel',
      body: 'Butuh bantuan memilih kamar, menyiapkan kedatangan, atau mengecek detail pemesanan? Hubungi tim Velora melalui WhatsApp atau email. Jika sudah memesan, sertakan kode reservasi agar tim kami lebih mudah menemukan pemesanan Anda.',
    },
  },
  en: {
    about: {
      title: 'About Velora Hotel',
      body: 'Plan a stay at Velora for a short break, a work trip, or time away with the family. Explore the rooms and hotel facilities as you plan your visit.\n\nCompare room capacity and rates, then check availability for your travel dates. Once you have booked, keep your booking code or private link handy so you can check your stay details later.',
    },
    faq: {
      title: 'Check-in and check-out times',
      body: 'Check-in starts at 12:00 noon (WIB).\nCheck-out is by 11:00 a.m. (WIB).\n\nHave your ID and booking code ready when you arrive. If you plan to arrive early or need more time before checking out, contact the hotel to ask about availability.',
    },
    contact: {
      title: 'Contact Velora Hotel',
      body: 'Need help choosing a room, planning your arrival, or checking a booking? Contact the Velora team by WhatsApp or email. If you have already booked, include your booking code so we can find your reservation more easily.',
    },
  },
};

export function PublicContent({ locale }: { locale: Locale }) {
  const { result, retry } = usePublicResource<{ data: Site }>('site');
  const site = result.status === 'ready' ? result.data.data : null;
  const root = window.location.pathname === '/';
  const slug = /^\/rooms\/([a-z0-9-]+)\/?$/.exec(window.location.pathname)?.[1];
  const english = locale === 'en';
  const sections = new Map(site?.sections.filter(section => section.locale === locale)
    .map(section => [section.sectionKey, section.structuredContent]));
  const hero = sections.get('hero');
  const currency = site?.currency ?? 'IDR';
  if (window.location.pathname === '/about') return <AboutPage locale={locale} site={site} />;
  if (window.location.pathname === '/track-booking') return <section className="public-track-page" aria-labelledby="track-page-title">
    <div className="public-track-content">
      <p className="public-eyebrow">{english ? 'YOUR STAY' : 'MASA MENGINAP ANDA'}</p>
      <h1 id="track-page-title">{english ? 'Your stay, within reach' : 'Lacak reservasi Anda'}</h1>
      <p className="public-track-intro">{english ? 'Use your private link or enter your booking code and booking email to see your stay details.' : 'Gunakan tautan pribadi atau masukkan kode reservasi dan email pemesan untuk melihat detail menginap.'}</p>
      <TrackBooking english={english} />
    </div>
    <div className="public-track-images">
      <img src="/velora-reception.webp" alt={english ? 'Velora reception desk at dusk' : 'Meja resepsionis Velora saat senja'} fetchPriority="high" />
      <img src="/velora-dusk.jpg" alt={english ? 'Velora hotel beside the pool at dusk' : 'Hotel Velora di tepi kolam saat senja'} loading="lazy" />
    </div>
  </section>;

  if (slug) return <section className="public-task-page public-room-detail">
    <a href="/rooms" className="public-text-link">{english ? '← All rooms' : '← Semua kamar'}</a>
    <RoomDetail slug={slug} locale={locale} currency={currency} />
  </section>;

  if (!root) return <div className="public-rooms-page" id="rooms">
    <section className="public-rooms-hero" aria-labelledby="rooms-page-title">
      <img src="/velora-about.webp" alt="" fetchPriority="high" />
      <div className="public-rooms-hero__content">
        <p className="public-eyebrow">{site?.name ?? 'VELORA HOTEL'}</p>
        <h1 id="rooms-page-title">{english ? 'A room for every way to stay' : 'Temukan kamar yang terasa tepat'}</h1>
        <p>{english ? 'Explore our rooms and suites, then choose the dates that suit your stay.' : 'Jelajahi pilihan kamar dan suite Velora, lalu tentukan tanggal menginap yang sesuai.'}</p>
      </div>
    </section>
    <div className="public-rooms-page__body">
      <section id="availability" className="public-rooms-search" aria-labelledby="rooms-search-title">
        <div className="public-rooms-search__heading"><p className="public-eyebrow">{english ? 'PLAN YOUR STAY' : 'RENCANAKAN MASA MENGINAP'}</p><h2 id="rooms-search-title">{english ? 'Check your dates' : 'Pilih tanggal menginap'}</h2></div>
        <AvailabilitySearch locale={locale} currency={currency} />
      </section>
      <section className="public-rooms-catalog" aria-labelledby="room-title">
        <div className="public-rooms-catalog__heading"><div><p className="public-eyebrow">{english ? 'ROOMS & SUITES' : 'KAMAR & SUITE'}</p><h2 id="room-title">{english ? 'Explore the rooms' : 'Jelajahi pilihan kamar'}</h2></div><p>{english ? 'Compare the space, capacity, and nightly rate before booking.' : 'Bandingkan ruang, kapasitas, dan tarif per malam sebelum memesan.'}</p></div>
        <CatalogList locale={locale} currency={currency} />
      </section>
    </div>
  </div>;

  const title = hero?.title ?? (english ? 'A place to\nunwind.' : 'Ruang untuk\nberistirahat.');
  const body = hero?.body ?? (english
    ? 'A comfortable, modern stay for the moments you want to remember.'
    : 'Pengalaman menginap yang nyaman, modern, dan tak terlupakan.');
  return <>
    <section className="public-hero">
      <img src={hero?.imageUrl ?? '/velora-dusk.jpg'} alt={hero?.imageAlt ?? ''} aria-hidden={!hero?.imageUrl} fetchPriority="high" decoding="async" />
      <div className="public-hero__content">
        <p className="public-eyebrow">{english ? 'VELORA HOTEL · A PLACE TO UNWIND' : 'VELORA HOTEL · RUANG UNTUK BERISTIRAHAT'}</p>
        <h1>{title.split('\n').map((line, index) => <span key={index}>{index > 0 && <><br /><em>{line}</em></>}{index === 0 && line}</span>)}</h1>
        <p className="public-hero__copy">{body}</p>
        <div className="public-hero__actions"><a className="public-button public-button--gold" href="#availability">{english ? 'Book now' : 'Pesan kamar'} <span aria-hidden="true">→</span></a><a className="public-button public-button--outline" href="#rooms">{english ? 'Explore rooms' : 'Lihat kamar'}</a></div>
      </div>
      <a className="public-hero__scroll" href="#availability">{english ? 'Explore your stay' : 'Jelajahi pengalaman'} <span aria-hidden="true">↓</span></a>
      {!hero?.imageUrl && <span className="public-hero__caption">{english ? 'Illustrative hotel image' : 'Gambar ilustrasi hotel'}</span>}
    </section>
    <section id="availability" className="public-booking-section" aria-labelledby="availability-title" data-reveal="up">
      <div className="public-section-heading"><p className="public-eyebrow">{english ? 'PLAN YOUR STAY' : 'RENCANAKAN MENGINAP'}</p><h2 id="availability-title">{english ? 'Find your dates' : 'Cari tanggal menginap'}</h2><p className="public-booking-intro">{english ? 'Choose your dates and the room that feels right.' : 'Pilih tanggal dan kamar yang sesuai untuk Anda.'}</p></div>
      <AvailabilitySearch locale={locale} currency={currency} />
    </section>
    {result.status !== 'ready' && <div className="public-feedback"><Feedback status={result.status} locale={locale} retry={retry} /></div>}
    <section className="public-benefits" aria-label={english ? 'Velora Hotel benefits' : 'Keunggulan Velora Hotel'}>
      {[
        [english ? 'Explore rooms' : 'Jelajahi kamar', english ? 'Compare room types, capacity and rates.' : 'Bandingkan tipe, kapasitas, dan harga kamar.', 'room'],
        [english ? 'Check availability' : 'Cek ketersediaan', english ? 'Find a room for your dates and guests.' : 'Cari kamar sesuai tanggal dan jumlah tamu.', 'calendar'],
        [english ? 'Book your stay' : 'Pesan kamar', english ? 'Complete your reservation in clear steps.' : 'Selesaikan reservasi dengan langkah yang jelas.', 'booking'],
        [english ? 'Track your booking' : 'Lacak reservasi', english ? 'Review your reservation with your booking code.' : 'Periksa reservasi dengan kode pemesanan.', 'track'],
      ].map(([title, description, icon]) => <article key={title} data-reveal="up">
        <span className="public-benefit-icon" aria-hidden="true"><svg viewBox="0 0 24 24">{icon === 'room' ? <><path d="M3 19v-8M3 15h18v4M21 19v-7a3 3 0 0 0-3-3h-5v6M3 12h10M7 12V9a2 2 0 0 0-2-2H3" /></> : icon === 'calendar' ? <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18m-13 5 2 2 5-5" /></> : icon === 'booking' ? <><path d="M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21V3Z" /><path d="M9 8h6M9 12h6" /></> : <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 9h10M7 13h6m4 5 2 2 3-3" /></>}</svg></span>
        <div><h2>{title}</h2><p>{description}</p></div>
      </article>)}
    </section>
    <section id="rooms" className="public-section public-rooms-section" aria-labelledby="room-title">
      <div className="public-section-heading" data-reveal="up"><p className="public-eyebrow">{english ? 'ROOMS & SUITES' : 'KAMAR & SUITE'}</p><h2 id="room-title">{english ? 'Choose your room' : 'Pilih tipe kamar'}</h2><p>{english ? 'Discover an inviting room for a considered, comfortable stay.' : 'Temukan kamar yang nyaman untuk pengalaman menginap yang lebih baik.'}</p><a className="public-text-link" href="/rooms">{english ? 'View all rooms' : 'Lihat semua kamar'} <span aria-hidden="true">→</span></a></div>
      <CatalogList locale={locale} currency={currency} reveal />
    </section>
    {homeSectionOrder.map(key => {
      const content = sections.get(key) ?? defaultHomeContent[locale][key];
      if (!content) return null;
      const body = key === 'contact' ? content.body.split('\n').filter(line =>
        !/^\s*(?:telepon|phone|whatsapp|email|reservations|alamat|sample address|address)\b.*:/i.test(line)).join('\n').trim()
        || defaultHomeContent[locale].contact?.body : content.body;
      return <section key={key} id={key === 'about' || key === 'contact' ? key : undefined} className="public-editorial-section" data-reveal="up">
        {content.imageUrl && <img className="public-editorial-image" src={content.imageUrl} alt={content.imageAlt ?? ''} loading="lazy" />}
        <p className="public-eyebrow">VELORA HOTEL</p><h2>{content.title}</h2>
        {key === 'contact' ? <div className="public-editorial-copy"><p>{body}</p><HotelContact english={english} /></div>
          : <p className="public-editorial-copy">{body}</p>}
      </section>;
    })}
    {site && <section id="facilities" className="public-section public-facilities" aria-labelledby="facility-title">
      <div className="public-section-heading" data-reveal="up"><p className="public-eyebrow">{english ? 'AT VELORA' : 'DI VELORA'}</p><h2 id="facility-title">{english ? 'Hotel facilities' : 'Fasilitas hotel'}</h2><p>{english ? 'Explore spaces to stay active, dine, and unwind during your stay.' : 'Jelajahi ruang untuk berolahraga, bersantap, dan bersantai selama menginap.'}</p></div>
      {site.facilities?.length ? <ul>{site.facilities.map(facility => <li key={facility.id} data-reveal="up">{facility.imageUrl && <img className="public-facility-image" src={facility.imageUrl} alt={english ? facility.imageAltEn ?? facility.nameEn : facility.imageAltId ?? facility.nameId} loading="lazy" />}<h3>{english ? facility.nameEn : facility.nameId}</h3><p>{english ? facility.descriptionEn : facility.descriptionId}</p></li>)}</ul> : <div className="public-empty-state public-facilities-empty" role="status"><span className="public-empty-state__mark" aria-hidden="true">✦</span><div><h3>{english ? 'Facilities will appear here' : 'Informasi fasilitas segera hadir'}</h3><p>{english ? 'Hotel facilities have not been published yet.' : 'Informasi fasilitas belum dipublikasikan.'}</p></div></div>}
    </section>}
    <section className="public-final-cta" data-reveal="up"><div><p className="public-eyebrow">{english ? 'YOUR NEXT STAY' : 'PENGALAMAN BERIKUTNYA'}</p><h2>{english ? 'Make room for a better stay.' : 'Temukan ruang untuk beristirahat.'}</h2><p>{english ? 'Choose your dates and discover your stay at Velora Hotel.' : 'Pilih tanggal menginap dan temukan kenyamanan di Velora Hotel.'}</p><a className="public-button public-button--gold" href="#availability">{english ? 'Find a room' : 'Cari kamar'} <span aria-hidden="true">→</span></a></div></section>
  </>;
}
