import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import Dialog from '../common/Dialog.jsx';
import Input from '../common/Input.jsx';

export default function SearchOverlay({ open, onClose }) {
  const copy = useStoreCopy('SearchOverlay');
  const POPULAR_SEARCHES = [copy.leatherTote, copy.bifoldWallet, copy.dressBelt, copy.crossbodyBag];

  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    onClose();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <Dialog open={open} onClose={onClose} title={copy.searchTummalaAtelier} maxWidth="max-w-xl">
      <form onSubmit={handleSearch} className="space-y-4">
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={copy.searchLeatherTotesWalletsBelts}
          leftIcon={<Search className="h-4 w-4" />}
        />

        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-espresso-700">
            {copy.popularSearches}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {POPULAR_SEARCHES.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  onClose();
                  navigate(`/shop?q=${encodeURIComponent(term)}`);
                }}
                className="rounded-full border border-beige-200 bg-beige-100/70 px-3 py-1 text-xs font-medium text-espresso-800 hover:ring-1 hover:ring-ink"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      </form>
    </Dialog>
  );
}
