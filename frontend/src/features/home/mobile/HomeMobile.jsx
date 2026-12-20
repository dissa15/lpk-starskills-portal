import { useHomeScroll } from '../shared/useHomeScroll';
import HeroMobile from './HeroMobile';
import StatsCardMobile from './StatsCardMobile';
import AboutMobile from './AboutMobile';
import VisionMissionMobile from './VisionMissionMobile';
import TrendMobile from './TrendMobile';
import ProgramsMobile from './ProgramsMobile';
import NewsMobile from './NewsMobile';
import ArticlesMobile from './ArticlesMobile';
import TestimonialsMobile from './TestimonialsMobile';

/** Beranda versi mobile (< 768px). Data sama dengan versi desktop. */
export default function HomeMobile({ data }) {
  useHomeScroll();

  // "Daftar Sekarang" di hero: gulir ke daftar program
  const scrollToPrograms = () => {
    const el = document.getElementById('program-unggulan');
    if (!el) return;
    const header = document.querySelector('header');
    const top = el.getBoundingClientRect().top + window.scrollY - ((header?.getBoundingClientRect().bottom ?? 70) + 8);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <div className="overflow-x-hidden">
      <HeroMobile {...data} onRegister={scrollToPrograms} />
      <StatsCardMobile {...data} />
      <AboutMobile {...data} />
      <VisionMissionMobile {...data} />
      <TrendMobile />
      <ProgramsMobile {...data} />
      <NewsMobile {...data} />
      <ArticlesMobile {...data} />
      <TestimonialsMobile {...data} />
    </div>
  );
}
