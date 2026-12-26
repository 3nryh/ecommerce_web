import { Trending } from '../../features/home/Trending';
import { About } from '../../features/home/About';
import { CareGuide } from '../../features/home/CareGuide';
import { CollectionStrip } from '../../features/home/CollectionStrip';
import { Faq } from '../../features/home/Faq';
import { Hero } from '../../features/home/Hero';
import { Testimonials } from '../../features/home/Testimonials';
import { NewArrivals } from '../../features/home/NewArrivals';

export const Home = () => (
  <>
    <Hero />
    <CollectionStrip />
    <NewArrivals />
    <Trending />
    <Testimonials />
    <CareGuide />
    <About />
    <Faq />
  </>
);
