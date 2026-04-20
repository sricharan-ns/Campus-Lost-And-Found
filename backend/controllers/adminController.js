import User from '../models/User.js';
import Item from '../models/Item.js';
import Claim from '../models/Claim.js';
import Notification from '../models/Notification.js';

// ─── LIST ALL USERS ───────────────────────────────────────────────────────────
// @desc    Get all users (admin only)
// @route   GET /api/admin/users
// @access  Private/Admin
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select('-password')
      .sort({ createdAt: -1 });

    // Attach counts for context
    const usersWithStats = await Promise.all(
      users.map(async (u) => {
        const itemCount  = await Item.countDocuments({ user_id: u._id });
        const claimCount = await Claim.countDocuments({ user_id: u._id });
        return {
          ...u.toObject(),
          itemCount,
          claimCount,
        };
      })
    );

    res.json(usersWithStats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── DELETE USER ──────────────────────────────────────────────────────────────
// @desc    Delete a user and all their associated data (admin only)
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
export const deleteUser = async (req, res) => {
  try {
    const userId = req.params.id;

    // Prevent admin from deleting themselves
    if (userId === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot delete your own admin account' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Delete all data belonging to this user
    await Item.deleteMany({ user_id: userId });
    await Claim.deleteMany({ user_id: userId });
    await Notification.deleteMany({ user_id: userId });
    await User.findByIdAndDelete(userId);

    res.json({
      message: `User "${user.name}" (${user.email}) and all their data have been deleted`,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── PROMOTE / DEMOTE USER ────────────────────────────────────────────────────
// @desc    Change a user's role (admin ↔ user)
// @route   PUT /api/admin/users/:id/role
// @access  Private/Admin
export const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Role must be "user" or "admin"' });
    }

    const userId = req.params.id;
    if (userId === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot change your own role' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.role = role;
    await user.save();

    res.json({
      message: `${user.name} is now a${role === 'admin' ? 'n admin' : ' regular user'}`,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
