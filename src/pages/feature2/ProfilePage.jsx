/**
 * ProfilePage - User profile and preferences settings.
 */
import { apiRequest } from '../../api/api';
import { useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { HiOutlineUser, HiOutlineEnvelope, HiOutlinePencil, HiOutlinePhone, HiOutlineMapPin } from 'react-icons/hi2';
export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef(null);

  // Shrink the chosen photo to 256x256 in the browser, then upload it.
  const handlePhotoChosen = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      return setMessage({ type: 'error', text: 'Please choose a JPEG, PNG or WebP image' });
    }
    setUploadingPhoto(true);
    setMessage(null);
    try {
      const bitmap = await createImageBitmap(file);
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const side = Math.min(bitmap.width, bitmap.height);
      canvas.getContext('2d').drawImage(
        bitmap,
        (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side,
        0, 0, size, size
      );
      const image = canvas.toDataURL('image/jpeg', 0.85);
      const res = await apiRequest('/profile/avatar', { method: 'POST', body: { image } });
      updateUser(res.user);
      setMessage({ type: 'success', text: 'Profile photo updated' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Could not upload photo' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Form state holding editable user profile information with fallback defaults
    const [formData, setFormData] = useState({
    name: user?.name || '',
    username: user?.username || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
    bio: user?.bio || '',
    preferences: Array.isArray(user?.preferences) ? user.preferences : []
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const availablePreferences = ['Wildlife', 'Nature', 'Beaches', 'Cultural', 'Adventure', 'Relaxation'];

  /**
   * Adds or removes a selected preference item from the formData state
   */

  const handlePreferenceToggle = (pref) => {
    setFormData(prev => ({
      ...prev,
      preferences: prev.preferences.includes(pref) 
        ? prev.preferences.filter(p => p !== pref)
        : [...prev.preferences, pref]
    }));
  };

  /**
   * Persists updated profile info (mock save) and exits edit mode
   */

    const handleSave = async () => {
    setMessage(null);
    const { currentPassword, newPassword, confirmPassword } = passwordData;
    const changingPassword = currentPassword || newPassword || confirmPassword;

    if (changingPassword) {
      if (!currentPassword || !newPassword) {
        return setMessage({ type: 'error', text: 'Enter your current and new password' });
      }
      if (newPassword !== confirmPassword) {
        return setMessage({ type: 'error', text: 'New passwords do not match' });
      }
    }

    setSaving(true);
    try {
      if (changingPassword) {
        await apiRequest('/auth/change-password', {
          method: 'POST',
          body: { currentPassword, newPassword },
        });
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      }

      const { name, username, phone, address, bio, preferences } = formData;
      const res = await apiRequest('/profile', {
        method: 'PUT',
        body: { name, username, phone, address, bio, preferences },
      });
      updateUser(res.user);
      setMessage({ type: 'success', text: 'Profile updated successfully' });
      setIsEditing(false);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };
  /**
   * Translates internal role keys into friendly UI labels
   */

  const getAccountRoleLabel = () => {
    if (user?.role === 'admin') return 'Admin Account';
    if (user?.role === 'manager') return 'System Manager Account';
    return 'Tourist Account';
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">

      {/* Page Title */}
      <h1 className="text-3xl font-bold text-gray-800 mb-6">My Profile</h1>
      {/* Main Profile Card Container */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {/* Header Cover */}
        <div className="h-32 bg-gradient-to-r from-eco-ocean to-eco-forest relative">
          <div className="absolute -bottom-12 left-8">
            <div className="relative">
              <img src={user?.avatar || 'https://via.placeholder.com/150'} alt="Profile" className="w-24 h-24 rounded-full border-4 border-white object-cover bg-white" />
             {/* Avatar edit action badge visible only in edit mode */}
              {isEditing && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handlePhotoChosen}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current && fileInputRef.current.click()}
                    disabled={uploadingPhoto}
                    title="Change profile photo"
                    className="absolute bottom-0 right-0 bg-white p-1.5 rounded-full shadow-md text-gray-600 hover:text-eco-ocean border border-gray-200 disabled:opacity-50"
                  >
                    <HiOutlinePencil size={14} />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Edit Profile trigger button shown only when in view mode */}
          {!isEditing && (
            <button 
              onClick={() => setIsEditing(true)}
              className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 backdrop-blur text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center"
            >
              <HiOutlinePencil className="mr-2" /> Edit Profile
            </button>
          )}
        </div>

          {/* Profile Card Body */}
        <div className="pt-16 p-8">
                    {message && (
            <div className={`mb-6 px-4 py-3 rounded-md text-sm border ${
              message.type === 'success'
                ? 'bg-green-50 border-green-200 text-green-700'
                : 'bg-red-50 border-red-200 text-red-600'
            }`}>
              {message.text}
            </div>
          )}
          {isEditing ? (
            /*Edit form mode*/
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                  <input type="text" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-eco-ocean focus:outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-eco-ocean focus:outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
<input type="email" value={formData.email} readOnly className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed" />                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                  <input type="tel" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-eco-ocean focus:outline-none" placeholder="+94 77 123 4567" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                  <input type="text" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-eco-ocean focus:outline-none" placeholder="123 Eco Street, Colombo" />
                </div>
              </div>

              {/* Bio Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
                <textarea value={formData.bio} onChange={e => setFormData({...formData, bio: e.target.value})} rows={3} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-eco-ocean focus:outline-none"></textarea>
              </div>
              
              {/* Change Password Section */}
              <div className="pt-4 border-t border-gray-100">
                <h3 className="font-bold text-gray-800 mb-4">Change Password</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Current Password</label>
                    <input type="password" value={passwordData.currentPassword} onChange={e => setPasswordData({...passwordData, currentPassword: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-eco-ocean focus:outline-none text-sm" placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">New Password</label>
                    <input type="password" value={passwordData.newPassword} onChange={e => setPasswordData({...passwordData, newPassword: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-eco-ocean focus:outline-none text-sm" placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Confirm New Password</label>
                    <input type="password" value={passwordData.confirmPassword} onChange={e => setPasswordData({...passwordData, confirmPassword: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-eco-ocean focus:outline-none text-sm" placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" />
                  </div>
                </div>
              </div>
              
              {/* Travel Preferences - Only for Tourists */}
              {user?.role === 'tourist' && (
                <div className="pt-4 border-t border-gray-100">
                  <h3 className="font-bold text-gray-800 mb-3">Travel Preferences</h3>
                  <div className="flex flex-wrap gap-3">
                    {availablePreferences.map(pref => (
                      <label key={pref} className={`px-4 py-2 rounded-full border cursor-pointer transition-colors text-sm font-medium flex items-center ${formData.preferences.includes(pref) ? 'bg-eco-ocean text-white border-eco-ocean' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}>
                        <input type="checkbox" className="hidden" checked={formData.preferences.includes(pref)} onChange={() => handlePreferenceToggle(pref)} />
                        {pref}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Form Action Controls: Cancel and Save */}
              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-100">
                <button onClick={() => setIsEditing(false)} className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50">Cancel</button>
                <button onClick={handleSave} disabled={saving}className="px-6 py-2 bg-eco-ocean text-white rounded-lg font-medium hover:bg-cyan-800">Save Changes</button>
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {/* User Bio and Primary Metadata */}
              <div>
                <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                  {formData.name || user?.name || 'Traveler'} 
                  <span className="text-sm font-medium text-gray-400 bg-gray-100 px-2 py-0.5 rounded">@{formData.username}</span>
                </h2>

                {/* Contact and Identification Bar */}
                <div className="flex flex-wrap items-center text-gray-500 mt-2 gap-y-2 gap-x-5 text-sm">
                  <span className="flex items-center"><HiOutlineUser className="mr-1.5 h-4 w-4" /> {getAccountRoleLabel()}</span>
                  <span className="flex items-center"><HiOutlineEnvelope className="mr-1.5 h-4 w-4" /> {formData.email || user?.email}</span>
                  {formData.phone && <span className="flex items-center"><HiOutlinePhone className="mr-1.5 h-4 w-4" /> {formData.phone}</span>}
                  {formData.address && <span className="flex items-center"><HiOutlineMapPin className="mr-1.5 h-4 w-4" /> {formData.address}</span>}
                </div>
                <p className="mt-5 text-gray-600 max-w-2xl">{formData.bio}</p>
              </div>

              {/* Tourist Only Stats & Preferences */}
              {user?.role === 'tourist' && (
                <>
                {/* Tourist Activity Metric Counters */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-y border-gray-100 py-6">
                    <div className="text-center">
                      <p className="text-3xl font-bold text-eco-ocean">12</p>
                      <p className="text-sm text-gray-500">Destinations Visited</p>
                    </div>
                    <div className="text-center border-y md:border-y-0 md:border-x border-gray-100 py-4 md:py-0">
                      <p className="text-3xl font-bold text-eco-forest">4</p>
                      <p className="text-sm text-gray-500">Reviews Written</p>
                    </div>
                    <div className="text-center">
                      <p className="text-3xl font-bold text-amber-500">$150</p>
                      <p className="text-sm text-gray-500">Donated</p>
                    </div>
                  </div>


                  {/* Configured Travel Preferences Badges */}
                  <div>
                    <h3 className="font-bold text-gray-800 mb-3">Travel Preferences</h3>
                    <div className="flex flex-wrap gap-2">
                      {formData.preferences.map(pref => (
                        <span key={pref} className="bg-cyan-50 text-eco-ocean px-3 py-1 rounded-full text-sm font-medium">{pref}</span>
                      ))}
                      {formData.preferences.length === 0 && <p className="text-gray-500 text-sm">No preferences set.</p>}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}