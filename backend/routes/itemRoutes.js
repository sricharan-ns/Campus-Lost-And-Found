import express from 'express';
import { getItems, createItem, getItemById, updateItem, deleteItem } from '../controllers/itemController.js';
import { protect, optionalProtect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/').get(optionalProtect, getItems).post(protect, createItem);
router.route('/:id').get(optionalProtect, getItemById).put(protect, updateItem).delete(protect, deleteItem);

export default router;
