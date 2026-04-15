import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { MessageSquare, Heart, Clock, User, Search, ThumbsDown, ChevronRight } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Post {
  id: number;
  title: string;
  content: string;
  author: string;
  image_url?: string;
  tags?: string;
  category?: string;
  likes: number;
  dislikes: number;
  created_at: string;
}

export default function AllStoriesPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [suggestedAuthors, setSuggestedAuthors] = useState<{id: number, username: string}[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchPosts();
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  useEffect(() => {
    fetch('/api/users')
      .then(res => res.json())
      .then(data => setSuggestedAuthors(data))
      .catch(err => console.error(err));
  }, []);

  const fetchPosts = () => {
    setLoading(true);
    const url = search 
      ? `/api/posts?search=${encodeURIComponent(search)}` 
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

  return (
    <div className="max-w-6xl mx-auto space-y-12 py-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b pb-8">
        <div className="space-y-2">
          <h1 className="text-5xl font-black tracking-tighter uppercase italic">The Archive</h1>
          <p className="text-muted-foreground text-lg">Explore every story shared on Lumina.</p>
        </div>
        
        <div className="relative w-full md:w-96 group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input 
            placeholder="Search stories, tags, or authors..." 
            className="pl-10 h-12 bg-muted/30 border-muted-foreground/20 focus:bg-background transition-all"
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
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-20 bg-muted/10 rounded-3xl border-2 border-dashed">
          <p className="text-xl text-muted-foreground italic">No stories found matching your search.</p>
          <Button variant="link" onClick={() => setSearch('')} className="mt-2">Clear search</Button>
        </div>
      ) : (
        <div className="grid gap-4">
          {posts.map(post => (
            <Link key={post.id} to={`/posts/${post.id}`} className="group">
              <Card className="overflow-hidden border-none shadow-none bg-transparent hover:bg-muted/30 transition-colors rounded-xl">
                <CardContent className="p-6 flex flex-col md:flex-row gap-6 items-center">
                  {post.image_url && (
                    <div className="w-full md:w-40 h-24 shrink-0 rounded-lg overflow-hidden border">
                      <img 
                        src={post.image_url} 
                        alt={post.title} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                  <div className="flex-1 space-y-2 w-full">
                    <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      <span className="text-primary">{post.category || 'General'}</span>
                      <span>•</span>
                      <div className="flex items-center gap-1">
                        <User className="h-3 w-3" /> {post.author}
                      </div>
                      <span>•</span>
                      <div className="flex items-center gap-1">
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
                    <CardTitle className="text-2xl group-hover:text-primary transition-colors line-clamp-1">{post.title}</CardTitle>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Heart className="h-3 w-3" /> {post.likes}
                      </div>
                      <div className="flex items-center gap-1">
                        <ThumbsDown className="h-3 w-3" /> {post.dislikes}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-6 w-6 text-muted-foreground group-hover:translate-x-1 transition-transform hidden md:block" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
