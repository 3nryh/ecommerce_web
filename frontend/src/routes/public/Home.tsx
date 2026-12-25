import { Trending } from '../../features/home/Trending';
import { About } from '../../features/home/About';
import { CareGuide } from '../../features/home/CareGuide';
import { CollectionStrip } from '../../features/home/CollectionStrip';
import { Faq } from '../../features/home/Faq';
import { Hero } from '../../features/home/Hero';
import { Testimonials } from '../../features/home/Testimonials';

export const Home = () => (
  <>
    <Hero />
    <Trending />
    <CollectionStrip />
    <Testimonials />
    <CareGuide />
    <About />
    <Faq />
  </>
);
