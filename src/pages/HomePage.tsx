import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { MessageSquare, Heart, Clock, User, Search, ThumbsDown, Trash2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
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

export default function HomePage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [suggestedAuthors, setSuggestedAuthors] = useState<{id: number, username: string}[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const { user, token } = useAuth();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchPosts();
  }, [debouncedSearch]);

  useEffect(() => {
    fetch('/api/users')
      .then(res => res.json())
      .then(data => setSuggestedAuthors(data))
      .catch(err => console.error(err));
  }, []);

  const fetchPosts = () => {
    setLoading(true);
    const url = debouncedSearch 
      ? `/api/posts?search=${encodeURIComponent(debouncedSearch)}`
      : '/api/posts';
      
    fetch(url)
      .then(res => res.json())
      .then(data => {
        setPosts(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchPosts();
  }, [debouncedSearch]);

  const handleDeletePost = async (e: React.MouseEvent, postId: number) => {
    e.preventDefault();
    e.stopPropagation();
    setDeleteId(postId);
  };

  const confirmDelete = async () => {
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

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold tracking-tight">Latest Stories</h1>
          <p className="text-muted-foreground text-lg">Explore the latest thoughts and ideas from our community.</p>
        </div>
        
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search stories, tags, or authors..." 
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          />
          
          {showSuggestions && suggestedAuthors.length > 0 && !search && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-background border rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="p-3 border-b bg-muted/30">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Suggested Authors</p>
              </div>
              <div className="max-h-60 overflow-y-auto">
                {suggestedAuthors.map((author) => (
                  <button
                    key={author.id}
                    onClick={() => setSearch(author.username)}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted transition-colors text-left"
                  >
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="h-4 w-4 text-primary" />
                    </div>
                    <span className="font-medium">{author.username}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="h-48 w-full" />
              <CardHeader>
                <Skeleton className="h-6 w-3/4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed rounded-xl">
          <p className="text-muted-foreground">
            {search ? `No stories found for "${search}"` : "No posts yet. Be the first to share something!"}
          </p>
          {!search && (
            <Link to="/create" className="mt-4 inline-block">
              <Button>Create a Post</Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map(post => (
            <Link key={post.id} to={`/posts/${post.id}`}>
              <Card className="h-full hover:shadow-lg transition-all duration-300 group overflow-hidden border-muted/40">
                {post.image_url && (
                  <div className="aspect-video overflow-hidden">
                    <img 
                      src={post.image_url} 
                      alt={post.title} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}
                <CardHeader>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <User className="h-3 w-3" />
                      <span>{post.author}</span>
                      <span>•</span>
                      <Clock className="h-3 w-3" />
                      <span>
                        {(() => {
                          try {
                            return formatDistanceToNow(new Date(post.created_at)) + ' ago';
                          } catch (e) {
                            return 'recently';
                          }
                        })()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {(user?.id === post.user_id || user?.role === 'admin') && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-6 w-6 text-destructive hover:bg-destructive/10"
                          onClick={(e) => handleDeletePost(e, post.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      {post.category && (
                        <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                          {post.category}
                        </span>
                      )}
                    </div>
                  </div>
                  <CardTitle className="line-clamp-2 group-hover:text-primary transition-colors">
                    {post.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div 
                    className="text-muted-foreground line-clamp-3 text-sm"
                    dangerouslySetInnerHTML={{ __html: post.content.replace(/<[^>]*>?/gm, '') }}
                  />
                </CardContent>
                <CardFooter className="flex items-center gap-4 text-xs text-muted-foreground pt-0">
                  <div className="flex items-center gap-1">
                    <Heart className="h-3 w-3" />
                    <span>{post.likes}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <ThumbsDown className="h-3 w-3" />
                    <span>{post.dislikes}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    <span>Comments</span>
                  </div>
                </CardFooter>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {!loading && posts.length > 0 && (
        <div className="flex justify-center pt-8">
          <Link to="/all-stories">
            <Button variant="outline" size="lg" className="rounded-full px-8 group">
              View All Stories
              <Search className="ml-2 h-4 w-4 group-hover:scale-110 transition-transform" />
            </Button>
          </Link>
        </div>
      )}

      <ConfirmDialog
        isOpen={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        title="Delete Story"
        description="Are you sure you want to delete this story? This action cannot be undone."
        confirmText="Delete"
        variant="destructive"
      />
    </div>
  );
}
