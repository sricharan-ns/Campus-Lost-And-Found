import { useState, useEffect } from 'react';
import { Check, X, Archive, Users, Package, Shield, ShieldOff, Trash2, AlertTriangle, MessageSquare, Send, ChevronDown, ChevronUp } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Textarea } from '../components/ui/textarea';
import { apiCall } from '../utils/api';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';

export interface ClaimRequest {
  _id: string;
  item_id: {
    _id: string;
    name: string;
    category: string;
    image?: string;
    status: string;
    location?: string;
  };
  user_id: {
    _id: string;
    name: string;
    email: string;
    phone?: string;
  };
  status: string;
  type: string;
  createdAt: string;
  adminComment?: string;
  adminCommentedAt?: string;
}

export interface ClaimedItemRecord {
  _id: string;
  itemName: string;
  itemCategory: string;
  itemLocation?: string;
  claimedAt: string;
  deleteAt: string;
  claimType?: string;
  claimer_id: { name: string; email: string };
  reporter_id: { name: string; email: string };
}

interface UserRecord {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  department?: string;
  role: 'user' | 'admin';
  createdAt: string;
  itemCount: number;
  claimCount: number;
}

export function AdminVerification() {
  const { user: currentUser } = useAuth();
  const [claimRequests, setClaimRequests] = useState<ClaimRequest[]>([]);
  const [claimedItems, setClaimedItems] = useState<ClaimedItemRecord[]>([]);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingClaimed, setLoadingClaimed] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  // Comment feature
  const [openCommentId, setOpenCommentId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState<Record<string, string>>({});
  const [commentLoading, setCommentLoading] = useState<string | null>(null);

  const fetchClaims = async () => {
    try {
      const data = await apiCall('/claims/admin');
      setClaimRequests(data);
    } catch { toast.error('Failed to fetch claim requests'); }
    finally { setLoading(false); }
  };

  const fetchClaimedItems = async () => {
    try {
      const data = await apiCall('/claims/admin/claimed-items');
      setClaimedItems(data);
    } catch { toast.error('Failed to fetch claimed items'); }
    finally { setLoadingClaimed(false); }
  };

  const fetchUsers = async () => {
    try {
      const data = await apiCall('/admin/users');
      setUsers(data);
    } catch { toast.error('Failed to fetch users'); }
    finally { setLoadingUsers(false); }
  };

  useEffect(() => {
    fetchClaims();
    fetchClaimedItems();
    fetchUsers();
  }, []);

  const handleApprove = async (id: string) => {
    try {
      await apiCall(`/claims/admin/approve/${id}`, { method: 'PUT' });
      toast.success('Claim approved! Item moved to Claimed Items.');
      fetchClaims();
      fetchClaimedItems();
    } catch (e: any) { toast.error(e.message || 'Failed to approve claim'); }
  };

  const handleReject = async (id: string) => {
    try {
      await apiCall(`/claims/admin/reject/${id}`, { method: 'PUT' });
      toast.success('Claim rejected.');
      fetchClaims();
    } catch (e: any) { toast.error(e.message || 'Failed to reject claim'); }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      const result = await apiCall(`/admin/users/${userId}`, { method: 'DELETE' });
      toast.success(result.message);
      setDeleteConfirm(null);
      fetchUsers();
    } catch (e: any) { toast.error(e.message || 'Failed to delete user'); }
  };

  const handleToggleRole = async (userId: string, currentRole: string) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    try {
      const result = await apiCall(`/admin/users/${userId}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role: newRole }),
      });
      toast.success(result.message);
      fetchUsers();
    } catch (e: any) { toast.error(e.message || 'Failed to update role'); }
  };

  const handleAddComment = async (claimId: string) => {
    const text = commentText[claimId]?.trim();
    if (!text) { toast.error('Please enter a comment before sending'); return; }
    setCommentLoading(claimId);
    try {
      await apiCall(`/claims/admin/comment/${claimId}`, {
        method: 'POST',
        body: JSON.stringify({ comment: text }),
      });
      toast.success('Comment sent to user via notification!');
      // Update local state so the sent comment is visible immediately
      setClaimRequests(prev =>
        prev.map(c => c._id === claimId
          ? { ...c, adminComment: text, adminCommentedAt: new Date().toISOString() }
          : c
        )
      );
      setCommentText(prev => ({ ...prev, [claimId]: '' }));
      setOpenCommentId(null);
    } catch (e: any) {
      toast.error(e.message || 'Failed to send comment');
    } finally {
      setCommentLoading(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved': return 'bg-green-100 text-green-700 border-green-200';
      case 'Rejected': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    }
  };

  const pendingRequests   = claimRequests.filter(r => r.status === 'Pending');
  const processedRequests = claimRequests.filter(r => r.status !== 'Pending');

  return (
    <>
      <Header title="Admin Panel" subtitle="Manage claims, items, and users" />

      <div className="flex-1 overflow-auto p-8">
        <div className="max-w-7xl mx-auto space-y-6">

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-yellow-600">{pendingRequests.length}</p>
                <p className="text-sm text-gray-500 mt-1">Pending Claims</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-green-600">
                  {claimRequests.filter(r => r.status === 'Approved').length}
                </p>
                <p className="text-sm text-gray-500 mt-1">Approved</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-blue-600">{claimedItems.length}</p>
                <p className="text-sm text-gray-500 mt-1">Claimed Items</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-purple-600">{users.length}</p>
                <p className="text-sm text-gray-500 mt-1">Total Users</p>
              </CardContent>
            </Card>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full max-w-2xl grid-cols-4">
              <TabsTrigger value="pending">Pending ({pendingRequests.length})</TabsTrigger>
              <TabsTrigger value="processed">Processed</TabsTrigger>
              <TabsTrigger value="claimed">Claimed</TabsTrigger>
              <TabsTrigger value="users" className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> Users
              </TabsTrigger>
            </TabsList>

            {/* ── Pending Claims ── */}
            <TabsContent value="pending" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Pending Claim Requests</CardTitle>
                  <CardDescription>Review and approve or reject pending claims</CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-8 text-gray-500">Loading...</div>
                  ) : pendingRequests.length > 0 ? (
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Item</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Submitted By</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                            <TableHead className="text-center">Comment</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pendingRequests.map((req) => (
                            <TableRow key={req._id}>
                              <TableCell className="font-medium">
                                <div>
                                  <p>{req.item_id?.name || 'Unknown'}</p>
                                  <p className="text-xs text-gray-400">{req.item_id?.status} item</p>
                                </div>
                              </TableCell>
                              <TableCell>
                                {req.type === 'found_report' ? (
                                  <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">Found Report</Badge>
                                ) : (
                                  <Badge className="bg-blue-100 text-blue-700 border-blue-200">Claim</Badge>
                                )}
                              </TableCell>
                              <TableCell><Badge variant="outline">{req.item_id?.category || 'N/A'}</Badge></TableCell>
                              <TableCell>{req.user_id?.name || 'Unknown'}</TableCell>
                              <TableCell className="text-sm text-gray-500">{req.user_id?.email}</TableCell>
                              <TableCell>{new Date(req.createdAt).toLocaleDateString()}</TableCell>
                              <TableCell><Badge className={getStatusColor(req.status)}>{req.status}</Badge></TableCell>
                              <TableCell className="text-right">
                                <div className="flex gap-2 justify-end">
                                  <Button size="sm" variant="outline"
                                    className="text-green-600 hover:bg-green-50"
                                    onClick={() => handleApprove(req._id)}>
                                    <Check className="w-4 h-4 mr-1" /> Approve
                                  </Button>
                                  <Button size="sm" variant="outline"
                                    className="text-red-600 hover:bg-red-50"
                                    onClick={() => handleReject(req._id)}>
                                    <X className="w-4 h-4 mr-1" /> Reject
                                  </Button>
                                </div>
                              </TableCell>
                              {/* ── Comment column ── */}
                              <TableCell className="text-center align-top">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-indigo-600 hover:bg-indigo-50 text-xs"
                                  onClick={() => setOpenCommentId(
                                    openCommentId === req._id ? null : req._id
                                  )}
                                >
                                  <MessageSquare className="w-3.5 h-3.5 mr-1" />
                                  {openCommentId === req._id ? (
                                    <><ChevronUp className="w-3 h-3" /></>
                                  ) : (
                                    <>Note{req.adminComment ? ' ✓' : ''}</>
                                  )}
                                </Button>

                                {/* Inline expandable comment panel */}
                                {openCommentId === req._id && (
                                  <div className="mt-2 w-64 text-left bg-indigo-50 border border-indigo-200 rounded-lg p-3 space-y-2">
                                    <p className="text-xs font-semibold text-indigo-700 flex items-center gap-1">
                                      <MessageSquare className="w-3.5 h-3.5" />
                                      Send note to {req.user_id?.name?.split(' ')[0]}
                                    </p>
                                    <Textarea
                                      placeholder="e.g. Please bring your student ID and purchase receipt to the admin office to verify your claim."
                                      className="text-xs min-h-[80px] resize-none bg-white border-indigo-200 focus:border-indigo-400"
                                      value={commentText[req._id] || ''}
                                      onChange={(e) => setCommentText(prev => ({ ...prev, [req._id]: e.target.value }))}
                                    />
                                    <Button
                                      size="sm"
                                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-8"
                                      disabled={commentLoading === req._id || !commentText[req._id]?.trim()}
                                      onClick={() => handleAddComment(req._id)}
                                    >
                                      <Send className="w-3 h-3 mr-1" />
                                      {commentLoading === req._id ? 'Sending...' : 'Send Notification'}
                                    </Button>
                                    {/* Show previously sent comment */}
                                    {req.adminComment && (
                                      <div className="bg-amber-50 border border-amber-200 rounded p-2">
                                        <p className="text-xs font-semibold text-amber-700 mb-1">Last sent note:</p>
                                        <p className="text-xs text-amber-800 italic">"{req.adminComment}"</p>
                                        {req.adminCommentedAt && (
                                          <p className="text-xs text-amber-500 mt-1">
                                            {new Date(req.adminCommentedAt).toLocaleString()}
                                          </p>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Check className="w-8 h-8 text-green-500" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-1">No pending requests</h3>
                      <p className="text-gray-500">All claims have been processed.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── Processed Claims ── */}
            <TabsContent value="processed" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Processed Requests</CardTitle>
                  <CardDescription>Approved or rejected claims</CardDescription>
                </CardHeader>
                <CardContent>
                  {processedRequests.length > 0 ? (
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Item</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Submitted By</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {processedRequests.map((req) => (
                            <TableRow key={req._id}>
                              <TableCell className="font-medium">
                                <div>
                                  <p>{req.item_id?.name}</p>
                                  <p className="text-xs text-gray-400">{req.item_id?.status} item</p>
                                </div>
                              </TableCell>
                              <TableCell>
                                {req.type === 'found_report' ? (
                                  <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">Found Report</Badge>
                                ) : (
                                  <Badge className="bg-blue-100 text-blue-700 border-blue-200">Claim</Badge>
                                )}
                              </TableCell>
                              <TableCell>{req.user_id?.name}</TableCell>
                              <TableCell className="text-sm text-gray-500">{req.user_id?.email}</TableCell>
                              <TableCell>{new Date(req.createdAt).toLocaleDateString()}</TableCell>
                              <TableCell><Badge className={getStatusColor(req.status)}>{req.status}</Badge></TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">No processed requests yet.</div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── Claimed Items Archive ── */}
            <TabsContent value="claimed" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Archive className="w-5 h-5" /> Claimed Items Archive
                  </CardTitle>
                  <CardDescription>Records auto-delete 3 months after claim date.</CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingClaimed ? (
                    <div className="text-center py-8 text-gray-500">Loading...</div>
                  ) : claimedItems.length > 0 ? (
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Item</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Submitter</TableHead>
                            <TableHead>Owner</TableHead>
                            <TableHead>Resolved On</TableHead>
                            <TableHead>Auto-Delete</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {claimedItems.map((rec) => {
                            const daysLeft = Math.ceil(
                              (new Date(rec.deleteAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                            );
                            const isFoundReport = rec.claimType === 'found_report';
                            return (
                              <TableRow key={rec._id}>
                                <TableCell className="font-medium">{rec.itemName}</TableCell>
                                <TableCell><Badge variant="outline">{rec.itemCategory}</Badge></TableCell>
                                <TableCell>
                                  {isFoundReport ? (
                                    <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">Found Report</Badge>
                                  ) : (
                                    <Badge className="bg-blue-100 text-blue-700 border-blue-200">Claim</Badge>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-0.5">
                                    {isFoundReport ? 'Found By' : 'Claimed By'}
                                  </p>
                                  <p className="text-sm font-medium">{rec.claimer_id?.name}</p>
                                  <p className="text-xs text-gray-400">{rec.claimer_id?.email}</p>
                                </TableCell>
                                <TableCell>
                                  <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-0.5">
                                    {isFoundReport ? 'Lost By' : 'Reported By'}
                                  </p>
                                  <p className="text-sm font-medium">{rec.reporter_id?.name}</p>
                                  <p className="text-xs text-gray-400">{rec.reporter_id?.email}</p>
                                </TableCell>
                                <TableCell>{new Date(rec.claimedAt).toLocaleDateString()}</TableCell>
                                <TableCell>
                                  <p className="text-sm">{new Date(rec.deleteAt).toLocaleDateString()}</p>
                                  <p className={`text-xs ${daysLeft <= 14 ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
                                    {daysLeft > 0 ? `${daysLeft}d left` : 'Due for deletion'}
                                  </p>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <h3 className="font-semibold text-gray-700">No claimed items yet</h3>
                      <p className="text-sm text-gray-400 mt-1">Items appear here after claims are approved.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── User Management ── */}
            <TabsContent value="users" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5" /> User Management
                  </CardTitle>
                  <CardDescription>
                    View all users, promote/demote roles, and delete accounts. Deletions also remove all their items and claims.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingUsers ? (
                    <div className="text-center py-8 text-gray-500">Loading users...</div>
                  ) : (
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Department</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead className="text-center">Items</TableHead>
                            <TableHead className="text-center">Claims</TableHead>
                            <TableHead>Joined</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {users.map((u) => {
                            const isSelf = u._id === currentUser?._id;
                            return (
                              <TableRow key={u._id} className={isSelf ? 'bg-blue-50' : ''}>
                                <TableCell>
                                  <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                                      {u.name[0]?.toUpperCase()}
                                    </div>
                                    <div>
                                      <p className="font-medium text-sm">{u.name}</p>
                                      {isSelf && <p className="text-xs text-blue-500">You</p>}
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell className="text-sm text-gray-600">{u.email}</TableCell>
                                <TableCell className="text-sm text-gray-500 max-w-[150px] truncate" title={u.department}>
                                  {u.department || '—'}
                                </TableCell>
                                <TableCell>
                                  <Badge className={u.role === 'admin'
                                    ? 'bg-purple-100 text-purple-700 border-purple-200'
                                    : 'bg-gray-100 text-gray-600 border-gray-200'}>
                                    {u.role === 'admin' ? '👑 Admin' : 'User'}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-center text-sm">{u.itemCount}</TableCell>
                                <TableCell className="text-center text-sm">{u.claimCount}</TableCell>
                                <TableCell className="text-sm text-gray-500">
                                  {new Date(u.createdAt).toLocaleDateString()}
                                </TableCell>
                                <TableCell className="text-right">
                                  {!isSelf ? (
                                    <div className="flex gap-1.5 justify-end">
                                      {/* Promote / Demote */}
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className={u.role === 'admin'
                                          ? 'text-gray-600 hover:bg-gray-50 text-xs'
                                          : 'text-purple-600 hover:bg-purple-50 text-xs'}
                                        onClick={() => handleToggleRole(u._id, u.role)}
                                        title={u.role === 'admin' ? 'Demote to User' : 'Promote to Admin'}
                                      >
                                        {u.role === 'admin'
                                          ? <><ShieldOff className="w-3.5 h-3.5 mr-1" />Demote</>
                                          : <><Shield className="w-3.5 h-3.5 mr-1" />Promote</>
                                        }
                                      </Button>

                                      {/* Delete */}
                                      {deleteConfirm === u._id ? (
                                        <div className="flex gap-1">
                                          <Button
                                            size="sm"
                                            className="bg-red-600 hover:bg-red-700 text-white text-xs"
                                            onClick={() => handleDeleteUser(u._id)}
                                          >
                                            Confirm
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            className="text-xs"
                                            onClick={() => setDeleteConfirm(null)}
                                          >
                                            Cancel
                                          </Button>
                                        </div>
                                      ) : (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="text-red-500 hover:bg-red-50 text-xs"
                                          onClick={() => setDeleteConfirm(u._id)}
                                        >
                                          <Trash2 className="w-3.5 h-3.5 mr-1" />
                                          Delete
                                        </Button>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-xs text-gray-400 italic">Current Admin</span>
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}

                  {/* Warning notice */}
                  <div className="mt-4 flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-700">
                    <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <p>
                      <strong>Warning:</strong> Deleting a user permanently removes their account, all reported items, and all claims.
                      This cannot be undone. Click Delete → Confirm to proceed.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  );
}
