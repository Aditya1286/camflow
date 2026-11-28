import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const SLIDES = [
  {
    title: 'Welcome Back',
    subtitle: 'Your hackathons, teams, commits, and deadlines — all in one place.',
    image:
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1400&q=80',
  },
  {
    title: 'Ship Every Sprint',
    subtitle: 'Real-time 24h/36h/48h countdowns, emergency blockers, and demo readiness.',
    image:
      'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1400&q=80',
  },
  {
    title: 'Verify Real Proof',
    subtitle: 'Official GitHub commits, PR reviews, LeetCode stats, and mentor approvals.',
    image:
      'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1400&q=80',
  },
];

export function AuthCarouselLayout({ children }: { children: React.ReactNode }) {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const current = SLIDES[activeSlide];

  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-[#1E1E1E] text-[#C0C0C0]">
      {/* Left 50%: Carousel Panel */}
      <div className="relative h-64 w-full overflow-hidden lg:h-auto lg:w-1/2 shrink-0 bg-[#161616]">
        <AnimatePresence mode="wait">
          <motion.img
            key={current.image}
            src={current.image}
            alt={current.title}
            initial={{ opacity: 0.2, scale: 1.04 }}
            animate={{ opacity: 0.55, scale: 1 }}
            exit={{ opacity: 0.2 }}
            transition={{ duration: 0.7 }}
            className="absolute inset-0 h-full w-full object-cover grayscale contrast-110"
          />
        </AnimatePresence>

        {/* Charcoal + Signal Red Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#161616] via-[#1E1E1E]/60 to-[#161616]/70" />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#E63946]/15 via-transparent to-transparent" />

        <div className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-10">
          <Link to="/" className="inline-flex items-center gap-3 w-fit">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E63946] font-bold text-white shadow-md shadow-[#E63946]/30">
              CF
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white">
                Campus<span className="text-[#E63946]">Flow</span>
              </h2>
              <p className="text-xs text-[#C0C0C0]">
                Student Project Execution Platform
              </p>
            </div>
          </Link>

          <div className="space-y-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.title}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.35 }}
              >
                <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                  {current.title}
                </h1>
                <p className="mt-1.5 max-w-md text-xs sm:text-sm text-[#DCDCDC]">
                  {current.subtitle}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Carousel Indicators */}
            <div className="flex items-center gap-2 pt-1">
              {SLIDES.map((s, idx) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-1 rounded-full transition-all cursor-pointer ${
                    idx === activeSlide
                      ? 'w-10 bg-[#E63946]'
                      : 'w-6 bg-[#C0C0C0]/40 hover:bg-[#C0C0C0]/70'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right 50%: Auth Form Panel */}
      <div className="flex flex-1 flex-col items-center justify-center bg-[#1E1E1E] px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">{children}</div>
        <p className="mt-6 text-center text-xs text-[#757575]">
          © {new Date().getFullYear()} CampusFlow • Trusted by student hackathon & capstone teams
        </p>
      </div>
    </div>
  );
}
