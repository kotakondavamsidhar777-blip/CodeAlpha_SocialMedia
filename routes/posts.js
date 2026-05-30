const express = require('express');
const router  = express.Router();
const Post    = require('../models/Post');
const Comment = require('../models/Comment');
const User    = require('../models/User');
const { protect } = require('../middleware/auth');
const upload  = require('../middleware/upload');

// GET /api/posts/feed — posts from people you follow + your own
router.get('/feed', protect, async (req, res) => {
  try {
    const me = await User.findById(req.user._id);
    const ids = [...me.following, me._id];
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 10;

    const total = await Post.countDocuments({ author: { $in: ids } });
    const posts = await Post.find({ author: { $in: ids } })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('author', 'name username avatar');

    // Attach comment counts
    const postsWithCounts = await Promise.all(posts.map(async (p) => {
      const commentCount = await Comment.countDocuments({ post: p._id });
      return { ...p.toObject(), commentCount };
    }));

    res.json({ posts: postsWithCounts, total, pages: Math.ceil(total / limit), page });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/posts/explore — all posts (explore tab)
router.get('/explore', protect, async (req, res) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 12;
    const tag   = req.query.tag;

    const query = tag ? { tags: tag } : {};
    const total = await Post.countDocuments(query);
    const posts = await Post.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('author', 'name username avatar');

    const postsWithCounts = await Promise.all(posts.map(async (p) => {
      const commentCount = await Comment.countDocuments({ post: p._id });
      return { ...p.toObject(), commentCount };
    }));

    res.json({ posts: postsWithCounts, total, pages: Math.ceil(total / limit), page });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/posts/:id — single post with comments
router.get('/:id', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate('author', 'name username avatar');
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const comments = await Comment.find({ post: post._id })
      .sort({ createdAt: -1 })
      .populate('author', 'name username avatar');

    res.json({ post, comments });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/posts — create post
router.post('/', protect, upload.single('image'), async (req, res) => {
  try {
    const { content, tags } = req.body;
    if (!content) return res.status(400).json({ message: 'Content is required' });

    const postData = {
      author:  req.user._id,
      content,
      tags: tags ? tags.split(',').map(t => t.trim().replace(/^#/, '')) : [],
    };
    if (req.file) postData.image = `/uploads/${req.file.filename}`;

    const post = await Post.create(postData);
    const populated = await Post.findById(post._id).populate('author', 'name username avatar');
    res.status(201).json({ ...populated.toObject(), commentCount: 0 });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// DELETE /api/posts/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (post.author.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not your post' });

    await post.deleteOne();
    await Comment.deleteMany({ post: post._id });
    res.json({ message: 'Post deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/posts/:id/like — toggle like
router.post('/:id/like', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const liked = post.likes.includes(req.user._id);
    if (liked) {
      post.likes.pull(req.user._id);
    } else {
      post.likes.push(req.user._id);
    }
    await post.save();
    res.json({ liked: !liked, likeCount: post.likes.length });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
