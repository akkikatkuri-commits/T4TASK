import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { Heart, MessageSquare, Trash2, Edit, ArrowLeft, Clock, User, ThumbsDown } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ConfirmDialog } from '@/components/ConfirmDialog';

interface Post {
  id: number;
  title: string;
  content: string;
  author: string;
  user_id: number;
  image_url?: string;
  tags?: string;
  category?: string;
  excerpt?: string;
  status?: string;
  likes: number;
  dislikes: number;
  created_at: string;
}

interface Comment {
  id: number;
  content: string;
  author: string;
  user_id: number;
  created_at: string;
}

export default function PostPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token, isAuthenticated, logout } = useAuth();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [postRes, commentsRes] = await Promise.all([
          fetch(`/api/posts/${id}`),
          fetch(`/api/posts/${id}/comments`)
        ]);

        if (postRes.ok) {
          const postData = await postRes.json();
          setPost(postData);
        } else {
          toast.error('Post not found');
          navigate('/');
        }

        if (commentsRes.ok) {
          const commentsData = await commentsRes.json();
          setComments(commentsData);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, navigate]);

  const handleLike = async () => {
    if (!isAuthenticated) {
      toast.error('Please login to like');
      return;
    }

    try {
      const res = await fetch(`/api/posts/${id}/like`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        // Re-fetch post to get updated counts
        const postRes = await fetch(`/api/posts/${id}`);
        const postData = await postRes.json();
        setPost(postData);
      } else if (res.status === 401) {
        toast.error('Session expired or account deleted. Please login again.');
        logout();
        navigate('/login');
      }
    } catch (err) {
      toast.error('Failed to like');
    }
  };

  const handleDislike = async () => {
    if (!isAuthenticated) {
      toast.error('Please login to dislike');
      return;
    }

    try {
      const res = await fetch(`/api/posts/${id}/dislike`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        // Re-fetch post to get updated counts
        const postRes = await fetch(`/api/posts/${id}`);
        const postData = await postRes.json();
        setPost(postData);
      } else if (res.status === 401) {
        toast.error('Session expired or account deleted. Please login again.');
        logout();
        navigate('/login');
      }
    } catch (err) {
      toast.error('Failed to dislike');
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/posts/${id}/comments`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ content: newComment }),
      });

      if (res.ok) {
        const data = await res.json();
        setComments(prev => [...prev, { 
          id: data.id, 
          content: newComment, 
          author: user!.username, 
          user_id: user!.id,
          created_at: new Date().toISOString()
        }]);
        setNewComment('');
        toast.success('Comment added');
      } else if (res.status === 401) {
        toast.error('Session expired or account deleted. Please login again.');
        logout();
        navigate('/login');
      }
    } catch (err) {
      toast.error('Failed to add comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setComments(prev => prev.filter(c => c.id !== commentId));
        toast.success('Comment deleted');
      } else if (res.status === 401) {
        toast.error('Session expired or account deleted. Please login again.');
        logout();
        navigate('/login');
      }
    } catch (err) {
      toast.error('Failed to delete comment');
    }
  };

  const handleDeletePost = () => {
    setIsDeleting(true);
  };

  const confirmDelete = async () => {
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('Post deleted');
        navigate('/');
      }
    } catch (err) {
      toast.error('Failed to delete post');
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) return <div className="text-center py-20">Loading story...</div>;
  if (!post) return null;

  const isAuthor = user?.id === post.user_id || user?.role === 'admin';

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in duration-500">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back
      </Button>

      <article className="space-y-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            {post.category && (
              <span className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest">
                {post.category}
              </span>
            )}
            {post.status === 'draft' && (
              <span className="bg-yellow-500/10 text-yellow-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest border border-yellow-500/20">
                Draft
              </span>
            )}
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight">
            {post.title}
          </h1>
          
          {post.excerpt && (
            <p className="text-xl text-muted-foreground italic border-l-4 pl-4 py-2">
              {post.excerpt}
            </p>
          )}

          <div className="flex items-center justify-between border-y py-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-primary/10 text-primary">
                  {post.author[0].toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col">
                <span className="font-medium">{post.author}</span>
                <span className="text-xs text-muted-foreground">
                  {(() => {
                    try {
                      return formatDistanceToNow(new Date(post.created_at)) + ' ago';
                    } catch (e) {
                      return 'recently';
                    }
                  })()}
                </span>
              </div>
            </div>

            {isAuthor && (
              <div className="flex items-center gap-2">
                <Link to={`/edit/${post.id}`}>
                  <Button variant="outline" size="sm">
                    <Edit className="h-4 w-4 mr-2" /> Edit
                  </Button>
                </Link>
                <Button variant="destructive" size="sm" onClick={handleDeletePost}>
                  <Trash2 className="h-4 w-4 mr-2" /> Delete
                </Button>
              </div>
            )}
          </div>
        </div>

        {post.image_url && (
          <div className="rounded-2xl overflow-hidden border shadow-sm">
            <img 
              src={post.image_url} 
              alt={post.title} 
              className="w-full h-auto object-cover max-h-[500px]"
              referrerPolicy="no-referrer"
            />
          </div>
        )}

        <div 
          className="prose prose-lg dark:prose-invert max-w-none"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        {post.tags && (
          <div className="flex flex-wrap gap-2 pt-4">
            {post.tags.split(',').map(tag => (
              <span key={tag} className="text-xs bg-muted px-2 py-1 rounded-md text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                #{tag.trim()}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-6 pt-8 border-t">
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="sm"
              className={`flex items-center gap-2 ${isAuthenticated ? 'hover:text-red-500' : ''}`}
              onClick={handleLike}
            >
              <Heart className={`h-5 w-5 ${post.likes > 0 ? 'fill-red-500 text-red-500' : ''}`} />
              <span className="font-medium">{post.likes}</span>
            </Button>
            
            <Button 
              variant="ghost" 
              size="sm"
              className={`flex items-center gap-2 ${isAuthenticated ? 'hover:text-primary' : ''}`}
              onClick={handleDislike}
            >
              <ThumbsDown className={`h-5 w-5 ${post.dislikes > 0 ? 'fill-primary text-primary' : ''}`} />
              <span className="font-medium">{post.dislikes}</span>
            </Button>
          </div>

          <div className="flex items-center gap-2 text-muted-foreground">
            <MessageSquare className="h-5 w-5" />
            <span className="font-medium">{comments.length} Comments</span>
          </div>
        </div>
      </article>

      <section className="space-y-6 pt-8">
        <h3 className="text-2xl font-bold">Comments</h3>
        
        {isAuthenticated ? (
          <form onSubmit={handleAddComment} className="space-y-4">
            <Textarea 
              placeholder="What are your thoughts?" 
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="min-h-[100px] resize-none"
            />
            <div className="flex justify-end">
              <Button type="submit" disabled={submitting || !newComment.trim()}>
                {submitting ? 'Posting...' : 'Post Comment'}
              </Button>
            </div>
          </form>
        ) : (
          <div className="bg-muted/30 p-6 rounded-xl text-center border border-dashed">
            <p className="text-muted-foreground mb-4">You must be logged in to comment.</p>
            <Link to="/login">
              <Button variant="outline">Login to Comment</Button>
            </Link>
          </div>
        )}

        <div className="space-y-6">
          {comments.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No comments yet. Start the conversation!</p>
          ) : (
            comments.map(comment => (
              <div key={comment.id} className="flex gap-4 group">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="text-[10px]">
                    {comment.author[0].toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{comment.author}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {(() => {
                          try {
                            return formatDistanceToNow(new Date(comment.created_at)) + ' ago';
                          } catch (e) {
                            return 'recently';
                          }
                        })()}
                      </span>
                    </div>
                    {(user?.id === comment.user_id || user?.role === 'admin') && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => handleDeleteComment(comment.id)}
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {comment.content}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
      <ConfirmDialog
        isOpen={isDeleting}
        onClose={() => setIsDeleting(false)}
        onConfirm={confirmDelete}
        title="Delete Post"
        description="Are you sure you want to delete this post? This action cannot be undone."
        confirmText="Delete"
        variant="destructive"
      />
    </div>
  );
}
