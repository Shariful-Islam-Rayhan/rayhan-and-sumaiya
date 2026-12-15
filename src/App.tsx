import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Heart,
  MailOpen,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GoldDustCanvas } from './components/GoldDustCanvas';
import { RomanticAudioPlayer } from './ambientMusic';

type Lang = 'bn' | 'en';

const BASE = import.meta.env.BASE_URL;
const START_DATE = new Date('2022-08-12T00:00:00+06:00');
const AUTO_SCROLL_SPEED = 48; // Smooth px/sec reading pace

const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
function fmtNum(n: number, lang: Lang): string {
  const s = String(n).padStart(2, '0');
  if (lang === 'en') return s;
  return s.replace(/\d/g, (d) => bnDigits[Number(d)]);
}

function getElapsed(now: Date) {
  let years = now.getFullYear() - START_DATE.getFullYear();
  let months = now.getMonth() - START_DATE.getMonth();
  let days = now.getDate() - START_DATE.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const diffMs = Math.max(0, now.getTime() - START_DATE.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600) % 24;
  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  return { years, months, days, hours, minutes, seconds, totalDays };
}

interface TimelineItem {
  id: string;
  dateEn: string;
  dateBn: string;
  titleEn: string;
  titleBn: string;
  textEn: string;
  textBn: string;
  photo: string;
  objectPos?: string;
}

const TIMELINE: TimelineItem[] = [
  {
    id: 'begin',
    dateEn: '12 August 2022',
    dateBn: '১২ আগস্ট ২০২২',
    titleEn: 'Where Forever Began',
    titleBn: 'যেখান থেকে আমাদের শুরু',
    textEn:
      'From the very first moment our hands met under warm golden lights, you became my favorite place in the world.',
    textBn:
      'সোনালি আলোর নিচে প্রথম যেদিন তোমার হাত ধরেছিলাম, সেদিনই বুঝে গিয়েছিলাম তুমিই আমার পৃথিবী।',
    photo: `${BASE}photos/aug2022.jpg`,
    objectPos: 'object-top',
  },
  {
    id: 'colors',
    dateEn: 'October 2022',
    dateBn: 'অক্টোবর ২০২২',
    titleEn: 'Colors of Togetherness',
    titleBn: 'আমাদের রঙিন দিনগুলো',
    textEn:
      'Every celebration became brighter with your smile. Standing beside you made ordinary days feel like festivals.',
    textBn:
      'তোমার হাসিতেই প্রতিটি উৎসব আরও উজ্জ্বল হয়ে ওঠে। তুমি পাশে থাকলে সাধারণ দিনগুলোও উৎসব মনে হয়।',
    photo: `${BASE}photos/oct2022.jpg`,
    objectPos: 'object-top',
  },
  {
    id: 'promise',
    dateEn: 'June 2023',
    dateBn: 'জুন ২০২৩',
    titleEn: 'A Promise Kept Every Day',
    titleBn: 'প্রতিদিনের সেই প্রতিশ্রুতি',
    textEn:
      'I promised to stand by you, laugh with you, and choose you again and again — in every season of life.',
    textBn:
      'কথা দিয়েছিলাম জীবনের প্রতিটি ঋতুতে, প্রতিটি হাসি-কান্নায়, বারবার তোমাকেই বেছে নেব।',
    photo: `${BASE}photos/proposal.jpg`,
    objectPos: 'object-center',
  },
  {
    id: 'always',
    dateEn: 'Through Every Chapter',
    dateBn: 'প্রতিটি অধ্যায়ে',
    titleEn: 'Safe in Each Other’s Arms',
    titleBn: 'একে অপরের নিরাপদ আশ্রয়',
    textEn:
      'Four+ years of quiet prayers, endless laughter, late-night talks, and building a home filled with mercy and warmth.',
    textBn:
      'চার বছরেরও বেশি সময় ধরে ভালোবাসা, হাসি, দোয়া আর একসাথে গড়ে তোলা আমাদের স্বপ্নের সংসার।',
    photo: `${BASE}photos/intimate.jpg`,
    objectPos: 'object-top',
  },
];

