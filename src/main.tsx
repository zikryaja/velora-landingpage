import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import id from './locales/id';
import en from './locales/en';
import { PublicContent } from './PublicContent';
import { CursorTrail } from './CursorTrail';
import { ScrollMotion } from './ScrollMotion';
import './styles.css';
import './public.css';
import './public-home.css';
import './public-detail.css';
import './public-footer.css';
import { HotelContact } from './HotelContact';
import './public-type.css';
import './public-checkout.css';
import './public-about.css';
import './public-rooms-page.css';
import './cursor-trail.css';
import './public-nav-active.css';
import './public-track.css';
import './public-motion.css';
import './public-facilities.css';
import './public-availability.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing application root');

type Preferences = { theme: 'light' | 'dark'; locale: 'id' | 'en' };

function PublicBrand() {
  return <a className="public-brand" href="/" aria-label="Velora Hotel home">
    <svg viewBox="0 0 48 56" aria-hidden="true"><path d="M4.5 5.5 23.5 49 42.5 5.5" /><path d="M12.5 6 23.5 31.5 34.8 6" /></svg>
    <span>Velora<small>HOTEL</small></span>
  </a>;
}

function App() {
  const documentRoot = document.documentElement;
  documentRoot.lang = 'id';
  const [preferences, setPreferences] = useState<Preferences>(() => ({
    theme: documentRoot.dataset.theme === 'dark' ? 'dark' : 'light',
    locale: 'id',
  }));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const messages = preferences.locale === 'en' ? en : id;
  const english = preferences.locale === 'en';
  const currentPath = window.location.pathname;

  function updatePreferences(next: Preferences) {
    documentRoot.dataset.theme = next.theme;
    documentRoot.lang = next.locale;
    setPreferences(next);
    try {
      localStorage.setItem('velora.preferences', JSON.stringify(next));
    } catch {
      // Preferences still apply for the current page when storage is unavailable.
    }
  }

  return (
    <div className="public-site" data-motion-page={currentPath === '/' ? 'home' : currentPath === '/about' ? 'about' : undefined}>
      <CursorTrail />
      {(currentPath === '/' || currentPath === '/about') && <ScrollMotion home={currentPath === '/'} />}
      <a className="public-skip" href="#main-content">{english ? 'Skip to content' : 'Lewati ke konten'}</a>
      <header className="public-header" data-home={['/', '/rooms', '/about'].includes(window.location.pathname)}>
        <PublicBrand />
        <button className="public-menu-toggle" type="button" aria-expanded={mobileMenuOpen}
          aria-controls="public-navigation" onClick={() => setMobileMenuOpen(value => !value)}>
          {mobileMenuOpen ? (english ? 'Close' : 'Tutup') : 'Menu'}
        </button>
        <nav id="public-navigation" className="public-nav" data-open={mobileMenuOpen} aria-label={english ? 'Main navigation' : 'Navigasi utama'}>
          <a href="/" aria-current={currentPath === '/' ? 'page' : undefined} onClick={() => setMobileMenuOpen(false)}>{english ? 'Home' : 'Beranda'}</a>
          <a href="/rooms" aria-current={currentPath === '/rooms' || currentPath.startsWith('/rooms/') ? 'page' : undefined} onClick={() => setMobileMenuOpen(false)}>{english ? 'Rooms' : 'Kamar'}</a>
          <a href="/#facilities" onClick={() => setMobileMenuOpen(false)}>{english ? 'Facilities' : 'Fasilitas'}</a>
          <a href="/about" aria-current={currentPath === '/about' ? 'page' : undefined} onClick={() => setMobileMenuOpen(false)}>{english ? 'About us' : 'Tentang kami'}</a>
          <a href="/track-booking" aria-current={currentPath === '/track-booking' ? 'page' : undefined} onClick={() => setMobileMenuOpen(false)}>{english ? 'Track booking' : 'Lacak reservasi'}</a>
          <a className="public-nav-login" href={import.meta.env.VITE_DASHBOARD_URL || 'http://localhost:5173/login'} onClick={() => setMobileMenuOpen(false)}>{english ? 'Sign in' : 'Masuk'}</a>
          <a className="public-nav-booking" href="/#availability" onClick={() => setMobileMenuOpen(false)}>{english ? 'Book now' : 'Pesan kamar'} <span aria-hidden="true">→</span></a>
        </nav>
        <div className="public-header-actions">
          <a className="public-login-link" href={import.meta.env.VITE_DASHBOARD_URL || 'http://localhost:5173/login'}>{english ? 'Sign in' : 'Masuk'}</a>
          <a className="public-button public-button--gold public-header-booking" href={['/', '/rooms'].includes(window.location.pathname) || window.location.pathname.startsWith('/rooms/') ? '#availability' : '/#availability'}>{english ? 'Book now' : 'Pesan kamar'} <span aria-hidden="true">→</span></a>
        </div>
      </header>
      <main id="main-content" className="public-main"><PublicContent locale={preferences.locale} /></main>
      <footer className="public-footer">
        <div className="public-footer-main">
          <div className="public-footer-intro">
            <PublicBrand />
            <p>{english ? 'A considered stay, made for moments of rest.' : 'Tempat beristirahat dengan nyaman, di setiap perjalanan.'}</p>
          </div>
          <nav aria-label={english ? 'Footer navigation' : 'Navigasi footer'}>
            <h2>{english ? 'Explore' : 'Jelajahi'}</h2>
            <a href="/rooms">{english ? 'Rooms & suites' : 'Kamar & suite'}</a>
            <a href="/#facilities">{english ? 'Facilities' : 'Fasilitas'}</a>
            <a href="/track-booking">{english ? 'Track reservation' : 'Lacak reservasi'}</a>
            <a href="/about">{english ? 'About us' : 'Tentang kami'}</a>
          </nav>
          <div className="public-footer-stay">
            <h2>{english ? 'Plan your stay' : 'Rencanakan menginap'}</h2>
            <p>{english ? 'Find a room for your dates at Velora.' : 'Pilih tanggal dan temukan kamar yang sesuai.'}</p>
            <a href="/#availability">{english ? 'Check availability' : 'Cek ketersediaan'} <span aria-hidden="true">↗</span></a>
            <h2 className="public-footer-contact-title">{english ? 'Contact Velora' : 'Hubungi Velora'}</h2>
            <HotelContact english={english} />
          </div>
        </div>
        <div className="public-footer-bottom">
          <small>© {new Date().getFullYear()} Velora Hotel</small>
          <div className="public-footer-preferences">
            <label>{messages.theme}<select aria-label={messages.theme} value={preferences.theme}
              onChange={event => updatePreferences({ ...preferences, theme: event.target.value === 'dark' ? 'dark' : 'light' })}>
              <option value="light">{messages.light}</option><option value="dark">{messages.dark}</option>
            </select></label>
          </div>
        </div>
      </footer>
    </div>
  );
}

createRoot(root).render(<App />);
