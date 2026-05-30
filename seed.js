// Run: node seed.js
require('dotenv').config();
const mongoose = require('mongoose');
const User    = require('./models/User');
const Post    = require('./models/Post');
const Comment = require('./models/Comment');

const users = [
  { name: 'Alice Johnson', username: 'alice_j', email: 'alice@demo.com', password: 'password123', bio: 'Software engineer & coffee lover ☕ | Building cool things', website: 'https://alice.dev' },
  { name: 'Bob Smith',     username: 'bobsmith', email: 'bob@demo.com',   password: 'password123', bio: 'Designer by day, gamer by night 🎮' },
  { name: 'Priya Sharma',  username: 'priya_s',  email: 'priya@demo.com', password: 'password123', bio: 'Full-stack dev from Hyderabad 🇮🇳 | React • Node • MongoDB' },
  { name: 'Arjun Rao',     username: 'arjun_r',  email: 'arjun@demo.com', password: 'password123', bio: 'Entrepreneur | Tech enthusiast | Cricket fan 🏏' },
];

const postTemplates = [
  { content: 'Just shipped a new feature! 🚀 After weeks of hard work, it\'s finally live. The feeling of seeing your code run in production never gets old. #coding #developer #webdev', tags: ['coding', 'developer', 'webdev'] },
  { content: 'The best way to learn programming is to build things. Stop watching tutorials, start building projects. Even if they\'re messy — ship it! 💪 #programming #learntocode', tags: ['programming', 'learntocode'] },
  { content: 'Morning routine: Wake up ☕ → Open laptop 💻 → Fix bugs that weren\'t there last night 🐛 → Repeat. Sound familiar? #developerlife', tags: ['developerlife'] },
  { content: 'Reminder: It\'s okay to take breaks. Your best code doesn\'t come from staring at the screen for 12 hours straight. Take a walk, breathe, come back fresh. 🌿', tags: [] },
  { content: 'Just hit 100 GitHub contributions this year! 🎉 Small consistent steps add up over time. Keep pushing! #github #opensource #100daysofcode', tags: ['github', 'opensource', '100daysofcode'] },
  { content: 'MongoDB + Express + Node = ❤️ Such a powerful stack for building APIs quickly. What\'s your favorite backend stack? #nodejs #mongodb #backend', tags: ['nodejs', 'mongodb', 'backend'] },
  { content: 'Hot take: Reading other people\'s code is as important as writing your own. You learn so many patterns and approaches you\'d never think of alone. 📖 #softwaredevelopment', tags: ['softwaredevelopment'] },
  { content: 'CSS is easy they said. It will be fun they said. 😅 Two hours later and I\'m still centering a div. #css #webdesign #frontend', tags: ['css', 'webdesign', 'frontend'] },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    await Promise.all([User.deleteMany({}), Post.deleteMany({}), Comment.deleteMany({})]);
    console.log('🗑  Cleared existing data');

    const createdUsers = await User.create(users);
    console.log(`👤 Created ${createdUsers.length} users`);

    // Follow each other
    for (let i = 0; i < createdUsers.length; i++) {
      const others = createdUsers.filter((_, j) => j !== i).map(u => u._id);
      await User.findByIdAndUpdate(createdUsers[i]._id, {
        following: others,
        followers: others,
      });
    }
    console.log('🤝 Set up follow relationships');

    // Create posts spread across users
    const posts = [];
    for (let i = 0; i < postTemplates.length; i++) {
      const author = createdUsers[i % createdUsers.length];
      const likers = createdUsers.filter(u => u._id !== author._id).slice(0, Math.floor(Math.random() * 3 + 1));
      posts.push({
        ...postTemplates[i],
        author: author._id,
        likes: likers.map(u => u._id),
      });
    }
    const createdPosts = await Post.create(posts);
    console.log(`📝 Created ${createdPosts.length} posts`);

    // Add some comments
    const comments = [
      { post: createdPosts[0]._id, author: createdUsers[1]._id, content: 'Congrats! That is such a great feeling! 🎊' },
      { post: createdPosts[0]._id, author: createdUsers[2]._id, content: 'What feature did you ship? Would love to hear about it!' },
      { post: createdPosts[1]._id, author: createdUsers[0]._id, content: '100% agree. Building > watching. The best learning is doing.' },
      { post: createdPosts[3]._id, author: createdUsers[3]._id, content: 'So true. Burned out once from grinding too hard. Rest is productive.' },
      { post: createdPosts[5]._id, author: createdUsers[2]._id, content: 'MERN stack gang! 🙌 Agree, it is so fast to prototype with.' },
    ];
    await Comment.create(comments);
    console.log(`💬 Created ${comments.length} comments`);

    console.log('\n✅ Database seeded!');
    console.log('👇 Demo login credentials:');
    users.forEach(u => console.log(`   ${u.email} / ${u.password}`));
    console.log('\n▶  Run: npm run dev');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err.message);
    process.exit(1);
  }
}

seed();
