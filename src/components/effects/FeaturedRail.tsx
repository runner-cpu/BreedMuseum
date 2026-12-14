import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BreedImage } from '@/components/common/BreedImage';
import { useSettings } from '@/contexts/AppSettings';
import { HOME_FEATURED } from '@/data/homeHighlights';
import { categoryLabel, provinceLabel } from '@/lib/displayLabels';

export default function FeaturedRail() {
  const { t, language } = useSettings();
  const ref = useRef<HTMLDivElement>(null);
  const [start, setStart] = useState(true);
  const [end, setEnd] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    const sync = () => {
      setStart(el.scrollLeft < 2);
      setEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 2);
    };
    sync();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(sync);
    observer?.observe(el);
    el.addEventListener('scroll', sync, { passive: true });
    return () => { observer?.disconnect(); el.removeEventListener('scroll', sync); };
  }, []);
  const slide = (direction: number) => {
    const rail = ref.current!;
    rail.scrollBy({ left: direction * rail.clientWidth * 0.8, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  return (
    <section className="foyer-section" aria-labelledby="featured-title">
      <div className="foyer-heading">
        <h2 id="featured-title">{t('home.featuredTitle')}</h2>
        <div className="foyer-arrows">
          <button type="button" aria-label={t('home.prev')} onClick={() => slide(-1)} disabled={start}><ChevronLeft size={20} /></button>
          <button type="button" aria-label={t('home.next')} onClick={() => slide(1)} disabled={end}><ChevronRight size={20} /></button>
        </div>
      </div>
      <div ref={ref} className="foyer-rail">
        {HOME_FEATURED.map(breed => (
          <Link key={breed.id} to={`/encyclopedia?breed=${breed.id}`}>
            <BreedImage src={breed.image} alt={breed.name} category={breed.category} breedName={breed.name} className="aspect-[1.45] w-full rounded-lg" />
            <h3>{language === 'en' ? breed.englishName : breed.name}</h3>
            <p>{provinceLabel(breed.province, language)} · {categoryLabel(breed.category, language)}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
