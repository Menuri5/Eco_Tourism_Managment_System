import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/api';

/**
 * Loads `path` from the API (with the signed-in user's token) and exposes
 * { data, loading, error, reload }. `data` is the `data` field of the response.
 */
export default function useApiData(path) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(path);
      setData(res.data ?? null);
    } catch (err) {
      setError(err.message || 'Could not load data');
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}