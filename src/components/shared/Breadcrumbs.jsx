import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Breadcrumbs component
 * items: Array<{ label: string, to?: string }>
 */
const Breadcrumbs = ({ items = [] }) => {
  if (!items || items.length === 0) return null;
  return (
    <nav className="text-sm text-neutral-600 dark:text-neutral-300 mb-4" aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={idx} className="flex items-center">
              {item.to && !isLast ? (
                <Link
                  to={item.to}
                  className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                >
                  {item.label}
                </Link>
              ) : (
                <span className={isLast ? 'font-medium text-neutral-800 dark:text-neutral-100' : ''}>
                  {item.label}
                </span>
              )}
              {!isLast && (
                <span className="mx-2 text-neutral-400">/</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumbs;
