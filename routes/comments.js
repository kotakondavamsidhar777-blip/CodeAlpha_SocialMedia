const express = require('express');
const router  = express.Router();
const Comment = require('../models/Comment');
const Post    = require('../models/Post');
const { protect } = require('../middleware/auth');

// GET /api/comments/:postId
router.get('/:postId', protect, async (req, res) => {
  try {
    const comments = await Comment.find({ post: req.params.postId })
      .sort({ createdAt: -1 })
      .populate('author', 'name username avatar');
    res.json(comments);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/comments/:postId
router.post('/:postId', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (!req.body.content) return res.status(400).json({ message: 'Content required' });

    const comment = await Comment.create({
      post:    req.params.postId,
      author:  req.user._id,
      content: req.body.content,
    });
    const populated = await Comment.findById(comment._id).populate('author', 'name username avatar');
    res.status(201).json(populated);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// DELETE /api/comments/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });
    if (comment.author.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not your comment' });

    await comment.deleteOne();
    res.json({ message: 'Comment deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/comments/:id/like
router.post('/:id/like', protect, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });

    const liked = comment.likes.includes(req.user._id);
    liked ? comment.likes.pull(req.user._id) : comment.likes.push(req.user._id);
    await comment.save();
    res.json({ liked: !liked, likeCount: comment.likes.length });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
