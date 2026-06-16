import { useState, useMemo, useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiTrash, HiMagnifyingGlass, HiChevronUp, HiChevronDown, HiXMark } from 'react-icons/hi2';
import { deleteFromHistory, clearHistory as clearHistoryService } from '../services/speedTest';

const HistoryTable = memo(function HistoryTable({ history, onHistoryChange }) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState('timestamp');
  const [sortAsc, setSortAsc] = useState(false);

  const handleSort = useCallback((key) => {
    setSortAsc((prev) => (sortKey === key ? !prev : false));
    setSortKey(key);
  }, [sortKey]);

  const handleDelete = useCallback(async (id) => {
    const updated = await deleteFromHistory(id);
    onHistoryChange(updated);
  }, [onHistoryChange]);

  const handleClearAll = useCallback(async () => {
    if (window.confirm('Clear all test history?')) {
      const updated = await clearHistoryService();
      onHistoryChange(updated);
    }
  }, [onHistoryChange]);

  const filtered = useMemo(() => {
    let items = [...history];

    if (search) {
      const q = search.toLowerCase();
      items = items.filter(
        (h) =>
          new Date(h.timestamp).toLocaleString().toLowerCase().includes(q) ||
          String(h.download).includes(q) ||
          String(h.upload).includes(q) ||
          String(h.ping).includes(q)
      );
    }

    items.sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];
      if (sortKey === 'timestamp') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      }
      return sortAsc ? aVal - bVal : bVal - aVal;
    });

    return items;
  }, [history, search, sortKey, sortAsc]);

  const SortIcon = ({ field }) => {
    if (sortKey !== field) return null;
    return sortAsc ? (
      <HiChevronUp style={{ fontSize: '14px' }} />
    ) : (
      <HiChevronDown style={{ fontSize: '14px' }} />
    );
  };

  const columns = [
    { key: 'timestamp', label: 'Date & Time' },
    { key: 'download', label: 'Download' },
    { key: 'upload', label: 'Upload' },
    { key: 'ping', label: 'Ping' },
  ];

  return (
    <motion.div
      className="glass-card"
      style={{ padding: '24px', overflow: 'hidden' }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <h3 className="section-title" style={{ margin: 0 }}>
          📊 Test History
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ position: 'relative' }}>
            <HiMagnifyingGlass
              style={{
                position: 'absolute',
                left: '14px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
                fontSize: '14px',
              }}
            />
            <input
              type="text"
              className="search-input"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search test history"
              style={{ paddingLeft: '38px' }}
            />
          </div>
          {history.length > 0 && (
            <button
              className="btn-delete"
              onClick={handleClearAll}
              aria-label="Clear all history"
            >
              <HiXMark style={{ marginRight: '4px' }} />
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '48px 0',
            color: 'var(--text-muted)',
            fontSize: '0.9rem',
          }}
        >
          {history.length === 0 ? 'No tests yet. Run a speed test to get started!' : 'No matching results.'}
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="history-table">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.key)}
                    style={{ cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}
                    aria-sort={sortKey === col.key ? (sortAsc ? 'ascending' : 'descending') : 'none'}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      {col.label}
                      <SortIcon field={col.key} />
                    </span>
                  </th>
                ))}
                <th style={{ width: '60px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {filtered.map((item) => (
                  <motion.tr
                    key={item.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.2 }}
                  >
                    <td>
                      <div>
                        <div style={{ fontWeight: '500', color: 'var(--text-primary)', fontSize: '0.85rem' }}>
                          {new Date(item.timestamp).toLocaleDateString()}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {new Date(item.timestamp).toLocaleTimeString()}
                        </div>
                      </div>
                    </td>
                    <td className="mono" style={{ color: 'var(--accent)' }}>
                      {item.download} <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Mbps</span>
                    </td>
                    <td className="mono" style={{ color: '#7C3AED' }}>
                      {item.upload} <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Mbps</span>
                    </td>
                    <td className="mono" style={{ color: 'var(--success)' }}>
                      {item.ping} <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>ms</span>
                    </td>
                    <td>
                      <button
                        onClick={() => handleDelete(item.id)}
                        aria-label={`Delete test from ${new Date(item.timestamp).toLocaleString()}`}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                          padding: '6px',
                          borderRadius: '6px',
                          transition: 'all 0.2s',
                          display: 'flex',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--danger)'; e.currentTarget.style.background = 'rgba(239,68,68,0.1)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'transparent'; }}
                      >
                        <HiTrash style={{ fontSize: '16px' }} />
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
});

export default HistoryTable;
