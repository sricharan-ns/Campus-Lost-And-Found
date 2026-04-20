import Item from '../models/Item.js';
import Notification from '../models/Notification.js';

// ─── GET ALL ITEMS ────────────────────────────────────────────────────────────

// @desc    Fetch all items with optional filters
// @route   GET /api/items
// @access  Public
export const getItems = async (req, res) => {
  try {
    const { category, location, status, search, includeResolved } = req.query;

    let query = {};

    // Exclude Resolved items by default so they don't clutter the main listing
    if (!includeResolved || includeResolved === 'false') {
      query.status = { $ne: 'Resolved' };
    }

    if (category) query.category = category;
    if (location) query.location = location;
    if (status) query.status = status;

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const items = await Item.find(query)
      .populate('user_id', 'name email')
      .sort({ createdAt: -1 });

    res.json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── CREATE ITEM ──────────────────────────────────────────────────────────────

// @desc    Create a new item report
// @route   POST /api/items
// @access  Private
export const createItem = async (req, res) => {
  try {
    const { name, category, description, location, date, image, status } = req.body;

    // Validate required fields
    if (!name || !category || !description || !location || !date) {
      return res.status(400).json({ message: 'Name, category, description, location, and date are all required' });
    }

    if (name.trim().length < 2) {
      return res.status(400).json({ message: 'Item name must be at least 2 characters' });
    }

    if (description.trim().length < 10) {
      return res.status(400).json({ message: 'Description must be at least 10 characters' });
    }

    // Validate date
    const itemDate = new Date(date);
    if (isNaN(itemDate.getTime())) {
      return res.status(400).json({ message: 'Invalid date provided' });
    }

    const today = new Date();
    today.setHours(23, 59, 59, 999);
    if (itemDate > today) {
      return res.status(400).json({ message: 'Date cannot be in the future' });
    }

    const normalizedStatus = status === 'Lost' ? 'Lost' : 'Found';

    const item = new Item({
      name: name.trim(),
      category,
      description: description.trim(),
      location,
      date: itemDate,
      image: image || '',
      status: normalizedStatus,
      user_id: req.user._id,
    });

    const createdItem = await item.save();

    // Notify the reporter that their item was successfully logged
    await Notification.create({
      user_id: req.user._id,
      message: `Your ${normalizedStatus.toLowerCase()} item "${name.trim()}" has been reported and is now visible on the platform.`,
      type: 'item_reported',
    });

    res.status(201).json(createdItem);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── GET SINGLE ITEM ──────────────────────────────────────────────────────────

// @desc    Fetch single item by ID
// @route   GET /api/items/:id
// @access  Public
export const getItemById = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id).populate('user_id', 'name email');

    if (item) {
      res.json(item);
    } else {
      res.status(404).json({ message: 'Item not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── UPDATE ITEM ──────────────────────────────────────────────────────────────

// @desc    Update an item (reporter only)
// @route   PUT /api/items/:id
// @access  Private
export const updateItem = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);

    if (!item) return res.status(404).json({ message: 'Item not found' });

    // Only the original reporter may edit
    if (item.user_id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorised to edit this item' });
    }

    // Cannot edit a resolved item
    if (item.status === 'Resolved') {
      return res.status(400).json({ message: 'Cannot edit a resolved item' });
    }

    const { name, category, description, location, date, image, status } = req.body;

    // Validate required fields
    if (!name || !category || !description || !location || !date) {
      return res.status(400).json({ message: 'Name, category, description, location, and date are all required' });
    }

    if (name.trim().length < 2) {
      return res.status(400).json({ message: 'Item name must be at least 2 characters' });
    }

    if (description.trim().length < 10) {
      return res.status(400).json({ message: 'Description must be at least 10 characters' });
    }

    // Validate date
    const itemDate = new Date(date);
    if (isNaN(itemDate.getTime())) {
      return res.status(400).json({ message: 'Invalid date provided' });
    }

    const today = new Date();
    today.setHours(23, 59, 59, 999);
    if (itemDate > today) {
      return res.status(400).json({ message: 'Date cannot be in the future' });
    }

    const normalizedStatus = status === 'Lost' ? 'Lost' : 'Found';

    item.name = name.trim();
    item.category = category;
    item.description = description.trim();
    item.location = location;
    item.date = itemDate;
    item.image = image !== undefined ? image : item.image;
    item.status = normalizedStatus;

    const updatedItem = await item.save();

    // Re-populate user info before returning
    await updatedItem.populate('user_id', 'name email');

    res.json(updatedItem);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── DELETE ITEM ──────────────────────────────────────────────────────────────

// @desc    Delete an item (reporter or admin only)
// @route   DELETE /api/items/:id
// @access  Private
export const deleteItem = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);

    if (!item) return res.status(404).json({ message: 'Item not found' });

    // Only the reporter or an admin may delete
    const isReporter = item.user_id.toString() === req.user._id.toString();
    const isAdmin    = req.user.role === 'admin';

    if (!isReporter && !isAdmin) {
      return res.status(403).json({ message: 'Not authorised to delete this item' });
    }

    // Prevent deletion if item is already resolved (claimed & approved)
    if (item.status === 'Resolved') {
      return res.status(400).json({ message: 'Cannot delete a resolved item' });
    }

    // Cancel & notify any pending claimants before removing the item
    const { default: Claim } = await import('../models/Claim.js');
    const pendingClaims = await Claim.find({ item_id: item._id, status: 'Pending' });

    await Promise.all(
      pendingClaims.map(async (claim) => {
        claim.status = 'Rejected';
        await claim.save();
        await Notification.create({
          user_id: claim.user_id,
          message: `The item "${item.name}" you submitted a report for has been removed by the reporter.`,
          type: 'item_deleted',
        });
      })
    );

    await Item.findByIdAndDelete(req.params.id);

    res.json({ message: 'Item deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
