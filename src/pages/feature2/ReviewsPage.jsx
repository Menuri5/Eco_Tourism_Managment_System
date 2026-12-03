/**
 * ReviewsPage - Displays the logged-in user's own reviews (from the API).
 * Editing a review sends it back to moderation (status "pending").
 */
import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/api';
import { HiStar, HiOutlinePencilSquare, HiOutlineTrash } from 'react-icons/hi2';

const STATUS_STYLE = {
  approved: { label: 'Published', className: 'bg-green-100 text-green-800' },
  pending: { label: 'Pending', className: 'bg-amber-100 text-amber-800' },
  rejected: { label: 'Rejected', className: 'bg-red-100 text-red-700' },
};

export default function ReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({ rating: 5, title: '', text: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/reviews/mine');
      setReviews(res.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const startEdit = (review) => {
    setEditingId(review.id);
    setDraft({ rating: review.rating, title: review.title || '', text: review.text });
    setMessage('');
    setError('');
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await apiRequest(`/reviews/${editingId}`, { method: 'PUT', body: draft });
      setMessage(res.message || 'Review updated.');
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this review?')) return;
    setError('');
    try {
      await apiRequest(`/reviews/${id}`, { method: 'DELETE' });
      setReviews((prev) => prev.filter((r) => r.id !== id));
      setMessage('Review deleted.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">My Reviews</h1>
          <p className="text-gray-600 mt-2">Manage your feedback and past experiences.</p>
        </div>
        <Link to="/destinations" className="bg-eco-ocean hover:bg-cyan-800 text-white px-5 py-2.5 rounded-lg font-medium transition-colors">
          Write a Review
        </Link>
      </div>

      {message && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-md text-sm">{message}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm">{error}</div>}

      <div className="space-y-4">
        {loading ? (
          <div className="bg-white rounded-xl shadow-md p-12 text-center text-gray-500">Loading your reviews...</div>
        ) : reviews.length > 0 ? (
          reviews.map((review) => {
            const st = STATUS_STYLE[review.status] || STATUS_STYLE.pending;
            return (
              <div key={review.id} className="bg-white rounded-xl shadow-md p-6">
                <div className="flex flex-col md:flex-row justify-between md:items-center mb-4 gap-2">
                  <div>
                    <Link to={`/destinations/${review.destination_id}`} className="font-bold text-lg text-gray-800 hover:text-eco-ocean">
                      {review.destinations?.name || 'Destination'}
                    </Link>
                    <p className="text-sm text-gray-500">{review.review_date}</p>
                  </div>
                  <div className="flex items-center space-x-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${st.className}`}>{st.label}</span>
                    <div className="flex text-amber-400">
                      {[...Array(5)].map((_, i) => <HiStar key={i} className={i < review.rating ? 'text-amber-400' : 'text-gray-200'} size={20} />)}
                    </div>
                  </div>
                </div>

                {editingId === review.id ? (
                  <form onSubmit={saveEdit} className="space-y-3">
                    <div className="flex items-center gap-1">
                      <span className="text-sm text-gray-600 mr-2">Rating:</span>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button key={star} type="button" onClick={() => setDraft((p) => ({ ...p, rating: star }))} className="focus:outline-none">
                          <HiStar className={`h-6 w-6 ${star <= draft.rating ? 'text-amber-400' : 'text-gray-300'}`} />
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                      placeholder="Review Title"
                      required
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-eco-ocean"
                    />
                    <textarea
                      value={draft.text}
                      onChange={(e) => setDraft((p) => ({ ...p, text: e.target.value }))}
                      rows={3}
                      required
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-eco-ocean resize-none"
                    />
                    <p className="text-xs text-gray-500">After you save, the review goes back to moderation.</p>
                    <div className="flex justify-end gap-3">
                      <button type="button" onClick={() => setEditingId(null)} className="text-sm text-gray-600 hover:text-gray-800">Cancel</button>
                      <button type="submit" disabled={saving} className="bg-eco-ocean hover:bg-cyan-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-5 py-2">
                        {saving ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <h4 className="font-bold text-gray-800 mb-2">{review.title}</h4>
                    <p className="text-gray-600 mb-4">{review.text}</p>
                    <div className="flex justify-end space-x-3 border-t border-gray-100 pt-4">
                      <button onClick={() => startEdit(review)} className="flex items-center text-sm font-medium text-gray-600 hover:text-eco-ocean transition-colors">
                        <HiOutlinePencilSquare className="mr-1" /> Edit
                      </button>
                      <button onClick={() => remove(review.id)} className="flex items-center text-sm font-medium text-red-500 hover:text-red-700 transition-colors">
                        <HiOutlineTrash className="mr-1" /> Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })
        ) : (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <p className="text-gray-500 mb-4">You haven't written any reviews yet.</p>
            <Link to="/destinations" className="inline-block bg-eco-ocean hover:bg-cyan-800 text-white px-6 py-2.5 rounded-lg font-medium transition-colors">
              Review a destination
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}