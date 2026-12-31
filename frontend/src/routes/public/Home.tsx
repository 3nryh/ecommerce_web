import { About } from '../../features/home/About';
import { CollectionStrip } from '../../features/home/CollectionStrip';
import { ContactSection } from '../../features/home/ContactSection';
import { Faq } from '../../features/home/Faq';
import { Hero } from '../../features/home/Hero';
import { Testimonials } from '../../features/home/Testimonials';
import { NewArrivals } from '../../features/home/NewArrivals';
import { useReveal } from '../../hooks/useReveal';

export const Home = () => {
  useReveal();
  return (
    <>
      <Hero />
      <CollectionStrip />
      <NewArrivals />
      <About />
      <Testimonials />
      <Faq />
      <ContactSection />
    </>
  );
};
