# 📱 ConnectAlpha — Social Media Platform
**CodeAlpha Internship — Full Stack Development Task 2**

A full-stack social media platform built with Node.js, Express.js, MongoDB, and vanilla HTML/CSS/JS.

---

## ✨ Features
- 👤 User profiles with avatar, bio, website
- 📝 Create posts with text, images, and hashtags
- ❤️ Like/unlike posts and comments
- 💬 Comment on posts, delete your own comments
- 👥 Follow / unfollow users
- 🏠 Personalized feed (only people you follow)
- 🔥 Explore tab (all posts, filter by hashtag)
- 🔍 Search users by name or username
- ✏️ Edit your own profile

---

## 🛠 Tech Stack
| Layer    | Technology                      |
|----------|---------------------------------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend  | Node.js, Express.js             |
| Database | MongoDB (Mongoose ODM)          |
| Auth     | JWT + bcryptjs                  |
| Upload   | Multer (local disk storage)     |

---

## 🚀 Getting Started

### 1. Clone & install
```bash
git clone https://github.com/<your-username>/CodeAlpha_SocialMedia
cd CodeAlpha_SocialMedia
npm install
```

### 2. Configure `.env`
```bash
cp .env.example .env
# Edit .env — add your MongoDB Atlas URI and a JWT secret
```

### 3. Seed demo data
```bash
node seed.js
```

### 4. Run the server
```bash
npm run dev
```

### 5. Open browser
```
http://localhost:5000
```

---

## 📁 Project Structure
```
CodeAlpha_SocialMedia/
├── server.js
├── seed.js
├── .env.example
├── models/
│   ├── User.js       # name, username, email, password, bio, avatar, followers, following
│   ├── Post.js       # author, content, image, likes, tags
│   └── Comment.js    # post, author, content, likes
├── routes/
│   ├── auth.js       # register, login, /me
│   ├── users.js      # profile, search, follow, suggestions, update
│   ├── posts.js      # feed, explore, create, delete, like
│   └── comments.js   # get, create, delete, like
├── middleware/
│   ├── auth.js       # JWT protect
│   └── upload.js     # Multer config
└── public/
    ├── index.html    # Feed + Explore + Composer
    ├── auth.html     # Login / Register
    ├── profile.html  # User profile + posts grid
    ├── css/style.css
    └── js/utils.js
```

---

## 🔌 API Reference

### Auth
| Method | Endpoint           | Auth   |
|--------|--------------------|--------|
| POST   | /api/auth/register | Public |
| POST   | /api/auth/login    | Public |
| GET    | /api/auth/me       | JWT    |

### Users
| Method | Endpoint                | Auth | Description            |
|--------|-------------------------|------|------------------------|
| GET    | /api/users/search?q=    | JWT  | Search users           |
| GET    | /api/users/:username    | JWT  | Get profile + posts    |
| PUT    | /api/users/me/update    | JWT  | Update profile/avatar  |
| POST   | /api/users/:id/follow   | JWT  | Follow/unfollow toggle |
| GET    | /api/users/me/suggestions | JWT | Who to follow        |

### Posts
| Method | Endpoint             | Auth | Description          |
|--------|----------------------|------|----------------------|
| GET    | /api/posts/feed      | JWT  | Following feed       |
| GET    | /api/posts/explore   | JWT  | All posts            |
| POST   | /api/posts           | JWT  | Create post          |
| DELETE | /api/posts/:id       | JWT  | Delete own post      |
| POST   | /api/posts/:id/like  | JWT  | Like/unlike toggle   |

### Comments
| Method | Endpoint                | Auth | Description         |
|--------|-------------------------|------|---------------------|
| GET    | /api/comments/:postId   | JWT  | Get comments        |
| POST   | /api/comments/:postId   | JWT  | Add comment         |
| DELETE | /api/comments/:id       | JWT  | Delete own comment  |
| POST   | /api/comments/:id/like  | JWT  | Like/unlike comment |

---

*Built for CodeAlpha Internship Program*
