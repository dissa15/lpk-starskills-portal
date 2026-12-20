import { useHomeScroll } from '../shared/useHomeScroll';
import HeroSection from './HeroSection';
import AboutSection from './AboutSection';
import VisionMissionSection from './VisionMissionSection';
import StatsRibbonSection from './StatsRibbonSection';
import TrendSection from './TrendSection';
import ProgramsSection from './ProgramsSection';
import NewsSection from './NewsSection';
import ArticlesSection from './ArticlesSection';
import TestimonialsSection from './TestimonialsSection';

/** Beranda versi desktop (>= 768px). Tampilan sama dengan versi sebelumnya. */
export default function HomeDesktop({ data }) {
  useHomeScroll();
  return (
    <div className="overflow-x-hidden">
      <HeroSection {...data} />
      <AboutSection {...data} />
      <VisionMissionSection {...data} />
      <StatsRibbonSection {...data} />
      <TrendSection />
      <ProgramsSection {...data} />
      <NewsSection {...data} />
      <ArticlesSection {...data} />
      <TestimonialsSection {...data} />
    </div>
  );
}
