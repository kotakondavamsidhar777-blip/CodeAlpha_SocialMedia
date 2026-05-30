const express = require('express');
const router  = express.Router();
const User    = require('../models/User');
const Post    = require('../models/Post');
const { protect } = require('../middleware/auth');
const upload  = require('../middleware/upload');

// GET /api/users/search?q=
router.get('/search', protect, async (req, res) => {
  try {
    const q = req.query.q || '';
    const users = await User.find({
      $or: [
        { name:     { $regex: q, $options: 'i' } },
        { username: { $regex: q, $options: 'i' } },
      ],
      _id: { $ne: req.user._id },
    }).select('name username avatar bio followers').limit(20);
    res.json(users);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/users/:username — public profile
router.get('/:username', protect, async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username })
      .select('-password')
      .populate('followers', 'name username avatar')
      .populate('following', 'name username avatar');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const posts = await Post.find({ author: user._id })
      .sort({ createdAt: -1 })
      .populate('author', 'name username avatar');

    res.json({ user, posts });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PUT /api/users/me — update profile
router.put('/me/update', protect, upload.single('avatar'), async (req, res) => {
  try {
    const updates = {};
    if (req.body.name)    updates.name    = req.body.name;
    if (req.body.bio  !== undefined) updates.bio  = req.body.bio;
    if (req.body.website !== undefined) updates.website = req.body.website;
    if (req.file) updates.avatar = `/uploads/${req.file.filename}`;

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true }).select('-password');
    res.json(user);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/users/:id/follow — follow / unfollow toggle
router.post('/:id/follow', protect, async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString())
      return res.status(400).json({ message: "Can't follow yourself" });

    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ message: 'User not found' });

    const isFollowing = target.followers.includes(req.user._id);

    if (isFollowing) {
      await User.findByIdAndUpdate(req.params.id,   { $pull: { followers: req.user._id } });
      await User.findByIdAndUpdate(req.user._id,    { $pull: { following: req.params.id } });
    } else {
      await User.findByIdAndUpdate(req.params.id,   { $addToSet: { followers: req.user._id } });
      await User.findByIdAndUpdate(req.user._id,    { $addToSet: { following: req.params.id } });
    }

    res.json({ following: !isFollowing });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/users/:id/suggestions — who to follow
router.get('/me/suggestions', protect, async (req, res) => {
  try {
    const me = await User.findById(req.user._id);
    const exclude = [...me.following, me._id];
    const suggestions = await User.find({ _id: { $nin: exclude } })
      .select('name username avatar bio followers')
      .limit(5);
    res.json(suggestions);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
