import React from 'react';
import { List, Map as MapIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

export const SearchModeTabs: React.FC<{ activeMode: 'list' | 'map' }> = ({ activeMode }) => (
  <div
    role="navigation"
    aria-label="Chế độ tìm kiếm"
    className="bg-surface-muted p-1 rounded-[var(--radius-control)] inline-flex items-center gap-1 shrink-0"
  >
    <Link
      to="/search"
      aria-current={activeMode === 'list' ? 'page' : undefined}
      className={`inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-[calc(var(--radius-control)-2px)] text-xs font-semibold transition-[background-color,color,box-shadow] duration-[var(--dur-fast)] whitespace-nowrap ${
        activeMode === 'list'
          ? 'bg-surface text-accent shadow-[var(--shadow-tab-active)]'
          : 'text-text-secondary hover:text-text'
      }`}
    >
      <List className="w-3.5 h-3.5" />
      <span>Danh sách</span>
    </Link>
    <Link
      to="/search/map"
      aria-current={activeMode === 'map' ? 'page' : undefined}
      className={`inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-[calc(var(--radius-control)-2px)] text-xs font-semibold transition-[background-color,color,box-shadow] duration-[var(--dur-fast)] whitespace-nowrap ${
        activeMode === 'map'
          ? 'bg-surface text-accent shadow-[var(--shadow-tab-active)]'
          : 'text-text-secondary hover:text-text'
      }`}
    >
      <MapIcon className="w-3.5 h-3.5" />
      <span>Bản đồ</span>
    </Link>
  </div>
);
