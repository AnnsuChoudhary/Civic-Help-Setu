import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const HomeCategoryCard = ({ category }) => {
  if (!category?.id || !category?.to || !category?.title || !category?.description) return null;

  return (
    <Link
      to={category.to}
      className="card home-category-card"
      aria-label={`Browse ${category.title} services`}
      style={{ display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0 }}
    >
      <h3 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '0.85rem' }}>
        {category.title}
      </h3>
      <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.65, marginBottom: '1.5rem' }}>
        {category.description}
      </p>
      <span
        aria-hidden="true"
        style={{
          marginTop: 'auto',
          width: '2.5rem',
          height: '2.5rem',
          borderRadius: '50%',
          background: 'var(--glass-bg)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ArrowRight size={18} />
      </span>
    </Link>
  );
};

export default HomeCategoryCard;
