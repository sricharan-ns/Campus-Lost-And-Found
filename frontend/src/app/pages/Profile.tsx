import { useState, useEffect } from 'react';
import { User, Mail, Phone, Building, Calendar, Camera, Save, Lock, Eye, EyeOff } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { apiCall } from '../utils/api';
import { Badge } from '../components/ui/badge';

export function Profile() {
  const { user, login } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [myClaims, setMyClaims] = useState<any[]>([]);
  const [loadingClaims, setLoadingClaims] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    phone: '',
    department: '',
    role: '',
    joinDate: '',
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [avatarPreview, setAvatarPreview] = useState<string>('');

  // Load full profile from API
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      try {
        const data = await apiCall('/auth/profile');
        setProfileData({
          name: data.name || '',
          email: data.email || '',
          // Strip +91 prefix for display — we show it as a fixed label in the input
          phone: (data.phone || '').replace(/^\+91/, ''),
          department: data.department || '',
          role: data.role === 'admin' ? 'Administrator' : 'User',
          joinDate: data.createdAt ? new Date(data.createdAt).toLocaleDateString() : 'N/A',
        });
      } catch {
        // Fallback to local user context data
        setProfileData({
          name: user.name || '',
          email: user.email || '',
          phone: 'Not provided',
          department: 'Not provided',
          role: user.role === 'admin' ? 'Administrator' : 'User',
          joinDate: 'N/A',
        });
      }
    };
    fetchProfile();
  }, [user]);

  // Load user's claims — poll every 20s so admin decisions show up automatically
  useEffect(() => {
    const fetchClaims = async () => {
      if (!user) return;
      try {
        const claims = await apiCall('/claims/me');
        setMyClaims(claims);
      } catch {
        console.error('Failed to fetch user claims');
      } finally {
        setLoadingClaims(false);
      }
    };
    fetchClaims();
    const interval = setInterval(fetchClaims, 20000);
    return () => clearInterval(interval);
  }, [user]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    if (!profileData.name.trim()) {
      toast.error('Name cannot be empty');
      return;
    }

    const nameRegex = /^[a-zA-Z\s]+$/;
    if (!nameRegex.test(profileData.name)) {
      toast.error('Name must only contain letters and spaces');
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await apiCall('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: profileData.name,
          // Re-add +91 prefix before sending to backend
          phone: profileData.phone ? `+91${profileData.phone.replace(/^\+91/, '')}` : undefined,
          department: profileData.department || undefined,
        }),
      });

      // Update context with new name
      if (user) {
        login({ ...user, name: updated.name });
      }

      setProfileData(prev => ({ ...prev, name: updated.name }));
      setIsEditing(false);
      toast.success('Profile updated successfully!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      toast.error('All password fields are required');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    if (passwordData.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }

    const strengthRegex = /^(?=.*[A-Za-z])(?=.*\d).+$/;
    if (!strengthRegex.test(passwordData.newPassword)) {
      toast.error('Password must contain at least one letter and one number');
      return;
    }

    setSavingPassword(true);
    try {
      await apiCall('/auth/change-password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
        }),
      });

      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed successfully!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to change password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  return (
    <>
      <Header
        title="Profile"
        subtitle="Manage your account information"
      />

      <div className="flex-1 overflow-auto p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Profile Header Card */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start gap-6">
                {/* Avatar */}
                <div className="relative">
                  <div className="w-32 h-32 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center overflow-hidden">
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-white text-4xl font-bold">
                        {profileData.name ? profileData.name[0].toUpperCase() : <User className="w-16 h-16 text-white" />}
                      </span>
                    )}
                  </div>
                  {isEditing && (
                    <label className="absolute bottom-0 right-0 w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-blue-700 transition-colors shadow-lg">
                      <Camera className="w-5 h-5 text-white" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* Basic Info */}
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h2 className="text-2xl font-semibold text-gray-900">{profileData.name}</h2>
                      <p className="text-gray-500">{profileData.role}</p>
                    </div>
                    {!isEditing && (
                      <Button onClick={() => setIsEditing(true)}>
                        Edit Profile
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Mail className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">{profileData.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Phone className="w-4 h-4 flex-shrink-0" />
                      <span>{profileData.phone ? `+91 ${profileData.phone}` : 'Not provided'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Building className="w-4 h-4 flex-shrink-0" />
                      <span>{profileData.department}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Calendar className="w-4 h-4 flex-shrink-0" />
                      <span>Joined {profileData.joinDate}</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Personal Information */}
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>Update your personal details</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      disabled={!isEditing}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={profileData.email}
                      disabled={true}
                      className="bg-gray-50 cursor-not-allowed"
                    />
                    <p className="text-xs text-gray-500">Email cannot be changed</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-none">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <span className="text-sm font-medium text-gray-500">+91</span>
                      </div>
                      <Input
                        id="phone"
                        type="tel"
                        value={profileData.phone}
                        placeholder="9876543210"
                        onChange={(e) => setProfileData({
                          ...profileData,
                          phone: e.target.value.replace(/\D/g, '').slice(0, 10)
                        })}
                        disabled={!isEditing}
                        className="pl-[72px]"
                      />
                    </div>
                    {isEditing && profileData.phone && profileData.phone.length !== 10 && (
                      <p className="text-xs text-red-500">Enter exactly 10 digits</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="department">Department</Label>
                    <Input
                      id="department"
                      value={profileData.department}
                      onChange={(e) => setProfileData({ ...profileData, department: e.target.value })}
                      disabled={!isEditing}
                    />
                  </div>
                </div>
              </div>

              {/* Profile Save/Cancel Buttons */}
              {isEditing && (
                <div className="flex gap-4 mt-6">
                  <Button
                    onClick={handleSaveProfile}
                    disabled={savingProfile}
                    className="flex-1 bg-blue-600 hover:bg-blue-700"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {savingProfile ? 'Saving...' : 'Save Changes'}
                  </Button>
                  <Button
                    onClick={handleCancel}
                    variant="outline"
                    className="flex-1"
                    disabled={savingProfile}
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Security Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>Secure your account with a strong password</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="current-password">Current Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      id="current-password"
                      type={showPasswords.current ? 'text' : 'password'}
                      placeholder="Enter current password"
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      className="pl-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords(s => ({ ...s, current: !s.current }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="new-password">New Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        id="new-password"
                        type={showPasswords.new ? 'text' : 'password'}
                        placeholder="Min 8 chars, letter + number"
                        value={passwordData.newPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                        className="pl-10 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords(s => ({ ...s, new: !s.new }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                      >
                        {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirm New Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        id="confirm-password"
                        type={showPasswords.confirm ? 'text' : 'password'}
                        placeholder="Re-enter new password"
                        value={passwordData.confirmPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                        className="pl-10 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords(s => ({ ...s, confirm: !s.confirm }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                      >
                        {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {passwordData.newPassword && (
                  <div className="text-xs text-gray-500 space-y-1">
                    <p className={passwordData.newPassword.length >= 8 ? 'text-green-600' : 'text-red-500'}>
                      {passwordData.newPassword.length >= 8 ? '✓' : '✗'} At least 8 characters
                    </p>
                    <p className={/[A-Za-z]/.test(passwordData.newPassword) && /\d/.test(passwordData.newPassword) ? 'text-green-600' : 'text-red-500'}>
                      {/[A-Za-z]/.test(passwordData.newPassword) && /\d/.test(passwordData.newPassword) ? '✓' : '✗'} Contains letters and numbers
                    </p>
                    <p className={passwordData.newPassword === passwordData.confirmPassword && passwordData.confirmPassword ? 'text-green-600' : 'text-red-500'}>
                      {passwordData.newPassword === passwordData.confirmPassword && passwordData.confirmPassword ? '✓' : '✗'} Passwords match
                    </p>
                  </div>
                )}

                <Button
                  onClick={handleChangePassword}
                  disabled={savingPassword}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  <Lock className="w-4 h-4 mr-2" />
                  {savingPassword ? 'Changing Password...' : 'Change Password'}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* My Claims */}
          <Card>
            <CardHeader>
              <CardTitle>My Claims</CardTitle>
              <CardDescription>Track the status of items you have claimed.</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingClaims ? (
                <div className="text-gray-500 text-sm">Loading claims...</div>
              ) : myClaims.length === 0 ? (
                <div className="text-gray-500 text-sm py-4 text-center">You have not claimed any items yet.</div>
              ) : (
                <div className="space-y-3">
                  {myClaims.map((claim) => (
                    <div key={claim._id} className="flex items-center justify-between p-4 border rounded-lg bg-gray-50">
                      <div>
                        <h4 className="font-medium text-gray-900">{claim.item_id?.name || 'Unknown Item'}</h4>
                        <p className="text-sm text-gray-500">
                          {claim.item_id?.category} &bull; Claimed on {new Date(claim.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge className={
                        claim.status === 'Approved' ? 'bg-green-100 text-green-700 hover:bg-green-100' :
                        claim.status === 'Rejected' ? 'bg-red-100 text-red-700 hover:bg-red-100' :
                        'bg-yellow-100 text-yellow-700 hover:bg-yellow-100'
                      }>
                        {claim.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
