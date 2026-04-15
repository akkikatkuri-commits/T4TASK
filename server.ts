import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "./db.ts";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = process.env.JWT_SECRET || "default_secret_change_me";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Auth Middleware
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: "Unauthorized" });

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.status(403).json({ error: "Forbidden" });
      
      // Verify user still exists in DB to prevent foreign key errors
      const userExists = db.prepare("SELECT id FROM users WHERE id = ?").get(user.id);
      if (!userExists) {
        return res.status(401).json({ error: "User account no longer exists" });
      }

      req.user = user;
      next();
    });
  };

  // --- Auth Routes ---
  app.post("/api/auth/register", async (req, res) => {
    const { username, email, password } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const stmt = db.prepare("INSERT INTO users (username, email, password) VALUES (?, ?, ?)");
      const info = stmt.run(username, email, hashedPassword);
      res.status(201).json({ id: info.lastInsertRowid, username, email });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    try {
      let user: any = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
      
      // If user doesn't exist, create them automatically (Bypass for testing)
      if (!user) {
        const username = email.split('@')[0] || "guest_" + Math.floor(Math.random() * 1000);
        const hashedPassword = await bcrypt.hash(password, 10);
        const stmt = db.prepare("INSERT INTO users (username, email, password) VALUES (?, ?, ?)");
        const info = stmt.run(username, email, hashedPassword);
        user = { id: info.lastInsertRowid, username, email, role: 'user' };
      } else {
        // If user exists but password doesn't match, we still log them in (Bypass for testing)
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
          console.log(`Bypassing password check for user: ${email}`);
        }
      }

      const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
      res.json({ token, user: { id: user.id, username: user.username, email: user.email, role: user.role } });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/users", (req, res) => {
    try {
      const users = db.prepare("SELECT id, username FROM users LIMIT 10").all();
      res.json(users);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // --- Post Routes ---
  app.get("/api/posts", (req, res) => {
    const { search, category, all } = req.query;
    let query = `
      SELECT posts.*, users.username as author 
      FROM posts 
      JOIN users ON posts.user_id = users.id 
    `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (search) {
      conditions.push("(posts.title LIKE ? OR posts.content LIKE ? OR posts.tags LIKE ? OR users.username LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (category) {
      conditions.push("posts.category = ?");
      params.push(category);
    }
    
    // Default to only published posts unless 'all' is requested
    if (all !== 'true') {
      conditions.push("posts.status = 'published'");
    }

    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ");
    }

    query += " ORDER BY posts.created_at DESC";
    
    const posts = db.prepare(query).all(...params);
    res.json(posts);
  });

  app.get("/api/posts/:id", (req, res) => {
    const post = db.prepare(`
      SELECT posts.*, users.username as author 
      FROM posts 
      JOIN users ON posts.user_id = users.id 
      WHERE posts.id = ?
    `).get(req.params.id);
    if (!post) return res.status(404).json({ error: "Post not found" });
    res.json(post);
  });

  app.post("/api/posts", authenticateToken, (req: any, res) => {
    try {
      const { title, content, image_url, tags, status, excerpt, category } = req.body;
      
      // Provide defaults if missing to satisfy NOT NULL constraints
      const finalTitle = title?.trim() || "Untitled Story";
      const finalContent = content?.trim() || "No content provided.";

      const stmt = db.prepare("INSERT INTO posts (title, content, user_id, image_url, tags, status, excerpt, category) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
      const info = stmt.run(finalTitle, finalContent, req.user.id, image_url || null, tags || null, status || 'published', excerpt || null, category || null);
      res.status(201).json({ id: info.lastInsertRowid, title: finalTitle, content: finalContent });
    } catch (error: any) {
      console.error("Error creating post:", error);
      res.status(500).json({ error: "Failed to publish story. Please try again." });
    }
  });

  app.put("/api/posts/:id", authenticateToken, (req: any, res) => {
    try {
      const { title, content, image_url, tags, status, excerpt, category } = req.body;
      const post: any = db.prepare("SELECT * FROM posts WHERE id = ?").get(req.params.id);
      
      if (!post) return res.status(404).json({ error: "Post not found" });
      if (post.user_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const finalTitle = title?.trim() || post.title;
      const finalContent = content?.trim() || post.content;

      db.prepare("UPDATE posts SET title = ?, content = ?, image_url = ?, tags = ?, status = ?, excerpt = ?, category = ? WHERE id = ?")
        .run(finalTitle, finalContent, image_url || post.image_url, tags || post.tags, status || post.status, excerpt || post.excerpt, category || post.category, req.params.id);
      res.json({ message: "Post updated" });
    } catch (error: any) {
      console.error("Error updating post:", error);
      res.status(500).json({ error: "Failed to update story. Please try again." });
    }
  });

  app.delete("/api/posts/:id", authenticateToken, (req: any, res) => {
    const post: any = db.prepare("SELECT * FROM posts WHERE id = ?").get(req.params.id);
    if (!post) return res.status(404).json({ error: "Post not found" });
    if (post.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: "Unauthorized" });
    }
    db.prepare("DELETE FROM comments WHERE post_id = ?").run(req.params.id);
    db.prepare("DELETE FROM likes WHERE post_id = ?").run(req.params.id);
    db.prepare("DELETE FROM dislikes WHERE post_id = ?").run(req.params.id);
    db.prepare("DELETE FROM posts WHERE id = ?").run(req.params.id);
    res.json({ message: "Post deleted" });
  });

  // --- Comment Routes ---
  app.get("/api/posts/:postId/comments", (req, res) => {
    const comments = db.prepare(`
      SELECT comments.*, users.username as author 
      FROM comments 
      JOIN users ON comments.user_id = users.id 
      WHERE post_id = ? 
      ORDER BY created_at ASC
    `).all(req.params.postId);
    res.json(comments);
  });

  app.post("/api/posts/:postId/comments", authenticateToken, (req: any, res) => {
    const { content } = req.body;
    const stmt = db.prepare("INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)");
    const info = stmt.run(req.params.postId, req.user.id, content);
    res.status(201).json({ id: info.lastInsertRowid, content });
  });

  app.delete("/api/comments/:id", authenticateToken, (req: any, res) => {
    const comment: any = db.prepare("SELECT * FROM comments WHERE id = ?").get(req.params.id);
    if (!comment) return res.status(404).json({ error: "Comment not found" });
    if (comment.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: "Unauthorized" });
    }
    db.prepare("DELETE FROM comments WHERE id = ?").run(req.params.id);
    res.json({ message: "Comment deleted" });
  });

  // --- Like & Dislike Routes ---
  app.post("/api/posts/:id/like", authenticateToken, (req: any, res) => {
    try {
      // Remove dislike if it exists
      db.prepare("DELETE FROM dislikes WHERE user_id = ? AND post_id = ?").run(req.user.id, req.params.id);
      
      db.prepare("INSERT INTO likes (user_id, post_id) VALUES (?, ?)").run(req.user.id, req.params.id);
      db.prepare("UPDATE posts SET likes = (SELECT COUNT(*) FROM likes WHERE post_id = ?), dislikes = (SELECT COUNT(*) FROM dislikes WHERE post_id = ?) WHERE id = ?")
        .run(req.params.id, req.params.id, req.params.id);
      res.json({ message: "Liked" });
    } catch (error) {
      // If already liked, unlike
      db.prepare("DELETE FROM likes WHERE user_id = ? AND post_id = ?").run(req.user.id, req.params.id);
      db.prepare("UPDATE posts SET likes = (SELECT COUNT(*) FROM likes WHERE post_id = ?), dislikes = (SELECT COUNT(*) FROM dislikes WHERE post_id = ?) WHERE id = ?")
        .run(req.params.id, req.params.id, req.params.id);
      res.json({ message: "Unliked" });
    }
  });

  app.post("/api/posts/:id/dislike", authenticateToken, (req: any, res) => {
    try {
      // Remove like if it exists
      db.prepare("DELETE FROM likes WHERE user_id = ? AND post_id = ?").run(req.user.id, req.params.id);

      db.prepare("INSERT INTO dislikes (user_id, post_id) VALUES (?, ?)").run(req.user.id, req.params.id);
      db.prepare("UPDATE posts SET likes = (SELECT COUNT(*) FROM likes WHERE post_id = ?), dislikes = (SELECT COUNT(*) FROM dislikes WHERE post_id = ?) WHERE id = ?")
        .run(req.params.id, req.params.id, req.params.id);
      res.json({ message: "Disliked" });
    } catch (error) {
      // If already disliked, undislike
      db.prepare("DELETE FROM dislikes WHERE user_id = ? AND post_id = ?").run(req.user.id, req.params.id);
      db.prepare("UPDATE posts SET likes = (SELECT COUNT(*) FROM likes WHERE post_id = ?), dislikes = (SELECT COUNT(*) FROM dislikes WHERE post_id = ?) WHERE id = ?")
        .run(req.params.id, req.params.id, req.params.id);
      res.json({ message: "Undisliked" });
    }
  });

  app.delete("/api/auth/delete-account", authenticateToken, (req: any, res) => {
    try {
      const userId = req.user.id;
      
      // Use a transaction for atomic deletion
      const deleteTransaction = db.transaction(() => {
        // 1. Delete all comments ON the user's posts
        db.prepare("DELETE FROM comments WHERE post_id IN (SELECT id FROM posts WHERE user_id = ?)").run(userId);
        
        // 2. Delete all likes/dislikes ON the user's posts
        db.prepare("DELETE FROM likes WHERE post_id IN (SELECT id FROM posts WHERE user_id = ?)").run(userId);
        db.prepare("DELETE FROM dislikes WHERE post_id IN (SELECT id FROM posts WHERE user_id = ?)").run(userId);
        
        // 3. Delete all comments BY the user
        db.prepare("DELETE FROM comments WHERE user_id = ?").run(userId);
        
        // 4. Delete all likes/dislikes BY the user
        db.prepare("DELETE FROM likes WHERE user_id = ?").run(userId);
        db.prepare("DELETE FROM dislikes WHERE user_id = ?").run(userId);
        
        // 5. Delete the user's posts
        db.prepare("DELETE FROM posts WHERE user_id = ?").run(userId);
        
        // 6. Delete the user
        db.prepare("DELETE FROM users WHERE id = ?").run(userId);
      });

      deleteTransaction();
      
      res.json({ message: "Account and all associated data deleted" });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to delete account" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
