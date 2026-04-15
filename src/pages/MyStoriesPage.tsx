import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Trash2, Edit, Eye, Clock, MessageSquare, Heart, ThumbsDown, UserX } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ConfirmDialog';

interface Post {
  id: number;
  title: string;
  content: string;
  author: string;
  user_id: number;
  image_url?: string;
  category?: string;
  likes: number;
  dislikes: number;
  created_at: string;
  status: string;
}

export default function MyStoriesPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const { user, token, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    fetch('/api/posts?all=true')
      .then(res => res.json())
      .then(data => {
        // Filter posts by current user
        const myPosts = data.filter((p: Post) => p.user_id === user?.id);
        setPosts(myPosts);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [isAuthenticated, user, navigate]);

  const handleDeletePost = (postId: number) => {
    setDeleteId(postId);
  };

  const confirmDeletePost = async () => {
    if (!deleteId) return;

    try {
      const res = await fetch(`/api/posts/${deleteId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setPosts(prev => prev.filter(p => p.id !== deleteId));
        toast.success('Story deleted');
      } else {
        toast.error('Failed to delete story');
      }
    } catch (err) {
      toast.error('Something went wrong');
    } finally {
      setDeleteId(null);
    }
  };

  const handleDeleteAccount = () => {
    setIsDeletingAccount(true);
  };

  const confirmDeleteAccount = async () => {
    try {
      const res = await fetch('/api/auth/delete-account', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        toast.success('Account deleted successfully');
        logout();
        navigate('/');
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to delete account');
      }
    } catch (err) {
      toast.error('Something went wrong');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-64 w-full" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">My Stories</h1>
          <p className="text-muted-foreground">Manage your published content and drafts.</p>
        </div>
        <Button variant="destructive" onClick={handleDeleteAccount} className="flex items-center gap-2">
          <UserX className="h-4 w-4" /> Delete Account
        </Button>
      </div>

      {posts.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed rounded-2xl">
          <p className="text-muted-foreground mb-4">You haven't shared any stories yet.</p>
          <Link to="/create">
            <Button>Write your first story</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map(post => (
            <Card key={post.id} className="flex flex-col group overflow-hidden border-muted/40 hover:shadow-md transition-all">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start mb-2">
                  <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${
                    post.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {post.status}
                  </span>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {(() => {
                      try {
                        return formatDistanceToNow(new Date(post.created_at)) + ' ago';
                      } catch (e) {
                        return 'recently';
                      }
                    })()}
                  </div>
                </div>
                <CardTitle className="line-clamp-2 text-xl">{post.title}</CardTitle>
              </CardHeader>
              <CardContent className="flex-1">
                <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4">
                  <div className="flex items-center gap-1">
                    <Heart className="h-3 w-3" /> {post.likes}
                  </div>
                  <div className="flex items-center gap-1">
                    <ThumbsDown className="h-3 w-3" /> {post.dislikes}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="grid grid-cols-3 gap-2 border-t pt-4">
                <Link to={`/posts/${post.id}`} className="w-full">
                  <Button variant="ghost" size="sm" className="w-full">
                    <Eye className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to={`/edit/${post.id}`} className="w-full">
                  <Button variant="ghost" size="sm" className="w-full text-blue-600 hover:text-blue-700 hover:bg-blue-50">
                    <Edit className="h-4 w-4" />
                  </Button>
                </Link>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => handleDeletePost(post.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDeletePost}
        title="Delete Story"
        description="Are you sure you want to delete this story? This action cannot be undone."
        confirmText="Delete"
        variant="destructive"
      />

      <ConfirmDialog
        isOpen={isDeletingAccount}
        onClose={() => setIsDeletingAccount(false)}
        onConfirm={confirmDeleteAccount}
        title="Delete Account"
        description="CRITICAL: This will delete your account and ALL your stories. This action cannot be undone. Are you sure?"
        confirmText="Delete Everything"
        variant="destructive"
      />
    </div>
  );
}
