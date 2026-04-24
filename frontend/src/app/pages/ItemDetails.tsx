import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router';
import { ArrowLeft, MapPin, Calendar, Tag, User, CheckCircle, XCircle, Clock, ZoomIn, Search, Trash2, Pencil, Upload } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { apiCall } from '../utils/api';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { categories, locationGroups, locations } from '../data/mockData';

// ─── Image Zoom Modal ─────────────────────────────────────────────────────────
function ImageZoomModal({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="relative max-w-5xl max-h-[90vh] w-full" onClick={e => e.stopPropagation()}>
        <button
          onClick={onClose}
          className="absolute -top-10 right-0 text-white hover:text-gray-300 text-sm font-medium"
        >
          ✕ Close (Esc)
        </button>
        <img
          src={src}
          alt={alt}
          className="w-full h-full object-contain max-h-[85vh] rounded-lg"
        />
      </div>
    </div>
  );
}

// ─── Claim / Found-Report Status Banner ──────────────────────────────────────
function ClaimStatusBanner({ status, type }: { status: string; type: string }) {
  const isFoundReport = type === 'found_report';

  if (status === 'Approved') {
    return (
      <div className="mt-6">
        <Card className="bg-green-50 border-green-300">
          <CardContent className="p-4 text-center">
            <p className="text-green-700 font-semibold flex items-center justify-center gap-2 text-base">
              <CheckCircle className="w-5 h-5" />
              {isFoundReport ? 'Handover confirmed!' : 'Your claim has been APPROVED!'}
            </p>
            <p className="text-green-600 text-sm mt-1">
              {isFoundReport
                ? 'The admin has confirmed the item handover. Thank you for helping!'
                : 'Please visit the admin office with your student ID to collect this item.'}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (status === 'Rejected') {
    return (
      <div className="mt-6">
        <Card className="bg-red-50 border-red-300">
          <CardContent className="p-4 text-center">
            <p className="text-red-700 font-semibold flex items-center justify-center gap-2 text-base">
              <XCircle className="w-5 h-5" />
              {isFoundReport ? 'Found report was rejected' : 'Your claim has been REJECTED'}
            </p>
            <p className="text-red-600 text-sm mt-1">
              Contact the admin office if you believe this is an error.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Pending
  return (
    <div className="mt-6">
      <Card className={isFoundReport ? 'bg-emerald-50 border-emerald-200' : 'bg-blue-50 border-blue-200'}>
        <CardContent className="p-4 text-center">
          <p className={`font-medium flex items-center justify-center gap-2 ${
            isFoundReport ? 'text-emerald-700' : 'text-blue-700'
          }`}>
            <Clock className="w-5 h-5" />
            {isFoundReport ? 'Report sent successfully!' : 'Your claim is pending admin review'}
          </p>
          <p className={`text-xs mt-1 ${
            isFoundReport ? 'text-emerald-600' : 'text-blue-500'
          }`}>
            {isFoundReport
              ? 'Both you and the owner have been notified with each other\'s contact info. Please coordinate directly to return the item.'
              : 'You\'ll receive a notification when it\'s processed.'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}


// ─── Main Component ───────────────────────────────────────────────────────────
export function ItemDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [item, setItem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Store the full claim object so we know its status and type
  const [myClaim, setMyClaim] = useState<{ _id: string; status: string; type: string } | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);

  // ── Edit state ──
  const [editOpen, setEditOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editData, setEditData] = useState({
    name: '',
    category: '',
    description: '',
    location: '',
    date: '',
    image: '',
    status: 'Found',
  });
  const [editCustomLocation, setEditCustomLocation] = useState('');
  const [editImagePreview, setEditImagePreview] = useState('');

  const fetchData = useCallback(async () => {
    if (!id) return;
    try {
      const [itemData, userClaims] = await Promise.all([
        apiCall(`/items/${id}`),
        user ? apiCall('/claims/me') : Promise.resolve([]),
      ]);

      setItem(itemData);

      // Find if this user has a claim/report for this specific item
      const existingClaim = userClaims.find(
        (c: any) => c.item_id?._id === id || c.item_id === id
      );
      setMyClaim(existingClaim
        ? { _id: existingClaim._id, status: existingClaim.status, type: existingClaim.type || 'claim' }
        : null
      );
    } catch (error) {
      console.error('Failed to fetch item details:', error);
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  // Initial load
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Poll every 15 seconds to catch admin approve/reject in real time
  useEffect(() => {
    if (!user || !id) return;
    const interval = setInterval(async () => {
      try {
        const [itemData, userClaims] = await Promise.all([
          apiCall(`/items/${id}`),
          apiCall('/claims/me'),
        ]);
        setItem(itemData);
        const existingClaim = userClaims.find(
          (c: any) => c.item_id?._id === id || c.item_id === id
        );
        setMyClaim(existingClaim
          ? { _id: existingClaim._id, status: existingClaim.status, type: existingClaim.type || 'claim' }
          : null
        );
      } catch {
        // Silently fail on poll
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [id, user]);

  const handleClaim = async () => {
    setClaiming(true);
    try {
      await apiCall('/claims', {
        method: 'POST',
        body: JSON.stringify({ item_id: item._id }),
      });
      toast.success('Claim submitted! You\'ll be notified when it\'s reviewed.');
      await fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit claim');
      if (err.message?.includes('already submitted')) {
        await fetchData();
      }
    } finally {
      setClaiming(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await apiCall(`/items/${item._id}`, { method: 'DELETE' });
      toast.success('Item deleted successfully.');
      navigate('/home');
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete item');
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  // ── Open edit dialog and populate form ──
  const openEditDialog = () => {
    if (!item) return;
    const dateStr = new Date(item.date).toISOString().split('T')[0];
    // Check if the item location is in our predefined list
    const allLocations = locations;
    const isKnownLocation = allLocations.includes(item.location);
    setEditData({
      name: item.name,
      category: item.category,
      description: item.description,
      location: isKnownLocation ? item.location : 'Other',
      date: dateStr,
      image: item.image || '',
      status: item.status,
    });
    setEditCustomLocation(isKnownLocation ? '' : item.location);
    setEditImagePreview(item.image || '');
    setEditOpen(true);
  };

  const handleEditImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setEditImagePreview(base64);
        setEditData(prev => ({ ...prev, image: base64 }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditSubmit = async () => {
    setEditSaving(true);
    try {
      const finalLocation =
        editData.location === 'Other' ? editCustomLocation.trim() : editData.location;
      if (!finalLocation) {
        toast.error('Please specify a location.');
        setEditSaving(false);
        return;
      }
      const updatedItem = await apiCall(`/items/${item._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...editData,
          location: finalLocation,
        }),
      });
      setItem(updatedItem);
      toast.success('Item updated successfully!');
      setEditOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to update item');
    } finally {
      setEditSaving(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Resolved': return 'bg-green-100 text-green-700 border-green-200';
      case 'Found':    return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Lost':     return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      default:         return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-gray-500">Loading item details...</div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Item not found</h2>
          <Button onClick={() => navigate('/home')}>Return to Home</Button>
        </div>
      </div>
    );
  }

  const isReporter     = item.user_id?._id === user?._id;
  const isResolved     = item.status === 'Resolved';
  // "Claim" button: for Found items — user says the item belongs to them
  const canClaim       = item.status === 'Found' && !isReporter && !myClaim && !isResolved;
  // "I Found This" button: for Lost items — user says they found it
  const canReportFound = item.status === 'Lost'  && !isReporter && !myClaim && !isResolved;

  return (
    <>
      <Header
        title="Item Details"
        subtitle={`${item.status === 'Found' ? 'Found' : 'Lost'} item information`}
      />

      {zoomOpen && item.image && (
        <ImageZoomModal src={item.image} alt={item.name} onClose={() => setZoomOpen(false)} />
      )}

      <div className="flex-1 overflow-auto p-8">
        <div className="max-w-5xl mx-auto">
          <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Image Section */}
            <div>
              <Card className="overflow-hidden">
                {item._restricted ? (
                  // Privacy placeholder — real image withheld from non-admins
                  <div className="w-full aspect-video bg-gradient-to-br from-gray-100 to-gray-200 flex flex-col items-center justify-center gap-3">
                    <span className="text-6xl">🔒</span>
                    <div className="text-center">
                      <p className="font-semibold text-gray-600 text-sm">Image Restricted</p>
                      <p className="text-xs text-gray-400 mt-1">Only visible to admin</p>
                    </div>
                  </div>
                ) : item.image ? (
                  <div className="relative group cursor-pointer" onClick={() => setZoomOpen(true)}>
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full aspect-video object-contain bg-gray-100"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 rounded-full p-2">
                        <ZoomIn className="w-5 h-5 text-gray-700" />
                      </div>
                    </div>
                    <p className="text-xs text-center text-gray-400 py-1 bg-gray-50">
                      Click to zoom
                    </p>
                  </div>
                ) : (
                  <div className="w-full aspect-video bg-gray-100 flex items-center justify-center text-gray-400">
                    No Image Available
                  </div>
                )}
              </Card>
            </div>

            {/* Details Section */}
            <div>
              <div className="mb-6">
                <div className="flex items-start justify-between mb-4">
                  <h1 className="text-3xl font-semibold text-gray-900">{item.name}</h1>
                  <Badge className={getStatusColor(item.status)}>{item.status}</Badge>
                </div>
                <Badge variant="outline" className="bg-gray-50">
                  {item.status === 'Found' ? 'Found Item' : item.status === 'Lost' ? 'Lost Item' : 'Resolved'}
                </Badge>
              </div>

              <Card>
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <Tag className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-gray-500">Category</p>
                      <p className="text-gray-900">{item.category}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-gray-500">
                        Location {item.status === 'Found' ? 'Found' : 'Lost'}
                      </p>
                      <p className="text-gray-900">{item.location}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-gray-500">
                        Date {item.status === 'Found' ? 'Found' : 'Lost'}
                      </p>
                      <p className="text-gray-900">
                        {new Date(item.date).toLocaleDateString('en-US', {
                          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <User className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-gray-500">Reported By</p>
                      <p className="text-gray-900">{item.user_id?.name || 'Unknown'}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Description */}
              <div className="mt-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-3">Description</h2>
                {item._restricted ? (
                  <Card className="border-amber-200 bg-amber-50">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-3">
                        <span className="text-2xl">🔒</span>
                        <div>
                          <p className="font-semibold text-amber-800 mb-1">Details restricted for privacy</p>
                          <p className="text-amber-700 text-sm leading-relaxed">
                            The full description and image for this found item are only accessible to the admin to prevent fraudulent claims.
                            If this item belongs to you, please visit the <strong>admin office in person</strong> with a valid student ID and any proof of ownership (receipts, photos, serial numbers, etc.).
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardContent className="p-6">
                      <p className="text-gray-700 leading-relaxed">{item.description}</p>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* ── Action Area ── */}

              {/* User's existing claim/report — shows REAL status */}
              {myClaim && <ClaimStatusBanner status={myClaim.status} type={myClaim.type} />}

              {/* ── Claim a Found item (ownership) ── */}
              {canClaim && (
                <div className="mt-6">
                  <Button
                    onClick={handleClaim}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                    disabled={claiming}
                  >
                    {claiming ? 'Submitting Claim...' : 'Claim This Found Item'}
                  </Button>
                  <p className="text-sm text-gray-500 text-center mt-2">
                    You'll receive a notification when the admin reviews your claim.
                  </p>
                </div>
              )}

              {/* ── Report finding a Lost item (direct connection) ── */}
              {canReportFound && (
                <div className="mt-6">
                  <Button
                    onClick={handleClaim}
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                    disabled={claiming}
                  >
                    <Search className="w-4 h-4 mr-2" />
                    {claiming ? 'Sending Report...' : 'I Found This Item'}
                  </Button>
                  <p className="text-sm text-gray-500 text-center mt-2">
                    The owner will be notified instantly with your contact details so you can coordinate the return.
                  </p>
                </div>
              )}

              {/* Reporter — can't act on their own item */}
              {isReporter && !isResolved && (
                <div className="mt-6 space-y-3">
                  <Card className="bg-gray-50 border-gray-200">
                    <CardContent className="p-4 text-center">
                      <p className="text-gray-600 font-medium">
                        {item.status === 'Lost'
                          ? 'You reported this item as lost. You\'ll be notified if someone finds it.'
                          : 'You reported this item.'}
                      </p>
                    </CardContent>
                  </Card>

                  {/* Edit report */}
                  <Button
                    variant="outline"
                    className="w-full border-blue-300 text-blue-600 hover:bg-blue-50 hover:border-blue-400"
                    onClick={openEditDialog}
                  >
                    <Pencil className="w-4 h-4 mr-2" />
                    Edit This Report
                  </Button>

                  {/* Delete report */}
                  {!showDeleteConfirm ? (
                    <Button
                      variant="outline"
                      className="w-full border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400"
                      onClick={() => setShowDeleteConfirm(true)}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete This Report
                    </Button>
                  ) : (
                    <Card className="border-red-300 bg-red-50">
                      <CardContent className="p-4">
                        <p className="text-red-700 font-semibold text-center mb-3">
                          Are you sure? This cannot be undone.
                        </p>
                        <p className="text-red-500 text-xs text-center mb-4">
                          Any pending claims on this item will be automatically cancelled.
                        </p>
                        <div className="flex gap-3">
                          <Button
                            variant="outline"
                            className="flex-1"
                            onClick={() => setShowDeleteConfirm(false)}
                            disabled={deleting}
                          >
                            Cancel
                          </Button>
                          <Button
                            className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                            onClick={handleDelete}
                            disabled={deleting}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            {deleting ? 'Deleting...' : 'Confirm Delete'}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Resolved */}
              {isResolved && !myClaim && (
                <div className="mt-6">
                  <Card className="bg-green-50 border-green-200">
                    <CardContent className="p-4 text-center">
                      <p className="text-green-700 font-medium flex items-center justify-center gap-2">
                        <CheckCircle className="w-5 h-5" />
                        This item has been successfully returned to its owner.
                      </p>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Edit Item Dialog ── */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Item</DialogTitle>
            <DialogDescription>Update the details of your reported item</DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            {/* Item Type */}
            <div className="space-y-2">
              <Label>Item Type</Label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="editItemType"
                    value="Found"
                    checked={editData.status === 'Found'}
                    onChange={() => setEditData(prev => ({ ...prev, status: 'Found' }))}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-sm font-medium">Found Item</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="editItemType"
                    value="Lost"
                    checked={editData.status === 'Lost'}
                    onChange={() => setEditData(prev => ({ ...prev, status: 'Lost' }))}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-sm font-medium">Lost Item</span>
                </label>
              </div>
            </div>

            {/* Item Name */}
            <div className="space-y-2">
              <Label htmlFor="editName">Item Name *</Label>
              <Input
                id="editName"
                placeholder="e.g., iPhone 14 Pro"
                value={editData.name}
                onChange={e => setEditData(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>

            {/* Category and Date */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="editCategory">Category *</Label>
                <Select
                  value={editData.category}
                  onValueChange={value => setEditData(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="editDate">Date {editData.status === 'Found' ? 'Found' : 'Lost'} *</Label>
                <div className="relative">
                  <Input
                    id="editDate"
                    type="date"
                    value={editData.date}
                    onChange={e => setEditData(prev => ({ ...prev, date: e.target.value }))}
                    required
                    className="pr-10"
                  />
                  <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Location */}
            <div className="space-y-2">
              <Label htmlFor="editLocation">Location *</Label>
              <Select
                value={editData.location}
                onValueChange={value => {
                  setEditData(prev => ({ ...prev, location: value }));
                  if (value !== 'Other') setEditCustomLocation('');
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select location" />
                </SelectTrigger>
                <SelectContent>
                  {locationGroups.map(group => (
                    <>
                      <div
                        key={group.group}
                        className="px-2 py-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wide bg-gray-50 border-b border-gray-100 select-none"
                      >
                        {group.group}
                      </div>
                      {group.items.map(loc => (
                        <SelectItem key={loc} value={loc} className="pl-4">{loc}</SelectItem>
                      ))}
                    </>
                  ))}
                  <div className="px-2 py-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wide bg-gray-50 border-t border-gray-100 select-none">
                    Other
                  </div>
                  <SelectItem value="Other" className="pl-4">Other (enter manually)</SelectItem>
                </SelectContent>
              </Select>

              {editData.location === 'Other' && (
                <Input
                  id="editCustomLocation"
                  placeholder="Enter location (e.g., Near Gate 2 parking)"
                  value={editCustomLocation}
                  onChange={e => setEditCustomLocation(e.target.value)}
                  required
                  className="mt-2"
                />
              )}
            </div>

            {/* Image Upload */}
            <div className="space-y-2">
              <Label htmlFor="editImage">Image</Label>
              {editImagePreview ? (
                <div className="space-y-3">
                  <img
                    src={editImagePreview}
                    alt="Preview"
                    className="max-h-40 mx-auto rounded-lg border"
                  />
                  <div className="flex gap-2 justify-center">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditImagePreview('');
                        setEditData(prev => ({ ...prev, image: '' }));
                      }}
                    >
                      Remove Image
                    </Button>
                    <label htmlFor="editImageInput" className="cursor-pointer">
                      <Button type="button" variant="outline" size="sm" asChild>
                        <span>
                          <Upload className="w-3 h-3 mr-1" />
                          Change Image
                        </span>
                      </Button>
                    </label>
                    <input
                      id="editImageInput"
                      type="file"
                      accept="image/*"
                      onChange={handleEditImageChange}
                      className="hidden"
                    />
                  </div>
                </div>
              ) : (
                <div className="border-2 border-dashed rounded-lg p-4 text-center border-gray-300 hover:border-gray-400 transition-colors">
                  <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                  <label htmlFor="editImageUpload" className="cursor-pointer">
                    <span className="text-blue-600 hover:text-blue-700 font-medium text-sm">Click to upload</span>
                  </label>
                  <p className="text-xs text-gray-500 mt-1">PNG, JPG, GIF up to 10MB</p>
                  <input
                    id="editImageUpload"
                    type="file"
                    accept="image/*"
                    onChange={handleEditImageChange}
                    className="hidden"
                  />
                </div>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="editDescription">Description *</Label>
              <Textarea
                id="editDescription"
                placeholder="Provide detailed description..."
                rows={3}
                value={editData.description}
                onChange={e => setEditData(prev => ({ ...prev, description: e.target.value }))}
                required
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)} disabled={editSaving}>
              Cancel
            </Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700"
              onClick={handleEditSubmit}
              disabled={editSaving}
            >
              {editSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}