const GALLERY = [
  { src: `${BASE}photos/hero.jpg`, capEn: 'Golden Hour With You', capBn: 'তোমার সাথে সোনালি বিকেল' },
  { src: `${BASE}photos/aug2022.jpg`, capEn: 'August 2022', capBn: 'আগস্ট ২০২২' },
  { src: `${BASE}photos/oct2022.jpg`, capEn: 'Festive Smiles', capBn: 'উৎসবের হাসি' },
  { src: `${BASE}photos/proposal.jpg`, capEn: 'Forever Yes', capBn: 'চিরদিনের প্রতিশ্রুতি' },
  { src: `${BASE}photos/intimate.jpg`, capEn: 'My Safe Place', capBn: 'আমার নিরাপদ আশ্রয়' },
  { src: `${BASE}photos/family.jpg`, capEn: 'Our Little World', capBn: 'আমাদের ছোট্ট পৃথিবী' },
];

export default function App() {
  const [opened, setOpened] = useState(false);
  const [gateHidden, setGateHidden] = useState(false);
  const [lang, setLang] = useState<Lang>('bn'); // Starts in Bangla!
  const [muted, setMuted] = useState(false);
  const [autoScroll, setAutoScroll] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [lightbox, setLightbox] = useState<{ src: string; cap: string } | null>(null);
  const [now, setNow] = useState(() => new Date());
  const audioRef = useRef<RomanticAudioPlayer | null>(null);
  const accScrollRef = useRef(0);
  const lastTsRef = useRef<number | null>(null);
  const pausedByHoverRef = useRef(false);
  const pausedByTouchRef = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Scroll-reveal observer for staggered reading animations
  useEffect(() => {
    if (!gateHidden) return;
    const els = document.querySelectorAll('.reveal');
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add('is-visible');
        });
      },
      { threshold: 0.1 }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [gateHidden]);

  // Rock-solid auto-scroll using instant fractional accumulator (never interrupted by micro-touches)
  useEffect(() => {
    if (!autoScroll || !gateHidden || lightbox) {
      lastTsRef.current = null;
      return;
    }

    accScrollRef.current = window.scrollY;
    let rafId = 0;

    const tick = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = Math.min((ts - lastTsRef.current) / 1000, 0.08);
      lastTsRef.current = ts;

      // Pause while mouse hovers over a photo/section or finger touches the screen
      if (pausedByHoverRef.current || pausedByTouchRef.current) {
        accScrollRef.current = window.scrollY;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      if (accScrollRef.current >= maxScroll - 2) {
        setAutoScroll(false);
        return;
      }

      accScrollRef.current += AUTO_SCROLL_SPEED * dt;
      window.scrollTo({ top: Math.round(accScrollRef.current), behavior: 'instant' as ScrollBehavior });
      rafId = requestAnimationFrame(tick);
    };

    const onTouchStart = () => {
      pausedByTouchRef.current = true;
      accScrollRef.current = window.scrollY;
    };
    const onTouchEnd = () => {
      pausedByTouchRef.current = false;
      accScrollRef.current = window.scrollY;
      lastTsRef.current = null;
    };
    const onWheel = () => {
      accScrollRef.current = window.scrollY;
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('wheel', onWheel);
    };
  }, [autoScroll, gateHidden, lightbox]);

  const elapsed = useMemo(() => getElapsed(now), [now]);

  const handleOpen = () => {
    setOpened(true);
    if (!audioRef.current) {
      audioRef.current = new RomanticAudioPlayer();
    }
    audioRef.current.start();
    audioRef.current.setMuted(muted);

    // Wait for velvet curtain split (1.1s), then reveal site and begin smooth auto-scroll shortly after
    window.setTimeout(() => {
      setGateHidden(true);
      window.setTimeout(() => {
        accScrollRef.current = window.scrollY;
        setAutoScroll(true);
      }, 900);
    }, 1050);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (!audioRef.current) {
      audioRef.current = new RomanticAudioPlayer();
      audioRef.current.start();
    }
    audioRef.current.setMuted(next);
  };

  const toggleAutoScroll = () => {
    if (!autoScroll) {
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      if (window.scrollY >= maxScroll - 10) {
        window.scrollTo({ top: 0, behavior: 'auto' });
        accScrollRef.current = 0;
      } else {
        accScrollRef.current = window.scrollY;
      }
    }
    setAutoScroll((prev) => !prev);
  };

  const isBn = lang === 'bn';

  return (
    <div className="relative min-h-screen bg-[#0D070A] text-[#FAF4EC] overflow-x-clip">
      <GoldDustCanvas />

      {/* Royal Double-Curtain Opening Gate */}
      {!gateHidden && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden">
          {/* Left Velvet Curtain */}
          <div
            className={`curtain-panel fixed inset-y-0 left-0 w-1/2 bg-[linear-gradient(110deg,#12070D_0%,#2A1120_85%,#3A182B_100%)] border-r border-[#D4AF6A]/45 ${
              opened ? 'curtain-left-open' : ''
            }`}
          />
          {/* Right Velvet Curtain */}
          <div
            className={`curtain-panel fixed inset-y-0 right-0 w-1/2 bg-[linear-gradient(250deg,#12070D_0%,#2A1120_85%,#3A182B_100%)] border-l border-[#D4AF6A]/45 ${
              opened ? 'curtain-right-open' : ''
            }`}
          />

          {/* Center Ornate Card */}
          <div
            className={`relative z-10 w-[calc(100%-2.5rem)] max-w-[430px] rounded-[2rem] border border-[#D4AF6A]/55 bg-[#160B11]/95 px-7 py-12 text-center shadow-[0_30px_100px_rgba(0,0,0,0.75)] backdrop-blur-md transition-all duration-700 ${
              opened ? 'opacity-0 scale-90 pointer-events-none' : 'opacity-100 scale-100'
            }`}
          >
            <div className="absolute inset-3 rounded-[1.5rem] border border-[#D4AF6A]/20 pointer-events-none" />

            <div className="relative z-10">
              <div className="relative inline-flex items-center justify-center w-24 h-24 rounded-full mb-6 animate-float">
                <span className="absolute inset-0 rounded-full border border-[#D4AF6A]/55 animate-pulse-ring" />
                <span className="absolute inset-1 rounded-full border border-[#D4AF6A]/40 bg-[#D4AF6A]/10" />
                <span className="font-script text-4xl text-gold-gradient leading-none pt-1 relative z-10">
                  S&amp;S
                </span>
              </div>

              <p className={`text-xs tracking-[0.22em] text-[#F3DFAC] mb-3 font-medium ${isBn ? 'font-bn' : 'uppercase'}`}>
                {isBn ? 'ভালোবাসার ৪+ বছরের গল্প' : 'A Story of Four+ Years'}
              </p>

              <h1 className="font-serif-en text-4xl sm:text-5xl font-semibold text-[#FAF4EC] leading-tight mb-2">
                Shariful{' '}
                <span className="text-gold-gradient font-script text-5xl sm:text-6xl font-normal">
                  &amp;
                </span>{' '}
                Sumaiya
              </h1>

              <p className={`text-sm text-[#DECFC4]/90 mb-8 tracking-wide ${isBn ? 'font-bn' : ''}`}>
                {isBn ? '১২ আগস্ট ২০২২ থেকে চিরদিন' : 'Since 12 August 2022 · Forever'}
              </p>

              <button
                type="button"
                onClick={handleOpen}
                className={`btn-gold inline-flex items-center gap-2.5 px-8 py-4 rounded-full font-semibold text-sm tracking-wide cursor-pointer ${
                  isBn ? 'font-bn' : ''
                }`}
              >
                <Heart className="w-4 h-4 fill-current" />
                <span>{isBn ? 'আমাদের গল্প খুলুন' : 'Open Our Story'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Centered Mobile-First Vertical Story Column */}
      <div onMouseEnter={() => { pausedByHoverRef.current = true; }}
        onMouseLeave={() => { pausedByHoverRef.current = false; accScrollRef.current = window.scrollY; lastTsRef.current = null; }}
        className="relative z-20 mx-auto w-full max-w-[520px] min-h-screen bg-[linear-gradient(180deg,#160C11_0%,#12090E_50%,#180D13_100%)] shadow-[0_0_100px_rgba(0,0,0,0.7)] sm:border-x border-[#D4AF6A]/15">
        {/* 1. HERO */}
        <section className="relative min-h-[100svh] flex flex-col justify-end overflow-hidden">
          <img
            src={`${BASE}photos/hero.jpg`}
            alt="Shariful Islam Rayhan and Sumaiya Islam"
            className="absolute inset-0 w-full h-full object-cover object-top animate-kenburns"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#12090E] via-[#12090E]/45 to-[#12090E]/20" />
          <div className="absolute inset-4 border border-[#D4AF6A]/30 rounded-[1.5rem] pointer-events-none" />

          <div className="relative z-10 px-6 pb-14 pt-32 text-center reveal is-visible">
            <p className={`reveal-text delay-1 text-xs tracking-[0.22em] text-[#F3DFAC] mb-3 font-medium ${isBn ? 'font-bn' : 'uppercase'}`}>
              {isBn ? '১২ আগস্ট ২০২২ থেকে একসাথে' : 'Together Since 12 August 2022'}
            </p>
            <h1 className="reveal-text delay-2 font-script text-[2.85rem] sm:text-7xl text-gold-gradient leading-[1.08] mb-2 drop-shadow-[0_4px_20px_rgba(0,0,0,0.6)]">
              Shariful &amp; Sumaiya
            </h1>
            <p className={`reveal-text delay-3 text-sm sm:text-base text-[#FAF4EC]/95 max-w-sm mx-auto leading-relaxed ${isBn ? 'font-bn' : 'font-serif-en italic text-lg'}`}>
              {isBn
                ? 'চার বছর, অগণিত হাসি, আর সারাজীবনের ভালোবাসা'
                : 'Four years of love, endless laughter, and a lifetime still to go'}
            </p>

            <a
              href="#counter"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('counter')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className={`reveal-text delay-4 mt-8 inline-flex flex-col items-center gap-1.5 text-xs tracking-[0.22em] text-[#F3DFAC]/90 hover:text-[#D4AF6A] transition-colors ${isBn ? 'font-bn' : 'uppercase'}`}
            >
              <span>{isBn ? 'নিচে নামুন' : 'Scroll'}</span>
              <ChevronDown className="w-4 h-4 animate-bounce" />
            </a>
          </div>
        </section>

        {/* 2. QURANIC BLESSING */}
        <section className="px-5 sm:px-5 sm:px-5 sm:px-6 py-10 sm:py-12 sm:py-14 sm:py-16 text-center reveal">
          <p className="reveal-text delay-1 font-arabic text-2xl sm:text-3xl text-[#F3DFAC] leading-loose mb-5" dir="rtl" lang="ar">
            بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </p>
          <div className="gold-divider reveal-text delay-2 mb-6">
            <Sparkles className="w-4 h-4 text-[#D4AF6A]" />
          </div>
          <p className="reveal-text delay-3 font-arabic text-xl sm:text-2xl text-[#FAF4EC]/95 leading-[2.1] mb-4" dir="rtl" lang="ar">
            وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً
          </p>
          <p className={`reveal-text delay-4 text-xs sm:text-sm text-[#DECFC4]/90 max-w-md mx-auto leading-relaxed ${isBn ? 'font-bn' : 'italic'}`}>
            {isBn
              ? '“এবং তাঁর নিদর্শনাবলীর মধ্যে রয়েছে যে, তিনি তোমাদের জন্য তোমাদের মধ্য থেকেই সঙ্গী সৃষ্টি করেছেন, যাতে তোমরা তাদের কাছে প্রশান্তি পাও এবং তিনি তোমাদের মধ্যে ভালোবাসা ও দয়া সৃষ্টি করেছেন।” — সূরা আর-রূম ৩০:২১'
              : '“And among His signs is that He created for you mates from among yourselves, that you may dwell in tranquility with them; and He placed between you affection and mercy.” — Surah Ar-Rum 30:21'}
          </p>
        </section>

        {/* 3. LIVE 4-YEAR LOVE COUNTER */}
        <section id="counter" className="px-5 sm:px-5 sm:px-6 py-10 sm:py-12 sm:py-14 text-center reveal">
          <p className={`reveal-text delay-1 text-xs tracking-[0.2em] text-[#D4AF6A] mb-2 ${isBn ? 'font-bn' : 'uppercase'}`}>
            {isBn ? 'আমাদের একসাথে পথচলা' : 'Every Moment Together'}
          </p>
          <h2 className={`reveal-text delay-2 text-3xl sm:text-4xl font-semibold text-[#FAF4EC] mb-3 ${isBn ? 'font-bn' : 'font-serif-en'}`}>
            {isBn ? '১২ আগস্ট ২০২২ থেকে' : 'Since 12 August 2022'}
          </h2>
          <p className={`reveal-text delay-3 text-xs text-[#DECFC4]/85 mb-8 ${isBn ? 'font-bn' : ''}`}>
            {isBn
              ? `মোট ${fmtNum(elapsed.totalDays, 'bn')} টি ভালোবাসায় ভরা দিন`
              : `${elapsed.totalDays.toLocaleString()} love-filled days and counting`}
          </p>

          <div className="reveal-text delay-4 grid grid-cols-3 gap-3 max-w-md mx-auto">
            {[
              { v: elapsed.years, en: 'Years', bn: 'বছর' },
              { v: elapsed.months, en: 'Months', bn: 'মাস' },
              { v: elapsed.days, en: 'Days', bn: 'দিন' },
              { v: elapsed.hours, en: 'Hours', bn: 'ঘণ্টা' },
              { v: elapsed.minutes, en: 'Minutes', bn: 'মিনিট' },
              { v: elapsed.seconds, en: 'Seconds', bn: 'সেকেন্ড' },
            ].map((item) => (
              <div
                key={item.en}
                className="rounded-2xl border border-[#D4AF6A]/35 bg-[#1E1119]/90 py-4 px-2 shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
              >
                <div className="font-serif-en text-3xl sm:text-4xl font-bold text-gold-gradient tabular-nums leading-none mb-1.5">
                  {fmtNum(item.v, lang)}
                </div>
                <div className={`text-[11px] tracking-wider text-[#DECFC4]/85 ${isBn ? 'font-bn' : 'uppercase'}`}>
                  {isBn ? item.bn : item.en}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. FOUR-YEAR STORY TIMELINE */}
        <section className="px-5 sm:px-5 sm:px-6 py-10 sm:py-12 sm:py-14">
          <div className="text-center mb-10 reveal">
            <p className={`reveal-text delay-1 text-xs tracking-[0.2em] text-[#D4AF6A] mb-2 ${isBn ? 'font-bn' : 'uppercase'}`}>
              {isBn ? 'আমাদের স্মৃতিগুলো' : 'Our Journey'}
            </p>
            <h2 className={`reveal-text delay-2 text-3xl sm:text-4xl font-semibold text-[#FAF4EC] ${isBn ? 'font-bn' : 'font-serif-en'}`}>
              {isBn ? 'চার বছরের ভালোবাসার গল্প' : 'Chapters of Us'}
            </h2>
            <div className="gold-divider reveal-text delay-3 mt-4">
              <Heart className="w-3.5 h-3.5 text-[#D4AF6A] fill-[#D4AF6A]" />
            </div>
          </div>

          <div className="space-y-10">
            {TIMELINE.map((m) => (
              <article
                key={m.id}
                className="reveal rounded-[1.5rem] overflow-hidden border border-[#D4AF6A]/25 bg-[#1B0F16]/90 shadow-[0_18px_45px_rgba(0,0,0,0.45)]"
              >
                <button
                  type="button"
                  onClick={() => setLightbox({ src: m.photo, cap: isBn ? m.titleBn : m.titleEn })}
                  className="block w-full aspect-[4/4.2] overflow-hidden cursor-zoom-in group"
                >
                  <img
                    src={m.photo}
                    alt={m.titleEn}
                    className={`w-full h-full object-cover ${m.objectPos ?? 'object-center'} transition-transform duration-700 group-hover:scale-105`}
                  />
                </button>
                <div className="p-6 text-center">
                  <p className={`reveal-text delay-1 text-xs tracking-[0.18em] text-[#D4AF6A] mb-1.5 ${isBn ? 'font-bn' : 'uppercase'}`}>
                    {isBn ? m.dateBn : m.dateEn}
                  </p>
                  <h3 className={`reveal-text delay-2 text-2xl font-semibold text-[#FAF4EC] mb-2.5 ${isBn ? 'font-bn' : 'font-serif-en'}`}>
                    {isBn ? m.titleBn : m.titleEn}
                  </h3>
                  <p className={`reveal-text delay-3 text-sm text-[#DECFC4]/90 leading-relaxed ${isBn ? 'font-bn' : ''}`}>
                    {isBn ? m.textBn : m.textEn}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 5. OUR LITTLE FAMILY SPOTLIGHT */}
        <section className="px-5 sm:px-5 sm:px-6 py-10 sm:py-12 sm:py-14 reveal">
          <div className="relative rounded-[2rem] overflow-hidden border border-[#D4AF6A]/45 bg-[#160C12] shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
            <button
              type="button"
              onClick={() =>
                setLightbox({
                  src: `${BASE}photos/family.jpg`,
                  cap: isBn ? 'আমাদের ছোট্ট পৃথিবী' : 'Our Greatest Blessing',
                })
              }
              className="block w-full aspect-[4/5] overflow-hidden cursor-zoom-in group"
            >
              <img
                src={`${BASE}photos/family.jpg`}
                alt="Shariful, Sumaiya and their son"
                className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
              />
            </button>
            <div className="p-7 text-center bg-gradient-to-t from-[#12090E] to-[#1A0E15]">
              <p className={`reveal-text delay-1 text-xs tracking-[0.2em] text-[#D4AF6A] mb-2 ${isBn ? 'font-bn' : 'uppercase'}`}>
                {isBn ? 'আমাদের সবচেয়ে বড় উপহার' : 'Our Greatest Blessing'}
              </p>
              <h2 className={`reveal-text delay-2 text-3xl font-semibold text-[#FAF4EC] mb-3 ${isBn ? 'font-bn' : 'font-serif-en'}`}>
                {isBn ? 'আমাদের ছোট্ট পৃথিবী' : 'Our Little Family'}
              </h2>
              <p className={`reveal-text delay-3 text-sm text-[#DECFC4]/90 leading-relaxed ${isBn ? 'font-bn' : ''}`}>
                {isBn
                  ? 'দুইজনের ভালোবাসা থেকে আজ আমরা একটি সুন্দর পরিবার। আল্লাহ আমাদের এই ছোট্ট পৃথিবীটিকে সবসময় হাসি-আনন্দে ভরে রাখুন, আমীন।'
                  : 'What began as two hearts choosing each other has blossomed into the most beautiful family. May Allah always bless our little world with peace, joy, and love.'}
              </p>
            </div>
          </div>
        </section>

        {/* 6. SEALED LOVE LETTER */}
        <section className="px-5 sm:px-5 sm:px-6 py-10 sm:py-12 sm:py-14 reveal">
          <div className="text-center mb-6">
            <p className={`reveal-text delay-1 text-xs tracking-[0.2em] text-[#D4AF6A] mb-2 ${isBn ? 'font-bn' : 'uppercase'}`}>
              {isBn ? 'শুধু তোমার জন্য' : 'For My Dearest Wife'}
            </p>
            <h2 className={`reveal-text delay-2 text-3xl sm:text-4xl font-semibold text-[#FAF4EC] ${isBn ? 'font-bn' : 'font-serif-en'}`}>
              {isBn ? 'মনের ছোট্ট চিঠি' : 'A Letter to Sumaiya'}
            </h2>
          </div>

          {!letterOpen ? (
            <button
              type="button"
              onClick={() => {
                setAutoScroll(false);
                setLetterOpen(true);
              }}
              className="w-full rounded-[1.75rem] border border-[#D4AF6A]/45 bg-[linear-gradient(145deg,#24131D,#160B11)] py-12 px-6 text-center shadow-[0_18px_45px_rgba(0,0,0,0.45)] hover:border-[#F3DFAC] transition-all cursor-pointer group"
            >
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#D4AF6A]/15 border border-[#D4AF6A]/50 text-[#F3DFAC] mb-4 group-hover:scale-110 transition-transform">
                <MailOpen className="w-7 h-7" />
              </div>
              <p className={`text-lg text-[#FAF4EC] font-medium mb-1 ${isBn ? 'font-bn' : 'font-serif-en'}`}>
                {isBn ? 'চিঠিটি খুলে পড়তে এখানে চাপো' : 'Tap to Unseal My Letter'}
              </p>
              <p className={`text-xs text-[#D4AF6A]/90 ${isBn ? 'font-bn' : ''}`}>
                {isBn ? '— ভালোবাসায়, শরীফুল' : '— With all my love, Shariful'}
              </p>
            </button>
          ) : (
            <div className="animate-unfold rounded-[1.75rem] border border-[#D4AF6A]/40 bg-[#FAF4EC] text-[#2A1821] p-7 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
              <p className={`text-sm tracking-wide text-[#8F5E24] font-semibold mb-4 ${isBn ? 'font-bn' : 'uppercase text-xs tracking-[0.22em]'}`}>
                {isBn ? 'প্রিয় সুমাইয়া,' : 'My Dearest Sumaiya,'}
              </p>
              <div className={`space-y-4 text-sm sm:text-[15px] leading-[1.9] text-[#3B2530] ${isBn ? 'font-bn' : 'font-serif-en text-[17px]'}`}>
                {isBn ? (
                  <>
                    <p>
                      ১২ আগস্ট ২০২২ থেকে আজ পর্যন্ত আমার জীবনের প্রতিটি সুন্দর স্মৃতির সাথে জড়িয়ে আছো তুমি। তুমি শুধু আমার স্ত্রী নও—তুমি আমার সবচেয়ে ভালো বন্ধু, আমার শান্তি, আর আমার বাড়ি ফিরে আসার সবচেয়ে সুন্দর কারণ।
                    </p>
                    <p>
                      প্রতিটি কঠিন সময়ে পাশে থাকার জন্য, প্রতিটি হাসি ভাগ করে নেওয়ার জন্য, আর আমাদের জীবনকে এত সুন্দর করে সাজানোর জন্য অসংখ্য ধন্যবাদ।
                    </p>
                    <p>
                      আমাদের আগামী দিনগুলো যেন আরও ভালোবাসা, দোয়া আর আনন্দে ভরে থাকে। আমি তোমাকে চিরদিন ভালোবাসব।
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      From 12 August 2022 to this very second, every beautiful memory I hold has your name written on it. You are not only my wife — you are my best friend, my calm in the storm, and the warmest part of coming home.
                    </p>
                    <p>
                      Thank you for your patience, your laughter, your endless love, and for turning our journey into the most wonderful family I could ever dream of.
                    </p>
                    <p>
                      No matter how many years pass, I will keep choosing you every single morning.
                    </p>
                  </>
                )}
              </div>
              <div className="mt-6 pt-5 border-t border-[#D4AF6A]/40 flex items-end justify-between">
                <div>
                  <p className={`text-xs text-[#7D5868] ${isBn ? 'font-bn' : ''}`}>
                    {isBn ? 'চিরদিন তোমার,' : 'Forever yours,'}
                  </p>
                  <p className="font-script text-3xl text-[#8F1265] leading-none mt-1">Shariful</p>
                </div>
                <Heart className="w-6 h-6 text-[#8F1265] fill-[#8F1265]" />
              </div>
            </div>
          )}
        </section>

        {/* 7. PHOTO GALLERY */}
        <section className="px-5 sm:px-6 py-10 sm:py-12 reveal">
          <div className="text-center mb-7">
            <p className={`reveal-text delay-1 text-xs tracking-[0.2em] text-[#D4AF6A] mb-2 ${isBn ? 'font-bn' : 'uppercase'}`}>
              {isBn ? 'প্রিয় মুহূর্তগুলো' : 'Captured Moments'}
            </p>
            <h2 className={`reveal-text delay-2 text-3xl font-semibold text-[#FAF4EC] ${isBn ? 'font-bn' : 'font-serif-en'}`}>
              {isBn ? 'স্মৃতির অ্যালবাম' : 'Our Gallery'}
            </h2>
          </div>

          <div className="reveal-text delay-3 grid grid-cols-2 gap-3">
            {GALLERY.map((img, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setLightbox({ src: img.src, cap: isBn ? img.capBn : img.capEn })}
                className="relative aspect-[4/5] rounded-2xl overflow-hidden border border-[#D4AF6A]/25 group cursor-zoom-in bg-[#1A0F16]"
              >
                <img
                  src={img.src}
                  alt={img.capEn}
                  className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/75 to-transparent text-left">
                  <span className={`text-[11px] text-[#FAF4EC]/95 font-medium ${isBn ? 'font-bn' : ''}`}>
                    {isBn ? img.capBn : img.capEn}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* 8. CLOSING */}
        <footer className="relative px-6 pt-16 pb-28 text-center reveal">
          <div className="gold-divider reveal-text delay-1 mb-6">
            <Heart className="w-4 h-4 text-[#D4AF6A] fill-[#D4AF6A]" />
          </div>
          <p className="reveal-text delay-2 font-arabic text-2xl text-[#F3DFAC] mb-3" dir="rtl" lang="ar">
            بَارَكَ ٱللَّٰهُ لَنَا فِي حُبِّنَا
          </p>
          <p className="reveal-text delay-3 font-script text-5xl text-gold-gradient mb-2">
            Shariful &amp; Sumaiya
          </p>
          <p className={`reveal-text delay-4 text-xs tracking-[0.22em] text-[#DECFC4]/85 mb-5 ${isBn ? 'font-bn' : 'uppercase'}`}>
            {isBn ? '১২ আগস্ট ২০২২ · চিরদিন একসাথে' : '12 August 2022 · Always & Forever'}
          </p>
          <p className={`reveal-text delay-4 text-[11px] text-[#DECFC4]/60 ${isBn ? 'font-bn' : ''}`}>
            {isBn ? 'ভালোবাসায় তৈরি, শুধু সুমাইয়ার জন্য' : 'Made with love, for Sumaiya Islam'}
          </p>
        </footer>
      </div>

      {/* Floating Bottom-Right Controls */}
      {gateHidden && (
        <div className="fixed bottom-4 right-3.5 sm:bottom-5 sm:right-5 z-40 flex flex-col gap-2">
          <button
            type="button"
            onClick={toggleAutoScroll}
            aria-label={autoScroll ? 'Pause auto scroll' : 'Start auto scroll'}
            title={autoScroll ? 'Pause Auto-Scroll' : 'Play Auto-Scroll'}
            className={`w-11 h-11 rounded-full border backdrop-blur-md text-[#F3DFAC] flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-all cursor-pointer ${
              autoScroll
                ? 'border-[#D4AF6A] bg-[#D4AF6A]/25'
                : 'border-[#D4AF6A]/60 bg-[#1B0F16]/90 hover:border-[#F3DFAC]'
            }`}
          >
            {autoScroll ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === 'bn' ? 'en' : 'bn'))}
            aria-label="Toggle Language"
            className="w-11 h-11 rounded-full border border-[#D4AF6A]/60 bg-[#1B0F16]/90 backdrop-blur-md text-[#F3DFAC] text-[11px] font-bold shadow-[0_8px_24px_rgba(0,0,0,0.5)] hover:border-[#F3DFAC] transition-all cursor-pointer"
          >
            {lang === 'bn' ? 'EN' : 'বাং'}
          </button>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute music' : 'Mute music'}
            className="w-11 h-11 rounded-full border border-[#D4AF6A]/60 bg-[#1B0F16]/90 backdrop-blur-md text-[#F3DFAC] flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.5)] hover:border-[#F3DFAC] transition-all cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      )}

      {/* Photo Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            aria-label="Close"
            onClick={() => setLightbox(null)}
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/10 border border-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightbox.src}
            alt={lightbox.cap}
            className="max-h-[82vh] max-w-full rounded-2xl border border-[#D4AF6A]/35 shadow-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <p className={`mt-4 text-sm text-[#F3DFAC] tracking-wide ${isBn ? 'font-bn' : ''}`}>
            {lightbox.cap}
          </p>
        </div>
      )}
    </div>
  );
}
